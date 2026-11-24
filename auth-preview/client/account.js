import { createUserWithEmailAndPassword, reload, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth, startAuth } from './firebase-client.js';

const entry = document.querySelector('[data-account-mode]');
const form = document.querySelector('#account-form');
const status = document.querySelector('#account-status');
const verifyActions = document.querySelector('#verify-actions');
const creating = entry.dataset.accountMode === 'signup';
const founder = new URLSearchParams(location.search).get('next') === 'admin';

function showUser(user, message = '') {
  if (user?.emailVerified) {
    location.replace(founder ? '/admin' : '/planner.html');
    return;
  }
  form.hidden = Boolean(user);
  verifyActions.hidden = !user;
  status.textContent = message || (user ? 'Verify your email, then continue to Dayframe.' : '');
}

function busy(button, action, failure) {
  return async event => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    try { await action(); }
    catch { status.textContent = failure; }
    finally { button.disabled = false; }
  };
}

form.addEventListener('submit', busy(form.querySelector('[type=submit]'), async () => {
  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  const authenticate = creating ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
  const { user } = await authenticate(auth, email, password);
  form.elements.password.value = '';
  if (creating) {
    showUser(user);
    await sendEmailVerification(user);
    status.textContent = 'Verification link sent. Open it, then choose “I verified my email”.';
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
  status.textContent = 'If an account can receive a reset link, it will be sent.';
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
  status.textContent = 'Verification link sent.';
}, 'Could not send the verification link. Wait a moment and try again.'));

const leave = document.querySelector('#account-sign-out');
leave.addEventListener('click', busy(leave, async () => {
  await signOut(auth);
  showUser(null);
}, 'Could not sign out. Try again.'));

try { showUser(await startAuth()); }
catch { status.textContent = 'Could not open the local account service. Check that the preview server and emulators are running.'; }
