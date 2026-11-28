import { EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, signOut } from 'firebase/auth';
import { accountRequest, auth } from './firebase-client.js';

export const deletionNoticeKey = 'dayframe.account-deleted';

export function setupAccountDeletion(user, requiresPassword, isWorkspaceLocked) {
  const dialog = document.querySelector('#account-delete-dialog');
  const form = document.querySelector('#account-delete-form');
  const cancel = document.querySelector('#account-delete-cancel');
  const status = document.querySelector('#account-delete-status');
  const submit = form.querySelector('[type="submit"]');
  const password = form.elements.password;
  const start = () => {
    if (isWorkspaceLocked() || dialog.open) return;
    form.reset();
    password.required = requiresPassword;
    document.querySelector('#account-delete-password-row').hidden = !requiresPassword;
    document.querySelector('#account-delete-google').hidden = requiresPassword;
    status.textContent = '';
    dialog.showModal();
  };

  for (const id of ['settings-delete-account', 'workspace-delete-account']) {
    document.getElementById(id).addEventListener('click', start);
  }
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
      await user.getIdToken(true);
      status.textContent = 'Deleting your account…';
      const response = await accountRequest(user, '/api/account/delete', { method: 'POST' });
      if (response.status !== 204) {
        status.textContent = response.status === 403
          ? 'This account could not be deleted.'
          : 'Could not finish deleting your account. Try again.';
        return;
      }

      try { localStorage.removeItem(`dayframe.browserReminders.${user.uid}`); } catch {}
      try { sessionStorage.setItem(deletionNoticeKey, '1'); } catch {}
      try { await signOut(auth); } finally { location.replace('/login.html'); }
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
        status.textContent = 'Could not finish deleting your account. Try again.';
      }
    } finally {
      cancel.disabled = submit.disabled = password.disabled = false;
      if (dialog.open) (requiresPassword ? password : submit).focus();
    }
  });
}
