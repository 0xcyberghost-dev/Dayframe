import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, collection, getDocFromServer, getDocsFromServer, runTransaction } from 'firebase/firestore';
import { auth, db, startAuth, accountRequest, hosted } from './firebase-client.js';

const startup = document.querySelector('#workspace-startup');
const status = document.querySelector('#workspace-status');
const loader = document.querySelector('#workspace-loader-mark');
const retry = document.querySelector('#workspace-retry');
const workspace = document.querySelector('#account-workspace');
const onboarding = document.querySelector('#onboarding-screen');
const signOutButton = document.querySelector('#account-sign-out');
const startupSignOut = document.querySelector('#workspace-sign-out');

function prepareLocalWorkspace(user, profile, areas, tasks, days) {
  const records = new Map();
  const storage = {
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, String(value)),
    removeItem: key => records.delete(key)
  };
  const write = (key, value) => storage.setItem(key, JSON.stringify(value));
  write('dayframe.settings.v1', { name: (user.displayName || '').trim().slice(0, 40), onboardingComplete: profile?.onboardingComplete === true });
  write('dayframe.generalized.v2', '1');
  write('dayframe.areas.v2', Object.fromEntries(areas.docs.map(area => {
    const data = area.data();
    return [area.id, { ...data, short: data.name, goal: '' }];
  })));
  write('dayframe.tasks.v1', tasks.docs.map(task => {
    const data = task.data();
    return { id: task.id, title: data.title, category: data.areaId, dueDate: data.dueDate,
      duration: data.durationMinutes, repeat: data.repeat, completed: data.completed,
      time: '', priority: 'medium', notes: '', reminder: -1, completedDates: [] };
  }));
  write('dayframe.priorities.v1', days.docs.map(day => ({ date: day.id, taskIds: day.data().priorityTaskIds, updatedAt: `${day.id}T00:00:00.000Z` })));
  return storage;
}

async function openWorkspace() {
  const user = await startAuth();
  if (!user?.emailVerified) {
    location.replace('/login.html');
    return;
  }
  onAuthStateChanged(auth, current => {
    if (current?.uid !== user.uid) location.replace('/login.html');
  });
  for (const button of [signOutButton, startupSignOut]) {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try { await signOut(auth); }
      catch {
        button.disabled = false;
        status.textContent = 'Could not sign out. Try again.';
      }
    });
  }
  if (hosted) {
    const membership = await getDocFromServer(doc(db, 'betaMembers', user.uid));
    if (membership.data()?.enabled !== true) {
      loader.hidden = true;
      retry.hidden = false;
      status.textContent = 'Your email is verified. Once your beta invite is approved, choose Try again to open My Day.';
      startupSignOut.hidden = false;
      return;
    }
  } else {
    const response = await accountRequest(user, '/api/preview/enroll', { method: 'POST' });
    if (!response.ok) throw new Error('Account enrollment failed');
  }

  const profileRef = doc(db, 'users', user.uid);
  const [profile, areas, tasks, days] = await Promise.all([
    getDocFromServer(profileRef),
    getDocsFromServer(collection(profileRef, 'areas')),
    getDocsFromServer(collection(profileRef, 'tasks')),
    getDocsFromServer(collection(profileRef, 'days'))
  ]);
  window.dayframeAccount = {
    storage: prepareLocalWorkspace(user, profile.data(), areas, tasks, days),
    async saveFirstPlan(plan) {
      if (auth.currentUser?.uid !== user.uid) throw new Error('Account changed');
      await runTransaction(db, async transaction => {
        const existing = await transaction.get(profileRef);
        if (existing.data()?.onboardingComplete) throw new Error('Onboarding already completed');
        if (plan) {
          const { areas, areaId, task, date } = plan;
          for (const area of areas) {
            transaction.set(doc(profileRef, 'areas', area.id), { name: area.name, color: area.color });
          }
          transaction.set(doc(profileRef, 'tasks', task.id), {
            title: task.title, areaId, dueDate: date, durationMinutes: task.duration,
            repeat: task.repeat === 'daily' ? 'daily' : 'none', completed: false
          });
          transaction.set(doc(profileRef, 'days', date), { priorityTaskIds: [task.id] });
        }
        transaction.set(profileRef, { onboardingComplete: true });
      });
    }
  };

  await import('/app.js');
  loader.hidden = true;
  startup.classList.remove('workspace-opening');
  status.textContent = hosted
    ? 'Early beta. Your first priority is saved to your account. Other planner changes last for this page session.'
    : 'Account preview. Your first onboarding priority is saved to the emulator. Other planner changes last for this page session.';
  if (onboarding.hidden) workspace.hidden = false;
}

try { await openWorkspace(); }
catch {
  onboarding.hidden = true;
  startup.hidden = false;
  loader.hidden = true;
  retry.hidden = false;
  status.textContent = 'Could not load your account workspace. Reload this page and try again.';
}
