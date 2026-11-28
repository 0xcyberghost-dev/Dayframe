'use strict';

const { applicationDefault, deleteApp, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

const projectId = 'dayframe-dev';
const metricDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit'
});

function calendarDay(value) {
  const instant = Date.parse(value);
  return Number.isFinite(instant) ? Date.parse(`${metricDay.format(instant)}T00:00:00Z`) : NaN;
}

const dayMs = 86_400_000;
const lagosOffset = 3_600_000;
const ranges = [1, 3, 7, 14, 30];
const dateKey = day => new Date(day).toISOString().slice(0, 10);

async function refreshFounderMetrics(db, auth, now = new Date()) {
  const owner = await db.doc('founderAccess/owner').get();
  if (!owner.exists) throw new Error('Configure founderAccess/owner before publishing metrics.');

  const today = calendarDay(now.toISOString());
  const firstDay = today - 29 * dayMs;
  const days = Array.from({ length: 30 }, (_, index) => ({
    date: dateKey(firstDay + index * dayMs), signups: 0, registered: 0, visitors: null, actions: null
  }));
  const counts = { generatedAt: now.toISOString(), registeredAccounts: 0, approvedAccounts: 0, tasksCompleted: 0 };
  const joinedByAccount = new Map();
  let registeredBefore = 0;
  let nextPage;
  do {
    const page = await auth.listUsers(1000, nextPage);
    for (const { uid, metadata } of page.users) {
      counts.registeredAccounts++;
      const joined = calendarDay(metadata.creationTime);
      joinedByAccount.set(uid, joined);
      const index = (joined - firstDay) / dayMs;
      if (index < 0) registeredBefore++;
      else if (index >= 0 && index < days.length) days[index].signups++;
    }
    nextPage = page.pageToken;
  } while (nextPage);

  let registered = registeredBefore;
  for (const day of days) {
    registered += day.signups;
    day.registered = registered;
  }

  const overview = db.doc('founderOverview/summary');
  const activity = db.collectionGroup('ownerMetricsDays').orderBy('openedAt').endAt(now);
  const previous = (await overview.get()).data();
  let activityStartedOn = validCompletionDate(previous?.activityStartedOn) ? previous.activityStartedOn : null;
  if (!activityStartedOn) {
    const first = (await activity.select('openedAt').limit(1).get()).docs[0];
    if (first) activityStartedOn = dateKey(calendarDay(first.data().openedAt.toDate().toISOString()));
  }
  const periods = Object.fromEntries(ranges.map(length => [length, { visitors: new Set(), active: new Set() }]));
  for (const day of days) {
    if (!activityStartedOn || day.date < activityStartedOn) continue;
    day.visitors = 0;
    day.actions = 0;
  }
  for await (const entry of activity.startAt(new Date(firstDay - lagosOffset))
    .select('openedAt', 'prioritiesSaved', 'tasksCompleted', 'focusFinished').stream()) {
    const account = entry.ref.parent.parent;
    if (account?.parent.path !== 'users') continue;
    const data = entry.data();
    const index = (calendarDay(data.openedAt.toDate().toISOString()) - firstDay) / dayMs;
    if (!days[index] || days[index].visitors === null) continue;
    const actions = data.prioritiesSaved + data.tasksCompleted + data.focusFinished;
    days[index].visitors++;
    days[index].actions += actions;
    for (const length of ranges) {
      if (days.length - index > length) continue;
      periods[length].visitors.add(account.id);
      if (actions > 0) periods[length].active.add(account.id);
    }
  }
  const periodTotals = Object.fromEntries(ranges.map(length => {
    const first = today - (length - 1) * dayMs;
    const { visitors, active } = periods[length];
    const newVisitors = [...visitors].filter(uid => joinedByAccount.get(uid) >= first).length;
    return [length, {
      uniqueVisitors: visitors.size,
      newVisitors,
      earlierVisitors: [...visitors].filter(uid => joinedByAccount.get(uid) < first).length,
      activeUsers: active.size
    }];
  }));

  const approvals = await db.collection('betaMembers').where('enabled', '==', true).count().get();
  counts.approvedAccounts = approvals.data().count;
  const tasks = db.collectionGroup('tasks').select('repeat', 'completed', 'completedDates');
  for await (const task of tasks.stream()) {
    if (task.ref.parent.parent?.parent.path !== 'users') continue;
    const { repeat, completed, completedDates } = task.data();
    if (repeat === 'daily' || repeat === 'weekly') {
      const dates = Array.isArray(completedDates) ? completedDates : [];
      counts.tasksCompleted += new Set(dates.filter(validCompletionDate)).size;
    } else if (completed === true) counts.tasksCompleted++;
  }

  const summary = { ...counts, activityStartedOn, days, periodTotals };
  await overview.set(summary);
  return summary;
}

function validCompletionDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const value = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(value.getTime()) && value.toISOString().slice(0, 10) === date;
}

async function main() {
  if (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error('Unset emulator hosts before refreshing production metrics.');
  }
  const app = initializeApp({ projectId, credential: applicationDefault() });
  try {
    const summary = await refreshFounderMetrics(getFirestore(app), getAuth(app));
    console.log(`Updated founder metrics for ${projectId} at ${summary.generatedAt}.`);
  } finally {
    await deleteApp(app);
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(`Could not refresh founder metrics: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { refreshFounderMetrics };
