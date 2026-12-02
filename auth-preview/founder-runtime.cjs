'use strict';

const { createServer } = require('node:http');
const { applicationDefault, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const { createFounderService } = require('./founder-service.cjs');

const projectId = process.env.DAYFRAME_ADMIN_PROJECT;
if (!projectId || process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST) {
  throw new Error('Set DAYFRAME_ADMIN_PROJECT and use production Application Default Credentials.');
}
const app = initializeApp({ projectId, credential: applicationDefault() });
const handle = createFounderService(getAuth(app), getFirestore(app));

createServer(async (request, response) => {
  const headers = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' };
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (!path.startsWith('/api/admin/')) {
      response.writeHead(404, headers);
      return response.end('{}');
    }
    const result = await handle(request, path.slice('/api/admin/'.length));
    response.writeHead(200, headers);
    response.end(JSON.stringify(result));
  } catch (error) {
    response.writeHead(error.status ?? 503, headers);
    response.end(JSON.stringify({ error: 'Admin request failed' }));
  }
}).listen(Number(process.env.PORT ?? 8781), '0.0.0.0');
