import { setupDayframeInstall } from './install-dayframe.js';
import { onAuthStateChanged, sendPasswordResetEmail } from 'firebase/auth';
import { addDoc, doc, collection, getDocFromServer, getDocsFromServer, limit, onSnapshot, orderBy, query, runTransaction, serverTimestamp, where } from 'firebase/firestore';
import { auth, db, isRememberedPlannerSession, signOutPlanner, startAuth } from './firebase-client.js';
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
let install;

const healthCodes = new Set(['permission-denied', 'unavailable', 'deadline-exceeded', 'failed-precondition', 'aborted', 'dayframe/conflict']);
async function recordWorkspaceError(stage, error) {
  const user = auth.currentUser;
  const version = document.documentElement.dataset.appVersion;
  if (!user?.emailVerified || !version || workspaceLocked) return;
  const code = healthCodes.has(error?.code) ? error.code.replace('/', '-') : 'other';
  const device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'desktop';
  const minute = Math.floor(Date.now() / 60_000);
  const event = doc(db, 'users', user.uid, 'ownerHealthMinutes', `${minute}-${stage}-${code}-${version}-${device}`);
  try {
    await runTransaction(db, async transaction => {
      if (!(await transaction.get(event)).exists()) {
        transaction.set(event, { stage, code, version, device, occurredAt: serverTimestamp() });
      }
    });
  } catch { /* Error reporting must not interfere with attempts to recover. */ }
}


function protectWorkspaceSession(user) {
  const key = `dayframe.workspaceActivity.${user.uid}`;
  let lastActivity = Date.now();
  let timer;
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
      await signOutPlanner();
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
    install?.closeGuide();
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
  window.addEventListener('pagehide', event => {
    if (event.persisted) workspace.hidden = onboarding.hidden = true;
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
  });
  if (isRememberedPlannerSession(user)) return;

  try {
    const previous = Number(sessionStorage.getItem(key));
    if (previous > 0 && previous <= lastActivity) lastActivity = previous;
  } catch { /* The current tab can still track inactivity in memory. */ }
  for (const event of ['pointerdown', 'keydown', 'click', 'scroll', 'input']) {
    document.addEventListener(event, recordActivity, true);
  }
  document.addEventListener('visibilitychange', checkActivity);
  window.addEventListener('focus', checkActivity);
  rememberActivity();
  checkActivity();
}

function clockTime(minutes) {
  return [Math.floor(minutes / 60), minutes % 60].map(part => String(part).padStart(2, '0')).join(':');
}

function prepareLocalWorkspace(user, profile, preferences, areas, tasks, events, timetable, days, focusSessions) {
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
  write('dayframe.timetable.v1', timetable.docs.map(period => ({ id: period.id, ...period.data() })));
  write('dayframe.focus.v1', focusSessions);
  write('dayframe.priorities.v1', days.docs.map(day => ({ date: day.id, taskIds: day.data().priorityTaskIds, updatedAt: `${day.id}T00:00:00.000Z` })));
  return storage;
}

function plannerDocuments({ areas, tasks, events, timetable }) {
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
    }]),
    ...timetable.map(period => [`timetable/${period.id}`, {
      subject: period.subject, weekdays: period.weekdays, time: period.time,
      duration: period.duration, location: period.location, color: period.color,
      showInDay: period.showInDay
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
  const { signInProvider } = await user.getIdTokenResult();
  if (signInProvider !== 'password') {
    location.replace('/login.html');
    return;
  }
  protectWorkspaceSession(user);
  if (workspaceLocked) return;
  setupAccountDeletionRequest(user, true, () => workspaceLocked);

  const accessRef = doc(db, 'betaMembers', user.uid);
  const membership = await getDocFromServer(accessRef);
  const access = membership.data();
  if (access && (access.enabled !== true || access.deletionPending === true || access.deleted === true)) {
    const deleteButton = document.querySelector('#workspace-delete-account');
    loader.hidden = true;
    retry.hidden = true;
    status.textContent = access.deleted === true
      ? 'This Dayframe account was deleted.'
      : access.deletionPending === true
        ? 'Your account deletion is being processed. We’ll email you when it’s complete.'
        : 'Workspace access is disabled for this account.';
    deleteButton.hidden = access.deletionPending === true || access.deleted === true;
    startupSignOut.hidden = false;
    return;
  }

  onSnapshot(accessRef, { includeMetadataChanges: true }, snapshot => {
    if (snapshot.metadata.fromCache || snapshot.data()?.adminSuspended !== true) return;
    workspaceLocked = true;
    install?.closeGuide();
    workspace.hidden = onboarding.hidden = true;
    workspace.inert = onboarding.inert = true;
    startup.hidden = false;
    loader.hidden = retry.hidden = true;
    status.textContent = 'Workspace access is disabled for this account.';
    void signOutPlanner().then(() => location.replace('/login.html?session=restricted')).catch(() => {
      status.textContent = 'Workspace access is disabled. Close this tab to leave the workspace.';
    });
  }, error => {
    if (error.code === 'permission-denied') location.replace('/login.html');
  });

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
  const [profile, preferences, areas, tasks, events, timetable, days, focusSessions] = await Promise.all([
    getDocFromServer(profileRef),
    preferencesRequest,
    getDocsFromServer(collection(profileRef, 'areas')),
    getDocsFromServer(collection(profileRef, 'tasks')),
    getDocsFromServer(collection(profileRef, 'events')),
    getDocsFromServer(collection(profileRef, 'timetable')),
    getDocsFromServer(collection(profileRef, 'days')),
    historyRequest
  ]);
  const savedDocuments = new Map(Object.entries({ areas, tasks, events, timetable }).flatMap(([name, snapshot]) =>
    snapshot.docs.map(record => [`${name}/${record.id}`, record.data()])));
  if (workspaceLocked || auth.currentUser?.uid !== user.uid) return;
  function requireCurrentUser() {
    if (workspaceLocked || auth.currentUser?.uid !== user.uid) throw new Error('Account changed');
    return auth.currentUser;
  }
  const lifecycleRef = doc(profileRef, 'ownerMetricsLifecycle', 'history');
  let lastRecordedVisit = '';
  let lifecycleQueue = Promise.resolve();
  function recordLifecycle(added, planned) {
    lifecycleQueue = lifecycleQueue.then(async () => {
      requireCurrentUser();
      await runTransaction(db, async transaction => {
        requireCurrentUser();
        const existing = (await transaction.get(lifecycleRef)).data() ?? {};
        const fields = {};
        if (!existing.openedAt) fields.openedAt = serverTimestamp();
        if (added && !existing.addedAt) fields.addedAt = serverTimestamp();
        if (planned && existing.addedAt && !existing.plannedAt) fields.plannedAt = serverTimestamp();
        if (Object.keys(fields).length) transaction.set(lifecycleRef, fields, { merge: true });
      });
    }).catch(error => {
      console.warn('Could not record Dayframe lifecycle:', error?.code || 'unknown');
    });
    return lifecycleQueue;
  }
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
        if (kind) data[kind] = (data[kind] ?? 0) + count;
        transaction.set(activityRef, data);
      });
      lastRecordedVisit = day;
      if (kind === 'prioritiesSaved') void recordLifecycle(false, true);
    } catch (error) {
      // Analytics must never block a planner save or the workspace.
      console.warn('Could not record Dayframe activity:', error?.code || 'unknown');
    }
  }
  install = setupDayframeInstall();
  window.dayframeAccount = {
    uid: user.uid,
    install,
    storage: prepareLocalWorkspace(user, profile.data(), preferences?.data(), areas, tasks, events, timetable, days, focusSessions ?? []),
    focusHistoryUnavailable: focusSessions === null,
    preferencesUnavailable: preferences === null,
    email: user.email,
    canResetPassword: true,
    canDeleteAccount: true,
    reminderPreferenceKey: `dayframe.browserReminders.${user.uid}`,
    recordWorkspaceActivity,
    recordApprovedPlan() {
      void recordLifecycle(false, true);
      void recordWorkspaceActivity('planningActions');
    },
    saveFocusSession(id, session) {
      const entry = doc(focusRef, id);
      return runTransaction(db, async transaction => {
        requireCurrentUser();
        if (!(await transaction.get(entry)).exists()) transaction.set(entry, session);
      });
    },
    signOut: signOutPlanner,
    isLocked: () => workspaceLocked,
    resetPassword() {
      const current = requireCurrentUser();
      if (!current.email) throw new Error('Account email is unavailable');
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
        screen: 'Settings',
        ...(document.documentElement.dataset.appVersion ? { appVersion: document.documentElement.dataset.appVersion } : {}),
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
        let added = false;
        let planned = false;
        for (const [index, { path, ref, value }] of changes.entries()) {
          const server = snapshots[index].data();
          if (sameDocument(server, value)) continue; // A retry can find an already committed save.
          if (!sameDocument(server, savedDocuments.get(path))) {
            throw Object.assign(new Error('Planner records changed elsewhere'), { code: 'dayframe/conflict' });
          }
          if (value) transaction.set(ref, value);
          else transaction.delete(ref);
          const kind = path.split('/')[0];
          added ||= !server && Boolean(value) && (kind === 'tasks' || kind === 'events');
          planned ||= Boolean(value) && ((kind === 'tasks' && Boolean(value.time) && value.time !== server?.time)
            || (kind === 'events' && Boolean(server) && value.time !== server.time));
          if (kind === 'tasks' && server && value) {
            if (value.repeat === 'daily' || value.repeat === 'weekly') {
              completed ||= (value.completedDates ?? []).some(date => !(server.completedDates ?? []).includes(date));
            } else {
              completed ||= value.completed === true && server.completed !== true;
            }
          }
        }
        return { completed, added, planned };
      }).catch(error => {
        const stages = new Set(changes.map(({ path }) => ({
          tasks: 'task-save', events: 'event-save', timetable: 'timetable-save'
        })[path.split('/')[0]]).filter(Boolean));
        for (const stage of stages) void recordWorkspaceError(stage, error);
        throw error;
      });
      for (const { path, value } of changes) {
        if (value) savedDocuments.set(path, value);
        else savedDocuments.delete(path);
      }
      if (completedTask.completed) void recordWorkspaceActivity('tasksCompleted');
      if (completedTask.added || completedTask.planned || completedTask.completed) {
        void recordLifecycle(completedTask.added, completedTask.planned || completedTask.completed);
        void recordWorkspaceActivity('planningActions');
      }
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
      if (plan) {
        void recordLifecycle(true, false);
        void recordWorkspaceActivity('planningActions');
      }
    }
  };

  await import('/app.js');
  if (workspaceLocked || auth.currentUser?.uid !== user.uid) return;
  loader.hidden = true;
  startup.hidden = true;
  void recordLifecycle(false, false);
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
    void recordWorkspaceError('workspace-load', error);
    console.warn('Could not open the Dayframe workspace:', error?.code || error?.name || 'unknown');
    onboarding.hidden = true;
    startup.hidden = false;
    startup.setAttribute('data-load-failed', '');
    retry.hidden = false;
    status.textContent = 'Could not open your workspace. Try again.';
  }
}
