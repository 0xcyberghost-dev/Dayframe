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
  const account = (creationTime, lastSignInTime) => ({ metadata: { creationTime, lastSignInTime } });
  const auth = {
    async listUsers(_limit, token) {
      if (token === 'next') return { users: [account('2026-10-02T10:00Z')] };
      return { pageToken: 'next', users: [
        account('2026-11-26T22:00Z', '2026-11-26T23:10Z'), // The sign-in is on 27 Nov in Lagos.
        account('2026-11-21T10:00Z', '2026-11-21T12:00Z'),
        account('2026-10-03T10:00Z', '2026-11-10T12:00Z')
      ] };
    }
  };
  try {
    await assert.rejects(refreshFounderMetrics(db, auth, now), /Configure founderAccess\/owner/);
    await Promise.all([
      db.doc('founderAccess/owner').set({ uid: 'founder', email: 'founder@example.test' }),
      db.doc('betaMembers/alice').set({ enabled: true }),
      db.doc('betaMembers/bob').set({ enabled: false }),
      db.doc('users/alice/tasks/one').set({ repeat: 'none', completed: true, title: 'Private task' }),
      db.doc('users/alice/tasks/two').set({
        repeat: 'daily', completed: true, completedDates: ['2026-11-25', '2026-11-25', '2026-11-26', '2026-11-31']
      }),
      db.doc('users/bob/tasks/three').set({ repeat: 'none', completed: false }),
      db.doc('sandbox/metrics/tasks/unrelated').set({ repeat: 'none', completed: true })
    ]);
    const expected = {
      generatedAt: now.toISOString(), registeredAccounts: 4, approvedAccounts: 1,
      signupsLast7Days: 2, signedInToday: 1, signedInLast7Days: 2,
      signedInLast30Days: 3, tasksCompleted: 3
    };
    assert.deepEqual(await refreshFounderMetrics(db, auth, now), expected);
    assert.deepEqual((await db.doc('founderOverview/summary').get()).data(), expected);
  } finally {
    await db.terminate();
    await deleteApp(app);
  }
});
