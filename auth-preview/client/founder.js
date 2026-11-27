import { signOut } from 'firebase/auth';
import { collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query } from 'firebase/firestore';
import { accountRequest, auth, db, hosted, startAuth } from './firebase-client.js';

const status = document.querySelector('#founder-status');
const signIn = document.querySelector('#founder-sign-in');
const leave = document.querySelector('#founder-sign-out');

const description = document.querySelector('#founder-description');
const overview = document.querySelector('#founder-overview');

async function showFeedback() {
  const inbox = document.querySelector('#founder-feedback');
  const feedbackStatus = document.querySelector('#founder-feedback-status');
  inbox.hidden = false;
  feedbackStatus.textContent = 'Loading feedback…';
  try {
    const reports = await getDocsFromServer(query(collection(db, 'betaFeedback'), orderBy('createdAt', 'desc'), limit(30)));
    feedbackStatus.textContent = reports.empty ? 'No feedback yet.' : '';
    const types = { problem: 'Problem report', suggestion: 'Suggestion', other: 'Other feedback' };
    const items = reports.docs.map(report => {
      const data = report.data();
      const card = document.createElement('article');
      card.className = 'chart-card';
      const heading = document.createElement('h3');
      heading.textContent = types[data.category] || 'Feedback';
      const message = document.createElement('p');
      message.textContent = data.message;
      message.style.whiteSpace = 'pre-wrap';
      message.style.overflowWrap = 'anywhere';
      card.append(heading, message);
      if (data.replyEmail) {
        const contact = document.createElement('p');
        contact.textContent = `Reply to ${data.replyEmail}`;
        card.append(contact);
      }
      return card;
    });
    document.querySelector('#founder-feedback-items').replaceChildren(...items);
  } catch {
    feedbackStatus.textContent = 'Could not load feedback. Reload to try again.';
  }
}

function showHostedOverview(snapshot) {
  const summary = snapshot.data();
  description.textContent = 'Only your founder account can view this overview.';
  description.hidden = false;
  const generatedAt = Date.parse(summary?.generatedAt);
  const refreshed = Number.isFinite(generatedAt)
    ? new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Lagos', dateStyle: 'medium', timeStyle: 'short', hour12: true
    }).format(generatedAt)
    : '';
  const signInDay = refreshed
    ? new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short' }).format(generatedAt)
    : '';
  const counts = [
    ['Registered accounts', summary?.registeredAccounts],
    ['Approved beta accounts', summary?.approvedAccounts],
    ['Signups · 7 days', summary?.signupsLast7Days],
    [signInDay ? `Signed in on ${signInDay}` : 'Signed in today', summary?.signedInToday],
    ['Signed in · 7 days', summary?.signedInLast7Days],
    ['Signed in · 30 days', summary?.signedInLast30Days],
    ['Task completions on record', summary?.tasksCompleted]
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
  if (refreshed) {
    const timestamp = document.createElement('p');
    timestamp.textContent = `Last refreshed ${refreshed} (WAT)`;
    overview.replaceChildren(timestamp, list);
  } else overview.replaceChildren(list);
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
      await showFeedback();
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
