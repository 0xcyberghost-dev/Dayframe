'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test, before, after } = require('node:test');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, collection, getDoc, getDocs, setDoc, writeBatch } = require('firebase/firestore');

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

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-dayframe-dev',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') }
  });
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await Promise.all([
      setDoc(doc(db, 'betaMembers', 'alice'), { enabled: true }),
      setDoc(doc(db, 'betaMembers', 'bob'), { enabled: true })
    ]);
  });
});

after(async () => {
  await env?.cleanup();
});

test('an invited account can save and reload its first-day plan in one batch', async () => {
  const db = env.authenticatedContext('alice', { email_verified: true }).firestore();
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

test('workspace access is confined to invited owners and membership is administrator-managed', async () => {
  const alice = env.authenticatedContext('alice', { email_verified: true }).firestore();
  const bob = env.authenticatedContext('bob', { email_verified: true }).firestore();
  const uninvited = env.authenticatedContext('carol', { email_verified: true }).firestore();
  const signedOut = env.unauthenticatedContext().firestore();
  for (const db of [bob, uninvited, signedOut]) {
    await assertFails(getDoc(doc(db, 'users/alice/tasks/essay')));
    await assertFails(getDocs(collection(db, 'users/alice/tasks')));
    await assertFails(setDoc(doc(db, 'users/alice/tasks/essay'), task));
  }
  await assertSucceeds(setDoc(doc(bob, 'users/bob'), { onboardingComplete: false }));
  await assertFails(setDoc(doc(uninvited, 'users/carol'), { onboardingComplete: true }));
  await assertFails(setDoc(doc(uninvited, 'betaMembers/carol'), { enabled: true }));
  await assertFails(setDoc(doc(alice, 'betaMembers/alice'), { enabled: false }));
  await assertFails(getDocs(collection(alice, 'betaMembers')));
  await assertFails(getDoc(doc(alice, 'betaMembers/bob')));
  await assertFails(setDoc(doc(alice, 'users/alice'), { onboardingComplete: true, isAdmin: true }));
});

test('task data and the dated priority list are checked on write', async () => {
  const db = env.authenticatedContext('alice', { email_verified: true }).firestore();
  const path = 'users/alice';
  for (const patch of [{ title: '   ' }, { durationMinutes: 999 }, { areaId: 'missing' }, { completed: true }]) {
    await assertFails(setDoc(doc(db, path, 'tasks/invalid'), { ...task, ...patch }));
  }
  for (const ids of [['missing'], ['essay', 'essay'], ['essay', 'x', 'y', 'z']]) {
    await assertFails(setDoc(doc(db, path, 'days', date), { priorityTaskIds: ids }));
  }
  await assertFails(setDoc(doc(db, path, 'days/2026-11-24'), { priorityTaskIds: ['essay'] }));
});

test('revoking membership denies further workspace requests', async () => {
  const db = env.authenticatedContext('alice', { email_verified: true }).firestore();
  await env.withSecurityRulesDisabled(context =>
    setDoc(doc(context.firestore(), 'betaMembers/alice'), { enabled: false })
  );
  await assertFails(getDoc(doc(db, 'users/alice/tasks/essay')));
  await assertFails(setDoc(doc(db, 'users/alice'), { onboardingComplete: false }));
});

test('an unverified account with an existing invite cannot access its workspace', async () => {
  const db = env.authenticatedContext('alice', { email_verified: false }).firestore();
  await assertFails(getDoc(doc(db, 'users/alice')));
  await assertFails(setDoc(doc(db, 'users/alice'), { onboardingComplete: true }));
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
  const google = { email: profile.email, email_verified: true, firebase: { sign_in_provider: 'google.com' } };
  const owner = env.authenticatedContext(profile.uid, google).firestore();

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
