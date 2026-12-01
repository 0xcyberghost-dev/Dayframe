import { getRedirectResult, GoogleAuthProvider, signInWithRedirect, signOut } from 'firebase/auth';
import { collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query } from 'firebase/firestore';
import { accountRequest, createFounderClient, googleSignInAvailable, hosted, startAuth } from './firebase-client.js';
import { analyticsPanel, metricCards, validCount } from './founder-analytics.js';

const status = document.querySelector('#founder-status');
const { auth, db } = createFounderClient();
const googleSignIn = document.querySelector('#founder-google-sign-in');
const previewSignIn = document.querySelector('#founder-preview-sign-in');
const leave = document.querySelector('#founder-sign-out');

const description = document.querySelector('#founder-description');
const overview = document.querySelector('#founder-overview');
const metricZone = 'Africa/Lagos';

const feedbackTypes = { problem: 'Problem report', suggestion: 'Suggestion', other: 'Other feedback' };

function feedbackCard(data) {
  const card = document.createElement('article');
  card.className = 'chart-card';
  const heading = document.createElement('h3');
  heading.textContent = feedbackTypes[data.category] || 'Feedback';
  const message = document.createElement('p');
  message.textContent = data.message;
  message.className = 'feedback-message';
  card.append(heading, message);
  if (data.replyEmail) {
    const contact = document.createElement('p');
    contact.textContent = `Reply to ${data.replyEmail}`;
    card.append(contact);
  }
  return card;
}

async function showFeedback() {
  const attention = document.querySelector('#founder-feedback');
  const status = document.querySelector('#founder-feedback-status');
  const inbox = document.querySelector('#founder-inbox');
  const openInbox = document.querySelector('#open-founder-inbox');
  attention.hidden = false;
  status.textContent = 'Loading feedback…';
  try {
    const snapshot = await getDocsFromServer(query(collection(db, 'betaFeedback'), orderBy('createdAt', 'desc'), limit(30)));
    const reports = snapshot.docs.map(report => report.data());
    const problems = reports.filter(report => report.category === 'problem').slice(0, 3);
    status.textContent = problems.length ? ''
      : reports.length ? 'No problem reports in the latest feedback.' : 'No feedback yet.';
    document.querySelector('#founder-feedback-items').replaceChildren(...problems.map(feedbackCard));
    if (reports.length) {
      document.querySelector('#founder-inbox-items').replaceChildren(...reports.map(feedbackCard));
      openInbox.hidden = false;
      openInbox.addEventListener('click', () => inbox.showModal());
    }
  } catch {
    status.textContent = 'Could not load feedback. Reload to try again.';
  }
}

async function showDeletionRequests() {
  const panel = document.querySelector('#founder-deletion-requests');
  const message = document.querySelector('#founder-deletion-status');
  try {
    const queue = query(collection(db, 'accountDeletionRequests'), orderBy('requestedAt'), limit(30));
    const snapshot = await getDocsFromServer(queue);
    const date = new Intl.DateTimeFormat('en-GB', {
      timeZone: metricZone, dateStyle: 'medium', timeStyle: 'short', hour12: true
    });
    const entries = snapshot.docs.map(entry => {
      const { email, requestedAt } = entry.data();
      const card = document.createElement('article');
      card.className = 'chart-card';
      const heading = document.createElement('h3');
      heading.textContent = email;
      const submitted = document.createElement('p');
      submitted.textContent = `Requested ${date.format(requestedAt.toDate())} WAT`;
      const uid = document.createElement('code');
      uid.textContent = entry.id;
      card.append(heading, submitted, uid);
      return card;
    });
    document.querySelector('#founder-deletion-items').replaceChildren(...entries);
    message.textContent = entries.length ? 'Use the account ID with the local cleanup command.' : 'No pending requests.';
    panel.hidden = false;
  } catch (error) {
    if (!hosted && error.code === 'permission-denied') return;
    message.textContent = 'Could not load deletion requests. Reload to try again.';
    panel.hidden = false;
  }
}

function showHostedOverview(snapshot) {
  const summary = snapshot.data();
  if (!snapshot.exists()) {
    status.textContent = 'No founder metrics have been published yet. Run the metrics refresh to publish the first snapshot.';
    return;
  }
  const analytics = analyticsPanel(summary);
  const metrics = [
    ['Registered accounts', summary.registeredAccounts, 'primary'],
    ['Task completions on record', summary.tasksCompleted]
  ].filter(([, value]) => validCount(value));
  if (summary.activityStartedOn && validCount(summary.periodTotals?.[7]?.activeUsers)) {
    metrics.splice(1, 0, ['Active in the last 7 days', summary.periodTotals[7].activeUsers, '', 'Accounts that took a planner action']);
  }
  if (!metrics.length && !analytics) {
    status.textContent = 'This metrics snapshot has no readable counts. Run the metrics refresh again.';
    return;
  }

  const generatedAt = Date.parse(summary.generatedAt);
  if (Number.isFinite(generatedAt)) {
    const refreshed = new Intl.DateTimeFormat('en-GB', {
      timeZone: metricZone, dateStyle: 'medium', timeStyle: 'short', hour12: true
    }).format(generatedAt);
    description.textContent = `Last refreshed ${refreshed} WAT`;
  } else {
    description.textContent = 'Snapshot time unavailable';
  }
  description.hidden = false;

  const beta = document.createElement('section');
  beta.className = 'beta-snapshot';
  const title = document.createElement('h2');
  title.textContent = 'Account snapshot';
  beta.append(title, metricCards(metrics));
  overview.replaceChildren();
  if (analytics) overview.append(analytics);
  else {
    const refresh = document.createElement('p');
    refresh.textContent = 'Refresh founder metrics to load the analytics charts.';
    overview.append(refresh);
  }
  overview.append(beta);
  status.hidden = true;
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

googleSignIn.addEventListener('click', async () => {
  if (!googleSignInAvailable) return;
  googleSignIn.disabled = true;
  status.textContent = 'Opening Google sign-in…';
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithRedirect(auth, provider);
  } catch {
    status.textContent = 'Could not open Google sign-in. Try again.';
    googleSignIn.disabled = false;
  }
});

try {
  let user = await startAuth(auth);
  let redirectFailed = false;
  if (googleSignInAvailable) {
    try {
      const result = await getRedirectResult(auth);
      user = result?.user ?? auth.currentUser;
    } catch {
      redirectFailed = true;
    }
  }
  googleSignIn.hidden = !googleSignInAvailable || Boolean(user);
  previewSignIn.hidden = hosted || Boolean(user?.emailVerified);
  leave.hidden = !user;
  if (!user?.emailVerified) {
    status.textContent = redirectFailed
      ? 'Could not complete Google sign-in. Try again.'
      : hosted ? 'Sign in with your verified founder Google account.' : 'Sign in with a verified founder account.';
  } else if (hosted) {
    try {
      const snapshot = await getDocFromServer(doc(db, 'founderOverview', 'summary'));
      showHostedOverview(snapshot);
      await Promise.all([showFeedback(), showDeletionRequests()]);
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
      description.textContent = 'Sample data for review';
      description.hidden = false;
      status.hidden = true;
      await showDeletionRequests();
    } else {
      status.textContent = response.status === 403
        ? 'This account does not have founder access.'
        : 'Could not verify founder access.';
    }
  }
} catch {
  status.textContent = 'Could not open the founder overview.';
}
