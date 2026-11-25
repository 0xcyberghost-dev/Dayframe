'use strict';

const assert = require('node:assert/strict');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const { randomUUID } = require('node:crypto');
const { createPreviewServer, emulatorServices } = require('../server.cjs');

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
