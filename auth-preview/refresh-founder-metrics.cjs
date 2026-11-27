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

async function refreshFounderMetrics(db, auth, now = new Date()) {
  const owner = await db.doc('founderAccess/owner').get();
  if (!owner.exists) throw new Error('Configure founderAccess/owner before publishing metrics.');

  const today = calendarDay(now.toISOString());
  const dayMs = 86_400_000;
  const counts = {
    generatedAt: now.toISOString(),
    registeredAccounts: 0,
    approvedAccounts: 0,
    signupsLast7Days: 0,
    signedInToday: 0,
    signedInLast7Days: 0,
    signedInLast30Days: 0,
    tasksCompleted: 0
  };
  let nextPage;
  do {
    const page = await auth.listUsers(1000, nextPage);
    for (const { metadata } of page.users) {
      counts.registeredAccounts++;
      const joined = today - calendarDay(metadata.creationTime);
      if (joined >= 0 && joined < 7 * dayMs) counts.signupsLast7Days++;
      const sinceSignIn = today - calendarDay(metadata.lastSignInTime);
      if (sinceSignIn === 0) counts.signedInToday++;
      if (sinceSignIn >= 0 && sinceSignIn < 7 * dayMs) counts.signedInLast7Days++;
      if (sinceSignIn >= 0 && sinceSignIn < 30 * dayMs) counts.signedInLast30Days++;
    }
    nextPage = page.pageToken;
  } while (nextPage);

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

  await db.doc('founderOverview/summary').set(counts);
  return counts;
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
