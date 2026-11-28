'use strict';

const deletionPath = '/api/account/delete';
const recentSeconds = 300;
const feedbackBatchSize = 200;

function reply(response, status, message) {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...(status === 405 ? { Allow: 'POST' } : {})
  });
  response.end(message);
}

async function recentUser(request, auth, now) {
  const token = request.headers.authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return null;
  try {
    const claims = await auth.verifyIdToken(token, true);
    const seconds = Math.floor(now() / 1000);
    if (claims.email_verified !== true || !Number.isInteger(claims.auth_time) ||
        claims.auth_time > seconds + 5 || seconds - claims.auth_time > recentSeconds) return null;
    const user = await auth.getUser(claims.uid);
    return user.emailVerified && !user.disabled ? user : null;
  } catch {
    return null;
  }
}

async function deleteFeedback(db, uid) {
  const query = db.collection('betaFeedback').where('uid', '==', uid).limit(feedbackBatchSize);
  let reports;
  do {
    reports = await query.get();
    if (reports.empty) return;
    const batch = db.batch();
    for (const report of reports.docs) batch.delete(report.ref);
    await batch.commit();
  } while (reports.size === feedbackBatchSize);
}

function createDeleteAccountHandler(auth, db, { allowOrigin, now = Date.now, logError = () => {} }) {
  return async (request, response) => {
    if (request.method !== 'POST') return reply(response, 405, 'Method not allowed');
    if (request.headers.origin && !allowOrigin(request.headers.origin, request)) {
      return reply(response, 403, 'Origin not allowed');
    }
    if (Number(request.headers['content-length']) > 0 || request.headers['transfer-encoding'] || request.rawBody?.length) {
      return reply(response, 400, 'The request must be empty');
    }

    const user = await recentUser(request, auth, now);
    if (!user) return reply(response, 401, 'Recent verified sign-in required');
    if (user.customClaims?.founder === true) return reply(response, 403, 'Protected founder account');

    const membership = db.doc(`betaMembers/${user.uid}`);
    let step = 'close-workspace';
    try {
      const permitted = await db.runTransaction(async transaction => {
        const founder = await transaction.get(db.doc('founderAccess/owner'));
        if (founder.data()?.uid === user.uid) return false;
        // The workspace and feedback rules require enabled membership for every normal write.
        transaction.set(membership, { enabled: false, deletionPending: true }, { merge: true });
        return true;
      });
      if (!permitted) return reply(response, 403, 'Protected founder account');

      step = 'workspace';
      await db.recursiveDelete(db.doc(`users/${user.uid}`));
      step = 'feedback';
      await deleteFeedback(db, user.uid);
      step = 'membership';
      await membership.delete();
      // Keep the login available for retry until Firestore cleanup has completed.
      step = 'authentication';
      try {
        await auth.deleteUser(user.uid);
      } catch (error) {
        if (error.code !== 'auth/user-not-found') throw error;
      }
      return reply(response, 204, '');
    } catch {
      logError(step);
      return reply(response, 503, 'Could not finish deleting the account');
    }
  };
}

module.exports = { createDeleteAccountHandler, deletionPath };
