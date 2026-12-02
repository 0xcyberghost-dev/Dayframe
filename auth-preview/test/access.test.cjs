'use strict';

const assert = require('node:assert/strict');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const { randomUUID } = require('node:crypto');
const { createPreviewServer, emulatorServices } = require('../server.cjs');
const { completeDeletion } = require('../account-cleanup.cjs');

let auth, db, server, url;
const password = 'A long demo password!';
const email = label => `${label}-${randomUUID()}@example.test`;

before(async () => {
  ({auth, db} = emulatorServices());
  server = createPreviewServer(auth, db);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server?.close();
  await db?.terminate();
});

async function signIn(address) {
  const response = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({email: address, password, returnSecureToken: true})
  });
  assert.equal(response.status, 200);
  return (await response.json()).idToken;
}

function request(path, token, method = 'GET') {
  return fetch(url + path, {method, headers: token ? {Authorization: `Bearer ${token}`} : {}});
}

test('only a verified founder can fetch the overview, even after removing a role from an existing session', async () => {
  const unverified = await auth.createUser({email:email('unverified'), password});
  const member = await auth.createUser({email:email('member'), password, emailVerified:true});
  const founder = await auth.createUser({email:email('founder'), password, emailVerified:true});
  await auth.setCustomUserClaims(founder.uid, {founder:true});
  const founderToken = await signIn(founder.email);
  assert.equal((await request('/api/admin/overview')).status, 401);
  assert.equal((await request('/api/admin/overview', 'invalid')).status, 401);
  assert.equal((await request('/api/admin/overview', await signIn(unverified.email))).status, 401);
  assert.equal((await request('/api/admin/overview', await signIn(member.email))).status, 403);
  const allowed = await request('/api/admin/overview?days=3', founderToken);
  assert.equal(allowed.status, 200);
  assert.equal(allowed.headers.get('cache-control'), 'no-store');
  assert.match(await allowed.text(), /Progress over time/);
  assert.doesNotMatch(await (await request('/admin')).text(), /Progress over time/);
  await auth.setCustomUserClaims(founder.uid, {});
  assert.equal((await request('/api/admin/overview', founderToken)).status, 403);
});

test('local cleanup requires a request, protects the founder and removes only the target account', async () => {
  const deleting = await auth.createUser({email:email('delete'), password, emailVerified:true});
  const retained = await auth.createUser({email:email('retained'), password, emailVerified:true});
  const queue = uid => db.doc(`accountDeletionRequests/${uid}`);
  const first = db.doc(`users/${deleting.uid}/tasks/task`);
  const second = db.doc(`users/${retained.uid}/tasks/task`);
  const preferences = db.doc(`users/${deleting.uid}/preferences/settings`);
  const activity = db.doc(`users/${deleting.uid}/ownerMetricsDays/sample`);
  const membership = db.doc(`betaMembers/${deleting.uid}`);
  const feedback = db.collection('betaFeedback').doc();
  const otherFeedback = db.collection('betaFeedback').doc();
  await Promise.all([
    first.set({title:'Delete me'}), second.set({title:'Keep me'}), preferences.set({clock:'24'}),
    activity.set({tasksCompleted:1}), membership.set({enabled:true}),
    feedback.set({uid:deleting.uid}), otherFeedback.set({uid:retained.uid})
  ]);

  await assert.rejects(completeDeletion(db, auth, deleting.uid, deleting.email), /no pending deletion request/);
  await queue(deleting.uid).set({email:deleting.email});
  await assert.rejects(completeDeletion(db, auth, deleting.uid, retained.email), /did not match/);
  await queue(retained.uid).set({email:retained.email});
  await auth.setCustomUserClaims(retained.uid, {founder:true});
  await assert.rejects(completeDeletion(db, auth, retained.uid, retained.email), /founder account is protected/);
  await queue(retained.uid).delete();

  await completeDeletion(db, auth, deleting.uid, deleting.email);
  for (const ref of [first, preferences, feedback, activity, queue(deleting.uid)]) {
    assert.equal((await ref.get()).exists, false);
  }
  assert.deepEqual((await membership.get()).data(), { enabled: false, deleted: true });
  assert.equal((await second.get()).exists, true);
  assert.equal((await otherFeedback.get()).exists, true);
  await assert.rejects(auth.getUser(deleting.uid), {code:'auth/user-not-found'});
  assert.equal((await auth.getUser(retained.uid)).uid, retained.uid);
});

test('local cleanup resumes after data cleanup is interrupted and after the login is already gone', async () => {
  const user = await auth.createUser({email:email('retry-delete'), password, emailVerified:true});
  const membership = db.doc(`betaMembers/${user.uid}`);
  const queue = db.doc(`accountDeletionRequests/${user.uid}`);
  const workspace = db.doc(`users/${user.uid}/tasks/sample`);
  const feedback = db.collection('betaFeedback').doc();
  await Promise.all([
    membership.set({enabled:true}), queue.set({email:user.email}),
    workspace.set({title:'Sample'}), feedback.set({uid:user.uid})
  ]);

  const interruptedDb = new Proxy(db, {
    get(target, key) {
      if (key === 'recursiveDelete') return async ref => {
        await target.recursiveDelete(ref);
        throw new Error('Simulated interruption');
      };
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    }
  });
  await assert.rejects(completeDeletion(interruptedDb, auth, user.uid, user.email), /Simulated interruption/);
  assert.deepEqual((await membership.get()).data(), {enabled:false, deletionPending:true});
  assert.equal((await queue.get()).exists, true);
  assert.equal((await workspace.get()).exists, false);
  assert.equal((await auth.getUser(user.uid)).uid, user.uid);

  const interruptedAuth = new Proxy(auth, {
    get(target, key) {
      if (key === 'deleteUser') return async uid => {
        await target.deleteUser(uid);
        throw new Error('Simulated interruption after login removal');
      };
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    }
  });
  await assert.rejects(completeDeletion(db, interruptedAuth, user.uid, user.email), /after login removal/);
  assert.equal((await queue.get()).exists, true);
  assert.equal((await feedback.get()).exists, false);
  await completeDeletion(db, auth, user.uid, user.email);
  assert.deepEqual((await membership.get()).data(), { enabled: false, deleted: true });
  assert.equal((await queue.get()).exists, false);
});

test('preview signup policy and sign-in throttling hold at the server', async () => {
  const address = email('limited');
  await auth.createUser({email:address, password, emailVerified:true});
  const attempt = (operation, body) => fetch(url + '/identitytoolkit.googleapis.com/v1/accounts:' + operation + '?key=demo-key', {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
  });
  const crossOrigin = await fetch(url + '/identitytoolkit.googleapis.com/v1/accounts:signUp', {
    method: 'POST', headers: { Origin: 'https://example.test' }, body: '{}'
  });
  assert.equal(crossOrigin.status, 403);
  const weak = await attempt('signUp', {email:email('weak'),password:'OnlylettersHere',returnSecureToken:true});
  assert.equal(weak.status,400);
  assert.equal((await weak.json()).error.message,'WEAK_PASSWORD');

  for (let i = 0; i < 8; i++) {
    const allowed = await attempt('signInWithPassword', {email:address,password,returnSecureToken:true});
    assert.equal(allowed.status,200);
  }
  const blocked = await attempt('signInWithPassword', {email:address.toUpperCase(),password,returnSecureToken:true});
  assert.equal(blocked.status,429);
  assert.ok(Number(blocked.headers.get('retry-after')) > 0);
});

test('admin account support requires the owner, audits changes, and blocks a suspended session', async () => {
  const founder = await auth.createUser({ email: email('support-owner'), password, emailVerified: true });
  const member = await auth.createUser({ email: email('support-member'), password, emailVerified: true });
  await auth.setCustomUserClaims(founder.uid, { founder: true });
  const ownerToken = await signIn(founder.email);
  const memberToken = await signIn(member.email);
  const post = (endpoint, payload, token) => fetch(url + '/api/admin/' + endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: JSON.stringify(payload)
  });
  const lookup = token => post('users/lookup', { value: member.email }, token);
  const change = (uid, suspend) => post('users/access', { uid, suspend, reason: 'Emulator verification' }, ownerToken);
  await db.doc(`users/${member.uid}`).set({ onboardingComplete: true });
  const profile = () => fetch(`http://127.0.0.1:8084/v1/projects/demo-dayframe-dev/databases/(default)/documents/users/${member.uid}`, {
    headers: { Authorization: 'Bearer ' + memberToken }
  });

  assert.equal((await lookup()).status, 401);
  assert.equal((await lookup(memberToken)).status, 403);
  assert.deepEqual(await (await post('security/alerts', {}, ownerToken)).json(), []);
  for (let attempt = 0; attempt < 4; attempt++) {
    assert.equal((await lookup(memberToken)).status, 403);
  }
  const [alert] = await (await post('security/alerts', {}, ownerToken)).json();
  assert.equal(alert.count, 5);
  assert.equal(alert.reviewed, false);
  assert.equal((await post('security/review', { id: alert.id, count: alert.count }, ownerToken)).status, 200);
  const [reviewed] = await (await post('security/alerts', {}, ownerToken)).json();
  assert.equal(reviewed.reviewed, true);
  assert.equal((await profile()).status, 200);
  const account = await (await lookup(ownerToken)).json();
  assert.equal(account.uid, member.uid);
  assert.deepEqual(account.providers, ['password']);
  assert.equal((await change(founder.uid, true)).status, 403);
  assert.equal((await change(member.uid, true)).status, 200);
  assert.equal((await profile()).status, 403);
  assert.equal((await auth.getUser(member.uid)).disabled, true);
  assert.equal((await change(member.uid, false)).status, 200);
  assert.equal((await auth.getUser(member.uid)).disabled, false);
  assert.equal(typeof await signIn(member.email), 'string');
  const history = await (await post('audit', {}, ownerToken)).json();
  assert.deepEqual(history.filter(row => row.target === member.uid).map(row => row.action),
    ['Restore account', 'Suspend account', 'Account lookup']);
  assert.ok(history.filter(row => row.target === member.uid).every(row => row.outcome === 'Succeeded'));
});
