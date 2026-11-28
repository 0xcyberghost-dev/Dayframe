import { GoogleAuthProvider, getRedirectResult, signInWithRedirect, createUserWithEmailAndPassword, reload, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth';
import { auth, startAuth, hosted, googleSignInAvailable } from './firebase-client.js';
import { deletionNoticeKey } from './account-deletion.js';
import passwordPolicy from './password-policy.cjs';

const entry = document.querySelector('[data-account-mode]');
const form = document.querySelector('#account-form');
const status = document.querySelector('#account-status');
const verifyActions = document.querySelector('#verify-actions');
const heading = document.querySelector('#account-title');
const originalHeading = heading.textContent;
const accountSwitch = document.querySelector('#account-switch');
const googleSection = document.querySelector('#google-sign-in');
const googleButton = document.querySelector('#continue-with-google');
const googleLabel = googleButton.querySelector('span');
const googleRedirectKey = 'dayframe.google-redirect';
let waitingForAccount = false;
const passwordField = form.elements.password;
const confirmField = form.elements.confirmPassword;
const confirmError = document.querySelector('#confirm-error');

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
  const label = field.labels[0].textContent.toLowerCase();
  toggle.addEventListener('click', () => {
    const show = field.type === 'password';
    field.type = show ? 'text' : 'password';
    toggle.textContent = show ? 'Hide' : 'Show';
    toggle.setAttribute('aria-label', `${show ? 'Hide' : 'Show'} ${label}`);
  });
}
const creating = entry.dataset.accountMode === 'signup';
const founder = new URLSearchParams(location.search).get('next') === 'admin';

function showUser(user, message = '') {
  if (user?.emailVerified) {
    location.replace(founder ? '/admin' : '/planner.html');
    return;
  }
  const nextHeading = user ? 'Verify your email' : originalHeading;
  const changed = heading.textContent !== nextHeading;
  heading.textContent = nextHeading;
  form.hidden = Boolean(user);
  googleSection.hidden = Boolean(user) || !googleSignInAvailable;
  verifyActions.hidden = !user;
  accountSwitch.hidden = Boolean(user);
  document.querySelector('#verification-address').textContent = user?.email ?? '';
  status.textContent = message;
  if (hosted) verifyActions.querySelector('.verify-help').textContent = 'Open the verification link in your inbox, then come back here.';
  if (changed) heading.focus();
}

function busy(button, action, failure) {
  return async event => {
    event.preventDefault();
    if (button.disabled || waitingForAccount) return;
    waitingForAccount = true;
    button.disabled = true;
    try { await action(); }
    catch (error) {
      status.textContent = error.code === 'auth/too-many-requests'
        ? 'Too many attempts. Wait a minute and try again.'
        : failure;
    }
    finally { waitingForAccount = false; button.disabled = false; }
  };
}

form.addEventListener('submit', busy(form.querySelector('[type=submit]'), async () => {
  const email = form.elements.email.value.trim();
  const password = passwordField.value;
  if (creating && !passwordPolicy.validNewPassword(password)) {
    status.textContent = 'Choose a password that meets all four requirements.';
    passwordField.focus();
    return;
  }
  if (creating && showMismatch()) {
    status.textContent = '';
    confirmField.focus();
    return;
  }
  const authenticate = creating ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
  const { user } = await authenticate(auth, email, password);
  passwordField.value = '';
  if (creating) {
    confirmField.value = '';
    const displayName = form.elements.displayName.value.trim();
    let nameSaved = true;
    if (displayName) {
      try { await updateProfile(user, { displayName }); }
      catch { nameSaved = false; }
    }
    showUser(user);
    await sendEmailVerification(user);
    const sent = hosted ? 'Verification link sent to your email.' : 'Verification link generated in the terminal.';
    status.textContent = nameSaved ? sent : sent + ' Your display name could not be saved.';
  } else {
    showUser(user);
  }
}, creating ? 'Could not finish account setup. If the account was created, use Resend verification or try signing in.' :
  'Could not sign in. Check your email and password and try again.'));

const reset = document.querySelector('#reset-password');
reset?.addEventListener('click', busy(reset, async () => {
  const email = form.elements.email;
  if (!email.value || !email.reportValidity()) {
    email.focus();
    status.textContent = 'Enter your email address to request a reset link.';
    return;
  }
  try { await sendPasswordResetEmail(auth, email.value.trim()); }
  catch (error) { if (error.code !== 'auth/user-not-found') throw error; }
  status.textContent = hosted ? 'If an account can receive a reset link, it will be sent.' :
    'If a matching demo account exists, a reset link appears in the terminal.';
}, 'Could not request a reset link. Try again later.'));

const verify = document.querySelector('#check-verification');
verify.addEventListener('click', busy(verify, async () => {
  const user = auth.currentUser;
  if (!user) return showUser(null);
  await reload(user);
  if (user.emailVerified) await user.getIdToken(true);
  showUser(user, 'Your email is still awaiting verification. Open the link and try again.');
}, 'Could not check email verification. Try again.'));

const resend = document.querySelector('#resend-verification');
resend.addEventListener('click', busy(resend, async () => {
  await sendEmailVerification(auth.currentUser);
  status.textContent = hosted ? 'A new verification link was sent to your email.' : 'A new verification link is in the terminal.';
}, 'Could not send the verification link. Wait a moment and try again.'));

const leave = document.querySelector('#account-sign-out');
leave.addEventListener('click', busy(leave, async () => {
  await signOut(auth);
  form.reset();
  showUser(null);
}, 'Could not sign out. Try again.'));

function googleError(error) {
  switch (error.code) {
    case 'auth/account-exists-with-different-credential':
      return 'This email already has a Dayframe account. Use your existing email and password below.';
    case 'auth/unauthorized-domain':
      return 'Google sign-in is unavailable on this address. You can still use email and password.';
    case 'auth/operation-not-allowed':
      return 'Google sign-in is unavailable right now. You can still use email and password.';
    default:
      return 'Could not complete Google sign-in. Try again or use email and password.';
  }
}

googleButton.addEventListener('click', busy(googleButton, async () => {
  if (!googleSignInAvailable) return;
  googleLabel.textContent = 'Opening Google…';
  status.textContent = '';
  try {
    sessionStorage.setItem(googleRedirectKey, '1');
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithRedirect(auth, provider);
  } catch (error) {
    sessionStorage.removeItem(googleRedirectKey);
    status.textContent = googleError(error);
  } finally {
    googleLabel.textContent = 'Continue with Google';
  }
}, 'Could not open Google sign-in. Try again or use email and password.'));

try {
  const user = await startAuth();
  if (googleSignInAvailable && sessionStorage.getItem(googleRedirectKey) === '1') {
    sessionStorage.removeItem(googleRedirectKey);
    try {
      const result = await getRedirectResult(auth);
      showUser(result?.user ?? auth.currentUser, result || auth.currentUser ? '' : 'Google sign-in was interrupted. Try again.');
    } catch (error) {
      showUser(auth.currentUser, googleError(error));
    }
  } else {
    const expired = !user && !creating && !founder && new URLSearchParams(location.search).get('session') === 'idle';
    let deleted = false;
    if (!user && !creating && !founder) {
      try {
        deleted = sessionStorage.getItem(deletionNoticeKey) === '1';
        sessionStorage.removeItem(deletionNoticeKey);
      } catch {}
    }
    showUser(user, deleted ? 'Your Dayframe account was deleted.'
      : expired ? 'You were signed out after 30 minutes of inactivity.' : '');
  }
} catch {
  status.textContent = 'Could not connect to Dayframe. Reload the page and try again.';
}
