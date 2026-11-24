import { signOut } from 'firebase/auth';
import { accountRequest, auth, startAuth } from './firebase-client.js';

const status = document.querySelector('#founder-status');
const signIn = document.querySelector('#founder-sign-in');
const leave = document.querySelector('#founder-sign-out');

try {
  const user = await startAuth();
  signIn.hidden = Boolean(user?.emailVerified);
  leave.hidden = !user;
  if (!user?.emailVerified) {
    status.textContent = 'Sign in with a verified founder account.';
  } else {
    const response = await accountRequest(user, '/api/admin/overview' + location.search);
    if (response.ok) {
      // The endpoint renders repository-owned synthetic charts with no user-provided HTML.
      document.querySelector('#founder-overview').innerHTML = await response.text();
      status.hidden = true;
    } else {
      status.textContent = response.status === 403
        ? 'This account does not have founder access.'
        : 'Could not verify founder access.';
    }
  }
} catch {
  status.textContent = 'Could not open the founder overview.';
}

leave.addEventListener('click', async () => {
  leave.disabled = true;
  try {
    await signOut(auth);
    location.replace('/admin');
  } catch {
    status.hidden = false;
    status.textContent = 'Could not sign out. Try again.';
    leave.disabled = false;
  }
});
