'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test, before, after } = require('node:test');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, collection, deleteDoc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, writeBatch } = require('firebase/firestore');

const date = '2026-11-23';
const area = { name: 'University', color: 'purple' };
const task = {
  title: 'Outline my essay',
  areaId: 'university',
  dueDate: date,
  durationMinutes: 25,
  repeat: 'none',
  completed: false
};
let env;

function passwordContext(uid, claims) {
  return env.authenticatedContext(uid, {
    ...claims, firebase: { sign_in_provider: 'password' }
  }).firestore();
}

const currentAuthTime = () => Math.floor(Date.now() / 1000);
const founderSession = (db, uid) => doc(db, 'founderAdminSessions', uid);
const activeSession = authTime => ({ authTime, lastActiveAt: serverTimestamp(), closed: false });

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-dayframe-dev',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') }
  });
  await env.withSecurityRulesDisabled(context =>
    setDoc(doc(context.firestore(), 'betaMembers', 'bob'), { enabled: true }));
});

after(async () => {
  await env?.cleanup();
});

test('a newly verified password account without an invite can save and reload its first-day plan in one batch', async () => {
  const db = passwordContext('alice', { email_verified: true });
  const path = 'users/alice';
  const batch = writeBatch(db);
  batch.set(doc(db, path), { onboardingComplete: true });
  batch.set(doc(db, path, 'areas/university'), area);
  batch.set(doc(db, path, 'tasks/essay'), task);
  batch.set(doc(db, path, 'days', date), { priorityTaskIds: ['essay'] });
  await assertSucceeds(batch.commit());

  assert.deepEqual((await assertSucceeds(getDoc(doc(db, path)))).data(), { onboardingComplete: true });
  assert.equal((await assertSucceeds(getDoc(doc(db, path, 'areas/university')))).data().name, 'University');
  assert.deepEqual((await assertSucceeds(getDoc(doc(db, path, 'tasks/essay')))).data(), task);
  assert.deepEqual((await assertSucceeds(getDoc(doc(db, path, 'days', date)))).data(), { priorityTaskIds: ['essay'] });
  assert.equal((await assertSucceeds(getDocs(collection(db, path, 'tasks')))).size, 1);
});

test('workspace access is confined to verified owners and access records are administrator-managed', async () => {
  const alice = passwordContext('alice', { email_verified: true });
  const bob = passwordContext('bob', { email_verified: true });
  const google = env.authenticatedContext('carol', {
    email_verified: true, firebase: { sign_in_provider: 'google.com' }
  }).firestore();
  const signedOut = env.unauthenticatedContext().firestore();
  for (const db of [bob, google, signedOut]) {
    await assertFails(getDoc(doc(db, 'users/alice/tasks/essay')));
    await assertFails(getDocs(collection(db, 'users/alice/tasks')));
    await assertFails(setDoc(doc(db, 'users/alice/tasks/essay'), task));
  }
  await assertSucceeds(setDoc(doc(bob, 'users/bob'), { onboardingComplete: false }));
  assert.equal((await assertSucceeds(getDoc(doc(google, 'betaMembers/carol')))).exists(), false);
  await assertFails(setDoc(doc(google, 'users/carol'), { onboardingComplete: true }));
  const carol = passwordContext('carol', { email_verified: true });
  await assertSucceeds(setDoc(doc(carol, 'users/carol'), { onboardingComplete: true }));
  await assertFails(getDoc(doc(google, 'users/carol')));
  await assertFails(setDoc(doc(google, 'betaMembers/carol'), { enabled: true }));
  await assertFails(setDoc(doc(alice, 'betaMembers/alice'), { enabled: false }));
  await assertFails(getDocs(collection(alice, 'betaMembers')));
  await assertFails(getDoc(doc(alice, 'betaMembers/bob')));
  await assertFails(setDoc(doc(alice, 'users/alice'), { onboardingComplete: true, isAdmin: true }));
});

test('task data and the dated priority list are checked on write', async () => {
  const db = passwordContext('alice', { email_verified: true });
  const path = 'users/alice';
  for (const patch of [{ title: '   ' }, { durationMinutes: 999 }, { areaId: 'missing' }, { completed: true }]) {
    await assertFails(setDoc(doc(db, path, 'tasks/invalid'), { ...task, ...patch }));
  }
  for (const ids of [['missing'], ['essay', 'essay'], ['essay', 'x', 'y', 'z']]) {
    await assertFails(setDoc(doc(db, path, 'days', date), { priorityTaskIds: ids }));
  }
  await assertFails(setDoc(doc(db, path, 'days/2026-11-24'), { priorityTaskIds: ['essay'] }));
});

test('planner changes accept normal fields and deny access from a second verified member', async () => {
  const alice = passwordContext('alice', { email_verified: true });
  const bob = passwordContext('bob', { email_verified: true });
  const path = 'users/alice';
  const areaRef = doc(alice, path, 'areas/projects');
  const taskRef = doc(alice, path, 'tasks/weekly-review');
  const eventRef = doc(alice, path, 'events/presentation');
  const planned = { ...task, title: 'Weekly review', areaId: 'projects', time: '',
    repeat: 'weekly', priority: 'high', reminder: -1, notes: 'Discuss next steps', completedDates: [] };
  const event = { title: 'Presentation', areaId: 'projects', date, time: '10:00',
    durationMinutes: 60, reminder: 10, location: 'Meeting room' };
  const create = writeBatch(alice);
  create.set(areaRef, { name: 'Projects', color: 'blue', goal: 'Plan the week' });
  create.set(taskRef, planned);
  create.set(eventRef, event);
  await assertSucceeds(create.commit());
  const updatedTask = { ...planned, dueDate: '2026-11-24', completedDates: ['2026-11-24'] };
  await assertSucceeds(setDoc(taskRef, updatedTask));
  assert.deepEqual((await assertSucceeds(getDoc(taskRef))).data(), updatedTask);
  await assertSucceeds(setDoc(doc(alice, path, 'tasks/essay'), { ...task, completed: true }));
  await assertFails(setDoc(eventRef, { ...event, areaId: 'missing' }));
  await assertFails(setDoc(eventRef, { ...event, time: '' }));
  await assertFails(setDoc(eventRef, { ...event, owner: 'bob' }));
  for (const ref of [taskRef, eventRef, areaRef]) {
    const otherRef = doc(bob, ref.path);
    await assertFails(getDoc(otherRef));
    await assertFails(deleteDoc(otherRef));
    await assertFails(setDoc(otherRef, (await getDoc(ref)).data()));
    await assertFails(getDocs(collection(bob, ref.parent.path)));
  }
  const move = writeBatch(alice);
  move.set(taskRef, { ...updatedTask, areaId: '' });
  move.set(eventRef, { ...event, areaId: '', time: '14:30' });
  move.delete(areaRef);
  await assertSucceeds(move.commit());
  assert.equal((await getDoc(eventRef)).data().time, '14:30');
  assert.equal((await getDoc(taskRef)).data().areaId, '');
  assert.equal((await getDoc(areaRef)).exists(), false);
  await assertSucceeds(deleteDoc(taskRef));
  await assertSucceeds(deleteDoc(eventRef));
  assert.equal((await getDoc(taskRef)).exists(), false);
  assert.equal((await getDoc(eventRef)).exists(), false);
});

test('weekly schedule commitments persist for their verified owner only', async () => {
  const alice = passwordContext('alice', { email_verified: true });
  const bob = passwordContext('bob', { email_verified: true });
  const path = 'users/alice/timetable/university-lecture';
  const period = {
    subject: 'University lecture',
    weekdays: [0, 2, 4],
    time: '09:30',
    duration: 90,
    location: 'Lecture theatre',
    color: 'blue',
    showInDay: true
  };

  await assertSucceeds(setDoc(doc(alice, path), period));
  assert.deepEqual((await assertSucceeds(getDoc(doc(alice, path)))).data(), period);
  await assertFails(getDoc(doc(bob, path)));
  await assertFails(setDoc(doc(bob, path), period));

  for (const patch of [
    { subject: '   ' },
    { weekdays: [1, 1] },
    { weekdays: [7] },
    { time: '25:00' },
    { duration: 10 },
    { color: 'not-a-dayframe-color' },
    { showInDay: 'yes' },
    { owner: 'bob' }
  ]) {
    await assertFails(setDoc(doc(alice, path), { ...period, ...patch }));
  }

  const updated = { ...period, weekdays: [1, 3], time: '10:00' };
  await assertSucceeds(setDoc(doc(alice, path), updated));
  assert.deepEqual((await assertSucceeds(getDoc(doc(alice, path)))).data(), updated);
  await assertSucceeds(deleteDoc(doc(alice, path)));
  assert.equal((await assertSucceeds(getDoc(doc(alice, path)))).exists(), false);
});

test('settings are validated and scoped to one account and feedback can only be read by the founder', async () => {
  const email = 'bob@example.test';
  const member = passwordContext('bob', { email_verified: true, email });
  const other = passwordContext('alice', { email_verified: true });
  const authTime = currentAuthTime();
  const founder = env.authenticatedContext('feedback-founder', {
    auth_time: authTime, email_verified: true, email: 'owner@example.test', firebase: { sign_in_provider: 'google.com' }
  }).firestore();
  const settingsPath = 'users/bob/preferences/settings';
  const settings = { name: 'Sam', clock: '24', availableFromMinutes: 0, availableUntilMinutes: 900 };
  await assertSucceeds(setDoc(doc(member, settingsPath), settings));
  assert.deepEqual((await assertSucceeds(getDoc(doc(member, settingsPath)))).data(), settings);
  await assertFails(getDoc(doc(other, settingsPath)));
  await assertFails(setDoc(doc(other, settingsPath), settings));
  await assertFails(setDoc(doc(other, settingsPath), { ...settings, calendarTheme: 'lavender' }));
  for (const calendarTheme of ['white', 'lavender', 'mist-blue']) {
    const updated = { ...settings, calendarTheme };
    await assertSucceeds(setDoc(doc(member, settingsPath), updated));
    assert.deepEqual((await getDoc(doc(member, settingsPath))).data(), updated);
  }
  for (const patch of [
    { clock: '23' }, { availableUntilMinutes: 901 }, { availableUntilMinutes: 5 }, { isAdmin: true },
    { calendarTheme: 'custom' }, { calendarTheme: null }
  ]) {
    await assertFails(setDoc(doc(member, settingsPath), { ...settings, ...patch }));
  }

  const feedback = { uid: 'bob', category: 'suggestion', message: 'Show a lighter calendar grid.', createdAt: serverTimestamp() };
  const feedbackRef = doc(member, 'betaFeedback/report');
  await assertSucceeds(setDoc(feedbackRef, feedback));
  await assertSucceeds(setDoc(doc(member, 'betaFeedback/with-reply'), { ...feedback, replyEmail: email }));
  await assertFails(setDoc(feedbackRef, feedback));
  await assertFails(setDoc(doc(member, 'betaFeedback/bad-address'), { ...feedback, replyEmail: 'someone@example.test' }));
  await assertFails(setDoc(doc(member, 'betaFeedback/bad-account'), { ...feedback, uid: 'alice' }));
  await assertFails(getDoc(feedbackRef));
  await assertFails(getDoc(doc(other, feedbackRef.path)));
  await assertFails(getDocs(query(collection(member, 'betaFeedback'), limit(30))));
  await env.withSecurityRulesDisabled(context => setDoc(doc(context.firestore(), 'founderAccess/owner'), {
    uid: 'feedback-founder', email: 'owner@example.test'
  }));
  await assertSucceeds(setDoc(founderSession(founder, 'feedback-founder'), activeSession(authTime)));
  await assertFails(getDocs(collection(founder, 'betaFeedback')));
  const inbox = await assertSucceeds(getDocs(query(collection(founder, 'betaFeedback'), orderBy('createdAt', 'desc'), limit(30))));
  assert.equal(inbox.size, 2);
  assert.equal(inbox.docs.find(item => item.id === 'report').data().replyEmail, undefined);
});

test('an administrator can still restrict workspace access', async () => {
  const db = passwordContext('alice', { email_verified: true });
  await env.withSecurityRulesDisabled(context =>
    setDoc(doc(context.firestore(), 'betaMembers/alice'), { enabled: false })
  );
  await assertFails(getDoc(doc(db, 'users/alice/tasks/essay')));
  await assertFails(setDoc(doc(db, 'users/alice'), { onboardingComplete: false }));
});

test('an unverified account cannot access its workspace with or without a legacy invite', async () => {
  for (const uid of ['bob', 'unverified-new']) {
    const db = passwordContext(uid, { email_verified: false });
    await assertFails(getDoc(doc(db, 'users', uid)));
    await assertFails(setDoc(doc(db, 'users', uid), { onboardingComplete: true }));
  }
});

test('deletion locks stop previously authenticated sessions from recreating account data', async () => {
  const uid = 'locked-account';
  const email = 'locked@example.test';
  const db = passwordContext(uid, {
    email, email_verified: true, auth_time: Math.floor(Date.now() / 1000)
  });
  for (const marker of [{ enabled: false, deletionPending: true }, { enabled: false, deleted: true }]) {
    await env.withSecurityRulesDisabled(context =>
      setDoc(doc(context.firestore(), 'betaMembers', uid), marker));
    await assertFails(getDoc(doc(db, 'users', uid)));
    await assertFails(setDoc(doc(db, 'users', uid), { onboardingComplete: true }));
    await assertFails(setDoc(doc(db, 'users', uid, 'tasks/another'), { ...task, areaId: '' }));
    await assertFails(setDoc(doc(db, 'accountDeletionRequests', uid), { email, requestedAt: serverTimestamp() }));
    await assertFails(deleteDoc(doc(db, 'betaMembers', uid)));
  }
});

test('only the configured verified Google identity can read the hosted founder summary', async () => {
  const control = 'founderAccess/owner';
  const overview = 'founderOverview/summary';
  const profile = { uid: 'founder-uid', email: 'owner@example.test' };
  const membership = { enabled: true };
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, control), profile);
    await setDoc(doc(db, overview), { approvedAccounts: 1 });
    await setDoc(doc(db, 'betaMembers/ordinary'), membership);
  });
  const authTime = currentAuthTime();
  const google = { email: profile.email, email_verified: true, auth_time: authTime, firebase: { sign_in_provider: 'google.com' } };
  const owner = env.authenticatedContext(profile.uid, google).firestore();

  const beforeSession = env.authenticatedContext(profile.uid, google).firestore();
  await assertFails(getDoc(doc(beforeSession, overview)));
  await assertSucceeds(setDoc(founderSession(owner, profile.uid), activeSession(authTime)));
  assert.equal((await assertSucceeds(getDoc(doc(owner, overview)))).data().approvedAccounts, 1);
  await assertFails(getDoc(doc(owner, control)));
  await assertFails(getDocs(collection(owner, 'founderOverview')));
  await assertFails(setDoc(doc(owner, control), profile));
  await assertFails(setDoc(doc(owner, overview), { approvedAccounts: 100 }));

  const others = [
    env.unauthenticatedContext().firestore(),
    env.authenticatedContext('ordinary', google).firestore(),
    env.authenticatedContext(profile.uid, { ...google, email: 'another@example.test' }).firestore(),
    env.authenticatedContext(profile.uid, { ...google, email_verified: false }).firestore(),
    env.authenticatedContext(profile.uid, { ...google, firebase: { sign_in_provider: 'password' } }).firestore()
  ];
  for (const other of others) await assertFails(getDoc(doc(other, overview)));
  await assertFails(setDoc(doc(others[1], control), { ...profile, uid: 'ordinary' }));

  await env.withSecurityRulesDisabled(context =>
    setDoc(doc(context.firestore(), control), { ...profile, uid: 'new-founder-uid' }));
  await assertFails(getDoc(doc(owner, overview)));
});

test('workspace analytics allow only bounded same-day updates from the verified account', async () => {
  const day = String(Math.floor((Date.now() + 3_600_000) / 86_400_000));
  const uid = 'activity-owner';
  const path = `users/${uid}/ownerMetricsDays/${day}`;
  const owner = passwordContext(uid, { email_verified: true });
  const otherUid = 'activity-other';
  const other = env.authenticatedContext(otherUid, { email_verified: true }).firestore();
  const unverified = passwordContext(uid, { email_verified: false });
  await env.withSecurityRulesDisabled(context => Promise.all([uid, otherUid].map(account =>
    setDoc(doc(context.firestore(), 'betaMembers', account), { enabled: true }))));
  const visit = { openedAt: serverTimestamp(), prioritiesSaved: 0, tasksCompleted: 0, focusFinished: 0 };
  await assertFails(getDoc(doc(other, path)));
  await assertFails(setDoc(doc(other, path), visit));
  await assertFails(setDoc(doc(unverified, path), visit));
  await assertFails(setDoc(doc(owner, `users/${uid}/ownerMetricsDays/${Number(day) - 1}`), visit));
  await assertFails(setDoc(doc(owner, path), { ...visit, title: 'Private task' }));
  await assertFails(setDoc(doc(owner, path), { ...visit, tasksCompleted: 2 }));
  await assertSucceeds(setDoc(doc(owner, path), visit));
  const previous = (await getDoc(doc(owner, path))).data();
  await assertFails(setDoc(doc(owner, path), visit));
  await assertFails(setDoc(doc(owner, path), { ...previous, prioritiesSaved: 4 }));
  await assertSucceeds(setDoc(doc(owner, path), { ...previous, prioritiesSaved: 2 }));
  await assertFails(getDocs(collection(owner, `users/${uid}/ownerMetricsDays`)));
  await assertFails(deleteDoc(doc(owner, path)));
});

test('deletion requests require recent verified ownership and only the founder can list them', async () => {
  const now = Math.floor(Date.now() / 1000);
  const alice = { email: 'deletion-test@example.test', email_verified: true, auth_time: now };
  const context = (uid, claims) => env.authenticatedContext(uid, claims).firestore();
  const user = context('request-owner', alice);
  const other = context('request-other', alice);
  const queue = 'accountDeletionRequests';
  const own = doc(user, queue, 'request-owner');
  const request = { email: alice.email, requestedAt: serverTimestamp() };
  const founderEmail = 'requests-founder@example.test';
  const founder = context('request-founder', {
    email: founderEmail, email_verified: true, auth_time: now, firebase: { sign_in_provider: 'google.com' }
  });
  await env.withSecurityRulesDisabled(ctx =>
    setDoc(doc(ctx.firestore(), 'founderAccess', 'owner'), { uid: 'request-founder', email: founderEmail }));
  try {
    for (const claims of [{email_verified:false}, {auth_time:now - 301}, {auth_time:now + 30}]) {
      const invalid = context('request-owner', {...alice, ...claims});
      await assertFails(setDoc(doc(invalid, queue, 'request-owner'), request));
    }
    await assertFails(setDoc(doc(other, queue, 'request-owner'), request));
    await assertFails(setDoc(own, { ...request, email: 'wrong@example.test' }));
    await assertFails(setDoc(own, { ...request, extra: true }));
    await assertSucceeds(setDoc(own, request));
    assert.equal((await assertSucceeds(getDoc(own))).data().email, alice.email);
    await assertFails(getDoc(doc(other, queue, 'request-owner')));
    await assertFails(getDocs(query(collection(user, queue), limit(30))));
    await assertFails(setDoc(own, request));
    await assertFails(deleteDoc(own));
    await assertFails(setDoc(doc(founder, queue, 'request-founder'), { ...request, email: founderEmail }));
    await assertSucceeds(setDoc(founderSession(founder, 'request-founder'), activeSession(now)));
    const requests = await assertSucceeds(getDocs(query(collection(founder, queue), orderBy('requestedAt'), limit(30))));
    assert.equal(requests.docs.some(item => item.id === 'request-owner'), true);
  } finally {
    await env.withSecurityRulesDisabled(async ctx => {
      const db = ctx.firestore();
      await deleteDoc(doc(db, queue, 'request-owner'));
      await deleteDoc(doc(db, 'founderAccess', 'owner'));
    });
  }
});

test('completed focus sessions are private, validated and append-only', async () => {
  const uid = 'focus-owner';
  await env.withSecurityRulesDisabled(context =>
    setDoc(doc(context.firestore(), 'betaMembers', uid), { enabled: true }));
  const owner = passwordContext(uid, { email_verified: true });
  const bob = passwordContext('bob', { email_verified: true });
  const path = `users/${uid}/focusSessions`;
  const session = { date, minutes: 25, label: 'Outline my essay', time: '09:30' };
  const first = doc(owner, path, 'first-session');
  await assertFails(setDoc(doc(bob, path, 'second-session'), session));
  await assertFails(setDoc(doc(owner, path, 'invalid-session'), { ...session, time: '25:00' }));
  await assertSucceeds(setDoc(first, session));
  assert.deepEqual((await assertSucceeds(getDocs(collection(owner, path)))).docs[0].data(), session);
  await assertFails(getDocs(collection(bob, path)));
  await assertFails(setDoc(first, { ...session, minutes: 60 }));
  await assertFails(deleteDoc(first));
});

test('the hosted access probe and feedback triage use the same configured owner identity', async () => {
  const uid = 'triage-owner';
  const email = 'triage-owner@example.test';
  const authTime = currentAuthTime();
  const owner = env.authenticatedContext(uid, { email, email_verified: true, auth_time: authTime, firebase: { sign_in_provider: 'google.com' } }).firestore();
  const passwordOwner = env.authenticatedContext(uid, { email, email_verified: true, firebase: { sign_in_provider: 'password' } }).firestore();
  const report = 'founder-triage-test';
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, 'founderAccess/owner'), { uid, email });
    await setDoc(doc(db, 'betaFeedback', report), { uid: 'member' });
  });
  await assertSucceeds(getDoc(doc(owner, 'founderAccessChecks/current')));
  await assertFails(getDoc(doc(passwordOwner, 'founderAccessChecks/current')));
  await assertSucceeds(setDoc(founderSession(owner, uid), activeSession(authTime)));
  const fields = { status: 'investigating', note: 'Internal review', group: 'Account setup', updatedAt: serverTimestamp() };
  await assertFails(setDoc(doc(passwordOwner, 'founderFeedbackTriage', report), fields));
  await assertFails(setDoc(doc(owner, 'founderFeedbackTriage/missing-report'), fields));
  await assertSucceeds(setDoc(doc(owner, 'founderFeedbackTriage', report), fields));
  await assertSucceeds(setDoc(doc(owner, 'founderFeedbackTriage', report), { ...fields, status: 'fixed' }));
  await assertFails(getDoc(doc(passwordOwner, 'founderFeedbackTriage', report)));
  await assertFails(setDoc(doc(owner, 'founderFeedbackTriage', report), { ...fields, status: 'invalid' }));
});

test('lifecycle timestamps are ordered and immutable and error reports exclude private fields', async () => {
  const member = passwordContext('metrics-member', { email_verified: true });
  const other = passwordContext('metrics-other', { email_verified: true });
  const lifecycle = doc(member, 'users/metrics-member/ownerMetricsLifecycle/history');
  await assertFails(setDoc(lifecycle, { openedAt: serverTimestamp(), plannedAt: serverTimestamp() }));
  await assertSucceeds(setDoc(lifecycle, { openedAt: serverTimestamp() }));
  await assertSucceeds(setDoc(lifecycle, { addedAt: serverTimestamp() }, { merge: true }));
  await assertSucceeds(setDoc(lifecycle, { plannedAt: serverTimestamp() }, { merge: true }));
  await assertFails(setDoc(lifecycle, { addedAt: serverTimestamp() }, { merge: true }));
  await assertFails(getDoc(doc(other, lifecycle.path)));
  const minute = Math.floor(Date.now() / 60000);
  const report = doc(member, `users/metrics-member/ownerHealthMinutes/${minute}-task-save-unavailable-2.4.21-touch`);
  const fields = { stage: 'task-save', code: 'unavailable', version: '2.4.21', device: 'touch', occurredAt: serverTimestamp() };
  await assertFails(setDoc(report, { ...fields, title: 'Private planner text' }));
  await assertSucceeds(setDoc(report, fields));
  await assertFails(setDoc(report, fields));
  await assertFails(getDoc(doc(other, report.path)));
});


test('an expired or closed founder session requires a new Google sign-in', async () => {
  const uid = 'idle-founder';
  const email = 'idle-founder@example.test';
  const authTime = currentAuthTime();
  const account = time => env.authenticatedContext(uid, {
    email, email_verified: true, auth_time: time, firebase: { sign_in_provider: 'google.com' }
  }).firestore();
  const oldTime = authTime - 20 * 60;
  const old = account(oldTime);
  const fresh = account(authTime);
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, 'founderAccess/owner'), { uid, email });
    await setDoc(doc(db, 'founderOverview/summary'), { approvedAccounts: 1 });
    await setDoc(founderSession(db, uid), { ...activeSession(oldTime), lastActiveAt: new Date(Date.now() - 16 * 60_000) });
  });
  await assertFails(getDoc(doc(old, 'founderOverview/summary')));
  await assertFails(getDocs(query(collection(old, 'accountDeletionRequests'), limit(30))));
  await assertFails(setDoc(founderSession(old, uid), activeSession(oldTime)));
  await assertFails(setDoc(founderSession(fresh, uid), { ...activeSession(authTime), lastActiveAt: new Date(Date.now() + 60_000) }));
  await assertSucceeds(setDoc(founderSession(fresh, uid), activeSession(authTime)));
  await assertSucceeds(getDoc(doc(fresh, 'founderOverview/summary')));
  await assertSucceeds(setDoc(founderSession(fresh, uid), activeSession(authTime)));
  await assertFails(getDoc(doc(old, 'founderOverview/summary')));
  await assertSucceeds(setDoc(founderSession(fresh, uid), { closed: true }, { merge: true }));
  await assertFails(getDoc(doc(fresh, 'founderOverview/summary')));
  await assertFails(setDoc(founderSession(fresh, uid), activeSession(authTime)));
});
