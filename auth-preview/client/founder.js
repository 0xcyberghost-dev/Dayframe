import { getRedirectResult, GoogleAuthProvider, signInWithRedirect, signOut } from 'firebase/auth';
import { doc, getDocFromServer } from 'firebase/firestore';
import { accountRequest, createFounderClient, googleSignInAvailable, hosted, startAuth } from './firebase-client.js';
import { pages, renderPage } from './founder-pages.js';

const $ = id => document.getElementById(id);
const { auth, db } = createFounderClient();
const google = $('founder-google-sign-in');
const leave = $('founder-sign-out');
let redirectRead = false;

function gate(state, detail) {
  const checking = state === 'checking';
  const signedOut = state === 'signed-out';
  const denied = state === 'denied';
  $('access').hidden = false;
  $('admin-workspace').hidden = true;
  $('access-boot').hidden = !checking;
  $('access-lock').hidden = !signedOut && !denied;
  $('access-title').hidden = checking;
  $('access-title').textContent = signedOut ? 'Sign in required' : denied ? 'Access denied' : 'Couldn’t check access';
  $('access-status').textContent = detail ?? (checking ? 'Checking access…'
    : signedOut ? 'Sign in with your authorized Dayframe account.'
    : denied ? 'You don’t have permission to access Dayframe Admin.'
    : 'Try again to check your admin session.');
  google.hidden = !signedOut || !googleSignInAvailable;
  $('founder-preview-sign-in').hidden = !signedOut || hosted;
  $('access-home').hidden = !denied;
  $('access-retry').hidden = state !== 'failed';
  leave.hidden = !auth.currentUser || checking;
}

async function checkAccess() {
  gate('checking');
  let user;
  try {
    user = await startAuth(auth);
    if (googleSignInAvailable && !redirectRead) {
      redirectRead = true;
      try {
        const result = await getRedirectResult(auth);
        user = result?.user ?? auth.currentUser;
      } catch {
        gate('signed-out', 'Couldn’t complete Google sign-in. Try again.');
        return;
      }
    }
    if (!user) return gate('signed-out');
    if (!user.emailVerified) return gate('denied');
    if (hosted) {
      await getDocFromServer(doc(db, 'founderAccessChecks', 'current'));
    } else {
      const response = await accountRequest(user, '/api/admin/access');
      if ([401, 403].includes(response.status)) return gate('denied');
      if (!response.ok) return gate('failed');
    }
  } catch (error) {
    return gate(error.code === 'permission-denied' ? 'denied' : 'failed');
  }

  const path = location.pathname.replace(/\/$/, '');
  const page = pages.find(item => item.path === path) ?? pages[0];
  const navigation = $('admin-navigation');
  for (const item of pages) {
    const link = document.createElement('a');
    link.textContent = item.label;
    link.href = item.path;
    if (item === page) link.setAttribute('aria-current', 'page');
    navigation.append(link);
  }
  $('page-title').textContent = page.label;
  document.title = `${page.label} · Dayframe Admin`;
  $('access').hidden = true;
  $('admin-workspace').hidden = false;
  leave.hidden = false;
  const status = $('page-status');
  try {
    status.textContent = 'Loading…';
    await renderPage(page, $('page-content'), db, user);
    status.textContent = '';
  } catch {
    status.textContent = 'Couldn’t load this page. Refresh to try again.';
  }
}

$('access-retry').addEventListener('click', checkAccess);
leave.addEventListener('click', async () => {
  leave.disabled = true;
  try {
    await signOut(auth);
    location.reload();
  } catch {
    const status = $('access').hidden ? $('page-status') : $('access-status');
    status.textContent = 'Couldn’t sign out. Try again.';
    leave.disabled = false;
  }
});

google.addEventListener('click', async () => {
  google.disabled = true;
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithRedirect(auth, provider);
  } catch {
    gate('signed-out', 'Couldn’t open Google sign-in. Try again.');
    google.disabled = false;
  }
});

await checkAccess();
