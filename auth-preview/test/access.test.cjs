'use strict';

const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createServer } = require('node:http');
const { after, before, test } = require('node:test');
const { randomUUID } = require('node:crypto');
const { createPreviewServer, emulatorServices } = require('../server.cjs');
const { createDeleteAccountHandler, deletionPath } = require('../functions/delete-account.cjs');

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

test('demo enrollment needs a verified identity and preserves a disabled membership', async () => {
  const member = await auth.createUser({email:email('enroll'), password});
  assert.equal((await request('/api/preview/enroll', await signIn(member.email), 'POST')).status, 401);
  await auth.updateUser(member.uid, {emailVerified:true});
  const token = await signIn(member.email);
  assert.equal((await request('/api/preview/enroll', token, 'POST')).status, 204);
  const document = db.collection('betaMembers').doc(member.uid);
  await document.update({enabled:false});
  assert.equal((await request('/api/preview/enroll', token, 'POST')).status, 403);
  assert.equal((await document.get()).data().enabled, false);
});

test('preview deletion removes only the signed-in account and its nested records', async () => {
  const deleting = await auth.createUser({email:email('delete'), password, emailVerified:true});
  const retained = await auth.createUser({email:email('retained'), password, emailVerified:true});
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
  const path = deletionPath;
  assert.equal((await request(path)).status, 405);
  assert.equal((await request(path, undefined, 'POST')).status, 401);
  assert.equal((await first.get()).exists, true);
  const token = await signIn(deleting.email);
  await auth.setCustomUserClaims(retained.uid, {founder:true});
  assert.equal((await request(path, await signIn(retained.email), 'POST')).status, 403);
  const result = await request(path, token, 'POST');
  assert.equal(result.status, 204);
  assert.equal(result.headers.get('cache-control'), 'no-store');
  for (const ref of [first, membership, preferences, feedback, activity]) assert.equal((await ref.get()).exists, false);
  assert.equal((await second.get()).exists, true);
  assert.equal((await otherFeedback.get()).exists, true);
  await assert.rejects(auth.getUser(deleting.uid), {code:'auth/user-not-found'});
  assert.equal((await request(path, token, 'POST')).status, 401);
  assert.equal((await auth.getUser(retained.uid)).uid, retained.uid);
});

test('deletion refuses stale sessions and resumes after a partial cleanup', async () => {
  const user = await auth.createUser({email:email('retry-delete'), password, emailVerified:true});
  const token = await signIn(user.email);
  const membership = db.doc(`betaMembers/${user.uid}`);
  const workspace = db.doc(`users/${user.uid}/tasks/sample`);
  const feedback = db.collection('betaFeedback').doc();
  await Promise.all([membership.set({enabled:true}), workspace.set({title:'Sample'}), feedback.set({uid:user.uid})]);

  let failOnce = true;
  let timeOffset = 600_000;
  const testDb = new Proxy(db, {
    get(target, key) {
      if (key === 'recursiveDelete') return async ref => {
        await target.recursiveDelete(ref);
        if (failOnce) {
          failOnce = false;
          throw new Error('Simulated interruption');
        }
      };
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    }
  });
  const retryServer = createServer(createDeleteAccountHandler(auth, testDb, {
    allowOrigin: () => false, now: () => Date.now() + timeOffset
  }));
  retryServer.listen(0, '127.0.0.1');
  try {
    await once(retryServer, 'listening');
    const path = `http://127.0.0.1:${retryServer.address().port}${deletionPath}`;
    const post = (headers = {}, body) => fetch(path, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, ...headers }, body
    });
    assert.equal((await post()).status, 401);
    timeOffset = 0;
    assert.equal((await post({Origin:'https://other.example'})).status, 403);
    assert.equal((await post({}, '{}')).status, 400);
    assert.equal((await workspace.get()).exists, true);
    assert.equal((await post()).status, 503);
    assert.deepEqual((await membership.get()).data(), { enabled: false, deletionPending: true });
    assert.equal((await workspace.get()).exists, false);
    assert.equal((await feedback.get()).exists, true);
    assert.equal((await auth.getUser(user.uid)).uid, user.uid);
    assert.equal((await post()).status, 204);
    assert.equal((await membership.get()).exists, false);
    assert.equal((await feedback.get()).exists, false);
    await assert.rejects(auth.getUser(user.uid), {code:'auth/user-not-found'});
  } finally {
    retryServer.close();
  }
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
