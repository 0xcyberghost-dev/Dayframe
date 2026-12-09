'use strict';

const { buildSync } = require('esbuild');
const { copyFileSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const projectId = 'dayframe-dev';
const hosting = process.argv.includes('--hosting');
const hostingOutput = join(__dirname, '.firebase-hosting');

function firebaseWebConfig() {
  const file = 'firebase.web.local.json';
  let config;
  try {
    config = JSON.parse(readFileSync(join(__dirname, file), 'utf8').replace(/^\uFEFF/, ''));
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(`Add the dayframe-dev web config to ${file} before building for Hosting.`);
    if (error instanceof SyntaxError) throw new Error(`Use JSON in ${file} with double-quoted field names and no trailing comma.`);
    throw error;
  }
  const webFields = ['apiKey', 'appId', 'projectId', 'authDomain', 'storageBucket', 'messagingSenderId', 'measurementId', 'databaseURL'];
  if (!config || typeof config !== 'object' || Array.isArray(config) ||
      Object.entries(config).some(([key, value]) => !webFields.includes(key) || typeof value !== 'string')) {
    throw new Error(`${file} must have Firebase web config fields only. Keep server credentials separate.`);
  }
  if (config.projectId !== projectId || config.authDomain !== `${projectId}.firebaseapp.com`) {
    throw new Error(`Use the web app config from ${projectId} with its default authDomain.`);
  }
  if (!config.apiKey?.trim() || !config.appId?.includes(':web:')) {
    throw new Error('Copy the web apiKey and appId values from Firebase Console.');
  }
  if (config.measurementId && !/^G-[A-Z0-9]+$/.test(config.measurementId)) {
    throw new Error(`Use the GA4 web stream Measurement ID (G-…) in ${file}.`);
  }
  return config;
}

function bundle(outdir, firebaseConfig) {
  const entryPoints = ['client/account.js', 'client/auth-action.js', 'client/workspace.js', 'client/founder.js'];
  buildSync({
    entryPoints,
    bundle: true,
    format: 'esm',
    splitting: true,
    external: ['/app.js', '/generated/workspace.js'],
    define: {
      __DAYFRAME_HOSTED_CONFIG__: JSON.stringify(firebaseConfig),
      __DAYFRAME_ADMIN_SERVICE__: JSON.stringify(Boolean(firebaseConfig && process.env.DAYFRAME_ADMIN_API_ENABLED === '1'))
    },
    outdir
  });
}

function buildForHosting() {
  const config = firebaseWebConfig();
  const files = [
    'index.html', 'login.html', 'signup.html', 'auth-action.html', 'auth-action.css', 'planner.html', 'landing.css', 'landing.js', 'privacy.html', 'terms.html', 'legal.css',
    'styles.css', 'workspace-boot.css', 'app.js', 'data-safety.js', 'compass-planner.js',
    'dayframe.webmanifest', 'dayframe-worker.js', 'dayframe-180.png', 'dayframe-192.png', 'dayframe-512.png',
    'dm-sans-latin-700-normal.woff2', 'dm-sans-OFL.txt', 'favicon.png'
  ];
  const staging = mkdtempSync(join(__dirname, '.firebase-hosting-'));
  try {
    for (const file of files) copyFileSync(join(__dirname, 'dist', file), join(staging, file));
    if (config.measurementId) {
      const index = join(staging, 'index.html');
      const tag = `  <script src="/landing-analytics.js" data-measurement-id="${config.measurementId}" defer></script>\n`;
      for (const page of ['index.html', 'privacy.html']) {
        const target = join(staging, page);
        writeFileSync(target, readFileSync(target, 'utf8').replace('</head>', tag + '</head>'));
      }
      copyFileSync(join(__dirname, 'dist', 'landing-analytics.js'), join(staging, 'landing-analytics.js'));
    }
    copyFileSync(join(__dirname, 'dist', 'admin.html'), join(staging, 'admin.html'));
    copyFileSync(join(__dirname, 'admin.css'), join(staging, 'admin.css'));
    bundle(join(staging, 'generated'), config);
    rmSync(hostingOutput, { recursive: true, force: true });
    renameSync(staging, hostingOutput);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

try {
  if (hosting) buildForHosting();
  else bundle('dist/generated', null);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
