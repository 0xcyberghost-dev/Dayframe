'use strict';

const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { join, extname } = require('node:path');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const { createAuthProxy } = require('./preview-auth.cjs');
const { renderTrends } = require('./charts.cjs');

const projectId = 'demo-dayframe-dev';
const staticRoot = join(__dirname, 'dist');
const assets = new Set([
  '/', '/index.html', '/login.html', '/signup.html', '/planner.html', '/admin',
  '/landing.css', '/landing.js', '/styles.css', '/app.js', '/data-safety.js',
  '/compass-planner.js', '/dm-sans-latin-700-normal.woff2', '/dm-sans-OFL.txt', '/favicon.png',
  '/generated/account.js', '/generated/workspace.js', '/generated/founder.js', '/admin.css'
]);
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.woff2':'font/woff2', '.txt':'text/plain; charset=utf-8', '.png':'image/png' };

function send(response, status, body, type = 'text/plain; charset=utf-8', headers = {}) {
  response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
      "connect-src 'self' http://127.0.0.1:8084; img-src 'self' data:; " +
      "object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'", ...headers });
  response.end(body);
}

async function verifiedAccount(request, auth) {
  const token = request.headers.authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return null;
  try {
    const claims = await auth.verifyIdToken(token, true);
    if (claims.email_verified !== true) return null;
    const user = await auth.getUser(claims.uid);
    if (user.disabled || !user.emailVerified) return null;
    return { uid: user.uid, authTime: claims.auth_time, founder: claims.founder === true && user.customClaims?.founder === true };
  } catch {
    return null;
  }
}

function createPreviewServer(auth, db) {
  const authProxy = createAuthProxy(send);
  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://127.0.0.1');
      const path = url.pathname;
      if (await authProxy(request, response, url)) return;
      if (path === '/api/preview/enroll' && request.method === 'POST') {
        const user = await verifiedAccount(request, auth);
        if (!user) return send(response, 401, 'Verified sign-in required');
        const membership = db.collection('betaMembers').doc(user.uid);
        const enabled = await db.runTransaction(async transaction => {
          const snapshot = await transaction.get(membership);
          if (snapshot.exists) return snapshot.data().enabled === true;
          // Demo accounts can enroll only because this server is hardwired to the emulators.
          transaction.create(membership, {enabled: true});
          return true;
        });
        return send(response, enabled ? 204 : 403, '');
      }
      if (path === '/api/admin/overview' && request.method === 'GET') {
        const user = await verifiedAccount(request, auth);
        if (!user) return send(response, 401, 'Verified sign-in required');
        if (!user.founder) return send(response, 403, 'Founder access required');
        return send(response, 200, renderTrends(url.searchParams.get('days')), 'text/html; charset=utf-8');
      }
      if (path === '/api/preview/delete-account' && request.method === 'POST') {
        const user = await verifiedAccount(request, auth);
        const now = Math.floor(Date.now() / 1000);
        if (!user || !Number.isInteger(user.authTime) || user.authTime > now + 5 || now - user.authTime > 300) {
          return send(response, 401, 'Recent verified sign-in required');
        }
        const founder = await db.doc('founderAccess/owner').get();
        if (user.founder || founder.data()?.uid === user.uid) {
          return send(response, 403, 'Protected founder account');
        }
        // Close workspace access before removing data to prevent late writes from another tab.
        const member = db.collection('betaMembers').doc(user.uid);
        await member.set({ enabled: false }, { merge: true });
        await db.recursiveDelete(db.collection('users').doc(user.uid));
        const feedback = await db.collection('betaFeedback').where('uid', '==', user.uid).get();
        const writer = db.bulkWriter();
        const pending = feedback.docs.map(report => writer.delete(report.ref));
        await Promise.all([writer.close(), ...pending]);
        await auth.deleteUser(user.uid);
        await member.delete();
        return send(response, 204, '');
      }
      if (request.method !== 'GET' || !(assets.has(path) || /^\/generated\/chunk-[A-Z0-9]{8}\.js$/.test(path))) return send(response, 404, 'Not found');
      const file = path === '/' ? 'index.html' : path === '/admin' ? 'admin.html' : path.slice(1);
      const filePath = path === '/admin.css' ? join(__dirname, file) : join(staticRoot, file);
      const body = await readFile(filePath);
      send(response, 200, body, types[extname(file)]);
    } catch (error) {
      if (error.code === 'ENOENT') return send(response, 404, 'Not found');
      send(response, 503, 'The preview service is unavailable.');
    }
  });
}

function emulatorServices() {
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099' ||
      process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8084') {
    throw new Error('Start this application with npm run preview to connect both local emulators.');
  }
  const app = initializeApp({ projectId });
  return { auth: getAuth(app), db: getFirestore(app) };
}

if (require.main === module) {
  const { auth, db } = emulatorServices();
  createPreviewServer(auth, db).listen(8780, '127.0.0.1', () => {
    console.log('Dayframe account preview: http://127.0.0.1:8780');
  });
}

module.exports = { createPreviewServer, emulatorServices };
