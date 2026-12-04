'use strict';

const { FieldValue } = require('firebase-admin/firestore');

const endpoints = new Set(['users/lookup', 'users/access', 'audit', 'security/alerts', 'security/review']);
const alertThreshold = 5;
const hourMs = 3600000;
const fail = status => Object.assign(new Error('Admin request failed'), { status });

async function body(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') throw fail(415);
  let bytes = 0;
  const chunks = [];
  for await (const part of request) {
    bytes += part.length;
    if (bytes > 2048) throw fail(413);
    chunks.push(part);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw fail(400);
    return value;
  } catch { throw fail(400); }
}

async function authorize(request, auth, db, preview) {
  const token = request.headers.authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) throw fail(401);
  let claims;
  try {
    claims = await auth.verifyIdToken(token, true);
  } catch (error) {
    if (['auth/argument-error', 'auth/invalid-id-token', 'auth/id-token-expired',
      'auth/id-token-revoked', 'auth/user-disabled', 'auth/user-not-found'].includes(error.code)) throw fail(401);
    throw error;
  }
  if (claims.email_verified !== true) throw fail(401);
  const owner = (await db.doc('founderAccess/owner').get()).data();
  if (claims.uid === owner?.uid && claims.email === owner.email && claims.firebase?.sign_in_provider === 'google.com') {
    if (!preview) {
      const session = (await db.doc(`founderAdminSessions/${claims.uid}`).get()).data();
      const lastActive = session?.lastActiveAt?.toMillis();
      const now = Date.now();
      if (session?.closed !== false || session.authTime !== claims.auth_time ||
          !Number.isFinite(lastActive) || lastActive > now || now - lastActive >= 15 * 60_000) throw fail(401);
    }
    return { uid: claims.uid, ownerUid: owner.uid };
  }
  if (preview && claims.founder === true) {
    const user = await auth.getUser(claims.uid);
    if (user.customClaims?.founder === true && user.emailVerified && !user.disabled) {
      return { uid: claims.uid, ownerUid: owner?.uid ?? claims.uid };
    }
  }
  throw fail(403);
}

async function accountMetadata(authUser, db, actor) {
  const { uid, email, disabled, providerData, metadata } = authUser;
  const [member, last] = await Promise.all([
    db.doc(`betaMembers/${uid}`).get(),
    db.collection(`users/${uid}/ownerMetricsDays`).orderBy('openedAt', 'desc').limit(1).get()
  ]);
  return { uid, email, disabled, suspended: member.data()?.adminSuspended === true, createdAt: metadata.creationTime,
    owner: uid === actor.ownerUid || uid === actor.uid || authUser.customClaims?.founder === true,
    providers: [...new Set(providerData.map(item => item.providerId))],
    lastOpen: last.docs[0]?.data().openedAt?.toDate().toISOString() ?? null };
}

function audit(db, actor, action, target) {
  const ref = db.collection('founderAudit').doc();
  return { ref, entry: { actor: actor.uid, action, target, time: FieldValue.serverTimestamp(), outcome: 'Pending' } };
}

async function lookup(input, auth, db, actor) {
  const { value } = input;
  if (typeof value !== 'string' || !value.length || value.length > 320) throw fail(400);
  const { ref, entry } = audit(db, actor, 'Account lookup', 'Pending match');
  await ref.create(entry);
  let result;
  try {
    const user = await (value.includes('@') ? auth.getUserByEmail(value) : auth.getUser(value));
    result = await accountMetadata(user, db, actor);
  } catch (error) {
    const missing = ['auth/user-not-found', 'auth/invalid-email', 'auth/invalid-uid'].includes(error.code);
    await ref.update({ outcome: missing ? 'No match' : 'Failed' });
    if (missing) throw fail(404);
    throw error;
  }
  await ref.update({ target: result.uid, outcome: 'Succeeded' });
  return result;
}

async function changeAccess(input, auth, db, actor) {
  const { uid, suspend, reason } = input;
  if (typeof uid !== 'string' || !uid.length || uid.length > 128 || uid.includes('/') ||
      typeof suspend !== 'boolean' || typeof reason !== 'string' || !reason.trim() || reason.length > 300) throw fail(400);
  const target = await auth.getUser(uid);
  if (uid === actor.uid || uid === actor.ownerUid || target.customClaims?.founder === true) throw fail(403);

  const access = db.doc(`betaMembers/${uid}`);
  const { ref, entry } = audit(db, actor, suspend ? 'Suspend account' : 'Restore account', uid);
  await db.runTransaction(async transaction => {
    const owner = (await transaction.get(db.doc('founderAccess/owner'))).data();
    if (owner?.uid === uid) throw fail(403);
    const existing = (await transaction.get(access)).data() ?? {};
    if (existing.deleted || existing.deletionPending || existing.adminTransition ||
        (suspend ? target.disabled || existing.adminSuspended || existing.enabled === false : existing.adminSuspended !== true)) throw fail(409);
    transaction.set(access, { adminTransition: ref.id, enabled: false,
      ...(suspend ? { adminSuspended: true } : {}) }, { merge: true });
    transaction.create(ref, { ...entry, reason: reason.trim() });
  });

  try {
    // Serialize account actions through Firestore. Keep data access blocked until Auth is in the intended state.
    await auth.updateUser(uid, { disabled: suspend });
    if (suspend) await auth.revokeRefreshTokens(uid);
    await db.runTransaction(async transaction => {
      const state = (await transaction.get(access)).data();
      if (state?.adminTransition !== ref.id) throw fail(409);
      transaction.update(access, { enabled: !suspend, adminSuspended: suspend, adminTransition: FieldValue.delete() });
      transaction.update(ref, { outcome: 'Succeeded' });
    });
  } catch (error) {
    await db.runTransaction(async transaction => {
      const state = (await transaction.get(access)).data();
      if (state?.adminTransition !== ref.id) return;
      transaction.update(access, { adminTransition: FieldValue.delete() });
      transaction.update(ref, { outcome: 'Failed · account remains blocked' });
    });
    throw error;
  }
  return accountMetadata(await auth.getUser(uid), db, actor);
}

function createFounderService(auth, db, { preview = false } = {}) {
  return async function handle(request, endpoint) {
    if (!endpoints.has(endpoint)) throw fail(404);
    if (request.method !== 'POST') throw fail(405);
    let actor;
    try {
      actor = await authorize(request, auth, db, preview);
    } catch (error) {
      if (error.status === 403) {
        const hour = Math.floor(Date.now() / hourMs);
        await db.doc(`founderSecurityHours/${hour}`).set({ start: new Date(hour * hourMs), count: FieldValue.increment(1) }, { merge: true })
          .catch(() => {});
      }
      throw error;
    }
    const input = await body(request);
    if (endpoint === 'users/lookup') return lookup(input, auth, db, actor);
    if (endpoint === 'users/access') return changeAccess(input, auth, db, actor);
    if (endpoint === 'security/alerts') {
      const result = await db.collection('founderSecurityHours').orderBy('start', 'desc')
        .endAt(new Date(Date.now() - 30 * 24 * hourMs)).get();
      return result.docs.flatMap(record => {
        const { start, count, reviewedCount } = record.data();
        if (count < alertThreshold) return [];
        const instant = start.toMillis();
        return [{ id: record.id, count, reviewed: reviewedCount === count,
          start: new Date(instant).toISOString(), end: new Date(instant + hourMs).toISOString() }];
      });
    }
    if (endpoint === 'security/review') {
      if (typeof input.id !== 'string' || !/^\d{4,9}$/.test(input.id) ||
          !Number.isSafeInteger(input.count) || input.count < alertThreshold) throw fail(400);
      const ref = db.doc(`founderSecurityHours/${input.id}`);
      await db.runTransaction(async transaction => {
        const existing = (await transaction.get(ref)).data();
        if (existing?.count !== input.count) throw fail(409);
        transaction.update(ref, { reviewedCount: input.count, reviewedAt: FieldValue.serverTimestamp() });
        const log = audit(db, actor, 'Review security alert', ref.id);
        transaction.create(log.ref, { ...log.entry, outcome: 'Succeeded' });
      });
      return { reviewed: true };
    }
    const rows = await db.collection('founderAudit').orderBy('time', 'desc').limit(50).get();
    return rows.docs.map(row => {
      const { actor, action, target, time, outcome } = row.data();
      return { actor, action, target, time: time?.toDate().toISOString(), outcome };
    });
  };
}

module.exports = { createFounderService, authorize };
