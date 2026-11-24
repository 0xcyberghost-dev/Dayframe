'use strict';

const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const cloudProjectId = 'dayframe-dev';
const filename = 'firebase.web.local.json';
const webFields = new Set([
  'apiKey', 'authDomain', 'projectId', 'appId', 'storageBucket',
  'messagingSenderId', 'measurementId', 'databaseURL'
]);

function readCloudWebConfig(path = join(__dirname, filename)) {
  let config;
  try { config = JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, '')); }
  catch (error) {
    if (error.code === 'ENOENT') throw new Error(`Copy firebase.web.example.json to ${filename} and fill in the web app config.`);
    if (error instanceof SyntaxError) throw new Error(`Use JSON in ${filename} with double-quoted field names and no trailing comma.`);
    throw new Error(`Could not read ${filename}.`);
  }
  if (!config || typeof config !== 'object' || Array.isArray(config) ||
      Object.entries(config).some(([key, value]) => !webFields.has(key) || typeof value !== 'string')) {
    throw new Error(`${filename} must contain only Firebase web config fields. Keep server credentials separate.`);
  }
  if (config.projectId !== cloudProjectId || config.authDomain !== `${cloudProjectId}.firebaseapp.com`) {
    throw new Error(`Use the Firebase web app registered in ${cloudProjectId} with its default authDomain.`);
  }
  if (!config.apiKey?.trim() || !config.appId?.includes(':web:')) {
    throw new Error('Copy the apiKey and web appId values from Firebase Console.');
  }
  return config;
}

if (require.main === module) {
  try {
    readCloudWebConfig();
    console.log('The dayframe-dev web config has the expected shape. This check did not contact Firebase.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { readCloudWebConfig };
