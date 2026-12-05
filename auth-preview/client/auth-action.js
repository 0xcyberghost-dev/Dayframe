import { ActionCodeOperation, applyActionCode, checkActionCode, confirmPasswordReset, reload, verifyPasswordResetCode } from 'firebase/auth';
import { auth, signOutPlanner, startAuth } from './firebase-client.js';
import passwordPolicy from './password-policy.cjs';

const params = new URLSearchParams(location.search);
const mode = params.get('mode');
const code = params.get('oobCode');
const isVerification = mode === 'verifyEmail';
const isReset = mode === 'resetPassword';
const heading = document.querySelector('#action-title');
const help = document.querySelector('#action-help');
const verifyButton = document.querySelector('#confirm-verification');
const verificationNote = document.querySelector('#verification-note');
const resetForm = document.querySelector('#reset-action-form');
const saveButton = resetForm.querySelector('[type=submit]');
const feedback = document.querySelector('#action-status');
const retryButton = document.querySelector('#retry-link-check');
const nextLink = document.querySelector('#action-next');
let actionEmail;

function showFeedback(message, error = false) {
  feedback.toggleAttribute('data-auth-error', error);
  feedback.textContent = message;
}

function showResult(title, message, nextLabel) {
  verifyButton.hidden = verificationNote.hidden = resetForm.hidden = retryButton.hidden = true;
  showFeedback('');
  heading.textContent = title;
  help.textContent = message;
  nextLink.textContent = nextLabel;
  nextLink.hidden = false;
  heading.focus();
}

function showInvalidLink() {
  showResult('This link can’t be used',
    isVerification ? 'This verification link may have expired or already been used. Sign in to request a new link if you still need one.'
      : isReset ? 'This reset link may have expired or already been used. Choose Forgot password on the sign-in page to request a new link.'
        : 'Open the link from your Dayframe email, or go to sign in.',
    'Go to sign in');
}

function showRequestError(error, duringCheck = false) {
  if (error.code === 'auth/invalid-action-code' || error.code === 'auth/expired-action-code' ||
      error.code === 'auth/user-disabled' || error.code === 'auth/user-not-found') {
    showInvalidLink();
    return;
  }
  if (duringCheck) {
    heading.textContent = 'Couldn’t check this link';
    retryButton.hidden = false;
  }
  showFeedback(error.code === 'auth/too-many-requests'
    ? 'Too many attempts. Please wait and try again later.'
    : error.code === 'auth/weak-password' || error.code === 'auth/password-does-not-meet-requirements'
      ? 'Choose a password that meets all the requirements above.'
      : 'Dayframe couldn’t complete this request. Please try again.', true);
}

async function checkLink() {
  retryButton.hidden = true;
  showFeedback('');
  heading.textContent = 'Checking your link…';
  if (!code || (!isVerification && !isReset)) {
    showInvalidLink();
    return;
  }
  try {
    if (isVerification) {
      const action = await checkActionCode(auth, code);
      if (action.operation !== ActionCodeOperation.VERIFY_EMAIL) {
        showInvalidLink();
        return;
      }
      actionEmail = action.data.email;
      heading.textContent = 'Verify your email';
      help.textContent = 'Confirm your email address to finish setting up your Dayframe account.';
      verifyButton.hidden = verificationNote.hidden = false;
    } else {
      actionEmail = await verifyPasswordResetCode(auth, code);
      heading.textContent = 'Reset your password';
      help.textContent = 'Choose a new password for your Dayframe account.';
      resetForm.hidden = false;
    }
    heading.focus();
  } catch (error) {
    showRequestError(error, true);
  }
}

async function refreshMatchingSession() {
  try {
    const user = await startAuth();
    if (actionEmail && user?.email?.toLowerCase() === actionEmail.toLowerCase()) {
      if (isVerification) await reload(user);
      else await signOutPlanner();
    }
  } catch { /* The action has already succeeded. The next sign-in can refresh the session. */ }
}

verifyButton.addEventListener('click', async () => {
  verifyButton.disabled = true;
  showFeedback('Verifying your email…');
  try {
    await applyActionCode(auth, code);
    history.replaceState(history.state, '', location.pathname);
    await refreshMatchingSession();
    showResult('Email verified', 'Your email is confirmed. You can now open Dayframe.', 'Continue to Dayframe');
  } catch (error) {
    showRequestError(error);
  } finally {
    verifyButton.disabled = false;
  }
});

for (const toggle of resetForm.querySelectorAll('.password-toggle')) {
  const input = document.getElementById(toggle.getAttribute('aria-controls'));
  const fieldLabel = toggle.getAttribute('aria-label').slice('Show '.length);
  toggle.addEventListener('click', () => {
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    toggle.setAttribute('aria-label', `${visible ? 'Hide' : 'Show'} ${fieldLabel}`);
    toggle.querySelector('[data-eye-slash]').toggleAttribute('hidden', !visible);
  });
}

resetForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (saveButton.disabled) return;
  const { password, confirmPassword } = resetForm.elements;
  if (!passwordPolicy.validNewPassword(password.value)) {
    showFeedback('Choose a password that meets all the requirements above.', true);
    password.focus();
    return;
  }
  if (password.value !== confirmPassword.value) {
    showFeedback('The passwords must match.', true);
    confirmPassword.focus();
    return;
  }
  saveButton.disabled = true;
  showFeedback('Saving your new password…');
  try {
    await confirmPasswordReset(auth, code, password.value);
    resetForm.reset();
    history.replaceState(history.state, '', location.pathname);
    await refreshMatchingSession();
    showResult('Password updated', 'Sign in to Dayframe with your new password.', 'Sign in');
  } catch (error) {
    showRequestError(error);
  } finally {
    saveButton.disabled = false;
  }
});

retryButton.addEventListener('click', checkLink);
void checkLink();
