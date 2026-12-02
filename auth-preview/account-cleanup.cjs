'use strict';

const { applicationDefault, deleteApp, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const { createInterface } = require('node:readline/promises');

const requestCollection = 'accountDeletionRequests';
const feedbackBatchSize = 200;

async function pendingRequest(db, uid) {
  const snapshot = await db.collection(requestCollection).doc(uid).get();
  if (!snapshot.exists) throw new Error('There is no pending deletion request for this account ID.');
  return snapshot;
}

async function deleteFeedback(db, uid) {
  const query = db.collection('betaFeedback').where('uid', '==', uid).limit(feedbackBatchSize);
  while (true) {
    const reports = await query.get();
    if (reports.empty) return;
    const batch = db.batch();
    for (const report of reports.docs) {
      batch.delete(report.ref);
      batch.delete(db.doc(`founderFeedbackTriage/${report.id}`));
    }
    await batch.commit();
    if (reports.size < feedbackBatchSize) return;
  }
}

async function completeDeletion(db, auth, uid, confirmedEmail) {
  const request = await pendingRequest(db, uid);
  if (request.data().email !== confirmedEmail) throw new Error('The account email did not match the deletion request.');
  const member = db.doc(`betaMembers/${uid}`);

  const user = await auth.getUser(uid).catch(error => {
    if (error.code !== 'auth/user-not-found') throw error;
    return null;
  });
  if (user?.customClaims?.founder === true) throw new Error('The founder account is protected.');
  if (user && (!user.emailVerified || user.email !== confirmedEmail)) {
    throw new Error('The verified email has changed. Review this request before continuing.');
  }

  await db.runTransaction(async transaction => {
    const [latest, owner] = await Promise.all([
      transaction.get(request.ref), transaction.get(db.doc('founderAccess/owner'))
    ]);
    if (!latest.exists || latest.data().email !== confirmedEmail) throw new Error('The deletion request changed.');
    if (owner.data()?.uid === uid) throw new Error('The founder account is protected.');
    transaction.set(member, { enabled: false, deletionPending: true }, { merge: true });
  });

  await db.recursiveDelete(db.doc(`users/${uid}`));
  await deleteFeedback(db, uid);
  // The membership stays locked until the Auth account is gone.
  if (user) {
    await auth.deleteUser(uid).catch(error => {
      if (error.code !== 'auth/user-not-found') throw error;
    });
  }
  const finish = db.batch();
  // A previously issued Firebase token must not be able to re-create deleted data.
  finish.set(member, { enabled: false, deleted: true });
  finish.delete(request.ref);
  await finish.commit();
}

async function main() {
  const [uid, mode, ...extra] = process.argv.slice(2);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid ?? '') ||
      (mode !== '--live' && mode !== '--emulator') || extra.length) {
    throw new Error('Usage: node account-cleanup.cjs ACCOUNT_ID --live (or --emulator)');
  }
  const { FIREBASE_AUTH_EMULATOR_HOST: authHost, FIRESTORE_EMULATOR_HOST: dbHost } = process.env;
  const emulated = mode === '--emulator';
  if (emulated ? authHost !== '127.0.0.1:9099' || dbHost !== '127.0.0.1:8084' : authHost || dbHost) {
    throw new Error('The selected mode does not match the Firebase environment.');
  }
  const projectId = emulated ? 'demo-dayframe-dev' : 'dayframe-dev';
  const app = initializeApp(emulated ? { projectId } : { projectId, credential: applicationDefault() });
  const db = getFirestore(app);
  try {
    const request = await pendingRequest(db, uid);
    const { email } = request.data();
    console.log(`Pending deletion for ${email} (${projectId})`);
    const prompt = createInterface({ input: process.stdin, output: process.stdout });
    let confirmedEmail;
    try {
      confirmedEmail = await prompt.question('Type the account email to permanently delete it: ');
    } finally {
      prompt.close();
    }
    if (confirmedEmail.trim() !== email) throw new Error('Confirmation did not match. Cleanup did not run.');
    await completeDeletion(db, getAuth(app), uid, email);
    console.log(`Deletion complete. Send the completion email to ${email}.`);
  } finally {
    await db.terminate();
    await deleteApp(app);
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { completeDeletion };
