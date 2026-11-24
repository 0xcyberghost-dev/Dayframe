'use strict';

const { createHash } = require('node:crypto');
const { validNewPassword } = require('./client/password-policy.cjs');

const authPrefix = '/identitytoolkit.googleapis.com/v1/';
const authRoutes = new Set([
  'accounts:signUp', 'accounts:signInWithPassword', 'accounts:lookup',
  'accounts:sendOobCode', 'accounts:update', 'accounts:resetPassword'
].map(path => authPrefix + path));
authRoutes.add('/securetoken.googleapis.com/v1/token');

const throttled = new Map([
  ['accounts:signInWithPassword', 8], ['accounts:signUp', 5],
  ['accounts:sendOobCode', 5], ['accounts:resetPassword', 5]
].map(([path, limit]) => [authPrefix + path, limit]));

const minute = 60_000;
const maxBodyBytes = 12_000;

async function readBody(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBodyBytes) {
      request.resume();
      return null;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function createAuthProxy(send) {
  const buckets = new Map();

  function spend(key, max, now) {
    const previous = buckets.get(key);
    const bucket = previous?.until > now ? previous : { count: 0, until: now + minute };
    if (bucket.count >= max) return bucket.until;
    bucket.count++;
    buckets.set(key, bucket);
    return 0;
  }

  function error(response, status, message, extra = {}) {
    send(response, status, JSON.stringify({ error: { code: status, message } }),
      'application/json; charset=utf-8', extra);
  }

  return async function proxy(request, response, url) {
    if (!authRoutes.has(url.pathname)) return false;
    if (request.method !== 'POST') {
      error(response, 405, 'METHOD_NOT_ALLOWED');
      return true;
    }
    const origin = request.headers.origin;
    const port = request.socket.localPort;
    if (origin && origin !== `http://127.0.0.1:${port}` && origin !== `http://localhost:${port}`) {
      error(response, 403, 'ORIGIN_NOT_ALLOWED');
      return true;
    }
    const body = await readBody(request);
    if (body === null) {
      error(response, 413, 'REQUEST_TOO_LARGE');
      return true;
    }
    const refresh = url.pathname === '/securetoken.googleapis.com/v1/token';
    let data;
    if (!refresh) {
      try { data = JSON.parse(body); }
      catch { data = null; }
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        error(response, 400, 'INVALID_REQUEST');
        return true;
      }

      const limit = throttled.get(url.pathname);
      if (limit) {
        const now = Date.now();
        for (const [key, bucket] of buckets) if (bucket.until <= now) buckets.delete(key);
        const source = request.socket.remoteAddress;
        const key = `${url.pathname}:${source}`;
        const identifier = typeof data.email === 'string' && data.email.trim()
          ? createHash('sha256').update(data.email.trim().toLowerCase()).digest('hex') : '';
        const retry = spend(key, identifier ? 30 : limit, now) || (identifier ? spend(`${key}:${identifier}`, limit, now) : 0);
        if (retry) {
          error(response, 429, 'TOO_MANY_ATTEMPTS_TRY_LATER', {
            'Retry-After': String(Math.max(1, Math.ceil((retry - now) / 1000)))
          });
          return true;
        }
      }
      const changing = url.pathname.endsWith('accounts:update') && Object.hasOwn(data, 'password');
      const resetting = url.pathname.endsWith('accounts:resetPassword') && Object.hasOwn(data, 'newPassword');
      if ((url.pathname.endsWith('accounts:signUp') || changing || resetting) &&
          !validNewPassword(resetting ? data.newPassword : data.password)) {
        error(response, 400, 'WEAK_PASSWORD');
        return true;
      }
    }
    const upstream = await fetch('http://127.0.0.1:9099' + url.pathname + url.search, {
      method: 'POST',
      headers: { 'Content-Type': refresh ? 'application/x-www-form-urlencoded' : 'application/json' },
      body,
      signal: AbortSignal.timeout(8000)
    });
    send(response, upstream.status, await upstream.text(), 'application/json; charset=utf-8');
    return true;
  };
}

module.exports = { createAuthProxy };
