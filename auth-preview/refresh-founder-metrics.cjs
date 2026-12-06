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
const features = ['prioritiesSaved', 'tasksCompleted', 'focusFinished'];
const dateKey = day => new Date(day).toISOString().slice(0, 10);

async function refreshFounderMetrics(db, auth, now = new Date(), loadWebsiteTraffic) {
  const owner = await db.doc('founderAccess/owner').get();
  if (!owner.exists) throw new Error('Configure founderAccess/owner before publishing metrics.');

  const today = calendarDay(now.toISOString());
  const firstDay = today - 29 * dayMs;
  const days = Array.from({ length: 30 }, (_, index) => ({
    date: dateKey(firstDay + index * dayMs), signups: 0, registered: 0, visitors: null, actions: null
  }));
  const counts = { generatedAt: now.toISOString(), registeredAccounts: 0, tasksCompleted: 0 };
  const joinedByAccount = new Map();
  const createdByAccount = new Map();
  const internalAccounts = new Set([owner.data().uid]);
  const planningDays = new Map();
  let registeredBefore = 0;
  let nextPage;
  do {
    const page = await auth.listUsers(1000, nextPage);
    for (const { uid, metadata, customClaims } of page.users) {
      counts.registeredAccounts++;
      if (customClaims?.dayframeInternalTest === true) internalAccounts.add(uid);
      const joined = calendarDay(metadata.creationTime);
      joinedByAccount.set(uid, joined);
      createdByAccount.set(uid, Date.parse(metadata.creationTime));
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
  let focusStartedOn = previous?.focusStartedOn ?? null;
  const startsByDay = new Map();
  const periods = Object.fromEntries(ranges.map(length => [length, { visitors: new Set(), active: new Set(), planning: new Set(), starts: { users: new Set(), actions: 0 }, internal: { users: new Set(), actions: 0 }, features: Object.fromEntries(features.map(key => [key, { users: new Set(), actions: 0 }])) }]));
  for (const day of days) {
    if (!activityStartedOn || day.date < activityStartedOn) continue;
    day.visitors = 0;
    day.actions = 0;
    for (const key of features) day[key] = 0;
  }
  for await (const entry of activity.startAt(new Date(today - 83 * dayMs - lagosOffset))
    .select('openedAt', 'prioritiesSaved', 'tasksCompleted', 'focusFinished', 'focusStarted', 'planningActions').stream()) {
    const account = entry.ref.parent.parent;
    if (account?.parent.path !== 'users') continue;
    const data = entry.data();
    const activityDay = calendarDay(data.openedAt.toDate().toISOString());
    const index = (activityDay - firstDay) / dayMs;
    const planned = data.planningActions > 0 || data.prioritiesSaved > 0 || data.tasksCompleted > 0;
    if (planned) {
      const history = planningDays.get(account.id) ?? new Set();
      history.add(activityDay);
      planningDays.set(account.id, history);
    }
    const starts = data.focusStarted ?? 0;
    if (starts > 0) {
      focusStartedOn ??= dateKey(activityDay);
      startsByDay.set(activityDay, (startsByDay.get(activityDay) ?? 0) + starts);
    }
    if (!days[index] || days[index].visitors === null) continue;
    const actions = data.prioritiesSaved + data.tasksCompleted + data.focusFinished;
    days[index].visitors++;
    days[index].actions += actions;
    for (const key of features) days[index][key] += data[key];
    for (const length of ranges) {
      if (days.length - index > length) continue;
      periods[length].visitors.add(account.id);
      if (actions > 0) periods[length].active.add(account.id);
      if (planned) periods[length].planning.add(account.id);
      if (internalAccounts.has(account.id) && actions > 0) {
        periods[length].internal.users.add(account.id);
        periods[length].internal.actions += actions;
      }
      if (starts) {
        periods[length].starts.actions += starts;
        periods[length].starts.users.add(account.id);
      }
      for (const key of features) {
        const feature = periods[length].features[key];
        feature.actions += data[key];
        if (data[key]) feature.users.add(account.id);
      }
    }
  }
  for (const day of days) {
    if (focusStartedOn && day.date >= focusStartedOn) day.focusStarted = startsByDay.get(Date.parse(day.date)) ?? 0;
  }
  const periodTotals = Object.fromEntries(ranges.map(length => {
    const first = today - (length - 1) * dayMs;
    const { visitors, active, planning, starts, internal, features: countsByFeature } = periods[length];
    const newVisitors = [...visitors].filter(uid => joinedByAccount.get(uid) >= first).length;
    return [length, {
      uniqueVisitors: visitors.size,
      newVisitors,
      earlierVisitors: [...visitors].filter(uid => joinedByAccount.get(uid) < first).length,
      activeUsers: active.size,
      planningUsers: planning.size,
      internal: { users: internal.users.size, actions: internal.actions },
      ...(focusStartedOn ? { focusStarted: { users: starts.users.size, actions: starts.actions } } : {}),
      features: Object.fromEntries(features.map(key => {
        const feature = countsByFeature[key];
        return [key, { users: feature.users.size, actions: feature.actions }];
      }))
    }];
  }));

  const tasks = db.collectionGroup('tasks').select('repeat', 'completed', 'completedDates');
  for await (const task of tasks.stream()) {
    if (task.ref.parent.parent?.parent.path !== 'users') continue;
    const { repeat, completed, completedDates } = task.data();
    if (repeat === 'daily' || repeat === 'weekly') {
      const dates = Array.isArray(completedDates) ? completedDates : [];
      counts.tasksCompleted += new Set(dates.filter(validCompletionDate)).size;
    } else if (completed === true) counts.tasksCompleted++;
  }

  const lifecycle = new Map();
  let lifecycleStart = Date.parse(previous?.lifecycleStartedAt);
  const eligible = [...createdByAccount].filter(([, created]) => created >= today - 77 * dayMs - lagosOffset && created <= now);
  for (let offset = 0; offset < eligible.length; offset += 200) {
    const refs = eligible.slice(offset, offset + 200).map(([uid]) => db.doc(`users/${uid}/ownerMetricsLifecycle/history`));
    for (const record of await db.getAll(...refs)) {
      if (!record.exists) continue;
      const { openedAt, addedAt, plannedAt } = record.data();
      const opened = openedAt.toMillis(), added = addedAt?.toMillis(), planned = plannedAt?.toMillis();
      if (opened > now) continue;
      if (!Number.isFinite(lifecycleStart) || opened < lifecycleStart) lifecycleStart = opened;
      lifecycle.set(record.ref.parent.parent.id, { opened, added, planned });
    }
  }
  const weekStart = day => day - ((new Date(day).getUTCDay() + 6) % 7) * dayMs;
  const weeks = new Map();
  if (Number.isFinite(lifecycleStart)) {
    for (const [uid, created] of eligible) {
      if (created < lifecycleStart) continue;
      const calendar = joinedByAccount.get(uid);
      const row = days[(calendar - firstDay) / dayMs];
      if (row) {
        row.activation ??= { eligible: 0, pending: 0, opened: 0, planned: 0 };
        if (now - created < dayMs) row.activation.pending++;
        else {
          row.activation.eligible++;
          const { opened, added, planned } = lifecycle.get(uid) ?? {};
          if (opened >= created && opened <= created + dayMs) {
            row.activation.opened++;
            if (added >= opened && planned > added && planned <= created + dayMs) row.activation.planned++;
          }
        }
      }
      const first = weekStart(calendar);
      const next = first + 7 * dayMs;
      if (first - lagosOffset < lifecycleStart || next + 7 * dayMs - lagosOffset > now) continue;
      const cohort = weeks.get(first) ?? { week: dateKey(first), accounts: 0, returned: 0 };
      cohort.accounts++;
      if ([...(planningDays.get(uid) ?? [])].some(day => day >= next && day < next + 7 * dayMs)) cohort.returned++;
      weeks.set(first, cohort);
    }
  }
  const healthGroups = new Map();
  const healthQuery = db.collectionGroup('ownerHealthMinutes').orderBy('occurredAt')
    .startAt(new Date(firstDay - lagosOffset)).endAt(now);
  for await (const record of healthQuery.stream()) {
    const account = record.ref.parent.parent;
    if (account?.parent.path !== 'users') continue;
    const { stage, code, version, device, occurredAt } = record.data();
    const key = JSON.stringify([stage, code, version, device]);
    const recordedAt = occurredAt.toDate().toISOString();
    const group = healthGroups.get(key) ?? { stage, code, version, device, first: recordedAt, count: 0, users: new Set() };
    group.last = recordedAt;
    group.count++;
    group.users.add(account.id);
    healthGroups.set(key, group);
  }
  // Keep the published aggregates within a bounded snapshot; raw reports are never returned to the dashboard.
  const healthIssues = [...healthGroups.values()].sort((a, b) => b.last.localeCompare(a.last)).slice(0, 40)
    .map(group => ({ ...group, users: group.users.size }));
  const summary = { ...counts, healthIssues, healthIssuesTruncated: healthGroups.size > healthIssues.length, activityStartedOn, days, periodTotals, ...(focusStartedOn ? { focusStartedOn } : {}),
    ...(Number.isFinite(lifecycleStart) ? { lifecycleStartedAt: new Date(lifecycleStart).toISOString(),
      retention: [...weeks.values()].sort((a, b) => b.week.localeCompare(a.week)) } : {}) };
  if (loadWebsiteTraffic) {
    try {
      summary.websiteTraffic = await loadWebsiteTraffic(today);
    } catch (error) {
      console.warn(`GA4 website visitors unavailable: ${error.message}`);
      if (previous?.websiteTraffic) summary.websiteTraffic = previous.websiteTraffic;
    }
  } else if (previous?.websiteTraffic) {
    summary.websiteTraffic = previous.websiteTraffic;
  }
  await overview.set(summary);
  return summary;
}

function validCompletionDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const value = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(value.getTime()) && value.toISOString().slice(0, 10) === date;
}

async function readWebsiteTraffic(propertyId, today) {
  const { GoogleAuth } = require('google-auth-library');
  const client = await new GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/analytics.readonly']
  }).getClient();
  const url = `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}`;
  const endDate = dateKey(today);
  const report = length => ({
    dateRanges: [{ startDate: dateKey(today - (length - 1) * dayMs), endDate }],
    metrics: [{ name: 'totalUsers' }],
    dimensionFilter: {
      filter: { fieldName: 'pageLocation', stringFilter: {
        matchType: 'FULL_REGEXP', value: '^https://dayframe[.]me/(index[.]html)?([?].*)?$'
      } }
    }
  });
  const [{ data: totals }, { data: daily }] = await Promise.all([
    client.request({ url: `${url}:batchRunReports`, method: 'POST', data: { requests: ranges.map(report) } }),
    client.request({ url: `${url}:runReport`, method: 'POST',
      data: { ...report(30), dimensions: [{ name: 'date' }] } })
  ]);
  if (totals.reports?.length !== ranges.length) throw new Error('Incomplete GA4 reporting response.');
  function count(row) {
    if (!row) return 0;
    const value = Number(row.metricValues?.[0]?.value);
    if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid GA4 visitor count.');
    return value;
  }
  const days = Object.fromEntries(Array.from({ length: 30 }, (_, index) => [
    dateKey(today - index * dayMs), 0
  ]));
  for (const row of daily.rows ?? []) {
    const date = row.dimensionValues?.[0]?.value?.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
    if (Object.hasOwn(days, date)) days[date] = count(row);
  }
  return {
    endDate, days,
    periodTotals: Object.fromEntries(ranges.map((length, index) => [
      length, count(totals.reports[index].rows?.[0])
    ]))
  };
}

async function main() {
  if (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error('Unset emulator hosts before refreshing production metrics.');
  }
  const app = initializeApp({ projectId, credential: applicationDefault() });
  try {
    const propertyId = process.env.GA4_PROPERTY_ID ?? '565597215';
    if (!/^\d+$/.test(propertyId)) throw new Error('GA4_PROPERTY_ID must be a numeric property ID.');
    let websiteTraffic;
    const summary = await refreshFounderMetrics(getFirestore(app), getAuth(app), new Date(), async today => {
      websiteTraffic = await readWebsiteTraffic(propertyId, today);
      return websiteTraffic;
    });
    if (websiteTraffic) {
      console.log('GA4 website visitors in the last 30 days:', websiteTraffic.periodTotals[30]);
    }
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
