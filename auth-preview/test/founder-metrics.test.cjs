'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { refreshFounderMetrics } = require('../refresh-founder-metrics.cjs');

test('the founder snapshot publishes counts without exposing account or task details', async () => {
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8084');
  const app = initializeApp({ projectId: 'demo-dayframe-metrics' });
  const db = getFirestore(app);
  const now = new Date('2026-11-27T00:10:00Z');
  const account = (uid, creationTime) => ({ uid, metadata: { creationTime } });
  const auth = {
    async listUsers(_limit, token) {
      if (token === 'next') return { users: [account('early', '2026-10-02T10:00Z')] };
      return { pageToken: 'next', users: [
        account('alice', '2026-11-26T22:00Z'),
        account('bob', '2026-11-21T10:00Z'),
        account('carol', '2026-10-03T10:00Z')
      ] };
    }
  };
  try {
    await assert.rejects(refreshFounderMetrics(db, auth, now), /Configure founderAccess\/owner/);
    await Promise.all([
      db.doc('founderAccess/owner').set({ uid: 'founder', email: 'founder@example.test' }),
      db.doc('users/alice/tasks/one').set({ repeat: 'none', completed: true, title: 'Private task' }),
      db.doc('users/alice/tasks/two').set({
        repeat: 'daily', completed: true, completedDates: ['2026-11-25', '2026-11-25', '2026-11-26', '2026-11-31']
      }),
      db.doc('users/bob/tasks/three').set({ repeat: 'none', completed: false }),
      db.doc('sandbox/metrics/tasks/unrelated').set({ repeat: 'none', completed: true })
    ]);
    const empty = await refreshFounderMetrics(db, auth, now);
    assert.equal(empty.activityStartedOn, null);
    assert.deepEqual(empty.days.at(-1), { date: '2026-11-27', signups: 0, registered: 4, visitors: null, actions: null });

    const entry = (time, prioritiesSaved, tasksCompleted, focusFinished) => ({
      openedAt: new Date(time), prioritiesSaved, tasksCompleted, focusFinished
    });
    await Promise.all([
      db.doc('users/alice/ownerMetricsDays/day-one').set(entry('2026-11-25T23:30Z', 1, 0, 1)),
      db.doc('users/alice/ownerMetricsDays/day-two').set(entry('2026-11-26T23:10Z', 0, 1, 0)),
      db.doc('users/carol/ownerMetricsDays/day-two').set(entry('2026-11-26T23:15Z', 0, 0, 0)),
      db.doc('users/early/ownerMetricsDays/future').set(entry('2026-11-27T01:00Z', 1, 0, 0))
    ]);
    const result = await refreshFounderMetrics(db, auth, now);
    assert.equal(result.registeredAccounts, 4);
    assert.equal(result.tasksCompleted, 3);
    assert.equal(result.activityStartedOn, '2026-11-26');
    assert.equal(result.days.length, 30);
    assert.deepEqual(result.days.slice(-3), [
      { date: '2026-11-25', signups: 0, registered: 3, visitors: null, actions: null },
      { date: '2026-11-26', signups: 1, registered: 4, visitors: 1, actions: 2, prioritiesSaved: 1, tasksCompleted: 0, focusFinished: 1 },
      { date: '2026-11-27', signups: 0, registered: 4, visitors: 2, actions: 1, prioritiesSaved: 0, tasksCompleted: 1, focusFinished: 0 }
    ]);
    assert.deepEqual(result.periodTotals[7], { uniqueVisitors: 2, newVisitors: 1, earlierVisitors: 1, activeUsers: 1, planningUsers: 1, internal: { users: 0, actions: 0 },
      features: { prioritiesSaved: { users: 1, actions: 1 }, tasksCompleted: { users: 1, actions: 1 }, focusFinished: { users: 1, actions: 1 } } });
    assert.deepEqual(result.periodTotals[1], { uniqueVisitors: 2, newVisitors: 0, earlierVisitors: 2, activeUsers: 1, planningUsers: 1, internal: { users: 0, actions: 0 },
      features: { prioritiesSaved: { users: 0, actions: 0 }, tasksCompleted: { users: 1, actions: 1 }, focusFinished: { users: 0, actions: 0 } } });
    assert.deepEqual((await db.doc('founderOverview/summary').get()).data(), result);
    assert.doesNotMatch(JSON.stringify(result), /alice|carol|Private task/);
  } finally {
    await db.terminate();
    await deleteApp(app);
  }
});
