'use strict';

const assert = require('node:assert/strict');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const { mkdtemp, writeFile, rm } = require('node:fs/promises');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { readCloudWebConfig } = require('../firebase-config.cjs');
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


const cloudWebConfig = {
  apiKey: 'test-web-key',
  authDomain: 'dayframe-dev.firebaseapp.com',
  projectId: 'dayframe-dev',
  appId: '1:1234:web:preview'
};

test('the local config check accepts web JSON and rejects private fields or another project', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'dayframe-config-'));
  const path = join(folder, 'firebase.web.local.json');
  try {
    assert.throws(() => readCloudWebConfig(path), /Copy firebase.web.example.json/);
    await writeFile(path, 'const firebaseConfig = {};');
    assert.throws(() => readCloudWebConfig(path), /Use JSON/);
    await writeFile(path, JSON.stringify({ ...cloudWebConfig, projectId: 'other-project' }));
    assert.throws(() => readCloudWebConfig(path), /dayframe-dev/);
    await writeFile(path, JSON.stringify({ ...cloudWebConfig, private_key: 'placeholder' }));
    assert.throws(() => readCloudWebConfig(path), /only Firebase web config fields/);
    await writeFile(path, JSON.stringify(cloudWebConfig));
    assert.deepEqual(readCloudWebConfig(path), cloudWebConfig);
  } finally {
    await rm(folder, {recursive:true, force:true});
  }
});

test('the two modes serve separate configs and cloud access requires an existing invite', async () => {
  const local = await request('/api/firebase-config');
  assert.deepEqual(await local.json(), {
    emulator: true,
    firebase: { projectId: 'demo-dayframe-dev', apiKey: 'demo-dayframe-key' }
  });

  const authStub = {
    async verifyIdToken() { return { uid: 'example-user', email_verified: true }; },
    async getUser() { return { uid: 'example-user', disabled: false, emailVerified: true }; }
  };
  let invited = false;
  const dbStub = {
    collection: () => ({ doc: () => ({
      get: async () => ({ exists: invited, data: () => ({ enabled: invited }) })
    }) })
  };
  const cloud = createPreviewServer(authStub, dbStub, cloudWebConfig);
  cloud.listen(0, '127.0.0.1');
  await once(cloud, 'listening');
  const root = `http://127.0.0.1:${cloud.address().port}`;
  try {
    const config = await fetch(root + '/api/firebase-config');
    assert.deepEqual(await config.json(), { emulator:false, firebase:cloudWebConfig });
    assert.match(config.headers.get('content-security-policy'), /https:\/\/firestore.googleapis.com/);
    assert.equal((await fetch(root + '/firebase.web.local.json')).status, 404);
    assert.equal((await fetch(root + '/identitytoolkit.googleapis.com/v1/accounts:signUp', {method:'POST'})).status, 404);
    const enroll = () => fetch(root + '/api/preview/enroll', {method:'POST', headers:{Authorization:'Bearer verified'}});
    assert.equal((await enroll()).status, 403);
    invited = true;
    assert.equal((await enroll()).status, 204);
  } finally { cloud.close(); }
});
