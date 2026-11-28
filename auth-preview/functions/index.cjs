'use strict';

const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const { onRequest } = require('firebase-functions/v2/https');
const { error } = require('firebase-functions/logger');
const { createDeleteAccountHandler } = require('./delete-account.cjs');

const app = initializeApp();
const origins = new Set([
  'https://dayframe-dev.web.app',
  'https://dayframe-dev.firebaseapp.com'
]);

exports.deleteDayframeAccount = onRequest({
  region: 'us-central1',
  invoker: 'public',
  cors: false,
  timeoutSeconds: 120,
  maxInstances: 3,
  serviceAccount: 'account-cleanup@dayframe-dev.iam.gserviceaccount.com'
}, createDeleteAccountHandler(getAuth(app), getFirestore(app), {
  allowOrigin: origin => origins.has(origin),
  logError: step => error('Account deletion needs a retry', { step })
}));
