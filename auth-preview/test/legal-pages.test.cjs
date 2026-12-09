'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const read = path => readFileSync(join(root, path), 'utf8');

test('public legal pages are included in the hosting build', () => {
  const build = read('build.cjs');
  const hosting = JSON.parse(readFileSync(join(root, 'firebase.hosting.json'), 'utf8'));
  assert.match(build, /'privacy\.html'/);
  assert.match(build, /'terms\.html'/);
  assert.match(build, /'legal\.css'/);
  const rewrites = hosting.hosting.rewrites;
  assert.ok(rewrites.some(route => route.source === '/privacy' && route.destination === '/privacy.html'));
  assert.ok(rewrites.some(route => route.source === '/terms' && route.destination === '/terms.html'));
});

test('legal pages identify outstanding owner and launch confirmations', () => {
  const privacy = read('dist/privacy.html');
  const terms = read('dist/terms.html');
  for (const page of [privacy, terms]) {
    assert.match(page, /PENDING OWNER CONFIRMATION/);
    assert.match(page, /hello@dayframe\.me/);
    assert.match(page, /Pre-release/);
  }
  assert.match(privacy, /age-verification or parent\/guardian-consent workflow/);
  assert.match(terms, /does not yet offer age verification/);
  assert.match(terms, /Federal Republic of Nigeria/);
});

test('analytics script is gated by explicit consent', () => {
  const script = read('dist/landing-analytics.js');
  assert.match(script, /dayframe\.analyticsConsent\.v1/);
  assert.match(script, /consent !== 'granted'/);
  assert.match(script, /data-consent-accept/);
  assert.match(script, /data-consent-decline/);
  assert.match(script, /data-analytics-settings/);
  assert.match(script, /analytics_storage:'denied'/);\n  assert.match(script, /!\['\\/', '\\/index.html'\\]\.includes\(location.pathname\)/);
});

test('signup, login, landing and in-app settings link to legal pages', () => {
  assert.match(read('dist/index.html'), /href="\/privacy"/);
  assert.match(read('dist/index.html'), /href="\/terms"/);
  assert.match(read('dist/signup.html'), /By creating an account/);
  assert.match(read('dist/login.html'), /Privacy Policy/);
  assert.match(read('dist/planner.html'), /Read the Privacy Policy/);
  assert.match(read('dist/planner.html'), /Read the Terms of Service/);
});
