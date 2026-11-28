import { onAuthStateChanged, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { addDoc, doc, collection, getDocFromServer, getDocsFromServer, limit, orderBy, query, runTransaction, serverTimestamp, where } from 'firebase/firestore';
import { auth, db, startAuth, accountRequest, hosted } from './firebase-client.js';
import { setupAccountDeletionRequest } from './account-deletion.js';

const startup = document.querySelector('#workspace-startup');
const status = document.querySelector('#workspace-status');
const loader = document.querySelector('#workspace-loader-mark');
const retry = document.querySelector('#workspace-retry');
const workspace = document.querySelector('#account-workspace');
const onboarding = document.querySelector('#onboarding-screen');
const startupSignOut = document.querySelector('#workspace-sign-out');
const idleTimeout = 30 * 60 * 1000;
let workspaceLocked = false;

function protectIdleWorkspace(user) {
  const key = `dayframe.workspaceActivity.${user.uid}`;
  let lastActivity = Date.now();
  let timer;
  try {
    const previous = Number(sessionStorage.getItem(key));
    if (previous > 0 && previous <= lastActivity) lastActivity = previous;
  } catch { /* The current tab can still track inactivity in memory. */ }

  function rememberActivity() {
    try { sessionStorage.setItem(key, String(lastActivity)); }
    catch { /* In-memory inactivity tracking remains active. */ }
  }

  function forgetActivity() {
    clearTimeout(timer);
    try { sessionStorage.removeItem(key); }
    catch { /* Session storage is unavailable. */ }
  }

  async function leaveWorkspace() {
    startupSignOut.disabled = true;
    try {
      await signOut(auth);
      forgetActivity();
      location.replace(workspaceLocked ? '/login.html?session=idle' : '/login.html');
    } catch {
      startupSignOut.disabled = false;
      status.textContent = workspaceLocked
        ? 'Workspace locked. Choose Sign out to end this session.'
        : 'Could not sign out. Try again.';
      startupSignOut.focus();
    }
  }

  function checkActivity() {
    clearTimeout(timer);
    if (workspaceLocked) return;
    const remaining = idleTimeout - (Date.now() - lastActivity);
    if (remaining > 0) {
      timer = setTimeout(checkActivity, remaining);
      return;
    }
    workspaceLocked = true;
    workspace.style.display = onboarding.style.display = 'none';
    workspace.hidden = onboarding.hidden = true;
    workspace.inert = onboarding.inert = true;
    startup.hidden = false;
    loader.hidden = retry.hidden = true;
    document.querySelector('#workspace-delete-account').hidden = true;
    document.querySelector('#account-delete-dialog').close();
    startupSignOut.hidden = false;
    status.textContent = 'Signing you out after inactivity…';
    void leaveWorkspace();
  }

  function recordActivity(event) {
    if (!event.isTrusted || document.hidden || !startup.hidden) return;
    checkActivity();
    if (workspaceLocked) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    lastActivity = Date.now();
    rememberActivity();
  }

  onAuthStateChanged(auth, current => {
    if (current?.uid === user.uid) return;
    forgetActivity();
    if (!workspaceLocked) location.replace('/login.html');
  });
  startupSignOut.addEventListener('click', leaveWorkspace);
  for (const event of ['pointerdown', 'keydown', 'click', 'scroll', 'input']) {
    document.addEventListener(event, recordActivity, true);
  }
  document.addEventListener('visibilitychange', checkActivity);
  window.addEventListener('focus', checkActivity);
  window.addEventListener('pagehide', event => {
    if (event.persisted) workspace.hidden = onboarding.hidden = true;
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
  });
  rememberActivity();
  checkActivity();
}

function clockTime(minutes) {
  return [Math.floor(minutes / 60), minutes % 60].map(part => String(part).padStart(2, '0')).join(':');
}

function prepareLocalWorkspace(user, profile, preferences, areas, tasks, events, days, focusSessions) {
  const records = new Map();
  const storage = {
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, String(value)),
    removeItem: key => records.delete(key)
  };
  const write = (key, value) => storage.setItem(key, JSON.stringify(value));
  const settings = {
    name: preferences?.name ?? (user.displayName || '').trim().slice(0, 40),
    onboardingComplete: profile?.onboardingComplete === true
  };
  if (preferences) {
    settings.clock = preferences.clock;
    settings.calendarTheme = preferences.calendarTheme ?? 'white';
    settings.availableFrom = clockTime(preferences.availableFromMinutes);
    settings.availableUntil = clockTime(preferences.availableUntilMinutes);
  }
  write('dayframe.settings.v1', settings);
  write('dayframe.generalized.v2', '1');
  const savedAreas = Object.fromEntries(areas.docs.map(area => {
    const data = area.data();
    return [area.id, { ...data, short: data.name, goal: data.goal ?? '' }];
  }));
  const category = areaId => Object.hasOwn(savedAreas, areaId) ? areaId : '';
  write('dayframe.areas.v2', savedAreas);
  write('dayframe.tasks.v1', tasks.docs.map(task => {
    const data = task.data();
    return { id: task.id, title: data.title, category: category(data.areaId), dueDate: data.dueDate,
      duration: data.durationMinutes, repeat: data.repeat, completed: data.completed,
      time: data.time ?? '', priority: data.priority ?? 'medium', notes: data.notes ?? '',
      reminder: data.reminder ?? -1,
      completedDates: (data.completedDates ?? []).filter(window.DayframeDataSafety.validDate) };
  }));
  write('dayframe.events.v2', events.docs.map(event => {
    const { title, areaId, date, time, durationMinutes, reminder, location } = event.data();
    return { id: event.id, title, category: category(areaId), date, time, duration: durationMinutes, reminder, location };
  }));
  write('dayframe.focus.v1', focusSessions);
  write('dayframe.priorities.v1', days.docs.map(day => ({ date: day.id, taskIds: day.data().priorityTaskIds, updatedAt: `${day.id}T00:00:00.000Z` })));
  return storage;
}

function plannerDocuments({ areas, tasks, events }) {
  // These are the account records only. Other planner state stays in the session.
  return new Map([
    ...Object.entries(areas).map(([id, area]) => [`areas/${id}`, {
      name: area.name, color: area.color, goal: area.goal ?? ''
    }]),
    ...tasks.map(task => [`tasks/${task.id}`, {
      title: task.title, areaId: task.category, dueDate: task.dueDate, durationMinutes: task.duration,
      repeat: task.repeat, completed: task.completed, time: task.time, priority: task.priority,
      notes: task.notes, reminder: task.reminder, completedDates: task.completedDates
    }]),
    ...events.map(event => [`events/${event.id}`, {
      title: event.title, areaId: event.category, date: event.date, time: event.time,
      durationMinutes: event.duration, reminder: event.reminder, location: event.location
    }])
  ]);
}

function sameDocument(left, right) {
  if (!left || !right) return left === right;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length &&
    keys.every(key => JSON.stringify(left[key]) === JSON.stringify(right[key]));
}

async function openWorkspace() {
  const user = await startAuth();
  if (!user?.emailVerified) {
    location.replace('/login.html');
    return;
  }
  protectIdleWorkspace(user);
  if (workspaceLocked) return;
  const canResetPassword = user.providerData.some(provider => provider.providerId === 'password');
  const canDeleteAccount = canResetPassword || user.providerData.some(provider => provider.providerId === 'google.com');
  if (canDeleteAccount) setupAccountDeletionRequest(user, canResetPassword, () => workspaceLocked);

  const membership = await getDocFromServer(doc(db, 'betaMembers', user.uid));
  if (membership.data()?.enabled !== true) {
    if (hosted || membership.exists()) {
      const deleting = membership.data()?.deletionPending === true;
      const deleteButton = document.querySelector('#workspace-delete-account');
      loader.hidden = true;
      retry.hidden = deleting;
      status.textContent = deleting
        ? 'Your account deletion is being processed. We’ll email you when it’s complete.'
        : 'Your email is verified. Once your beta invite is approved, choose Try again to open My Day.';
      deleteButton.hidden = !canDeleteAccount || deleting;
      startupSignOut.hidden = false;
      return;
    }
    const response = await accountRequest(user, '/api/preview/enroll', { method: 'POST' });
    if (!response.ok) throw new Error('Account enrollment failed');
  }

  const profileRef = doc(db, 'users', user.uid);
  const preferencesRef = doc(profileRef, 'preferences', 'settings');
  // A failed preferences read must not prevent access to an otherwise healthy workspace.
  const preferencesRequest = getDocFromServer(preferencesRef).catch(error => {
    console.warn('Could not load account preferences:', error?.code || 'unknown');
    return null;
  });
  const focusRef = collection(profileRef, 'focusSessions');
  const localDate = new Intl.DateTimeFormat('sv-SE').format(new Date());
  const historyRequest = Promise.all([
    getDocsFromServer(query(focusRef, where('date', '==', localDate))),
    getDocsFromServer(query(focusRef, where('date', '<', localDate), orderBy('date', 'desc'), limit(5)))
  ]).then(([today, earlier]) => [...earlier.docs.reverse(), ...today.docs].map(entry => entry.data()))
    .catch(error => {
      console.warn('Could not load focus history:', error?.code || 'unknown');
      return null;
    });
  const [profile, preferences, areas, tasks, events, days, focusSessions] = await Promise.all([
    getDocFromServer(profileRef),
    preferencesRequest,
    getDocsFromServer(collection(profileRef, 'areas')),
    getDocsFromServer(collection(profileRef, 'tasks')),
    getDocsFromServer(collection(profileRef, 'events')),
    getDocsFromServer(collection(profileRef, 'days')),
    historyRequest
  ]);
  const savedDocuments = new Map(Object.entries({ areas, tasks, events }).flatMap(([name, snapshot]) =>
    snapshot.docs.map(record => [`${name}/${record.id}`, record.data()])));
  if (workspaceLocked || auth.currentUser?.uid !== user.uid) return;
  function requireCurrentUser() {
    if (workspaceLocked || auth.currentUser?.uid !== user.uid) throw new Error('Account changed');
    return auth.currentUser;
  }
  let lastRecordedVisit = '';
  async function recordWorkspaceActivity(kind, count = 1) {
    const day = String(Math.floor((Date.now() + 3_600_000) / 86_400_000));
    if (!kind && lastRecordedVisit === day) return;
    try {
      requireCurrentUser();
      const activityRef = doc(profileRef, 'ownerMetricsDays', day);
      await runTransaction(db, async transaction => {
        requireCurrentUser();
        const entry = await transaction.get(activityRef);
        if (entry.exists() && !kind) return;
        const data = entry.data() ?? {
          openedAt: serverTimestamp(), prioritiesSaved: 0, tasksCompleted: 0, focusFinished: 0
        };
        if (kind) data[kind] += count;
        transaction.set(activityRef, data);
      });
      lastRecordedVisit = day;
    } catch (error) {
      // Analytics must never block a planner save or the workspace.
      console.warn('Could not record Dayframe activity:', error?.code || 'unknown');
    }
  }
  window.dayframeAccount = {
    storage: prepareLocalWorkspace(user, profile.data(), preferences?.data(), areas, tasks, events, days, focusSessions ?? []),
    focusHistoryUnavailable: focusSessions === null,
    preferencesUnavailable: preferences === null,
    email: user.email,
    canResetPassword,
    canDeleteAccount,
    reminderPreferenceKey: `dayframe.browserReminders.${user.uid}`,
    recordWorkspaceActivity,
    saveFocusSession(id, session) {
      const entry = doc(focusRef, id);
      return runTransaction(db, async transaction => {
        requireCurrentUser();
        if (!(await transaction.get(entry)).exists()) transaction.set(entry, session);
      });
    },
    signOut: () => signOut(auth),
    isLocked: () => workspaceLocked,
    resetPassword() {
      const current = requireCurrentUser();
      if (!canResetPassword || !current.email) throw new Error('Account does not use a password');
      return sendPasswordResetEmail(auth, current.email);
    },
    async savePreferences(settings) {
      requireCurrentUser();
      if (!preferences) throw new Error('Account preferences were not loaded');
      await runTransaction(db, async transaction => {
        requireCurrentUser();
        // Commit online so the form only confirms a saved preference after server acknowledgement.
        const existing = await transaction.get(preferencesRef);
        const defaults = { name: (user.displayName || '').trim().slice(0, 40),
          clock: '12', availableFromMinutes: 540, availableUntilMinutes: 1080 };
        transaction.set(preferencesRef, { ...(existing.data() ?? defaults), ...settings });
      });
    },
    sendFeedback({ category, message, allowReply }) {
      const current = requireCurrentUser();
      return addDoc(collection(db, 'betaFeedback'), {
        uid: current.uid, category, message, createdAt: serverTimestamp(),
        ...(allowReply && current.email ? { replyEmail: current.email } : {})
      });
    },
    async savePlannerChanges(before, after) {
      if (auth.currentUser?.uid !== user.uid) throw new Error('Account changed');
      const previous = plannerDocuments(before);
      const next = plannerDocuments(after);
      const changes = [...new Set([...previous.keys(), ...next.keys()])]
        .filter(path => !sameDocument(previous.get(path), next.get(path)))
        .map(path => ({ path, ref: doc(profileRef, path), value: next.get(path) }));
      if (!changes.length) return;
      const completedTask = await runTransaction(db, async transaction => {
        const snapshots = await Promise.all(changes.map(change => transaction.get(change.ref)));
        let completed = false;
        for (const [index, { path, ref, value }] of changes.entries()) {
          const server = snapshots[index].data();
          if (sameDocument(server, value)) continue; // A retry can find an already committed save.
          if (!sameDocument(server, savedDocuments.get(path))) {
            throw Object.assign(new Error('Planner records changed elsewhere'), { code: 'dayframe/conflict' });
          }
          if (value) transaction.set(ref, value);
          else transaction.delete(ref);
          if (path.startsWith('tasks/') && server && value) {
            if (value.repeat === 'daily' || value.repeat === 'weekly') {
              completed ||= (value.completedDates ?? []).some(date => !(server.completedDates ?? []).includes(date));
            } else {
              completed ||= value.completed === true && server.completed !== true;
            }
          }
        }
        return completed;
      });
      for (const { path, value } of changes) {
        if (value) savedDocuments.set(path, value);
        else savedDocuments.delete(path);
      }
      if (completedTask) void recordWorkspaceActivity('tasksCompleted');
    },
    async saveFirstPlan(plan) {
      if (auth.currentUser?.uid !== user.uid) throw new Error('Account changed');
      const firstDocuments = new Map();
      if (plan) {
        const { areas, areaId, task, date } = plan;
        for (const area of areas) firstDocuments.set(`areas/${area.id}`, { name: area.name, color: area.color });
        firstDocuments.set(`tasks/${task.id}`, {
          title: task.title, areaId, dueDate: date, durationMinutes: task.duration,
          repeat: task.repeat === 'daily' ? 'daily' : 'none', completed: false
        });
      }
      await runTransaction(db, async transaction => {
        const existing = await transaction.get(profileRef);
        if (existing.data()?.onboardingComplete) throw new Error('Onboarding already completed');
        for (const [path, data] of firstDocuments) transaction.set(doc(profileRef, path), data);
        transaction.set(profileRef, { onboardingComplete: true });
      });
      for (const [path, data] of firstDocuments) savedDocuments.set(path, data);
    }
  };

  await import('/app.js');
  if (workspaceLocked || auth.currentUser?.uid !== user.uid) return;
  loader.hidden = true;
  startup.hidden = true;
  if (onboarding.hidden) {
    workspace.hidden = false;
    if (!document.hidden) void recordWorkspaceActivity();
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !workspace.hidden && !workspaceLocked) void recordWorkspaceActivity();
  });
}

try { await openWorkspace(); }
catch (error) {
  if (!workspaceLocked) {
    console.warn('Could not open the Dayframe workspace:', error?.code || error?.name || 'unknown');
    onboarding.hidden = true;
    startup.hidden = false;
    loader.hidden = true;
    retry.hidden = false;
    status.textContent = 'Could not load your account workspace. Reload this page and try again.';
  }
}
