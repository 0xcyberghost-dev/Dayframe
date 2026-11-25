import { signOut } from 'firebase/auth';
import { doc, getDocFromServer } from 'firebase/firestore';
import { accountRequest, auth, db, hosted, startAuth } from './firebase-client.js';

const status = document.querySelector('#founder-status');
const signIn = document.querySelector('#founder-sign-in');
const leave = document.querySelector('#founder-sign-out');

const description = document.querySelector('#founder-description');
const overview = document.querySelector('#founder-overview');

function showHostedOverview(snapshot) {
  const summary = snapshot.data();
  description.textContent = 'Only your founder account can view this overview.';
  description.hidden = false;
  const counts = [
    ['Approved beta accounts', summary?.approvedAccounts],
    ['Active today', summary?.activeToday],
    ['Tasks completed', summary?.tasksCompleted],
    ['Focus sessions finished', summary?.focusSessionsFinished]
  ].filter(([, value]) => Number.isSafeInteger(value) && value >= 0);
  if (counts.length === 0) {
    status.textContent = 'Founder access confirmed. Live activity metrics are not connected yet.';
    return;
  }
  const list = document.createElement('dl');
  list.className = 'metrics';
  for (const [label, value] of counts) {
    const card = document.createElement('div');
    card.className = 'metric';
    const name = document.createElement('dt');
    name.textContent = label;
    const total = document.createElement('dd');
    const number = document.createElement('strong');
    number.textContent = new Intl.NumberFormat().format(value);
    total.append(number);
    card.append(name, total);
    list.append(card);
  }
  overview.replaceChildren(list);
  status.hidden = true;
}

try {
  const user = await startAuth();
  signIn.hidden = Boolean(user?.emailVerified);
  leave.hidden = !user;
  if (!user?.emailVerified) {
    status.textContent = hosted ? 'Sign in with your verified founder Google account.' : 'Sign in with a verified founder account.';
  } else if (hosted) {
    try {
      const snapshot = await getDocFromServer(doc(db, 'founderOverview', 'summary'));
      showHostedOverview(snapshot);
    } catch (error) {
      status.textContent = error.code === 'permission-denied'
        ? 'This account does not have founder access. Sign out and use your founder Google account.'
        : 'Could not verify founder access. Try again.';
    }
  } else {
    const response = await accountRequest(user, '/api/admin/overview' + location.search);
    if (response.ok) {
      // The endpoint renders repository-owned synthetic charts with no user-provided HTML.
      overview.innerHTML = await response.text();
      description.hidden = false;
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
