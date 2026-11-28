import { EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup } from 'firebase/auth';
import { doc, getDocFromServer, runTransaction, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase-client.js';

export function setupAccountDeletionRequest(user, requiresPassword, isWorkspaceLocked) {
  const dialog = document.querySelector('#account-delete-dialog');
  const form = document.querySelector('#account-delete-form');
  const cancel = document.querySelector('#account-delete-cancel');
  const status = document.querySelector('#account-delete-status');
  const submit = form.querySelector('[type="submit"]');
  const password = form.elements.password;
  const requestRef = doc(db, 'accountDeletionRequests', user.uid);
  const buttons = ['settings-delete-account', 'workspace-delete-account'].map(id => document.getElementById(id));
  let requested = false;

  function markRequested() {
    requested = true;
    for (const button of buttons) {
      button.disabled = true;
      button.textContent = 'Deletion requested';
    }
    document.querySelector('#settings-deletion-request-status').textContent =
      'We’ll email you when your account and data have been deleted.';
  }

  const start = () => {
    if (requested || isWorkspaceLocked() || dialog.open) return;
    form.reset();
    password.required = requiresPassword;
    document.querySelector('#account-delete-password-row').hidden = !requiresPassword;
    document.querySelector('#account-delete-google').hidden = requiresPassword;
    status.textContent = '';
    dialog.showModal();
  };

  for (const button of buttons) button.addEventListener('click', start);
  void getDocFromServer(requestRef).then(snapshot => {
    if (snapshot.exists() && auth.currentUser?.uid === user.uid) markRequested();
  }).catch(() => { /* The next submission checks for an existing request again. */ });
  cancel.addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', event => {
    if (submit.disabled) event.preventDefault();
  });
  dialog.addEventListener('close', () => form.reset());

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || isWorkspaceLocked() || auth.currentUser?.uid !== user.uid) return;
    const enteredPassword = password.value;
    password.value = '';
    cancel.disabled = submit.disabled = password.disabled = true;
    status.textContent = 'Confirming your sign-in…';
    try {
      if (requiresPassword) {
        await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, enteredPassword));
      } else {
        await reauthenticateWithPopup(user, new GoogleAuthProvider());
      }
      if (isWorkspaceLocked() || auth.currentUser?.uid !== user.uid) return;
      const { claims } = await user.getIdTokenResult(true);
      if (isWorkspaceLocked() || auth.currentUser?.uid !== user.uid) return;
      status.textContent = 'Sending your request…';
      await runTransaction(db, async transaction => {
        const existing = await transaction.get(requestRef);
        if (!existing.exists()) {
          transaction.set(requestRef, { email: claims.email, requestedAt: serverTimestamp() });
        }
      });

      markRequested();
      dialog.close();
    } catch (error) {
      if (requiresPassword && ['auth/invalid-credential', 'auth/wrong-password'].includes(error?.code)) {
        status.textContent = 'That password didn’t match. Try again.';
      } else if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(error?.code)) {
        status.textContent = 'Google confirmation was cancelled. Try again when you’re ready.';
      } else if (error?.code === 'auth/user-mismatch') {
        status.textContent = 'Choose the Google account you use for Dayframe.';
      } else if (error?.code === 'auth/popup-blocked') {
        status.textContent = 'Allow pop-ups for Dayframe and try again.';
      } else {
        status.textContent = 'Could not send your deletion request. Try again.';
      }
    } finally {
      cancel.disabled = submit.disabled = password.disabled = false;
      if (dialog.open) (requiresPassword ? password : submit).focus();
    }
  });
}
