import { createUserWithEmailAndPassword, reload, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth';
import { auth as plannerAuth, createFounderClient, hosted, recordPlannerSession, setPlannerPersistence, signOutPlanner, startAuth } from './firebase-client.js';
import passwordPolicy from './password-policy.cjs';
import './install-dayframe.js';
import { createWorkspaceHandoff } from './workspace-handoff.js';

const entry = document.querySelector('[data-account-mode]');
const form = document.querySelector('#account-form');
const status = document.querySelector('#account-status');
const verifyActions = document.querySelector('#verify-actions');
const verifyHelp = verifyActions.querySelector('.verify-help');
const verify = document.querySelector('#check-verification');
const verificationLinkStatus = document.querySelector('#verification-link-status');
const heading = document.querySelector('#account-title');
const originalHeading = heading.textContent;
const accountSwitch = document.querySelector('#account-switch');
const rateLimitMessage = 'Too many attempts. Please wait and try again later.';
let waitingForAccount = false;
const passwordField = form.elements.password;
const confirmField = form.elements.confirmPassword;
const confirmError = document.querySelector('#confirm-error');

const passwordChecklist = document.querySelector('#password-hint');
const passwordRules = [...document.querySelectorAll('[data-password-rule]')];
const passwordCompletion = document.querySelector('#password-completion');

function updatePasswordChecklist() {
  const value = passwordField.value;
  const checks = passwordPolicy.newPasswordChecks(value);
  for (const rule of passwordRules) {
    const met = checks[rule.dataset.passwordRule];
    rule.toggleAttribute('data-met', met);
    rule.querySelector('.password-rule-state').textContent = value ? (met ? ', met' : ', not met') : '';
  }
  const summary = passwordRules.every(rule => checks[rule.dataset.passwordRule])
    ? 'Password meets all requirements.' : '';
  if (passwordCompletion.textContent !== summary) passwordCompletion.textContent = summary;
}

if (passwordChecklist) {
  passwordField.addEventListener('focus', () => {
    passwordChecklist.hidden = false;
    updatePasswordChecklist();
  }, { once: true });
  passwordField.addEventListener('input', updatePasswordChecklist);
  passwordField.addEventListener('change', updatePasswordChecklist);
  window.addEventListener('pageshow', updatePasswordChecklist);
  updatePasswordChecklist();
}

function showMismatch() {
  if (!confirmField) return false;
  const mismatch = confirmField.value !== '' && confirmField.value !== passwordField.value;
  confirmField.setAttribute('aria-invalid', String(mismatch));
  confirmError.hidden = !mismatch;
  return mismatch;
}

for (const field of [passwordField, confirmField]) field?.addEventListener('input', showMismatch);
for (const toggle of document.querySelectorAll('[data-show-password]')) {
  const field = document.getElementById(toggle.dataset.showPassword);
  const label = toggle.getAttribute('aria-label').slice('Show '.length);
  toggle.addEventListener('click', () => {
    const show = field.type === 'password';
    field.type = show ? 'text' : 'password';
    toggle.setAttribute('aria-label', `${show ? 'Hide' : 'Show'} ${label}`);
    toggle.querySelector('[data-eye-slash]').toggleAttribute('hidden', !show);
  });
}
const creating = entry.dataset.accountMode === 'signup';
const params = new URLSearchParams(location.search);
const founderPreview = !hosted && params.get('next') === 'admin';
const auth = founderPreview ? createFounderClient().auth : plannerAuth;
const boot = document.querySelector('#workspace-startup');
const handoff = boot ? createWorkspaceHandoff(boot, entry) : null;
if (founderPreview) handoff?.restoreForm();
const rememberDevice = form.elements.rememberDevice;
rememberDevice.closest('label').hidden = founderPreview;

function showFeedback(element, message, isError = false) {
  element.toggleAttribute('data-auth-error', isError);
  element.textContent = message;
}

function showUser(user, message = '', isError = false) {
  if (user?.emailVerified) {
    if (handoff && !founderPreview) return handoff.open();
    location.replace(founderPreview ? '/admin' : '/planner.html');
    return;
  }
  handoff?.restoreForm();
  const nextHeading = user ? 'Verify your email' : originalHeading;
  const changed = heading.textContent !== nextHeading;
  heading.textContent = nextHeading;
  document.body.classList.toggle('email-verification', Boolean(user));
  form.hidden = Boolean(user);
  verifyActions.hidden = !user;
  accountSwitch.hidden = Boolean(user);
  if (user) {
    verify.after(status);
    if (!hosted) verifyHelp.textContent = 'Open the verification link in the preview terminal, then come back here to continue.';
  } else {
    accountSwitch.before(status);
    showFeedback(verificationLinkStatus, '');
  }
  showFeedback(status, message, isError);
  if (changed) heading.focus();
}

function busy(button, action, failure, feedback = status) {
  return async event => {
    event.preventDefault();
    if (button.disabled || waitingForAccount) return;
    waitingForAccount = true;
    button.disabled = true;
    showFeedback(feedback, '');
    try { await action(); }
    catch (error) {
      showFeedback(feedback, error.code === 'auth/too-many-requests' ? rateLimitMessage : failure, true);
    }
    finally { waitingForAccount = false; button.disabled = false; }
  };
}

form.addEventListener('submit', busy(form.querySelector('[type=submit]'), async () => {
  const email = form.elements.email.value.trim();
  const password = passwordField.value;
  if (creating && !passwordPolicy.validNewPassword(password)) {
    showFeedback(status, 'Choose a password that meets all four requirements.', true);
    passwordField.focus();
    return;
  }
  if (creating && showMismatch()) {
    confirmField.focus();
    return;
  }
  const authenticate = creating ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
  if (!founderPreview) handoff?.signingIn();
  let remember, user;
  try {
    remember = !founderPreview && await setPlannerPersistence(rememberDevice.checked);
    ({ user } = await authenticate(auth, email, password));
  } catch (error) {
    handoff?.restoreForm();
    if (handoff && !founderPreview) passwordField.focus();
    throw error;
  }
  if (!founderPreview) recordPlannerSession(user, remember);
  passwordField.value = '';
  if (creating) {
    confirmField.value = '';
    if (passwordCompletion) updatePasswordChecklist();
    const displayName = form.elements.displayName.value.trim();
    let nameSaved = true;
    if (displayName) {
      try { await updateProfile(user, { displayName }); }
      catch { nameSaved = false; }
    }
    showUser(user);
    if (!nameSaved) showFeedback(status, 'Your display name could not be saved.', true);
    try {
      await sendEmailVerification(user);
    } catch (error) {
      showFeedback(verificationLinkStatus, error.code === 'auth/too-many-requests'
        ? rateLimitMessage
        : 'Could not send the verification email. Choose Resend link to try again.', true);
      return;
    }
    if (!hosted) showFeedback(verificationLinkStatus, 'Verification link generated in the terminal.');
  } else {
    await showUser(user);
  }
}, creating ? 'We couldn’t create your account.' :
  'Check your email and password, then try again.'));

const resetDialog = document.querySelector('#password-reset-dialog');
const resetForm = document.querySelector('#password-reset-form');
const resetHeading = document.querySelector('#password-reset-title');
const resetEmail = resetForm.elements.email;
const sendReset = resetForm.querySelector('[type=submit]');
const resetConfirmation = document.querySelector('#password-reset-confirmation');
const resetAddress = document.querySelector('#password-reset-address');
const resetStatus = document.querySelector('#password-reset-status');
const resetBack = document.querySelector('#password-reset-back');

function editResetEmail(email) {
  resetEmail.value = email;
  resetHeading.textContent = 'Reset your password';
  resetForm.hidden = false;
  resetConfirmation.hidden = true;
  showFeedback(resetStatus, '');
  resetBack.textContent = 'Cancel';
}

const resetPassword = document.querySelector('#reset-password');
resetPassword?.addEventListener('click', () => {
  if (waitingForAccount || resetDialog.open) return;
  editResetEmail(form.elements.email.value.trim());
  resetDialog.showModal();
});

resetBack.addEventListener('click', () => {
  if (creating && !resetConfirmation.hidden) {
    location.assign('/login.html');
  } else {
    resetDialog.close();
  }
});

resetDialog.addEventListener('cancel', event => {
  if (waitingForAccount) event.preventDefault();
});

resetForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (waitingForAccount) return;
  const address = resetEmail.value.trim();
  waitingForAccount = true;
  resetEmail.disabled = sendReset.disabled = resetBack.disabled = true;
  sendReset.textContent = 'Sending…';
  showFeedback(resetStatus, 'Sending reset request…');
  try {
    try { await sendPasswordResetEmail(auth, address); }
    catch (error) { if (error.code !== 'auth/user-not-found') throw error; }
    showFeedback(resetStatus, '');
    resetAddress.textContent = address;
    resetHeading.textContent = 'Check your inbox';
    resetForm.hidden = true;
    resetConfirmation.hidden = false;
    resetBack.textContent = 'Back to sign in';
    resetHeading.focus();
  } catch (error) {
    showFeedback(resetStatus, error.code === 'auth/too-many-requests'
      ? rateLimitMessage
      : 'Could not request a reset link. Try again.', true);
  } finally {
    resetEmail.disabled = sendReset.disabled = resetBack.disabled = false;
    sendReset.textContent = 'Send reset link';
    waitingForAccount = false;
  }
});

verify.addEventListener('click', busy(verify, async () => {
  const user = auth.currentUser;
  if (!user) return showUser(null);
  await reload(user);
  if (user.emailVerified) await user.getIdToken(true);
  await showUser(user, 'Your email is still awaiting verification. Open the link and try again.');
}, 'Could not check email verification. Try again.'));

const resend = document.querySelector('#resend-verification');
resend.addEventListener('click', busy(resend, async () => {
  await sendEmailVerification(auth.currentUser);
  showFeedback(verificationLinkStatus, hosted ? 'A new verification link was sent.' : 'A new verification link is in the terminal.');
}, 'Could not send the verification link. Wait a moment and try again.', verificationLinkStatus));

const leave = document.querySelector('#account-sign-out');
leave.addEventListener('click', busy(leave, async () => {
  if (founderPreview) await signOut(auth);
  else await signOutPlanner();
  form.reset();
  if (passwordCompletion) updatePasswordChecklist();
  showUser(null);
}, 'Could not sign out. Try again.'));

try {
  const user = await startAuth(auth);
  const token = await user?.getIdTokenResult();
  const passwordUser = token?.signInProvider === 'password' ? user : null;
  const expired = !user && !creating && !founderPreview && params.get('session') === 'idle';
  const restricted = !user && !creating && !founderPreview && params.get('session') === 'restricted';
  await showUser(passwordUser, restricted ? 'Workspace access is disabled for this account.'
    : expired ? 'You were signed out after 30 minutes of inactivity.' : '', restricted);
} catch {
  handoff?.restoreForm();
  showFeedback(status, 'Could not connect to Dayframe. Reload the page and try again.', true);
}
