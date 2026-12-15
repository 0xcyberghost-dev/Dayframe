(() => {
  'use strict';
  const STORE_KEY = 'dayframe.tasks.v1';
  const SETTINGS_KEY = 'dayframe.settings.v1';
  const FOCUS_KEY = 'dayframe.focus.v1';
  const AREAS_KEY = 'dayframe.areas.v2';
  const HIDDEN_AREAS_KEY = 'dayframe.hiddenAreas.v1';
  const EVENTS_KEY = 'dayframe.events.v2';
  const TIMETABLE_KEY = 'dayframe.timetable.v1';
  const PLANS_KEY = 'dayframe.plans.v1';
  const PRIORITIES_KEY = 'dayframe.priorities.v1';
  const MIGRATION_KEY = 'dayframe.generalized.v2';
  const defaultAreas = {
    learning: { name: 'Learning', short: 'Learning', color: 'orange' },
    work: { name: 'Work & projects', short: 'Work', color: 'blue' },
    personal: { name: 'Personal', short: 'Personal', color: 'purple' },
    wellness: { name: 'Wellbeing', short: 'Wellbeing', color: 'green' }
  };
  const resourceCatalog = [
    { id:'language', icon:'globe', color:'green', title:'Language learning', desc:'Practice a new language in small, repeatable sessions.', label:'Explore lessons', search:'best language learning resources and courses', options:[
      {name:'Duolingo',style:'Short lessons',description:'Bite-sized language exercises that fit into a daily routine.',url:'https://www.duolingo.com/'},
      {name:'Busuu',style:'Structured lessons',description:'Guided lessons and language practice focused on communication.',url:'https://www.busuu.com/'},
      {name:'Language Transfer',style:'Audio learning',description:'Listen, think, and answer aloud through audio language courses.',url:'https://www.languagetransfer.org/courses'},
      {name:'Memrise',style:'Vocabulary',description:'Learn words and phrases with listening and vocabulary activities.',url:'https://www.memrise.com/'}
    ]},
    { id:'school',icon:'school',color:'blue',title:'School & university',desc:'Work through subjects, tutorials, and self-paced lessons.',label:'Browse study platforms',search:'online school university courses study resources',options:[
      {name:'Khan Academy',style:'Guided practice',description:'Subject lessons and practice for school-level learning.',url:'https://www.khanacademy.org/'},
      {name:'MIT OpenCourseWare',style:'University materials',description:'Lecture notes, readings, and course materials from MIT.',url:'https://ocw.mit.edu/'},
      {name:'OpenStax',style:'Textbooks',description:'Open educational textbooks across many subjects.',url:'https://openstax.org/subjects'},
      {name:'edX',style:'Online courses',description:'Browse courses offered by universities and learning institutions.',url:'https://www.edx.org/'},
      {name:'OpenLearn',style:'Self-paced courses',description:'Explore short courses and learning materials from The Open University.',url:'https://www.open.edu/openlearn/'}
    ]},
    { id:'academic',icon:'search',color:'orange',title:'Academic research',desc:'Find papers and articles related to a topic you are studying.',label:'Compare research sources',search:'academic papers scholarly articles search engines',options:[
      {name:'Google Scholar',style:'Scholarly search',description:'Search across academic articles, books, and citations.',url:'https://scholar.google.com/'},
      {name:'Semantic Scholar',style:'Research discovery',description:'Explore scientific papers and citation relationships.',url:'https://www.semanticscholar.org/'},
      {name:'DOAJ',style:'Open-access journals',description:'Browse peer-reviewed open-access journals.',url:'https://doaj.org/'},
      {name:'arXiv',style:'Research preprints',description:'Find preprints in science, mathematics, and computing.',url:'https://arxiv.org/'},
      {name:'CORE',style:'Open-access papers',description:'Discover research papers available through open-access repositories.',url:'https://core.ac.uk/'}
    ]},
    { id:'wellness',icon:'heart',color:'green',title:'Movement & wellbeing',desc:'Create a little room for exercise, stretches, and healthy habits.',label:'See activity resources',search:'beginner movement stretching fitness exercise videos',options:[
      {name:'NHS Exercise',style:'Guides & videos',description:'Movement guidance, walking ideas, and exercise videos.',url:'https://www.nhs.uk/live-well/exercise/'},
      {name:'ACE Exercise Library',style:'Exercise reference',description:'Look up movements and exercise techniques.',url:'https://www.acefitness.org/resources/everyone/exercise-library/'},
      {name:'CDC Physical Activity',style:'Health guidance',description:'Read public-health information about being physically active.',url:'https://www.cdc.gov/physical-activity-basics/'},
      {name:'Yoga With Adriene',style:'Video practice',description:'Explore yoga videos and gentle movement routines.',url:'https://yogawithadriene.com/'}
    ]},
    { id:'web',icon:'book',color:'blue',title:'Web development',desc:'Research the web platform, JavaScript, browsers, and APIs.',label:'Choose a coding resource',search:'learn web development courses HTML CSS JavaScript',options:[
      {name:'MDN Web Docs',style:'Documentation',description:'Clear guides and references for the web platform.',url:'https://developer.mozilla.org/en-US/docs/Learn_web_development'},
      {name:'freeCodeCamp',style:'Hands-on lessons',description:'Practice coding through structured exercises and projects.',url:'https://www.freecodecamp.org/learn/'},
      {name:'The Odin Project',style:'Project-based path',description:'Follow a full-stack curriculum built around projects.',url:'https://www.theodinproject.com/paths'},
      {name:'web.dev',style:'Web platform courses',description:'Study modern web development and performance topics.',url:'https://web.dev/learn'},
      {name:'W3Schools',style:'Quick tutorials',description:'Review examples and introductory web tutorials.',url:'https://www.w3schools.com/'}
    ]},
    { id:'discovery',icon:'clock',color:'orange',title:'Focused research',desc:'Make a specific question part of your schedule, then explore it.',label:'Find research websites',search:'general reference sources books archives research',options:[
      {name:'Wikipedia',style:'Starting overview',description:'Get background and follow references to investigate further.',url:'https://www.wikipedia.org/'},
      {name:'Internet Archive',style:'Digital archive',description:'Explore digitized books, media, and historical materials.',url:'https://archive.org/'},
      {name:'Britannica',style:'Encyclopedia',description:'Read edited overviews of topics, people, and events.',url:'https://www.britannica.com/'},
      {name:'Project Gutenberg',style:'Digital books',description:'Find a large collection of older public-domain books.',url:'https://www.gutenberg.org/'},
      {name:'Google Books',style:'Book discovery',description:'Search within and discover books on your topic.',url:'https://books.google.com/'}
    ]},
    { id:'cyber',icon:'shield',color:'',title:'Cybersecurity practice',desc:'Practice safely in authorized, guided security learning labs.',label:'Compare training labs',search:'authorized cybersecurity training labs web security practice',options:[
      {name:'PortSwigger Web Security Academy',style:'Interactive web labs',description:'Guided web security lessons and deliberately vulnerable labs.',url:'https://portswigger.net/web-security'},
      {name:'TryHackMe',style:'Learning paths',description:'Hands-on security rooms and structured learning content.',url:'https://tryhackme.com/'},
      {name:'CyLab Security Academy',style:'Security challenges',description:'Educational security exercises from the team behind picoCTF.',url:'https://www.picoctf.org/'},
      {name:'OWASP WebGoat',style:'Local training app',description:'An intentionally insecure app for authorized learning exercises.',url:'https://owasp.org/www-project-webgoat/'}
    ]}
  ];
  const categories = Object.assign(Object.create(null), defaultAreas);
  const priorityRank = { high: 0, medium: 1, low: 2 };
  const calendarThemes = { white: 'White', lavender: 'Lavender', 'mist-blue': 'Mist blue' };
  const calendarTheme = value => Object.hasOwn(calendarThemes, value) ? value : 'white';
  const settingsSubmitButtons = '#settings-name-form [type="submit"], #settings-form [type="submit"]';
  const $ = (selector) => document.querySelector(selector);
  const esc = (text) => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ico = (name, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const uid = () => (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const fmtDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const parseDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => fmtDate(new Date());
  const addDays = (iso, days) => { const d = parseDate(iso); d.setDate(d.getDate() + days); return fmtDate(d); };
  const dateLabel = (iso, options = { weekday: 'long', month: 'long', day: 'numeric' }) => parseDate(iso).toLocaleDateString(undefined, options);
  const hours = (minutes) => minutes >= 60 ? `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}m` : ''}` : `${minutes}m`;
  const timeToMins = (time) => { const [h, m] = String(time || '00:00').split(':').map(Number); return h * 60 + m; };
  const minsToTime = (mins) => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  const account = window.dayframeAccount;
  const uiStateKey = `dayframe.uiState.v1.${account?.uid || 'preview'}`;
  const savedUiState = (() => {
    try {
      const value = JSON.parse(localStorage.getItem(uiStateKey) || 'null');
      return value && value.version === 1 && typeof value === 'object' ? value : {};
    } catch { return {}; }
  })();
  const validViews = new Set(['today', 'calendar', 'upcoming', 'all', 'timetable', 'focus', 'resources', 'workspace', 'settings', 'area']);
  const validSavedDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
  // Older v1 snapshots did not record whether the selected date followed today.
  // Migrate those snapshots to the live day once; new snapshots preserve intentional date navigation.
  let selectedDateFollowsToday = savedUiState.selectedDateFollowsToday !== false;
  let calendarMonthFollowsToday = savedUiState.calendarMonthFollowsToday !== false;
  if (!validSavedDate(savedUiState.selectedDate)) selectedDateFollowsToday = true;
  if (typeof savedUiState.calendarMonth !== 'string' || !/^\d{4}-\d{2}$/.test(savedUiState.calendarMonth)) calendarMonthFollowsToday = true;
  const safeStore = DayframeDataSafety.createStore(account?.storage ?? localStorage);
  safeStore.recover(); // Roll back any interrupted multi-key write before reading records.
  const loadJSON = (key, fallback) => safeStore.read(key, fallback);
  let storageFailure = false;
  let appReady = false;
  let migrationPending = false;
  let lastArrangeUndo = null;
  let lastCommitted = null;
  let plannerSavePending = false;
  let rawRecoveryExported = false;
  // Daily Compass V2: opt-in, read-only session preview. No migrations or writes.
  let compassOpen = false, compassDirectionVisible = true, compassDraft = null;
  let lastPlanUndo = null;
  let compassDate = ''; // F3 availability is a saved preference, not an extra daily form.
  const compassChosen = new Set();
  function currentSnapshot() {
    return JSON.parse(JSON.stringify({ tasks:state.tasks, settings:state.settings, focusLog:state.focusLog,
      events:state.events,timetable:state.timetable,plans:state.plans,priorities:state.priorities,areas:categories,hiddenAreas:[...hiddenAreas] }));
  }
  function restoreSnapshot(snapshot) {
    if (!snapshot) return;
    snapshot = structuredClone(snapshot);
    for (const key of ['tasks','settings','focusLog','events','timetable','plans','priorities']) state[key]=snapshot[key];
    for (const key of Object.keys(categories)) delete categories[key];
    Object.assign(categories,snapshot.areas);
    hiddenAreas.clear(); for (const id of snapshot.hiddenAreas) hiddenAreas.add(id);
  }
  function save() {
    compassDraft = null; // Any saved edit invalidates a previously calculated proposal.
    const values = { [STORE_KEY]:state.tasks,[SETTINGS_KEY]:state.settings,[FOCUS_KEY]:state.focusLog,
      [AREAS_KEY]:categories,[HIDDEN_AREAS_KEY]:[...hiddenAreas],[EVENTS_KEY]:state.events,[TIMETABLE_KEY]:state.timetable,[PLANS_KEY]:state.plans,[PRIORITIES_KEY]:state.priorities };
    if (migrationPending) values[MIGRATION_KEY]='1';
    if (safeStore.write(values)) { migrationPending=false; storageFailure=false; lastCommitted=currentSnapshot(); return true; }
    restoreSnapshot(lastCommitted);
    storageFailure=true;
    if (appReady) {
      render();
      toast('Your changes were NOT saved. Existing saved data was preserved; check browser storage.');
    }
    return false;
  }
  async function savePlannerChanges() {
    const previous = lastCommitted;
    if (!save()) return false;
    if (!account) return true;

    // The account store is an in-memory projection. Keep it hidden from edits
    // and restore it if the server rejects the staged change.
    const workspace = $('#account-workspace');
    const controls = [...workspace.children].filter(element => element instanceof HTMLElement && element.id !== 'toast' && !element.inert);
    const previousFocus = document.activeElement;
    plannerSavePending = true;
    controls.forEach(element => { element.inert = true; });
    toast('Saving to your account…', 0);
    try {
      await account.savePlannerChanges(previous, lastCommitted);
      $('#toast').classList.remove('show');
      $('#toast').textContent = '';
      return true;
    } catch (error) {
      restoreSnapshot(previous);
      save();
      render();
      toast(error?.code === 'dayframe/conflict'
        ? 'This item changed in another tab or device. Reload to see the latest version.'
        : 'Could not save to your account. Check your connection and try again.', 8000);
      return false;
    } finally {
      controls.forEach(element => { element.inert = false; });
      plannerSavePending = false;
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    }
  }
  function recoveryBanner() {
    if (!safeStore.issues.length && !storageFailure && !safeStore.conflict) return '';
    const isConcurrent = safeStore.conflict;
    const isCorrupt = safeStore.issues.length > 0;
    const title = isConcurrent ? 'Another Dayframe tab updated your data' :
      isCorrupt ? 'Stored data needs attention' : 'Your latest change was not saved';
    const message = isConcurrent ?
      'This tab stopped saving to avoid overwriting newer changes. Close your other Dayframe tab and reload this page. You can download a raw recovery copy first if needed.' :
      isCorrupt ? 'Some saved Dayframe records could not be read. They have not been overwritten. Download a raw recovery copy before deciding whether to discard damaged values.' :
      'Browser storage may be full or unavailable. Existing stored records were not intentionally replaced. Download a backup before making more changes.';
    return `<section role="alert" class="data-recovery-banner"><strong>${title}</strong>
      <p>${message}</p>
      <button class="outline-button" data-export-recovery="1">Download raw recovery data</button>
      ${isCorrupt && !isConcurrent ? `<button class="outline-button" data-reset-invalid="1">Discard damaged records…</button>` : ''}
    </section>`;
  }
  function downloadRecovery() {
    const payload=JSON.stringify(safeStore.exportRaw(),null,2);
    const blob=new Blob([payload],{type:'application/json'});
    const link=document.createElement('a'); link.href=URL.createObjectURL(blob);link.download=`dayframe-raw-recovery-${today()}.json`;
    link.click(); setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    rawRecoveryExported=true;
    toast('Raw recovery downloaded. Keep it private: it may contain personal tasks and notes.');
  }

  const hiddenAreas = new Set((Array.isArray(loadJSON(HIDDEN_AREAS_KEY, [])) ? loadJSON(HIDDEN_AREAS_KEY, []) : []).filter(id=>Object.hasOwn(defaultAreas,id)));
  for(const id of hiddenAreas) delete categories[id];
  const savedAreas = loadJSON(AREAS_KEY, {});
  if (account) {
    for (const id of Object.keys(defaultAreas)) {
      if (Object.hasOwn(savedAreas ?? {}, id)) continue;
      hiddenAreas.add(id);
      delete categories[id];
    }
  }
  if (savedAreas && typeof savedAreas === 'object' && !Array.isArray(savedAreas)) {
    for (const [id, area] of Object.entries(savedAreas)) if (!hiddenAreas.has(id) && /^[a-z0-9-]{1,70}$/.test(id) && area && typeof area.name === 'string' && area.name.length <= 32 && ['purple','orange','blue','green'].includes(area.color)) categories[id] = {...area,goal:String(area.goal || '').slice(0,240)};
  }
  const makeTask = (title, category, at, duration, priority = 'medium', repeat = 'none', notes = '') => ({ id: uid(), title, category, dueDate: today(), time: at, duration, priority, repeat, notes, reminder: -1, completed: false, completedDates: [] });
  const firstRun = !safeStore.has(STORE_KEY);
  const loadedTasks = loadJSON(STORE_KEY, null);
  const state = {
    tasks: Array.isArray(loadedTasks) ? loadedTasks : [],
    settings: { name: '', clock: '12', availableFrom: '09:00', availableUntil: '18:00', calendarTheme: 'white', ...(firstRun ? { onboardingComplete: false } : {}), ...loadJSON(SETTINGS_KEY, {}) },
    focusLog: Array.isArray(loadJSON(FOCUS_KEY, [])) ? loadJSON(FOCUS_KEY, []) : [],
    events: Array.isArray(loadJSON(EVENTS_KEY, [])) ? loadJSON(EVENTS_KEY, []) : [],
    plans: Array.isArray(loadJSON(PLANS_KEY, [])) ? loadJSON(PLANS_KEY, []) : [],
    priorities: Array.isArray(loadJSON(PRIORITIES_KEY, [])) ? loadJSON(PRIORITIES_KEY, []) : [],
    timetable: Array.isArray(loadJSON(TIMETABLE_KEY, [])) ? loadJSON(TIMETABLE_KEY, []).filter(p => p && typeof p.id === 'string' && typeof p.subject === 'string' && Array.isArray(p.weekdays) && p.weekdays.every(n => Number.isInteger(n) && n >= 0 && n <= 6) && /^\d{2}:\d{2}$/.test(p.time || '') && Number(p.duration) >= 15 && Number(p.duration) <= 480) : [],
    view: validViews.has(savedUiState.view) && (savedUiState.view !== 'area' || Object.hasOwn(categories, savedUiState.activeArea)) ? savedUiState.view : 'today',
    selectedDate: selectedDateFollowsToday ? today() : savedUiState.selectedDate,
    calendarMonth: calendarMonthFollowsToday ? today().slice(0, 7) : savedUiState.calendarMonth,
    activeArea: Object.hasOwn(categories, savedUiState.activeArea) ? savedUiState.activeArea : (Object.keys(categories)[0] || 'personal'),
    search: '',
    focus: {
      duration: Number.isInteger(savedUiState.focusDuration) && savedUiState.focusDuration >= 300 && savedUiState.focusDuration <= 14400 ? savedUiState.focusDuration : 25 * 60,
      remaining: Number.isInteger(savedUiState.focusDuration) && savedUiState.focusDuration >= 300 && savedUiState.focusDuration <= 14400 ? savedUiState.focusDuration : 25 * 60,
      running: false, paused: false, deadline: 0,
      linkedTaskId: typeof savedUiState.focusTaskId === 'string' && Array.isArray(loadedTasks) && loadedTasks.some(task => task?.id === savedUiState.focusTaskId) ? savedUiState.focusTaskId : '',
      taskDate: ''
    }
  };
  function selectDate(date) {
    const next = validSavedDate(date) ? date : today();
    state.selectedDate = next;
    selectedDateFollowsToday = next === today();
  }
  function selectCalendarMonth(month) {
    const next = typeof month === 'string' && /^\d{4}-\d{2}$/.test(month) ? month : today().slice(0, 7);
    state.calendarMonth = next;
    calendarMonthFollowsToday = next === today().slice(0, 7);
  }
  // Temporary UI selection; never confused with completion or persisted.
  const selectedTaskIds = new Set();
  let selectingTasks = false;
  // Keep real user-created tasks and past completion data while neutralizing the old sample content.
  if (!firstRun && !safeStore.has(MIGRATION_KEY)) {
    for (const t of state.tasks) {
      if (t.title === 'Complete one web security lab') Object.assign(t, { title: 'Make progress on an important project', category: 'work', notes: '', duration: 50 });
      if (t.title === 'Research a security concept and write notes') Object.assign(t, { title: 'Study a topic and capture key notes', category: 'learning', duration: 30 });
      if (t.title === 'Language practice — 30 minutes') Object.assign(t, { title: 'Language practice — 20 minutes', duration: 20 });
    }
    migrationPending = true;
  }
  if (state.tasks.some(t => t.category === 'cyber') && !categories.cyber) categories.cyber = { name: 'Cybersecurity', short: 'Cybersecurity', color: 'purple' };
  lastCommitted=currentSnapshot();
  if ((firstRun || migrationPending) && !safeStore.issues.length) save(); // Never overwrite damaged stored data on load.
  let toastHandle = null;
  let timerHandle = null;
  // Ephemeral UI only: never infer task completion from elapsed time.
  let sessionOutcome = null;
  let savingFocusSession = false;
  let focusMode = 'work';
  const BREAK_SECONDS = 5 * 60;

  function toast(message, duration = 3100) {
    if (storageFailure) message = 'Your changes were NOT saved. Existing data was preserved. Check storage and export a recovery copy.';
    const el = $('#toast'); el.textContent = message; el.classList.add('show');
    clearTimeout(toastHandle);
    if (duration) toastHandle = setTimeout(() => el.classList.remove('show'), duration);
  }
  function isDone(task, date) { return task.repeat === 'daily' || task.repeat === 'weekly' ? (task.completedDates || []).includes(date) : !!task.completed; }
  function occurs(task, date) { return task.repeat === 'daily' ? task.dueDate <= date : task.repeat === 'weekly' ? task.dueDate <= date && parseDate(task.dueDate).getDay() === parseDate(date).getDay() : task.dueDate === date; }
  function dailyTasks(date, filtered = true) {
    return state.tasks.filter(t => occurs(t, date) && (!filtered || !state.search || `${t.title} ${t.notes || ''} ${categories[t.category]?.name || ''}`.toLowerCase().includes(state.search.toLowerCase()))).sort((a, b) => {
      if (!!a.time !== !!b.time) return a.time ? -1 : 1;
      if (a.time && b.time && a.time !== b.time) return a.time.localeCompare(b.time);
      return (priorityRank[a.priority] ?? 1) - (priorityRank[b.priority] ?? 1);
    });
  }
  function formatTime(time, clock = state.settings.clock) {
    if (!time) return 'Anytime';
    if (!DayframeDataSafety.validTime(time)) return 'Unscheduled';
    if (clock === '24') return time;
    const [h, m] = time.split(':').map(Number);
    return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
  }
  const formatMinuteTime = minutes => formatTime(minsToTime(minutes % 1440));
  function getGreeting() { const hour = new Date().getHours(); return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'; }
  function progress(tasks, date) { const done = tasks.filter(t => isDone(t, date)).length; return { done, total: tasks.length, percent: tasks.length ? Math.round(done / tasks.length * 100) : 0 }; }
  function isHighImportance(task) {
    return task?.priority === 'high';
  }
  function taskRow(t, date, showPriority = false, showDailyStatus = false) {
    const done = isDone(t, date);
    const cat = categories[t.category] || { name: 'No area', color: 'uncategorized' };
    const selected = selectedTaskIds.has(t.id);
    const isPriority = showPriority && priorityIdsForDate(date).includes(t.id);
    return `<div class="task-row ${done ? 'done' : ''} ${selectingTasks && selected ? 'task-selected' : ''}">
      ${selectingTasks ? `<button class="task-check selecting ${selected ? 'complete' : ''}" data-select-task="${esc(t.id)}" aria-label="${selected ? 'Deselect' : 'Select'} ${esc(t.title)} for deletion" aria-pressed="${selected}">${selected ? ico('check-circle') : ''}</button>` : `<button class="task-check ${done ? 'complete' : ''}" data-toggle="${esc(t.id)}" data-date="${date}" aria-label="${done ? 'Mark incomplete' : 'Mark complete'}: ${esc(t.title)}" aria-pressed="${done}">${done ? ico('check-circle') : ''}</button>`}
      <div class="task-copy" title="${esc(t.notes || t.title)}"><span class="task-title">${esc(t.title)}</span><div class="task-meta"><span class="category-tag ${esc(cat.color)}">${esc(cat.name)}</span><span>${hours(Number(t.duration) || 30)}</span>${t.repeat === 'daily' || t.repeat === 'weekly' ? `<span class="meta-dot"></span><span>${t.repeat === 'weekly' ? 'Weekly' : 'Daily'}</span>` : ''}${showDailyStatus ? `<span class="meta-dot"></span><span class="listing-task-status">${done ? 'Completed' : 'Undone'}</span>` : ''}<span class="meta-dot"></span><span class="priority-indicator ${esc(t.priority)}">${esc(t.priority)}</span></div></div>
      <span class="task-time">${formatTime(t.time)}</span>
      ${showPriority && !selectingTasks && !done && (isPriority || isHighImportance(t)) ? `<button type="button" class="task-priority-button ${isPriority?'is-priority':''}" data-agenda-priority="${esc(t.id)}" data-agenda-date="${date}" aria-pressed="${isPriority}" aria-label="${isPriority?'Remove from':'Make'} priority: ${esc(t.title)}">${isPriority?'★ Priority':'☆ Make priority'}</button>` : ''}
      <button class="edit-task" data-edit="${esc(t.id)}" aria-label="Edit ${esc(t.title)}">${ico('edit')}</button>
    </div>`;
  }
  const eventsOn = date => state.events.filter(e => e.date === date).sort((a,b) => a.time.localeCompare(b.time));
  const weekdayIndex = date => (parseDate(date).getDay() + 6) % 7;
  const periodsOn = (date, forDay = false) => state.timetable.filter(p => p.weekdays.includes(weekdayIndex(date)) && (!forDay || p.showInDay !== false)).sort((a,b) => a.time.localeCompare(b.time) || a.subject.localeCompare(b.subject));
  function periodLabel(p) { return `${formatTime(p.time)} · ${hours(Number(p.duration))}${p.location ? ` · ${esc(p.location)}` : ''}`; }
  function dailyTimetable(date) {
    const periods = periodsOn(date, true);
    if (!periods.length) return '';
    return `<div class="section-heading"><div><h2>From your weekly schedule</h2><span>Recurring commitments</span></div><button class="subtle-button" data-view="timetable">Weekly schedule</button></div><div class="card daily-period-list">${periods.map(p=>`<div class="daily-period"><span class="period-line ${esc(p.color || 'blue')}"></span><div class="daily-period-copy"><strong>${esc(p.subject)}</strong><small>${periodLabel(p)}</small></div><button class="outline-button" data-period-task="${esc(p.id)}" data-period-date="${date}">+ Add a task</button></div>`).join('')}</div>`;
  }
  function eventRow(e) {
    const area = categories[e.category ?? ''];
    return `<div class="event-row"><span class="event-time">${formatTime(e.time)}</span><span class="event-mark"></span><span class="event-copy"><strong>${esc(e.title)}</strong><small>${esc(e.location || `${hours(Number(e.duration))} event`)}${area ? ` · ${esc(area.name)}` : ''}</small></span><button class="edit-task" data-edit-event="${esc(e.id)}" aria-label="Edit event ${esc(e.title)}">${ico('edit')}</button></div>`;
  }
  function taskList(tasks, date, message = 'Nothing planned here yet.', showPriority = false) {
    if (!tasks.length) return `<div class="card task-empty"><div class="empty-icon">${ico('check-circle')}</div><strong>A little breathing room.</strong><p>${esc(message)}</p><button data-add="1">Add a task ${ico('plus')}</button></div>`;
    return `<div class="card task-list">${tasks.map(t => taskRow(t, date, showPriority)).join('')}</div>`;
  }
  function selectionAction() {
    return `<button class="outline-button select-tasks-btn" data-selection-mode="${selectingTasks ? 'off' : 'on'}">${ico('check-circle')} ${selectingTasks ? 'Done managing' : 'Manage tasks'}</button>`;
  }
  function selectionToolbar() {
    if (!selectingTasks) return '';
    const count = selectedTaskIds.size;
    return `<div class="selection-toolbar" role="status"><span>${ico('check-circle')} <strong>${count} selected</strong><small>Select task circles, then choose Delete selected. This does not choose daily priorities.</small></span><button class="danger-button" data-delete-selected="1" ${count ? '' : 'disabled'}>${ico('trash')} Delete selected${count ? ` (${count})` : ''}</button></div>`;
  }
  function clearTaskSelection() { selectingTasks = false; selectedTaskIds.clear(); }
  function weekDays(iso) {
    const d = parseDate(iso); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => { const next = new Date(d); next.setDate(d.getDate() + i); return fmtDate(next); });
  }
  function weekStrip() {
    return `<div class="week-strip" aria-label="Choose a day">${weekDays(state.selectedDate).map(iso => `<button class="day-chip ${iso === state.selectedDate ? 'active' : ''} ${iso === today() ? 'today' : ''} ${dailyTasks(iso, false).length ? 'has-tasks' : ''}" data-date-select="${iso}" aria-pressed="${iso === state.selectedDate}"><span>${dateLabel(iso, { weekday: 'short' })}</span><strong>${parseDate(iso).getDate()}</strong><i></i></button>`).join('')}</div>`;
  }
  function quickCapturePanel() {
    return `<form id="quick-form" class="quick-capture"><span class="quick-capture-icon">${ico('sparkles')}</span><input id="quick-input" aria-label="Describe a task in your own words" placeholder="Try “Go for a walk at 4 PM”" maxlength="200" required /><button type="button" class="voice-button" id="voice-capture" aria-label="Speak a task" title="Speak a task">${ico('mic')}</button><button class="primary-button" type="submit">Plan it ${ico('arrow')}</button><span id="voice-status" class="voice-status" role="status"></span></form><p class="quick-hint">Describe a task. Review it before saving.</p>`;
  }
  function statCard(label, value, sub, icon, color) { return `<div class="stat-card"><div class="stat-top"><span class="stat-label">${label}</span><span class="stat-icon ${color}">${ico(icon)}</span></div><div class="stat-value">${value}</div><div class="stat-foot">${sub}</div></div>`; }
  function rightRail(date, all) {
    const prog = progress(all, date), minutes = all.filter(t => isDone(t, date)).reduce((sum, t) => sum + Number(t.duration || 0), 0);
    const ritualsForDay=all.filter(t => t.repeat === 'daily');
    const routines = ritualsForDay.slice(0, 6);
    const linkedTask = state.tasks.find(task => task.id === state.focus.linkedTaskId);
    const isBreak = focusMode === 'break';
    const focusMinutes = Math.round((isBreak ? BREAK_SECONDS : state.focus.duration) / 60);
    const focusTitle = isBreak ? 'Break' : linkedTask?.title || 'Open session';
    const focusAction = focusSessionLocked() ? 'View focus session' : 'Set focus timer';
    return `<aside class="right-column" aria-label="Daily insights">
      <section class="card right-card progress-card"><h2>Daily progress</h2><div class="progress-circle" style="--progress:${prog.percent}%"><div class="progress-center"><strong>${prog.percent}%</strong><span>completed</span></div></div><div class="progress-footer"><span>Tasks done</span><strong>${prog.done} / ${prog.total}</strong></div><div class="progress-footer" style="border:0;padding-top:7px"><span>Time completed</span><strong>${hours(minutes)}</strong></div></section>
      <section class="card right-card focus-card">
        <h2>Focus Studio ${ico('clock')}</h2>
        <p class="card-subtitle">Set a timer to focus on one thing.</p>
        <div class="focus-card-session"><strong>${esc(focusTitle)}</strong><span>${focusMinutes} min</span></div>
        <button type="button" data-view="focus">${ico('play')} ${focusAction}</button>
      </section>
      <section class="card right-card rituals-card"><h2>Daily Rituals ${ico('check-circle')}</h2><p class="card-subtitle">Tasks you repeat every day, like a walk or a workout.</p><button type="button" class="primary-button ritual-add-button" data-add-ritual="1">+ Create daily ritual</button><div class="routine-list">${routines.length ? routines.map(t => {
        const done=isDone(t,date), selected=priorityIdsForDate(date).includes(t.id), cap=priorityIdsForDate(date).length>=3;
        return `<div class="routine-item ritual-item"><span class="routine-icon ${t.category === 'learning' ? 'gold' : ''}">${ico(t.category === 'learning' ? 'book' : 'check-circle')}</span><div class="routine-item-copy"><strong>${esc(t.title)}</strong><span>${hours(Number(t.duration))} · Repeats every day · ${done?'Done for this day':'Undone'}</span>
        <div class="ritual-actions">${!done && date===today()?`<button type="button" class="ritual-action" data-ritual-start="${esc(t.id)}">Start</button>`:''}
        <button type="button" class="ritual-action" data-ritual-done="${esc(t.id)}" data-ritual-date="${date}">${done?'Undo done':'Mark done'}</button>
        ${!done && (selected || isHighImportance(t))?`<button type="button" class="ritual-action ${selected?'is-priority':''}" data-ritual-priority="${esc(t.id)}" data-ritual-date="${date}" aria-pressed="${selected}" ${!selected&&cap?'disabled title="Three priorities already chosen"':''}>${selected?'★ Priority':'☆ Make priority'}</button>`:''}</div></div></div>`;
      }).join('') : ''}</div>${ritualsForDay.length>routines.length?`<p class="ritual-note">See all ${ritualsForDay.length} rituals in your agenda.</p>`:''}</section>
      <section class="card right-card templates-card"><h2>Quick-start activities</h2><p class="card-subtitle">Suggestions only. Review the details before adding a task.</p>${[
        ['learning', 'Language practice', '20 min · Daily habit', 'book', 'orange'],
        ['study', 'Study session', '45 min · Focused learning', 'school', 'blue'],
        ['wellness', 'Movement break', '15 min · Light exercise', 'heart', '']
      ].map(([key, name, sub, icon, color]) => `<button class="template-row" data-template="${key}"><span class="template-icon ${color}">${ico(icon)}</span><span><strong>${name}</strong><small>${sub}</small></span>${ico('chevron', 'arrow')}</button>`).join('')}</section>
    </aside>`;
  }

  // A change-detection hint, not a security primitive. Stale plans are never silently applied.
  function compassSourceHash(date) {
    const raw=JSON.stringify({
      // Completion is progress, not a schedule change; finishing a task must not invalidate an approved plan.
      tasks:state.tasks.filter(t=>occurs(t,date)).map(t=>[t.id,t.title,t.time,t.duration,t.dueDate,t.repeat,t.priority]),
      events:eventsOn(date).map(e=>[e.id,e.date,e.time,e.duration,e.title]),
      timetable:periodsOn(date).map(p=>[p.id,p.time,p.duration,p.subject,p.weekdays,p.showInDay])
    });
    let hash=2166136261;
    for(let i=0;i<raw.length;i++)hash=Math.imul(hash^raw.charCodeAt(i),16777619);
    return (hash>>>0).toString(16).padStart(8,'0');
  }
  function approvedCompassPlan(date) { return state.plans.find(p=>p.date===date) || null; }
  // Priorities are saved at selection time, independently of optional time plans.
  // Existing V2 approved plans provide a non-destructive fallback on upgrade.
  function priorityIdsForDate(date) {
    const saved=state.priorities.find(row=>row.date===date);
    return saved ? [...saved.taskIds] : [...(approvedCompassPlan(date)?.priorityTaskIds || [])];
  }
  function setPriorityIdsInMemory(date, taskIds) {
    const ids=[...new Set(taskIds)].filter(id=>state.tasks.some(t=>t.id===id && occurs(t,date))).slice(0,3);
    const remaining=state.priorities.filter(row=>row.date!==date);
    if(remaining.length>=730) return false;
    state.priorities=[...remaining,{date,taskIds:ids,updatedAt:new Date().toISOString()}]
      .sort((a,b)=>a.date.localeCompare(b.date));
    return true;
  }
  async function persistPriorityIds(date, taskIds) {
    const current = priorityIdsForDate(date);
    if (taskIds.some(id => {
      if (current.includes(id)) return false;
      const task = state.tasks.find(item => item.id === id);
      return !task || !occurs(task, date) || isDone(task, date);
    })) {
      toast('Choose an unfinished task for this day.');
      return false;
    }
    if (!setPriorityIdsInMemory(date, taskIds)) {
      toast('The saved priority limit has been reached for this browser.');
      return false;
    }
    if (!await savePlannerChanges()) return false;
    const ids = priorityIdsForDate(date);
    const added = ids.filter(id => !current.includes(id)).length;
    if (added) void account?.recordWorkspaceActivity?.('prioritiesSaved', added);
    compassChosen.clear();
    for (const id of priorityIdsForDate(state.selectedDate)) compassChosen.add(id);
    lastPlanUndo=null;
    return true;
  }
  function acceptCompassPlan() {
    const draft=compassDraft,date=state.selectedDate;
    if (!draft || draft.date!==date || draft.error || draft.unplaced.length ||
      ![...draft.sessions,...(draft.pinned||[])].length) return toast('Review a complete plan before saving it.');
    if (date === today() && draft.sessions.some(session => session.start < currentMinute())) {
      compassDraft = null;
      render();
      document.querySelector('.compass-proposal:not(.compass-saved)')?.scrollIntoView({ block: 'nearest' });
      return toast('A suggested time has passed. Review the updated plan before saving.');
    }
    const current=approvedCompassPlan(date);
    const original=state.plans.map(p=>({...p,sessions:p.sessions.map(x=>({...x})),priorityTaskIds:[...p.priorityTaskIds]}));
    const item={date,priorityTaskIds:[...compassChosen],sourceHash:compassSourceHash(date),
      approvedAt:new Date().toISOString(),
      sessions:draft.sessions.map(p=>({taskId:p.id,start:DayframeCompass.fromMin(p.start),duration:p.duration}))};
    // Keep per-date plans separate from the task template/recurrence source of truth.
    const list=state.plans.filter(p=>p.date!==date);
    list.push(item);list.sort((a,b)=>a.date.localeCompare(b.date));
    if(list.length>730) return toast('Saved plan limit reached. Please remove an older plan before saving another.');
    state.plans=list;
    if (!save()) return;
    account?.recordApprovedPlan?.();
    lastPlanUndo={date,previous:original};
    compassDraft=null;
    render();toast(current?'Day plan updated. You can undo this change.':'Day plan saved. You can undo this change.');
    if (!current) account?.install?.afterPlanSaved(3100);
  }
  function undoCompassPlan() {
    if (!lastPlanUndo || lastPlanUndo.date!==state.selectedDate)return;
    const previous=lastPlanUndo.previous;state.plans=previous;
    if (!save()) return;
    lastPlanUndo=null;compassDraft=null;render();toast('Day plan change undone.');
  }
  function removeCompassPlan() {
    const date=state.selectedDate;
    if (!approvedCompassPlan(date))return;
    const original=state.plans.map(p=>({...p,sessions:p.sessions.map(x=>({...x})),priorityTaskIds:[...p.priorityTaskIds]}));
    state.plans=state.plans.filter(p=>p.date!==date);
    if (!save())return;
    lastPlanUndo={date,previous:original};
    compassDraft=null;render();toast('Saved day plan removed. Your tasks and events were not changed.');
  }
  function currentMinute() {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  }
  function suggestCompassDay(date, tasks = state.tasks, selectedIds = priorityIdsForDate(date)) {
    const clock = value => DayframeCompass.toMin(value);
    const usualFrom = state.settings.availableFrom || '09:00';
    const usualUntil = state.settings.availableUntil || '18:00';
    let from = clock(usualFrom), until = clock(usualUntil);
    if (from === null || until === null || until <= from || until - from > 900 || until - from < 15) {
      return {date,error:'Set valid usual available hours in Preferences.',sessions:[],pinned:[],unplaced:[],selectedMinutes:0,availableMinutes:0,overloadMinutes:0};
    }
    if (date === today()) {
      from = Math.max(from, Math.ceil(currentMinute() / 5) * 5);
    }
    // A short or elapsed window should explain the issue, not show a confusing error.
    if (from + 15 > until) return {date,error:'Your usual available hours have ended for this day. Change them in Preferences or choose another day.',sessions:[],pinned:[],unplaced:[],selectedMinutes:0,availableMinutes:0,overloadMinutes:0};
    return DayframeCompass.propose({date,tasks,events:state.events,timetable:state.timetable,
      selectedIds,start:DayframeCompass.fromMin(from),end:DayframeCompass.fromMin(until),gap:10});
  }
  function frequentPrioritySuggestions(date) {
    const totals=new Map();
    // One count per day; ignore future dates and the current day.
    for(const row of state.priorities){
      if(row.date>=date)continue;
      for(const id of new Set(row.taskIds||[]))totals.set(id,(totals.get(id)||0)+1);
    }
    return [...totals].filter(([id,count])=>count>=2 && !priorityIdsForDate(date).includes(id))
      .map(([id,count])=>({task:state.tasks.find(task=>task.id===id),count}))
      .filter(({task})=>isHighImportance(task)&&occurs(task,date)&&!isDone(task,date))
      .sort((a,b)=>b.count-a.count).slice(0,3);
  }
  function renderFrequentPrioritySuggestions(date, rows = frequentPrioritySuggestions(date)) {
    if(!rows.length||priorityIdsForDate(date).length>=3)return '';
    return `<section class="frequent-priorities" aria-label="Frequently chosen priorities"><strong>Suggested priorities</strong><p>You chose these tasks on two or more earlier days. Select one to add it to your priorities.</p><div>${rows.map(({task,count})=>`<button type="button" class="outline-button" data-suggest-priority="${esc(task.id)}">☆ ${esc(task.title)} <small>${count} days</small></button>`).join('')}</div></section>`;
  }
  function renderDailyCompass(date) {
    if (compassDate !== date) {
      compassDate=date;compassChosen.clear();compassDraft=null;
      for(const id of priorityIdsForDate(date)) compassChosen.add(id);
    }
    const open=compassOpen;
    const approved=approvedCompassPlan(date);
    const tasks = dailyTasks(date, false);
    const needsTask = tasks.length === 0 && !approved;
    const action = needsTask
      ? '<button type="button" class="primary-button" data-add="1">Add a task</button>'
      : `<button class="${open ? 'outline-button' : 'primary-button'}" data-compass-open="${open?'no':'yes'}">${open?'Close':'Choose priorities →'}</button>`;
    const basic=`<div class="compass-heading"><div><span class="eyebrow">DAILY COMPASS</span>
      <h2>What matters most ${date===today()?'today':`on ${dateLabel(date,{month:'short',day:'numeric'})}`}?</h2>
      <p>${needsTask ? 'Add a task for this day to start choosing priorities.' : 'Choose up to 3 priorities. Scheduling is optional.'}</p></div>
      ${action}</div>`;
    if (needsTask) return `<section class="card compass-card" aria-label="Daily Compass">${basic}</section>`;

    const samePriorities=!!approved && approved.priorityTaskIds.length===compassChosen.size &&
      approved.priorityTaskIds.every(id=>compassChosen.has(id));
    const approvedFresh=!!approved && approved.sourceHash===compassSourceHash(date) && samePriorities;
    const completedPriorities=approved ? approved.priorityTaskIds.filter(id=>{
      const task=state.tasks.find(t=>t.id===id);
      return task && occurs(task,date) && isDone(task,date);
    }).length : 0;
    const savedSession=approved?.sessions?.[0];
    const savedSessionTask=savedSession && state.tasks.find(t=>t.id===savedSession.taskId);
    const nextPriority=approved?.priorityTaskIds.map(id=>state.tasks.find(t=>t.id===id))
      .find(task=>task && occurs(task,date) && !isDone(task,date));
    const collapsedSummary=approved ? `<div class='compass-saved-peek' aria-label='Saved daily plan summary'>
      <div><strong>${approvedFresh?'Plan saved':'Plan needs review'}</strong>
        <span>${completedPriorities} of ${approved.priorityTaskIds.length} priorities completed</span></div>
      ${!approvedFresh?'<p class="compass-warn">Your schedule changed. Review this plan before following its times.</p>':
        savedSessionTask?`<small>${formatTime(savedSession.start)} · ${esc(savedSessionTask.title)} · Suggested session</small>`:''}
      ${approvedFresh && approved.priorityTaskIds.length>0 && completedPriorities===approved.priorityTaskIds.length?
        '<p class="compass-done-note">Your priorities for this day are complete.</p>':''}
    </div>` : '';
    // A priority is a deliberate choice, never inferred from what remains unfinished.
    // Saved priority cards are visually distinct from the full daily agenda.
    const savedIds=priorityIdsForDate(date);
    const selectedTasks=savedIds.map(id=>state.tasks.find(t=>t.id===id))
      .filter(t=>t && occurs(t,date));
    const candidates = tasks.filter(t => !isDone(t, date));
    const cards=selectedTasks.map((t,index)=>{
      const done=isDone(t,date);
      const when=t.time ? `Scheduled ${formatTime(t.time)}` : 'Not scheduled';
      return `<article class="compass-priority-card ${done?'done':''}">
        <div class="compass-priority-top"><span class="compass-priority-number">${index+1}</span>
          <div><strong>${esc(t.title)}</strong><small>${Number(t.duration)} minutes · ${when} · ${done?'Completed':'Undone'}</small></div></div>
        <div class="compass-priority-actions">
          ${!done && date===today() ? `<button class="primary-button" data-compass-focus="${esc(t.id)}">Start focus →</button>` : ''}
          ${!done && !t.time ? '<button class="outline-button" data-compass-find="1">See suggested time</button>' : ''}
          ${!done && t.time ? `<button class="outline-button" data-compass-edit="${esc(t.id)}">Change time</button>` : ''}
          <button class="outline-button" data-priority-remove="${esc(t.id)}" aria-label="Remove ${esc(t.title)} from priorities">Remove priority</button>
        </div></article>`;
    }).join('');
    const prioritySection=`<section class="compass-pinned" aria-label="Your selected priorities">
      <div class="compass-quick-heading"><h3>My priorities for this day</h3><span>${selectedTasks.length} of 3 chosen</span></div>
      ${cards ? `<div class="compass-priority-list">${cards}</div>` :
        '<p class="compass-muted">Choose a task to pin it here.</p>'}
      ${selectedTasks.length && selectedTasks.every(t=>isDone(t,date))?'<p class="compass-done-note">Your selected priorities are complete. You do not need to choose more.</p>':''}
    </section>`;
    if (!open) {
      const space=Math.max(0,3-selectedTasks.length);
      const suggestions = frequentPrioritySuggestions(date);
      const suggestionIds = new Set(suggestions.map(({task}) => task.id));
      const otherCandidates = candidates.filter(task => isHighImportance(task) && !savedIds.includes(task.id) && !suggestionIds.has(task.id)).slice(0, space);
      const quick = otherCandidates.length ? `<div class="compass-quick-priorities">
        <div class="compass-quick-heading"><h3>Quick Picks</h3></div>
        <div class="compass-quick-list">${otherCandidates.map(task => `<div class="compass-quick-choice">
          <div><strong>${esc(task.title)}</strong><small>${formatTime(task.time)} · ${esc(categories[task.category]?.name || 'No area')}</small></div>
          <span class="priority-indicator high">High</span>
          <button type="button" class="quick-pick-star" data-quick-priority="${esc(task.id)}" aria-label="Make priority: ${esc(task.title)}" title="Make priority"><span aria-hidden="true">☆</span></button>
        </div>`).join('')}</div>
      </div>` : '';
      return `<section class="card compass-card" aria-label="Daily Compass">${basic}${prioritySection}${renderFrequentPrioritySuggestions(date, suggestions)}${collapsedSummary}${quick}</section>`;
    }
    const actualTasks=[...compassChosen].map(id=>candidates.find(t=>t.id===id)).filter(Boolean);
    const commitments=DayframeCompass.fixedCommitments({date,tasks:state.tasks,events:state.events,timetable:state.timetable});
    const externalCommitments=commitments.filter(c=>c.kind!=='scheduled-task');
    const scheduledTaskCount=commitments.length-externalCommitments.length;
    // Suggestions are computed automatically, in memory; only the approval button writes a plan.
    // Fixed tasks/events/periods remain untouched by the scheduling engine.
    const planned=actualTasks.length ? (compassDraft && compassDraft.date===date ? compassDraft : (compassDraft=suggestCompassDay(date))) : null;

    const directionNext=selectedTasks.find(t=>!isDone(t,date));
    const directionText=directionNext ? directionNext.time
      ? `${directionNext.title} is scheduled for ${formatTime(directionNext.time)}. Open Focus Studio when you're ready.`
      : `${directionNext.title} needs ${Number(directionNext.duration)} minutes. Want Dayframe to find an available time?`
      : selectedTasks.length ? 'Your selected priorities are complete.' : '';
    const direction = compassDirectionVisible && directionText ? `<div class="compass-direction"><div><small>DAILY DIRECTION · OPTIONAL</small>
      <p>${esc(directionText)}</p></div><button class="linkbtn" data-compass-hide="yes">Hide</button></div>` : '';
    const availabilityInfo = `<div class="availability-summary compass-availability">
      <strong>Available hours</strong><span>${availableHoursLabel(state.settings.availableFrom, state.settings.availableUntil)}</span>
      <button type="button" class="availability-edit" data-compass-settings="1" aria-label="Edit available hours">Edit</button>
    </div>`;
    const candidateCards = candidates.length ? `<fieldset class="compass-choices"><legend>Unfinished tasks for this day</legend><p class="compass-muted">Choose up to three to add to your priorities.</p>
      ${candidates.map(t=>`<label class="compass-choice"><input type="checkbox" data-compass-choice="${esc(t.id)}" ${compassChosen.has(t.id)?'checked':''}>
      <span><strong>${esc(t.title)}</strong><small>${Number.isInteger(Number(t.duration))&&Number(t.duration)>0?`${Number(t.duration)} minutes`:'Duration not confirmed'} · ${t.time?'Scheduled '+formatTime(t.time):'Flexible'} · ${esc(categories[t.category]?.name || 'Personal')} · ${esc(t.priority||'medium')} priority</small></span></label>`).join('')}
      </fieldset>` : `<p class="compass-muted">No unfinished tasks for this day.</p>`;

    const savedPanel = approved ? `<section class="compass-proposal compass-saved" aria-label="Saved day plan">
      <h3>Saved day plan <span>${approvedFresh?'Approved':'Review needed'}</span></h3>
      ${!approvedFresh?'<p class="compass-warn">Your tasks or fixed commitments changed since this plan was approved. Preview again before relying on these times.</p>':''}
      ${approved.sessions.map(slot=>{
        const task=state.tasks.find(t=>t.id===slot.taskId);
        return `<div class="compass-session"><div><strong>${esc(task?.title||'Task no longer available')}</strong>
          <small>${formatTime(slot.start)}–${formatMinuteTime(DayframeCompass.toMin(slot.start) + slot.duration)} · Saved for this date</small></div>
          ${approvedFresh&&task&&date===today()?`<button class="outline-button" data-compass-focus="${esc(slot.taskId)}">Focus on this →</button>`:''}</div>`;

      }).join('')}
      ${approved.priorityTaskIds.filter(id=>!approved.sessions.some(slot=>slot.taskId===id)).map(id=>{
        const task=state.tasks.find(t=>t.id===id);
        return `<div class="compass-session compass-already-set"><div><strong>${esc(task?.title||'Task no longer available')}</strong>
        <small>${task?.time?formatTime(task.time):'Time not available'} · Already on your schedule when approved</small></div>
        ${approvedFresh&&task&&date===today()?`<button class="outline-button" data-compass-focus="${esc(id)}">Focus on this →</button>`:''}</div>`;
      }).join('')}
      <div class="compass-plan-actions"><button class="outline-button" data-compass-remove="1">Remove saved plan</button>
        ${lastPlanUndo?.date===date?'<button class="outline-button" data-compass-undo="1">Undo last change</button>':''}</div>
      <p class="compass-muted">Your task templates and appointments remain unchanged.</p>
    </section>` : (lastPlanUndo?.date===date?'<div class="compass-plan-actions"><button class="outline-button" data-compass-undo="1">Undo plan removal</button></div>':'');
    const proposed=planned ? `<section class="compass-proposal" aria-live="polite"><h3>Suggested times <span>Review before saving</span></h3>
      ${planned.error ? `<p class="compass-warn">${esc(planned.error)}</p>` : `
      <p class="compass-muted">${planned.selectedMinutes} flexible minutes to place · ${planned.availableMinutes} minutes open before buffers</p>
      ${planned.overloadMinutes?`<p class="compass-warn">Not everything fits your usual availability. You can adjust your hours in Preferences or select fewer priorities.</p>`:''}

      ${(planned.pinned||[]).map(row=>`<div class="compass-session compass-already-set"><div><strong>${esc(row.title)}</strong><small>${formatMinuteTime(row.start)} · Already on your schedule, unchanged</small></div>
        ${date===today()?`<button class="outline-button" data-compass-focus="${esc(row.id)}">Focus on this →</button>`:''}</div>`).join('')}
      ${planned.sessions.map(row=>`<div class="compass-session"><div><strong>${esc(row.title)}</strong><small>${formatMinuteTime(row.start)}–${formatMinuteTime(row.end)} · ${esc(row.reason)}</small></div>
        ${date===today()?`<button class="outline-button" data-compass-focus="${esc(row.id)}">Focus on this →</button>`:''}</div>`).join('')}
      ${planned.unplaced.map(row=>`<p class="compass-warn"><strong>${esc(row.title)}:</strong> ${esc(row.reason)}</p>`).join('')}
      ${(planned.unplaced.length || planned.overloadMinutes) && compassChosen.size>1 ? '<button class="outline-button" data-compass-adjust="1">Try a lighter plan →</button>' : ''}
      ${!planned.sessions.length&&!planned.unplaced.length&&!(planned.pinned||[]).length?'<p class="compass-muted">No activity needs a new time right now.</p>':''}

      ${!planned.unplaced.length && !planned.error && [...planned.sessions,...(planned.pinned||[])].length ?
        '<button class="primary-button compass-accept" data-compass-accept="1">Save this day plan</button>' :
        '<p class="compass-muted">Adjust the plan to place all selected tasks before saving.</p>'}
      <p class="compass-muted">Nothing is saved until you approve. Your existing task times, routines and appointments will not be moved.</p>`}
    </section>` : '';
    return `<section class="card compass-card" aria-label="Daily Compass">${basic}${prioritySection}${renderFrequentPrioritySuggestions(date)}${direction}
      <div class="compass-grid"><div>${candidateCards}</div><div><h3>Already committed</h3>
      ${externalCommitments.length ? externalCommitments.slice(0,5).map(c=>`<div class="compass-fixed"><strong>${esc(c.title)}</strong><small>${formatMinuteTime(c.start)}–${formatMinuteTime(c.end)} · ${esc(c.kind==='timetable'?'Timetable':c.kind==='event'?'Event':'Scheduled task')}</small></div>`).join('') : '<p class="compass-muted">No calendar events or timetable periods recorded for this day.</p>'}
      ${scheduledTaskCount?`<p class="compass-muted">${scheduledTaskCount} task${scheduledTaskCount===1?' is':'s are'} already scheduled and protected.</p>`:''}
      ${availabilityInfo}${actualTasks.length?'':'<p class="compass-muted">Choose a priority to get suggested times.</p>'}</div></div>${savedPanel}${proposed}
    </section>`;
  }
  function renderToday() {
    const date = state.selectedDate, tasks = dailyTasks(date), all = dailyTasks(date, false), p = progress(tasks, date);
    const planned = tasks.reduce((n, t) => n + Number(t.duration || 0), 0) + periodsOn(date, true).reduce((n, p) => n + Number(p.duration || 0), 0);
    const focusMins = state.focusLog.filter(s => s.date === date).reduce((n, s) => n + s.minutes, 0);
    const selectedIsToday = date === today();
    return `<div class="content-grid"><div class="main-column"><section class="welcome"><div class="eyebrow">YOUR DAILY COMMAND CENTER</div><div class="welcome-row"><div><h1>${selectedIsToday ? `${getGreeting()}${state.settings.name ? `, ${esc(state.settings.name)}` : ''} <span aria-hidden="true">✳</span>` : dateLabel(date, { weekday: 'long', month: 'long', day: 'numeric' })}</h1></div><label class="date-jump">${ico('calendar')}<span aria-hidden="true">${dateLabel(date, { month: 'short', day: 'numeric', year: 'numeric' })}</span><input id="date-picker-inline" class="date-input" type="date" value="${date}" aria-label="Jump to date" /></label></div>${weekStrip()}</section>${quickCapturePanel()}
      <div class="stats-grid">${statCard('Tasks completed', `${p.done}<small> / ${p.total}</small>`, 'For the selected day', 'check-circle', 'lilac')}${statCard('Time planned', `${hours(planned)}`, 'Tasks and commitments', 'clock', 'peach')}${statCard('Focus logged', `${hours(focusMins)}`, 'Finished focus sessions', 'sparkles', 'mint')}</div>
      ${renderDailyCompass(date)}
      <div class="section-heading"><div><h2>${selectedIsToday ? "Today's agenda" : 'Daily agenda'}</h2><span>${tasks.length} activities ${state.search ? ' · Search results' : ''}</span></div><div class="section-tools">${selectionAction()}<button class="outline-button" data-auto-plan="1" title="Preview times for one-time unscheduled tasks">${ico('sparkles')} Auto-arrange</button>${lastArrangeUndo ? `<button class="outline-button" data-undo-arrange="1">Undo arrangement</button>` : ''}<button class="subtle-button" data-add="1">+ Add task</button></div></div>${selectionToolbar()}${taskList(tasks, date, 'No tasks for this day yet.', true)}
      ${dailyTimetable(date)}<div class="section-heading"><h2>Calendar events</h2><div class="section-tools"><button class="subtle-button" data-view="calendar">View calendar</button><button class="outline-button" data-add-event="1">${ico('plus')} Event</button></div></div>${eventsOn(date).length ? `<div class="card event-list">${eventsOn(date).map(eventRow).join('')}</div>` : `<div class="empty-event"><span>${ico('calendar')} No events on this date</span><button data-add-event="1">+ Add an event</button></div>`}
    </div>${rightRail(date, all)}</div>`;
  }
  // Calendar's two presentations share the same stored task and event records.
  // The month grid is the default; the second tab is a chronological briefing.
  let calendarMode = savedUiState.calendarMode === 'upcoming' ? 'upcoming' : 'month';
  let savingCalendarTheme = false;

  function renderCalendarColorPicker() {
    const current = calendarTheme(state.settings.calendarTheme);
    return `<details class="calendar-color-picker">
      <summary class="outline-button calendar-color-trigger" aria-label="Calendar color"><span aria-hidden="true"></span>Color</summary>
      <div class="calendar-color-panel">
        <div class="calendar-color-options" role="group" aria-label="Calendar colors" aria-busy="${savingCalendarTheme}">
          ${Object.entries(calendarThemes).map(([theme, label]) => `<button type="button" class="calendar-color-option"
            data-set-calendar-theme="${theme}" aria-pressed="${theme === current}"${savingCalendarTheme ? ' aria-disabled="true"' : ''}>
            <span class="calendar-color-sample" data-calendar-theme="${theme}" aria-hidden="true"><i></i></span>
            <span class="calendar-color-label">${label}<span class="calendar-color-check" aria-hidden="true">✓</span></span>
          </button>`).join('')}
        </div>
        <p class="calendar-color-status" role="status">${account?.preferencesUnavailable ? 'Reload to edit calendar color.' : ''}</p>
      </div>
    </details>`;
  }

  function updateCalendarColorPicker(message) {
    const card = $('.calendar-card');
    if (!card) return;
    const current = calendarTheme(state.settings.calendarTheme);
    card.dataset.calendarTheme = current;
    const options = card.querySelector('.calendar-color-options');
    options.setAttribute('aria-busy', String(savingCalendarTheme));
    for (const button of options.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.setCalendarTheme === current));
      if (savingCalendarTheme) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
    }
    card.querySelector('.calendar-color-status').textContent = message;
  }

  async function chooseCalendarColor(theme) {
    if (savingCalendarTheme || plannerSavePending || !Object.hasOwn(calendarThemes, theme) ||
        theme === calendarTheme(state.settings.calendarTheme)) return;
    if (account?.preferencesUnavailable) return;
    savingCalendarTheme = true;
    updateCalendarColorPicker('Saving…');
    let message = '';
    try {
      await account?.savePreferences?.({ calendarTheme: theme });
      state.settings.calendarTheme = theme;
      if (!save()) throw new Error('Could not update the calendar');
    } catch {
      message = 'Could not save color. Try again.';
    } finally {
      savingCalendarTheme = false;
      updateCalendarColorPicker(message);
    }
  }

  let listingMode = savedUiState.listingMode === 'events' ? 'events' : 'tasks';
  let uiStateRestored = false;
  let uiStateScrollTimer = null;
  function persistWorkspaceUiState(scrollY = window.scrollY) {
    if (!uiStateRestored) return;
    const snapshot = {
      version: 1,
      view: state.view,
      selectedDate: state.selectedDate,
      calendarMonth: state.calendarMonth,
      selectedDateFollowsToday,
      calendarMonthFollowsToday,
      activeArea: state.activeArea,
      listingMode,
      calendarMode,
      focusTaskId: state.focus.linkedTaskId,
      focusDuration: state.focus.duration,
      scrollY: Number.isFinite(scrollY) ? Math.max(0, Math.round(scrollY)) : 0
    };
    try { localStorage.setItem(uiStateKey, JSON.stringify(snapshot)); }
    catch { /* Interface restoration is best-effort and must never block planning. */ }
  }
  window.addEventListener('scroll', () => {
    if (!uiStateRestored) return;
    clearTimeout(uiStateScrollTimer);
    uiStateScrollTimer = setTimeout(() => persistWorkspaceUiState(), 140);
  }, { passive: true });
  window.addEventListener('pagehide', () => persistWorkspaceUiState());
  let lastObservedLocalDate = today();
  function syncLocalDay() {
    const current = today();
    if (current === lastObservedLocalDate) return;
    lastObservedLocalDate = current;
    if (selectedDateFollowsToday || state.selectedDate === current) {
      state.selectedDate = current;
      selectedDateFollowsToday = true;
    }
    const currentMonth = current.slice(0, 7);
    if (calendarMonthFollowsToday || state.calendarMonth === currentMonth) {
      state.calendarMonth = currentMonth;
      calendarMonthFollowsToday = true;
    }
    if (appReady) render();
  }
  window.addEventListener('focus', syncLocalDay);
  window.addEventListener('pageshow', syncLocalDay);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncLocalDay(); });
  function calendarViewTabs() {
    return `<div class="calendar-view-tabs" role="group" aria-label="Calendar views">
      <button type="button" data-calendar-mode="month" aria-pressed="${calendarMode === 'month'}" class="${calendarMode === 'month' ? 'selected' : ''}">Calendar</button>
      <button type="button" data-calendar-mode="upcoming" aria-pressed="${calendarMode === 'upcoming'}" class="${calendarMode === 'upcoming' ? 'selected' : ''}">Upcoming <span>· Next 14 Days</span></button>
    </div>`;
  }
  function calendarUpcomingPresentation() {
    const start = today();
    const end = addDays(start, 13);
    const seenRecurring = new Set();
    const groups = Array.from({ length: 14 }, (_, i) => {
      const date = addDays(start, i);
      // Upcoming is a complete look-ahead, never filtered by unrelated task searches.
      // Repeating routines are summarized at their next occurrence, not printed 14 times.
      const tasks = dailyTasks(date, false).filter(task => {
        if (task.repeat === 'none') return true;
        if (seenRecurring.has(task.id)) return false;
        seenRecurring.add(task.id);
        return true;
      });
      return { date, events: eventsOn(date), tasks };
    }).filter(group => group.events.length || group.tasks.length);
    const rows = group => {
      const items = [
        ...group.events.map(event => ({ kind: 'event', item: event })),
        ...group.tasks.map(task => ({ kind: 'task', item: task }))
      ].sort((a,b) => (a.item.time || '99:99').localeCompare(b.item.time || '99:99'));
      return items.map(({kind,item}) => {
        if (kind === 'event') return `<div class="calendar-upcoming-row"><span class="upcoming-mark event"></span><div class="calendar-upcoming-copy"><strong>${esc(item.title)}</strong><small>Event · ${formatTime(item.time)}</small></div><button class="outline-button" data-edit-event="${esc(item.id)}" aria-label="Edit event ${esc(item.title)}">View</button></div>`;
        const done = isDone(item, group.date);
        const recurring = item.repeat !== 'none' ? ` · ${esc(item.repeat)} routine, next occurrence` : '';
        return `<div class="calendar-upcoming-row"><span class="upcoming-mark task"></span><div class="calendar-upcoming-copy"><strong>${esc(item.title)}</strong><small>${item.time ? `Scheduled task · ${formatTime(item.time)}` : 'To-do due · Anytime'}${recurring} · ${done ? 'Completed' : 'Undone'}</small></div><button class="outline-button" data-edit="${esc(item.id)}" aria-label="Edit task ${esc(item.title)}">View</button></div>`;
      }).join('');
    };
    return `<section class="calendar-upcoming" aria-label="Upcoming activities over the next 14 days">
      <div class="upcoming-intro"><div><div class="eyebrow">LOOKING AHEAD</div><h2>Upcoming · Next 14 Days</h2><p>${dateLabel(start,{month:'short',day:'numeric'})} – ${dateLabel(end,{month:'short',day:'numeric',year:'numeric'})} · Your upcoming tasks and events, all in one place.</p></div></div>
      ${groups.length ? groups.map(group=>`<section class="card calendar-upcoming-day"><div class="calendar-upcoming-day-title"><h3>${group.date === start ? 'Today' : dateLabel(group.date,{weekday:'long',month:'short',day:'numeric'})}</h3><span>${group.tasks.length} ${group.tasks.length === 1 ? 'task' : 'tasks'} · ${group.events.length} ${group.events.length === 1 ? 'event' : 'events'}</span></div>${rows(group)}</section>`).join('') : '<div class="card calendar-upcoming-empty"><strong>A little breathing room.</strong><p>No tasks or events are due in the next 14 days. Activities outside this period remain in Calendar.</p></div>'}
      <p class="calendar-upcoming-footnote">Recurring routines appear once at their next occurrence. Completing a focus session does not mark a task complete.</p>
    </section>`;
  }
  function renderUpcoming() {
    const days = Array.from({ length: 14 }, (_, i) => addDays(today(), i));
    const groups = days.map(date => ({ date, tasks: dailyTasks(date, false), events: eventsOn(date) })).filter(g => g.tasks.length || g.events.length);
    return `<div class="list-page"><section class="page-intro"><div class="eyebrow">LOOKING AHEAD</div><div class="page-header-row"><div><h1>Upcoming days</h1><p>See your tasks and events for the next two weeks.</p></div><button class="primary-button" data-add-event="1">${ico('plus')} Add event</button></div></section><div class="task-manage-row">${selectionAction()}</div>${selectionToolbar()}${groups.length ? groups.map(g => `<div class="group-header"><h2>${g.date === today() ? 'Today' : dateLabel(g.date)}</h2><span>${g.tasks.length} tasks · ${g.events.length} events</span></div>${g.events.length ? `<div class="card event-list upcoming-events">${g.events.map(eventRow).join('')}</div>` : ''}${g.tasks.length ? taskList(g.tasks, g.date) : ''}`).join('') : taskList([], state.selectedDate, 'There are no tasks or events in the next two weeks.')}</div>`;
  }

  // Keep the month markers compact. The selected date shows its complete schedule.
  const calendarTasks = date => dailyTasks(date, false).filter(t => t.repeat === 'none');
  function calendarTimedTaskRow(task, date) {
    const now = new Date();
    const passed = date < today() || (date === today() && timeToMins(task.time) + task.duration <= now.getHours() * 60 + now.getMinutes());
    const status = isDone(task, date) ? ' · Completed' : passed ? ' · Still open' : '';
    return `<div class="event-row calendar-task-event"><span class="event-time">${formatTime(task.time)}</span><span class="event-mark task-mark"></span><span class="event-copy"><strong>${esc(task.title)}</strong><small>Scheduled task${status}</small></span><button class="edit-task" data-edit="${esc(task.id)}" aria-label="Edit task ${esc(task.title)}">${ico('edit')}</button></div>`;
  }
  function calendarPeriodRow(period) {
    return `<div class="event-row calendar-period-event"><span class="event-time">${formatTime(period.time)}</span><span class="event-mark task-mark"></span><span class="event-copy"><strong>${esc(period.subject)}</strong><small>Weekly schedule${period.location ? ` · ${esc(period.location)}` : ''}</small></span><button class="edit-task" data-edit-period="${esc(period.id)}" aria-label="Edit period ${esc(period.subject)}">${ico('edit')}</button></div>`;
  }
  function renderCalendar() {
    const intro = `<section class="page-intro"><div class="eyebrow">MAKE SPACE FOR LIFE</div><div class="page-header-row"><div><h1>Calendar</h1><p>See your scheduled tasks and commitments together.</p></div><div class="schedule-actions"><button class="outline-button" data-view="timetable">Weekly schedule</button><button class="primary-button" data-add-event="1">${ico('plus')} Add event</button></div></div></section>`;
    if (calendarMode === 'upcoming') return intro + calendarViewTabs() + calendarUpcomingPresentation();
    const first = parseDate(`${state.calendarMonth}-01`);
    const offset = (first.getDay() + 6) % 7;
    const days = Array.from({length:42}, (_, i) => addDays(fmtDate(first), i-offset));

    const monthName = first.toLocaleDateString(undefined, {month:'long',year:'numeric'});
    const date = state.selectedDate;
    const selectedTasks = dailyTasks(date, false);
    const scheduled = [
      ...eventsOn(date).map(item => ({item, row: eventRow(item)})),
      ...selectedTasks.filter(task => task.time).map(item => ({item, row: calendarTimedTaskRow(item, date)})),
      ...periodsOn(date).map(item => ({item, row: calendarPeriodRow(item)}))
    ].sort((a, b) => a.item.time.localeCompare(b.item.time));
    const due = selectedTasks.filter(task => !task.time && task.repeat === 'none');
    const selectedRituals = selectedTasks.some(task => !task.time && task.repeat !== 'none');
    const selectedPlan=approvedCompassPlan(state.selectedDate);
    const planNeedsReview=!!selectedPlan && selectedPlan.sourceHash!==compassSourceHash(state.selectedDate);
    // A saved Compass suggestion is NOT a timed calendar appointment. Keep it distinct.
    const planIndicator=selectedPlan ? `<div class="calendar-plan-status" aria-label="Daily Compass plan status">
      <strong>${planNeedsReview?'Day plan needs review':'Day plan saved'}</strong>
      <small>${selectedPlan.sessions.length} suggested ${selectedPlan.sessions.length===1?'session':'sessions'} · Separate from fixed calendar appointments.</small>
    </div>` : '';
    const scheduleRows = scheduled.map(entry => entry.row).join('');
    return `${intro}${calendarViewTabs()}
      <div class="calendar-layout"><section class="card calendar-card" data-calendar-theme="${calendarTheme(state.settings.calendarTheme)}"><div class="calendar-header"><h2>${monthName}</h2><div>${renderCalendarColorPicker()}<button data-calendar-today="1" class="outline-button">Today</button><button class="icon-button" data-month-shift="-1" aria-label="Previous month">${ico('chevron')}</button><button class="icon-button" data-month-shift="1" aria-label="Next month">${ico('chevron')}</button></div></div><div class="calendar-grid">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => `<span class="calendar-weekday">${d}</span>`).join('')}${days.map(date => { const tasks = calendarTasks(date), events = eventsOn(date); return `<button class="calendar-day ${date.slice(0,7) !== state.calendarMonth ? 'outside' : ''} ${date === state.selectedDate ? 'selected' : ''} ${date === today() ? 'is-today' : ''}" data-calendar-date="${date}" aria-label="${dateLabel(date)}: ${events.length} events and ${tasks.length} one-time tasks" aria-pressed="${date === state.selectedDate}"><strong>${parseDate(date).getDate()}</strong><span class="calendar-dots">${events.length ? '<i class="event-dot"></i>' : ''}${tasks.length ? '<i class="task-dot"></i>' : ''}</span></button>`; }).join('')}</div><div class="calendar-legend"><span><i class="event-dot"></i> Events</span><span><i class="task-dot"></i> One-time tasks</span></div></section><aside class="card selected-day"><div class="eyebrow">SELECTED DAY</div><h2>${dateLabel(state.selectedDate)}</h2><div class="selected-day-actions"><button class="outline-button calendar-plan-link" data-calendar-plan="1">${priorityIdsForDate(state.selectedDate).length?'Review priorities →':'Choose priorities →'}</button><button class="outline-button" data-add-event="1">+ Event</button><button class="outline-button" data-add="1">+ Task</button></div>${planIndicator}<h3>Schedule${scheduled.length ? ` <span class="schedule-count">· ${scheduled.length}</span>` : ''}</h3>${scheduled.length ? `<div class="selected-day-schedule">${scheduleRows}</div>` : '<p class="compact-info">No timed items for this date.</p>'}<h3>To-dos due</h3>${due.length ? due.map(t => `<button class="calendar-task calendar-due-task" data-edit="${esc(t.id)}" aria-label="Edit task ${esc(t.title)}"><span class="space-dot ${esc(categories[t.category]?.color || 'purple')}"></span><span>${esc(t.title)}</span><small>Anytime ${isDone(t, state.selectedDate) ? '· Completed' : ''}</small></button>`).join('') : '<p class="compact-info">No one-time tasks due.</p>'}${selectedRituals ? '<p class="calendar-ritual-note">Untimed rituals stay in <strong>My Day</strong>.</p>' : ''}</aside></div>`;
  }
  function renderTimetable() {
    const weekdays = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
    const slots = [...new Set(state.timetable.map(p=>p.time))].sort();
    const subjects = new Set(state.timetable.map(p=>p.subject.trim().toLowerCase())).size;
    const sessions = state.timetable.reduce((total,p)=>total+p.weekdays.length,0);
    const table = `<div class="timetable-scroll"><table class="school-timetable"><thead><tr><th scope="col">Time</th>${weekdays.map(d=>`<th scope="col">${d}</th>`).join('')}</tr></thead><tbody>${slots.map(time=>`<tr><th scope="row"><strong>${formatTime(time)}</strong></th>${weekdays.map((day,index)=>{const periods=state.timetable.filter(p=>p.time===time&&p.weekdays.includes(index));return `<td>${periods.length?periods.map(p=>`<button class="class-period ${esc(p.color || 'blue')}" data-edit-period="${esc(p.id)}" aria-label="Edit ${esc(p.subject)} on ${day}"><strong>${esc(p.subject)}</strong><span>${hours(Number(p.duration))}${p.location ? ` · ${esc(p.location)}` : ''}</span><small>Edit commitment ${ico('edit')}</small></button>`).join(''):'<span class="empty-period" aria-label="No period">—</span>'}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div>`;
    return `<section class="page-intro"><button class="subtle-button schedule-back" data-view="calendar">Back to Calendar</button><div class="page-header-row"><div><h1>Weekly schedule</h1><p>Set a time once for commitments that repeat each week.</p></div><button class="primary-button" data-add-period="1">${ico('plus')} Add commitment</button></div></section><div class="timetable-summary"><span>${ico('calendar')} <strong>${subjects}</strong> commitments</span><span>${ico('clock')} <strong>${sessions}</strong> weekly occurrences</span><span>${ico('calendar')} Repeats every week</span></div>${slots.length?table:`<div class="card timetable-welcome"><div class="timetable-welcome-icon">${ico('calendar')}</div><h2>Add a recurring commitment</h2><p>Use this optional schedule for a regular class, work shift, workout, or appointment. Choose one or more weekdays.</p><button class="primary-button" data-add-period="1">${ico('plus')} Add your first commitment</button></div>`}<div class="timetable-help"><div>${ico('check-circle')} <strong>Keep your time free.</strong> Daily Compass plans around these commitments.</div><p>Use “Show in My Day” to see a commitment on the days it occurs.</p></div>`;
  }
  function renderDateGroups(items, getDate, renderRows, emptyMessage, includeEmptyDays = true) {
    const current = today();
    const yesterday = addDays(current, -1);
    const byDate = new Map([[current, []], [yesterday, []]]);
    for (const item of items) {
      const date = getDate(item);
      if (!byDate.has(date)) byDate.set(date, []);
      byDate.get(date).push(item);
    }
    const otherDates = [...byDate.keys()].filter(date => date !== current && date !== yesterday);
    const dates = [current, yesterday,
      ...otherDates.filter(date => date < yesterday).sort().reverse(),
      ...otherDates.filter(date => date > current).sort()
    ];
    const dateFormat = new Intl.DateTimeFormat('en-GB', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
    return dates.filter(date => includeEmptyDays || byDate.get(date).length).map(date => {
      const rows = byDate.get(date);
      const relativeDay = date === current ? 'Today' : date === yesterday ? 'Yesterday' : '';
      return `<div class="card listing-date-group">
        <h3 class="listing-date-heading">${ico('calendar')}<span>
          ${relativeDay ? `<span class="listing-relative-day">${relativeDay}</span>` : ''}
          <time datetime="${esc(date)}">${dateFormat.format(parseDate(date))}</time>
        </span></h3>
        ${rows.length ? renderRows(rows, date) : `<p class="listing-empty-day">${emptyMessage}</p>`}
      </div>`;
    }).join('');
  }
  function renderTaskDateGroups(tasks, { includeEmptyDays = true, showAllStatuses = false } = {}) {
    const current = today();
    const yesterday = addDays(current, -1);
    const rows = tasks.flatMap(task => {
      if (task.repeat !== 'daily' && task.repeat !== 'weekly') return [{task, date: task.dueDate}];
      // Show recent schedules and recorded completions without filling the page with every repeat.
      const dates = new Set((task.completedDates || []).filter(date => date < current));
      if (occurs(task, yesterday)) dates.add(yesterday);
      const start = task.dueDate > current ? task.dueDate : current;
      const offset = task.repeat === 'weekly' ? (weekdayIndex(task.dueDate) - weekdayIndex(start) + 7) % 7 : 0;
      dates.add(addDays(start, offset));
      return [...dates].map(date => ({task, date}));
    });
    rows.sort((a, b) => (a.task.time || '99:99').localeCompare(b.task.time || '99:99') ||
      (priorityRank[a.task.priority] ?? 1) - (priorityRank[b.task.priority] ?? 1));
    return renderDateGroups(rows, row => row.date,
      (dayRows, date) => `<div class="task-list">${dayRows.map(({task}) =>
        taskRow(task, date, false, showAllStatuses || date <= current)
      ).join('')}</div>`, 'No tasks scheduled.', includeEmptyDays);
  }
  function renderEventDateGroups(events, includeEmptyDays = true) {
    return renderDateGroups(events, event => event.date,
      rows => `<div class="event-list">${rows.map(eventRow).join('')}</div>`, 'No events scheduled.', includeEmptyDays);
  }
  function renderAll() {
    const search = state.search.toLowerCase();
    const showingTasks = listingMode === 'tasks';
    const items = showingTasks
      ? state.tasks.filter(task => `${task.title} ${task.notes || ''} ${categories[task.category]?.name || ''}`.toLowerCase().includes(search))
      : state.events.filter(event => `${event.title} ${event.location || ''} ${categories[event.category ?? '']?.name || ''}`.toLowerCase().includes(search))
        .sort((a, b) => a.time.localeCompare(b.time));
    const label = showingTasks ? 'Tasks' : 'Events';
    const rows = search && items.length === 0
      ? `<p class="compact-info">No ${listingMode} match your search.</p>`
      : showingTasks ? renderTaskDateGroups(items) : renderEventDateGroups(items);
    return `<div class="list-page"><section class="page-intro"><h1>Tasks &amp; events</h1>
      <div class="listing-controls">
        <div class="listing-filter" role="group" aria-label="Filter tasks and events">
          <button type="button" data-listing-mode="tasks" aria-pressed="${showingTasks}" aria-controls="listing-results">Tasks</button>
          <button type="button" data-listing-mode="events" aria-pressed="${!showingTasks}" aria-controls="listing-results">Events</button>
        </div>
        <button type="button" class="primary-button listing-add" ${showingTasks ? 'data-add="1"' : 'data-add-event="1"'}>${ico('plus')} Add ${showingTasks ? 'task' : 'event'}</button>
      </div></section>
      <section id="listing-results" class="listing-section" aria-labelledby="listing-title">
        <div class="listing-heading"><h2 id="listing-title">${label} <small>${items.length}</small></h2>${showingTasks ? selectionAction() : ''}</div>
        ${showingTasks ? selectionToolbar() : ''}
        ${rows}
      </section>
    </div>`;
  }
  function renderSessionOutcome() {
    if (!sessionOutcome) return '';
    if (sessionOutcome.type === 'pending') return `<section class="card focus-outcome" role="status">
      ${savingFocusSession ? 'Saving your session…' : '<p>Could not save your focus session.</p><button type="button" class="primary-button" data-session-action="retry">Retry saving</button>'}</section>`;
    if (sessionOutcome.type==='break') return `<section class="card focus-outcome" role="status"><h3>Break finished</h3><p>Ready when you are. Your work is still here.</p><div class="focus-outcome-actions"><button class="primary-button" data-session-action="return">Return to focus</button></div></section>`;
    const linked = state.tasks.find(task => task.id === sessionOutcome.taskId);
    const available = linked && !isDone(linked, sessionOutcome.date);
    const summary = `${sessionOutcome.minutes} min focused${sessionOutcome.taskName ? ` on ${esc(sessionOutcome.taskName)}` : ''}`;
    return `<section class="card focus-outcome" aria-labelledby="focus-outcome-title">
      <h2 id="focus-outcome-title">${summary}</h2>
      ${available ? '<p>Did you finish this task?</p>' : ''}
      <div class="focus-outcome-actions">
        ${available ? '<button class="primary-button" data-session-action="complete">Mark task done</button>' : ''}
        <button class="${available ? 'outline-button' : 'primary-button'}" data-session-action="continue">Keep working</button>
        <button class="quiet-button" data-session-action="break">Take a 5-minute break</button>
      </div></section>`;
  }
  function renderFocusPriorities(priorities, date, activeId, canSelect) {
    const done = priorities.filter(task => isDone(task, date)).length;
    const rows = priorities.map(task => {
      const completed = isDone(task, date);
      const selected = !completed && task.id === activeId;
      const content = `<span class="focus-priority-marker" aria-hidden="true">${completed || selected ? '✓' : ''}</span>
        <span class="focus-priority-title">${esc(task.title)}</span>${completed ? '<small>Done</small>' : ''}`;
      return `<li>${canSelect && !completed
        ? `<button type="button" class="focus-priority-row" data-choose-focus-task="${esc(task.id)}" aria-pressed="${selected}">${content}</button>`
        : `<div class="focus-priority-row${completed ? ' is-done' : ''}">${content}</div>`}</li>`;
    }).join('');
    return `<section class="focus-priorities" aria-labelledby="focus-priorities-title">
      <header><h2 id="focus-priorities-title" tabindex="-1">Today’s priorities</h2>
        ${priorities.length ? `<span>${done} of ${priorities.length} done</span>` : ''}</header>
      ${priorities.length ? `<ul>${rows}</ul>`
        : canSelect ? '<button type="button" class="outline-button" data-open-focus-compass>Choose in Daily Compass</button>' : ''}
    </section>`;
  }
  async function sessionAction(action) {
    if (action==='skip' && focusMode==='break' && !sessionOutcome) {
      clearInterval(timerHandle);state.focus.running=false;state.focus.paused=false;focusMode='work';sessionOutcome=null;state.focus.remaining=state.focus.duration;render();return;
    }
    if (!sessionOutcome || state.focus.running) return;
    if (action === 'retry' && sessionOutcome.type === 'pending') return saveCompletedFocusSession();
    if (action==='complete' && sessionOutcome.type==='work') {
      const t=state.tasks.find(t=>t.id===sessionOutcome.taskId);
      if (plannerSavePending) return;
      if (!t || isDone(t,sessionOutcome.date)) {
        sessionOutcome=null;state.focus.linkedTaskId='';render();
        ($('#focus-priorities-title') || $('#timer-toggle'))?.focus();
        return;
      }
      if (t.repeat==='daily'||t.repeat==='weekly') t.completedDates=[...new Set([...(t.completedDates||[]),sessionOutcome.date])].sort();
      else t.completed=true;
      if (!await savePlannerChanges()) return;
      sessionOutcome=null;focusMode='work';state.focus.remaining=state.focus.duration;
      state.focus.linkedTaskId='';
      render();
      ($('#focus-priorities-title') || $('#timer-toggle'))?.focus();
      toast('Task complete. Your progress is up to date.');
      return;
    }
    if (action==='continue'&&sessionOutcome.type==='work') {
      sessionOutcome=null;focusMode='work';state.focus.remaining=state.focus.duration;render();
      $('#timer-toggle')?.focus();
      return;
    }
    if (action==='break'&&sessionOutcome.type==='work') {
      sessionOutcome=null;focusMode='break';state.focus.remaining=BREAK_SECONDS;render();return;
    }
    if (action==='return'&&sessionOutcome.type==='break') {
      sessionOutcome=null;focusMode='work';state.focus.remaining=state.focus.duration;render();
    }
  }
  // One focused task per uninterrupted session. Paused sessions retain the task binding.
  function focusSessionLocked() {
    return state.focus.running || state.focus.paused || !!sessionOutcome || focusMode==='break' ||
      (focusMode==='work' && state.focus.remaining < state.focus.duration);
  }
  function prepareFocusTask(task) {
    if (!task || focusSessionLocked()) return false;
    state.focus.linkedTaskId=task.id;
    const minutes=Number(task.duration);
    if (Number.isInteger(minutes) && minutes>=5 && minutes<=240) {
      state.focus.duration=minutes*60;
      state.focus.remaining=minutes*60;
    }
    return true;
  }
  const FOCUS_PRESETS = [15, 25, 45];
  function canPickFocusTask(task, date) {
    return !isDone(task, date) && ((task.repeat !== 'daily' && task.repeat !== 'weekly') || occurs(task, date));
  }
  function focusSessionRows(sessions) {
    return sessions.map(session => {
      const date = parseDate(session.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      const timestamp = session.time ? `${date} · ${formatTime(session.time)}` : date;
      return `<li class="focus-history-row"><span class="focus-session-check" aria-label="Session logged">${ico('check-circle')}</span>
        <span class="focus-history-copy"><strong>${esc(session.label || 'Focus session')}</strong>
        <time datetime="${esc(session.date + (session.time ? 'T' + session.time : ''))}">${esc(timestamp)}</time></span>
        <span class="focus-session-duration">${session.minutes} min</span></li>`;
    }).join('');
  }
  function renderFocus() {
    const date = today();
    const todaySessions = state.focusLog.filter(session => session.date === date).reverse();
    const todayMinutes = todaySessions.reduce((sum, session) => sum + session.minutes, 0);
    const recent = state.focusLog.slice(-5).reverse();
    const priorityIds = priorityIdsForDate(date);
    const available = state.tasks.filter(task => canPickFocusTask(task, date));
    const priorities = priorityIds.map(id => state.tasks.find(task => task.id === id))
      .filter(task => task && occurs(task, date));
    const selectablePriorities = priorities.filter(task => canPickFocusTask(task, date));
    const others = available.filter(task => !priorityIds.includes(task.id));
    const active = state.tasks.find(task => task.id === state.focus.linkedTaskId);
    const locked = focusSessionLocked();
    const onBreak = focusMode === 'break';
    const paused = !state.focus.running && !sessionOutcome && state.focus.paused;
    const minutes = state.focus.duration / 60;
    const custom = !FOCUS_PRESETS.includes(minutes);
    const showingResult = Boolean(sessionOutcome);
    const option = (id, label) => `<button class="focus-option" type="button" data-choose-focus-task="${esc(id)}"
      aria-pressed="${(active?.id || '') === id}">${esc(label)}</button>`;
    return `<section class="page-intro focus-intro"><h1>Focus Studio</h1></section>
    <div class="focus-layout focus-studio-layout">
      ${showingResult ? renderSessionOutcome() : ''}
      ${(!locked || (sessionOutcome?.type === 'work' && priorities.length))
        ? renderFocusPriorities(priorities, date, active?.id, !locked) : ''}
      ${showingResult ? '' : `<section class="timer-panel focus-studio-timer" aria-label="Focus timer"
          data-focus-state="${onBreak ? 'break' : state.focus.running ? 'active' : 'ready'}">
        <button id="choose-focus-task" class="focus-task-trigger" type="button" aria-haspopup="dialog" ${locked ? 'disabled' : ''}>
          <span class="focus-task-icon">${ico('clock')}</span><span class="focus-task-label"><span>${onBreak ? 'Break' : 'Focus on'}</span>
          <strong>${onBreak ? 'Rest and recharge' : esc(active?.title || 'Open session')}</strong></span>${locked ? '' : ico('chevron', 'focus-chevron')}
        </button>
        <div class="timer-ring" id="timer-ring"><div class="timer-ring-inner"><div id="timer-display" class="timer-display" role="timer"></div></div></div>
        ${onBreak ? '' : `<div class="timer-presets" role="group" aria-label="Focus duration">
          ${FOCUS_PRESETS.map(value => `<button type="button" class="timer-preset" data-timer-preset="${value}" aria-pressed="${value === minutes}" ${locked ? 'disabled' : ''}>${value} min</button>`).join('')}
          <button type="button" class="timer-preset" id="choose-focus-duration" aria-haspopup="dialog" aria-pressed="${custom}" ${locked ? 'disabled' : ''}>${custom ? minutes + ' min' : 'Custom'}</button>
        </div>`}
        <div class="timer-actions">
          <button class="primary-button" id="timer-toggle" type="button">${ico(state.focus.running ? 'pause' : 'play')}
            ${state.focus.running ? 'Pause' : paused ? 'Resume' : onBreak ? 'Start break' : 'Start focus'}</button>
          ${paused ? '<button class="outline-button" type="button" id="timer-reset">Reset</button>' : ''}
        </div>
        ${!onBreak && (state.focus.running || paused)
          ? '<button class="quiet-button focus-end-session" type="button" id="timer-end">End session</button>' : ''}
        ${state.focus.running ? '<p class="focus-running-note">Keep this tab open while the timer runs.</p>' : ''}
        ${onBreak ? '<button class="outline-button focus-skip-break" data-session-action="skip">Skip break</button>' : ''}
      </section>`}
      <aside class="focus-history" aria-label="Focus history">
        ${account?.focusHistoryUnavailable ? '<p class="focus-running-note" role="status">Could not load saved sessions. Reload to try again.</p>' : ''}
        ${todaySessions.length ? `<details class="focus-today" id="focus-today-history" ${$('#focus-today-history')?.open ? 'open' : ''}>
          <summary><span>${ico('clock')} Completed today</span><span>${todayMinutes} min ${ico('chevron', 'focus-chevron')}</span></summary>
          <ul>${focusSessionRows(todaySessions)}</ul>
        </details>` : `<div class="focus-today"><div class="focus-today-empty"><span>${ico('clock')} Completed today</span><span>0 min</span></div></div>`}
        ${recent.length ? `<details class="focus-recent" id="focus-recent-history" ${$('#focus-recent-history')?.open ? 'open' : ''}>
          <summary><span>Recent sessions</span>${ico('chevron', 'focus-chevron')}</summary>
          <ul>${focusSessionRows(recent)}</ul>
        </details>` : ''}
      </aside>
    </div>
    <dialog class="focus-sheet" id="focus-task-sheet" aria-labelledby="focus-task-title">
      <header><h2 id="focus-task-title">Focus on</h2><form method="dialog"><button class="icon-button" type="submit" aria-label="Close task picker">${ico('close')}</button></form></header>
      ${option('', 'Open session')}
      <h3>Today’s priorities</h3>
      ${selectablePriorities.length ? selectablePriorities.map(task => option(task.id, task.title)).join('') :
        '<button class="focus-option focus-compass-link" type="button" data-open-focus-compass>Choose in Daily Compass</button>'}
      ${others.length ? `<h3>Other tasks</h3>${others.map(task => option(task.id, task.title)).join('')}` : ''}
    </dialog>
    <dialog class="focus-sheet" id="focus-duration-sheet" aria-labelledby="focus-duration-title">
      <header><h2 id="focus-duration-title">Custom duration</h2><form method="dialog"><button class="icon-button" type="submit" aria-label="Close duration picker">${ico('close')}</button></form></header>
      <form id="custom-focus-form" class="focus-custom-form">
        <label for="custom-focus-minutes">Minutes</label>
        <input id="custom-focus-minutes" type="number" min="5" max="240" step="1" inputmode="numeric"
          value="${minutes}" required aria-describedby="custom-focus-hint" autofocus>
        <small id="custom-focus-hint">5–240 minutes</small>
        <button type="submit" class="primary-button">Set duration</button>
      </form>
    </dialog>`;
  }
  function renderResources() {
    const hasCyberInterest = state.tasks.some(t => t.category === 'cyber' || /cybersecurity|penetration test|web security/i.test(t.title));
    const resources = resourceCatalog.filter(r => r.id !== 'cyber' || hasCyberInterest);
    const topics = [...new Set(state.tasks.filter(t => !t.completed).slice(-4).map(t => t.title))].slice(0, 3);
    state.resourceTopics = topics;
    return `<section class="page-intro"><div class="eyebrow">CURIOSITY IS A SUPERPOWER</div><h1>Explore & learn</h1><p>Compare resources and choose what suits the way you like to learn.</p></section><form id="research-form" class="research-bar"><input id="research-query" type="search" name="q" aria-label="Research search" maxlength="200" placeholder="What would you like to research today?" required /><button class="primary-button" type="submit">${ico('search')} Search web</button></form>${topics.length ? `<div class="topic-section"><h2>Inspired by your tasks</h2><div class="topic-chips">${topics.map((topic,i) => `<button data-topic-choice="${i}">${ico('search')} ${esc(topic)} ${ico('chevron')}</button>`).join('')}</div></div>` : ''}<details class="resource-catalog"><summary>Browse resource catalog</summary><div class="resource-grid">${resources.map(r => `<article class="card resource-card"><span class="resource-card-icon ${r.color}">${ico(r.icon)}</span><h3>${r.title}</h3><p>${r.desc}</p><button class="resource-open" data-resource="${r.id}">${r.label} ${ico('arrow')}</button></article>`).join('')}</div><div class="learning-banner"><div><div class="eyebrow" style="color:#c1bdff">YOUR GROWTH, ON THE CALENDAR</div><h3>Turn curiosity into a daily habit.</h3><p>Plan language practice, study, or exercise around your life. The next small step is what counts.</p></div><button data-template="learning">+ Add 20-minute habit</button></div></details>`;
  }
  function openResourceChoices(resource) {
    if (!resource) return;
    $('#resource-title').textContent = `Explore ${resource.title.toLowerCase()}`;
    $('#resource-subtitle').textContent = resource.desc || 'Choose one of the following websites to explore.';
    $('#resource-options').innerHTML = resource.options.map(option => `<a class="provider-option" href="${esc(option.url)}" target="_blank" rel="noopener noreferrer"><div class="provider-main"><strong>${esc(option.name)}</strong><span class="provider-style">${esc(option.style)}</span></div><p>${esc(option.description)}</p><span class="provider-open">Visit website ${ico('external')}</span></a>`).join('');
    $('#resource-more-link').href = `https://www.google.com/search?q=${encodeURIComponent(resource.search || resource.title + ' learning resources')}`;
    $('#resource-backdrop').hidden = false;
    document.body.style.overflow = 'hidden';
    $('#close-resource').focus();
  }
  function openTopicChoices(topic) {
    const q = encodeURIComponent(topic);
    openResourceChoices({title:topic, desc:'Pick the kind of source you want to explore for this task.', search:`${topic} tutorials resources`, options:[
      {name:'Google Search',style:'Web resources',description:'See tutorials and guides from different websites.',url:`https://www.google.com/search?q=${q}`},
      {name:'YouTube',style:'Videos',description:'Look for video lessons and demonstrations.',url:`https://www.youtube.com/results?search_query=${q}`},
      {name:'Google Scholar',style:'Academic sources',description:'Look for papers and scholarly articles on this topic.',url:`https://scholar.google.com/scholar?q=${q}`},
      {name:'Wikipedia',style:'Background overview',description:'Begin with an overview and follow references.',url:`https://en.wikipedia.org/w/index.php?search=${q}`}
    ]});
  }
  function closeResourceChoices() { $('#resource-backdrop').hidden = true; document.body.style.overflow = ''; }
  function renderWorkspace() {
    const count = state.tasks.length, completed = state.tasks.filter(t => t.completed || (t.completedDates || []).length).length;
    const upcomingEvents = [...state.events].filter(e=>e.date>=today()).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)).slice(0,3);
    return `<section class="page-intro"><div class="eyebrow">YOUR PERSONAL CORNER</div><h1>Your workspace</h1><p>One place to see the things you are organizing in Dayframe.</p></section>
      <div class="workspace-hero card"><div class="workspace-avatar">${esc((state.settings.name || 'Y').charAt(0).toUpperCase())}</div><div><div class="eyebrow">PERSONAL WORKSPACE</div><h2>${state.settings.name ? `${esc(state.settings.name)}'s space` : 'Your space'}</h2><p>Customize your routine, keep track of your activities, and make it yours.</p></div><div class="workspace-actions"><button class="outline-button" data-open-settings="1">${ico('settings')} Open settings</button></div></div>
      <div class="workspace-overview"><div class="card workspace-stat"><span>My tasks</span><strong>${count}</strong><button data-view="all">View all ${ico('arrow')}</button></div><div class="card workspace-stat"><span>Tasks with progress</span><strong>${completed}</strong><button data-view="today">Open My day ${ico('arrow')}</button></div><div class="card workspace-stat"><span>Calendar events</span><strong>${state.events.length}</strong><button data-view="calendar">View calendar ${ico('arrow')}</button></div></div>
      <div class="workspace-panels"><section class="card workspace-panel"><div class="section-heading"><h2>My areas</h2><button class="subtle-button" data-open-area="1">+ Add area</button></div><p>These are your categories. You decide what belongs in your planner.</p><div class="workspace-area-list">${Object.entries(categories).map(([id,c])=>`<button data-category="${esc(id)}"><i class="space-dot ${esc(c.color)}"></i><span>${esc(c.name)}</span>${ico('chevron')}</button>`).join('')}</div></section><section class="card workspace-panel"><div class="section-heading"><h2>Upcoming events</h2><button class="subtle-button" data-view="calendar">Calendar</button></div>${upcomingEvents.length ? upcomingEvents.map(e=>`<div class="workspace-event"><span>${dateLabel(e.date,{month:'short',day:'numeric'})}</span><strong>${esc(e.title)}</strong><small>${formatTime(e.time)}</small></div>`).join('') : '<p>No upcoming events yet. Add your next appointment in Calendar.</p>'}</section></div>`;
  }
  const areaIdeas = {
    learning: [ ['20-minute language practice','Practice a language for 20 minutes',20,'daily'], ['Study a chapter','Study one chapter and write notes',45,'none'], ['Weekly revision','Review what I learned this week',30,'weekly'] ],
    work: [ ['Next project milestone','Make progress on the next project milestone',45,'none'], ['Plan tomorrow’s work','Choose tomorrow’s work priorities',15,'daily'], ['Weekly review','Review project progress and next steps',30,'weekly'] ],
    personal: [ ['Daily reset','Plan errands and personal priorities',15,'daily'], ['Make an appointment','Arrange an upcoming appointment',20,'none'], ['Weekly life admin','Review personal plans for the week',30,'weekly'] ],
    wellness: [ ['Movement break','Take a gentle movement break',15,'daily'], ['Walk outside','Go for a walk',20,'daily'], ['Weekly wellbeing check-in','Review my wellbeing habits',20,'weekly'] ]
  };
  function ideasForArea(id) {
    const name = categories[id]?.name || 'this area';
    const normalized = name.toLowerCase();
    const key = areaIdeas[id] ? id : /school|university|language|study|learn|exam/.test(normalized) ? 'learning' : /fitness|health|exercise|gym/.test(normalized) ? 'wellness' : /office|project|client|business|work/.test(normalized) ? 'work' : null;
    return key ? areaIdeas[key] : [[`Make progress in ${name}`,`Spend focused time on ${name}`,30,'none'],['Plan the next step',`Plan my next step in ${name}`,15,'none'],['Build a weekly routine',`Review my progress in ${name}`,20,'weekly']];
  }
  function renderAreaDashboard() {
    const id = state.activeArea, area = categories[id];
    if (!area) return `<div class="card task-empty"><strong>This area is no longer available.</strong><button data-view="workspace">View your workspace</button></div>`;
    const name = esc(area.name);
    const tasks = state.tasks.filter(task => task.category === id);
    const events = state.events.filter(event => event.category === id).sort((a, b) => a.time.localeCompare(b.time));
    const ideas = ideasForArea(id);
    return `<div class="area-dashboard">
      <section class="card area-hero">
        <div class="area-heading"><span class="area-hero-icon ${esc(area.color)}">${ico('grid')}</span><div><div class="eyebrow">MY AREAS</div><h1>${name}</h1>${area.goal ? `<p>${esc(area.goal)}</p>` : ''}</div></div>
        <div class="area-hero-buttons"><button class="outline-button" data-edit-area="${esc(id)}">${ico('edit')} Customize</button><button class="outline-button" data-delete-area="${esc(id)}">${ico('trash')} Delete area</button></div>
      </section>
      <section class="listing-section" aria-labelledby="area-tasks">
        <div class="page-header-row"><h2 id="area-tasks">Tasks in ${name} <small>${tasks.length}</small></h2><button class="primary-button" data-add-area-task="${esc(id)}">${ico('plus')} Add task</button></div>
        ${tasks.length ? renderTaskDateGroups(tasks, { includeEmptyDays: false, showAllStatuses: true }) : `<p class="compact-info">No tasks in ${name} yet.</p>`}
      </section>
      <section class="listing-section" aria-labelledby="area-events">
        <div class="page-header-row"><h2 id="area-events">Events in ${name} <small>${events.length}</small></h2><button class="outline-button" data-add-event="1">${ico('plus')} Add event</button></div>
        ${events.length ? renderEventDateGroups(events, false) : `<p class="compact-info">No events in ${name} yet.</p>`}
      </section>
      <details class="card area-section area-idea-panel"><summary>Ideas for ${name}</summary><div class="area-ideas">${ideas.map((idea, i) => `<button data-area-idea="${i}"><span>${ico('sparkles')}</span><strong>${esc(idea[0])}</strong>${ico('plus')}</button>`).join('')}</div></details>
    </div>`;
  }
  function render() {
    const titles = { today: 'My day', calendar: 'Calendar', upcoming: 'Upcoming', all: 'Tasks & events', timetable: 'Weekly schedule', focus: 'Focus studio', resources: 'Explore & learn', workspace:'Your workspace', settings: 'Settings', area:categories[state.activeArea]?.name || 'My area' };
    const showingSettings = state.view === 'settings';
    account?.install?.setMyDay(state.view === 'today');
    $('#settings-page').hidden = !showingSettings;
    $('#view-content').hidden = showingSettings;
    if (showingSettings) $('#settings-btn').setAttribute('aria-current', 'page');
    else $('#settings-btn').removeAttribute('aria-current');
    if (!showingSettings) $('#view-content').innerHTML = recoveryBanner() + ({ today: renderToday, calendar: renderCalendar, upcoming: renderUpcoming, all: renderAll, timetable: renderTimetable, focus: renderFocus, resources: renderResources, workspace: renderWorkspace, area:renderAreaDashboard }[state.view] || renderToday)();
    $('#breadcrumb-current').textContent = titles[state.view];
    // Other views have their own in-page actions.
    $('#add-task-top').style.display = state.view === 'today' ? '' : 'none';
    document.querySelectorAll('[data-view]').forEach(el => el.classList.toggle('active', el.dataset.view === state.view));
    $('#spaces-nav').innerHTML = Object.entries(categories).map(([id, c]) => `<div class="space-item"><button data-category="${esc(id)}" class="${state.view==='area'&&state.activeArea===id?'selected':''}"><i class="space-dot ${esc(c.color)}"></i><span>${esc(c.name)}</span></button><button class="space-edit" data-edit-area="${esc(id)}" aria-label="Customize ${esc(c.name)}" title="Customize area">${ico('edit')}</button></div>`).join('');
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time';
    $('#timezone-badge').textContent = tz.split('/').pop().replaceAll('_', ' ') + ' time';
    $('#profile-name').textContent = state.settings.name ? `${state.settings.name}'s workspace` : 'Your workspace';
    $('#avatar').textContent = state.settings.name ? state.settings.name.charAt(0).toUpperCase() : 'Y';
    if (state.view === 'focus') updateTimerDisplay();
    persistWorkspaceUiState();
  }
  const onboardingScreen = $('#onboarding-screen');
  const workspaceSurface = $('#account-workspace');
  const onboardingMinutes = [10, 25, 45];
  const firstDaySuggestions = {
    learning: ['Review one topic and write three takeaways', 'Practise a language', 'Outline one assignment'],
    work: ['List the next three steps for a project', 'Draft the first section of a document', 'Clear one outstanding work task'],
    personal: ['Catch up on email', 'Book an appointment', 'Plan one thing for tomorrow'],
    wellness: ['Go for a walk', 'Do a short stretch', 'Set aside a few minutes to unwind']
  };
  let onboarding;

  function openOnboarding() {
    onboarding = { step: 1, areas: [], area: '', areaName: '', title: '', duration: 25, repeat: false, draftId: uid() };
    workspaceSurface.hidden = true;
    onboardingScreen.hidden = false;
    renderOnboarding();
  }

  function finishOnboarding() {
    onboardingScreen.hidden = true;
    workspaceSurface.hidden = false;
    if (!document.hidden) void account?.recordWorkspaceActivity?.();
  }

  function onboardingArea(selected = onboarding.area) {
    if (selected !== 'custom') return { id: selected, name: (categories[selected] || defaultAreas[selected])?.name };
    const name = onboarding.areaName.trim();
    const existing = Object.entries(categories).find(([, area]) => area.name.toLowerCase() === name.toLowerCase());
    return { id: existing?.[0], name: existing?.[1].name || name };
  }

  function onboardingPlan() {
    const date = today();
    const area = onboardingArea();
    const title = onboarding.title.trim();
    const existing = state.tasks.find(task => area.id === task.category && occurs(task, date) && !isDone(task, date) &&
      task.title.trim().toLowerCase() === title.toLowerCase());
    const task = existing || { ...makeTask(title, area.id || 'area-preview', '', onboarding.duration, 'medium',
      onboarding.repeat ? 'daily' : 'none'), id: onboarding.draftId };
    return { area, task, date, existing };
  }

  function starterTimeHint(minutes) {
    if (minutes === 10) return 'Aim for a first step you can finish quickly, like outlining or gathering what you need.';
    if (minutes === 45) return 'Choose one outcome you can work on without switching tasks.';
    return 'Give one small task your attention for a short focus session.';
  }

  function renderStarterIdeas(area) {
    const suggestions = Object.hasOwn(firstDaySuggestions, area.id) ? firstDaySuggestions[area.id] :
      ['Pick one thing to prepare', 'Write the next step for this goal'];
    return suggestions.map(title => `<button type="button" class="outline-button" data-starter-idea="${esc(title)}">${esc(title)}</button>`).join('');
  }

  function renderOnboarding() {
    const { step } = onboarding;
    const headers = ['What would you like to plan?', 'Add your first task', 'Your first task is ready'];
    let body;
    let actions;
    if (step === 1) {
      const options = [...Object.entries({ ...defaultAreas, ...categories }).map(([id, area]) => [id, area.name]), ['custom', 'Create your own area']];
      const custom = onboarding.areas.includes('custom');
      body = `<p>Choose one or more areas to get started. You can add more later.</p>
        <fieldset class="starter-area-grid"><legend class="sr-only">Areas to plan</legend>
        ${options.map(([id, name]) => `<label class="starter-option"><input type="checkbox" name="area" value="${esc(id)}" ${onboarding.areas.includes(id) ? 'checked' : ''}><span>${esc(name)}</span></label>`).join('')}</fieldset>
        <label class="starter-field" id="starter-custom-area" ${custom ? '' : 'hidden'}>Name your area
          <input name="areaName" value="${esc(onboarding.areaName)}" maxlength="32" ${custom ? 'required' : 'disabled'} placeholder="e.g. Household"></label>`;
    } else if (step === 2) {
      const area = onboardingArea();
      const areaPicker = onboarding.areas.length > 1
        ? `<label class="starter-field">Area for this task
            <select name="priorityArea" required>${onboarding.areas.map(id => `<option value="${esc(id)}" ${id === onboarding.area ? 'selected' : ''}>${esc(onboardingArea(id).name)}</option>`).join('')}</select></label>`
        : `<p class="starter-hint">Area · ${esc(area.name)}</p>`;
      body = `<p>What’s one thing you’d like to move forward today?</p>
        <label class="starter-field">Your first task<input id="starter-task" name="title" required maxlength="120" value="${esc(onboarding.title)}" placeholder="e.g. Catch up on email"></label>
        ${areaPicker}
        <div id="starter-ideas" class="starter-ideas" aria-label="Optional task ideas">${renderStarterIdeas(area)}</div>
        <fieldset class="starter-time"><legend>How much time can you give it?</legend>
          <div class="starter-choices">${onboardingMinutes.map(minutes => `<label class="starter-option"><input type="radio" name="duration" value="${minutes}" ${minutes === onboarding.duration ? 'checked' : ''}><span>${minutes} min</span></label>`).join('')}</div>
        </fieldset>
        <p id="starter-time-hint" class="starter-hint" aria-live="polite">${starterTimeHint(onboarding.duration)}</p>
        <label class="starter-repeat"><input type="checkbox" name="repeat" ${onboarding.repeat ? 'checked' : ''}> Repeat this task daily</label>`;
    } else if (step === 3) {
      const { task, area, date, existing } = onboardingPlan();
      onboarding.reviewDate = date;
      body = `<p>${esc(dateLabel(date))} · One task</p>
        <div class="starter-plan">
          <span>${esc(area.name)} · ${task.duration} minutes${task.repeat === 'daily' ? ' · Daily routine' : ''}</span>
          <strong>${esc(task.title)}</strong>
          ${existing ? '<p>This task is already in your agenda.</p>' : ''}
        </div>
        ${task.time ? `<p>Already scheduled at ${formatTime(task.time)}.</p>` : ''}`;
      actions = '<button class="primary-button" type="submit">Save &amp; open My Day</button>';
    }
    onboardingScreen.innerHTML = `<form id="onboarding-form">
      <div class="starter-top"><span><span class="starter-brand mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span> Step ${step} of 3</span>
        <button class="subtle-button" type="button" data-starter-action="skip">Skip for now</button></div>
      <progress class="starter-progress" max="3" value="${step}" aria-label="Onboarding progress"></progress>
      <h1 id="onboarding-title" tabindex="-1">${headers[step - 1]}</h1>
      <div class="starter-body">${body}</div>
      <p class="starter-error" role="alert" hidden></p>
      <div class="starter-actions">
        ${step === 2 || step === 3 ? '<button class="quiet-button" type="button" data-starter-action="back">Back</button>' : ''}
        ${actions || `<button class="primary-button" type="submit">${step === 1 ? 'Continue' : 'Preview my day'}</button>`}
      </div>
    </form>`;
    $('#onboarding-title').focus();
    window.scrollTo(0, 0);
  }

  function rememberOnboardingDraft(form) {
    if (onboarding.step === 1) {
      onboarding.areas = [...form.querySelectorAll('input[name="area"]:checked')].map(input => input.value);
      if (!onboarding.areas.includes(onboarding.area)) onboarding.area = onboarding.areas[0] || '';
      onboarding.areaName = form.elements.areaName.value.trim();
    }
    if (onboarding.step === 2) {
      if (form.elements.priorityArea) onboarding.area = form.elements.priorityArea.value;
      onboarding.title = form.elements.title.value.trim();
      onboarding.duration = Number(form.elements.duration.value);
      onboarding.repeat = form.elements.repeat.checked;
    }
  }

  function onboardingError(message) {
    const error = onboardingScreen.querySelector('.starter-error');
    error.textContent = message;
    error.hidden = false;
  }

  let accountSavePending = false;
  async function persistAccountOnboarding(plan) {
    if (!account) return true;
    accountSavePending = true;
    const buttons = [...onboardingScreen.querySelectorAll('button')];
    const states = buttons.map(button => button.disabled);
    buttons.forEach(button => { button.disabled = true; });
    try {
      await account.saveFirstPlan(plan);
      return true;
    } catch {
      onboardingError('The account plan could not be saved. If you finished the guide in another tab, reload this page.');
      return false;
    } finally {
      accountSavePending = false;
      buttons.forEach((button, index) => { button.disabled = states[index]; });
    }
  }

  async function saveOnboardingPlan() {
    if (accountSavePending) return;
    const { area, task, date, existing } = onboardingPlan();
    if (onboarding.reviewDate !== date) {
      renderOnboarding();
      onboardingError('The date changed while this guide was open. Review the updated plan before saving.');
      return;
    }
    const chosenAreas = new Map(onboarding.areas.map(id => {
      const selection = onboardingArea(id);
      const savedId = selection.id || `area-${task.id}`;
      return [savedId, { id: savedId, name: selection.name, color: (categories[savedId] || defaultAreas[savedId])?.color || 'purple' }];
    }));
    const taskAreaId = area.id || `area-${task.id}`;
    if (account && !await persistAccountOnboarding({
      areas: [...chosenAreas.values()], areaId: taskAreaId, task, date
    })) return;
    if (!account && firstRun && state.settings.onboardingComplete !== true) {
      for (const id of Object.keys(defaultAreas)) {
        if (chosenAreas.has(id) || state.tasks.some(item => item.category === id)) continue;
        hiddenAreas.add(id);
        delete categories[id];
      }
    }
    for (const selected of chosenAreas.values()) {
      hiddenAreas.delete(selected.id);
      if (!categories[selected.id]) {
        categories[selected.id] = { name: selected.name, short: selected.name, color: selected.color, goal: '' };
      }
    }
    if (!existing) {
      task.category = taskAreaId;
      state.tasks.push(task);
    }
    state.settings.onboardingComplete = true;
    if (!save()) return onboardingError('Your plan couldn’t be saved. Check browser storage and try again.');
    compassDate = '';
    finishOnboarding();
    selectDate(date);
    state.search = '';
    $('#global-search').value = '';
    setView('today');
    const taskControl = [...document.querySelectorAll('[data-agenda-priority]')]
      .find(button => button.dataset.agendaPriority === task.id);
    (taskControl || $('#view-content')).focus();
    toast('Your first plan is saved.');
    account?.install?.afterPlanSaved(3100);
  }

  async function leaveOnboarding() {
    if (accountSavePending) return;
    if (state.settings.onboardingComplete !== true) {
      if (account && !await persistAccountOnboarding(null)) return;
      state.settings.onboardingComplete = true;
      if (!save()) return onboardingError('Could not open My Day. Try again.');
    }
    finishOnboarding();
    $('#view-content').focus();
  }

  onboardingScreen.addEventListener('change', event => {
    if (event.target.name === 'duration') {
      $('#starter-time-hint').textContent = starterTimeHint(Number(event.target.value));
      return;
    }
    if (event.target.name === 'priorityArea') {
      onboarding.area = event.target.value;
      $('#starter-ideas').innerHTML = renderStarterIdeas(onboardingArea());
      return;
    }
    if (event.target.name !== 'area' || event.target.value !== 'custom') return;
    const field = $('#starter-custom-area');
    field.hidden = !event.target.checked;
    const input = field.querySelector('input');
    input.disabled = field.hidden;
    input.required = !field.hidden;
    if (!field.hidden) input.focus();
  });
  onboardingScreen.addEventListener('click', event => {
    const idea = event.target.closest('[data-starter-idea]');
    if (idea) {
      const input = $('#starter-task');
      input.value = idea.dataset.starterIdea;
      input.focus();
      return;
    }
    const action = event.target.closest('[data-starter-action]')?.dataset.starterAction;
    if (action === 'back') {
      rememberOnboardingDraft($('#onboarding-form'));
      onboarding.step--;
      renderOnboarding();
    } else if (action === 'skip') leaveOnboarding();
  });
  onboardingScreen.addEventListener('submit', event => {
    event.preventDefault();
    rememberOnboardingDraft(event.target);
    if (onboarding.step === 3) {
      saveOnboardingPlan();
      return;
    }
    if (onboarding.step === 1) {
      if (onboarding.areas.length === 0) return onboardingError('Choose at least one area to continue.');
      if (onboarding.areas.includes('custom') && !onboarding.areaName) return onboardingError('Enter a name for your area.');
    }
    if (onboarding.step === 2 && !onboarding.title) return onboardingError('Enter one small task to start with.');
    onboarding.step++;
    renderOnboarding();
  });

  const clockFields = new Map();
  const clockOptions = count => Array.from({length:count}, (_, index) => index);
  for (const group of document.querySelectorAll('[data-clock-field]')) {
    const value = group.querySelector('input[type="hidden"]');
    const [hour, minute, meridiem] = group.querySelectorAll('select');
    const anytime = group.hasAttribute('data-optional') ? '<option value="">Anytime</option>' :
      hour.required ? '<option value="">Choose hour</option>' : '';
    minute.innerHTML = clockOptions(60).map(index => `<option value="${index}">${String(index).padStart(2, '0')}</option>`).join('');
    let clock;
    const setTime = (time, format = state.settings.clock) => {
      if (clock !== format) {
        clock = format;
        const is24 = clock === '24';
        hour.innerHTML = anytime + clockOptions(is24 ? 24 : 12).map(index =>
          is24 ? `<option value="${index}">${String(index).padStart(2, '0')}</option>` : `<option>${index + 1}</option>`).join('');
        meridiem.hidden = is24;
        meridiem.parentElement.classList.toggle('clock-24h', is24);
      }
      value.value = time;
      const [hours, minutes] = time ? time.split(':').map(Number) : [0, 0];
      hour.value = time ? String(clock === '24' ? hours : hours % 12 || 12) : '';
      minute.value = String(minutes);
      meridiem.value = hours >= 12 ? 'PM' : 'AM';
      minute.disabled = !time;
      meridiem.disabled = !time || clock === '24';
    };
    clockFields.set(value, setTime);
    group.addEventListener('change', () => {
      if (!hour.value) {
        setTime('', clock);
        return;
      }
      const hours = clock === '24' ? Number(hour.value) : Number(hour.value) % 12 + (meridiem.value === 'PM' ? 12 : 0);
      setTime(minsToTime(hours * 60 + Number(minute.value)), clock);
    });
  }
  function setClockField(field, time) {
    clockFields.get(field)(time);
  }
  function renderAreaOptions(areas = Object.entries(categories)) {
    return '<option value="">No area</option>' + areas.map(([key, area]) => `<option value="${esc(key)}">${esc(area.name)}</option>`).join('');
  }
  function openTask(id = '', preset = null) {
    activeQuickStart=false;duplicateQuickStartApproved=false;
    const duplicatePanel=$('#quickstart-duplicate');if(duplicatePanel)duplicatePanel.hidden=true;
    const t = state.tasks.find(t => t.id === id);
    const form = $('#task-form'); form.reset();
    form.dataset.newRecordId = t ? '' : uid();
    form.dataset.newAreaId = '';
    form.elements.category.innerHTML = renderAreaOptions() + '<option value="+">Add an area…</option>';
    $('#task-area-suggestions').innerHTML = Object.entries(defaultAreas)
      .filter(([key]) => !categories[key]).map(([, area]) => `<option value="${esc(area.name)}"></option>`).join('');
    form.elements.id.value = t?.id || '';
    form.elements.title.value = t?.title || preset?.title || '';
    const requestedArea = t?.category ?? preset?.category ?? (state.view === 'area' ? state.activeArea : '');
    form.elements.category.value = categories[requestedArea] ? requestedArea : '';
    updateTaskAreaField();
    form.elements.priority.value = t?.priority || preset?.priority || 'medium';
    form.elements.dueDate.value = t?.dueDate ?? preset?.dueDate ?? state.selectedDate;
    setClockField(form.elements.time, t?.time || preset?.time || '');
    form.elements.duration.value = t?.duration || preset?.duration || '30';
    form.elements.repeat.value = t?.repeat || preset?.repeat || 'none';
    form.elements.reminder.value = t?.reminder ?? preset?.reminder ?? -1;
    form.elements.notes.value = t?.notes || preset?.notes || '';
    form.elements.makePriority.checked = !!t && priorityIdsForDate(form.elements.dueDate.value).includes(t.id);
    updateTaskPriorityChoice();
    $('#modal-title').textContent = t ? 'Edit your task' : (preset?.ritual ? 'Create a daily ritual' : 'Create a task');
    $('#modal-backdrop').hidden = false; document.body.style.overflow = 'hidden';
    setTimeout(() => form.elements.title.focus(), 30);
    $('#modal-backdrop').dataset.editId = id;
    if (t && !$('#delete-task')) {
      const btn = document.createElement('button'); btn.id = 'delete-task'; btn.className = 'quiet-button'; btn.type = 'button'; btn.innerHTML = `${ico('trash')} Delete`;
      btn.style.marginRight = 'auto'; $('#task-form .modal-actions').prepend(btn);
    }
    const del = $('#delete-task'); if (del) del.hidden = !t;
  }
  function closeTask() {
    $('#modal-backdrop').hidden = true;
    document.body.style.overflow = '';
  }
  function updateTaskPriorityChoice() {
    const form = $('#task-form');
    const date = form.elements.dueDate.value;
    const ids = priorityIdsForDate(date);
    const checkbox = form.elements.makePriority;
    const already = ids.includes(form.elements.id.value);
    const existing = state.tasks.find(task => task.id === form.elements.id.value);
    const completed = existing && isDone({ ...existing, repeat: form.elements.repeat.value }, date);
    checkbox.disabled = !already && (completed || ids.length >= 3);
    if (checkbox.disabled) checkbox.checked = false;
    const hint = $('#task-priority-hint');
    hint.textContent = checkbox.disabled
      ? (completed ? 'Completed tasks can’t be added to priorities.' : 'Three priorities already chosen for this date.')
      : '';
    hint.hidden = !hint.textContent;
  }
  function updateTaskAreaField() {
    const form = $('#task-form');
    const addingArea = form.elements.category.value === '+';
    $('#task-new-area').hidden = !addingArea;
    form.elements.newArea.disabled = !addingArea;
    form.elements.newArea.required = addingArea;
  }
  $('#task-category').addEventListener('change', updateTaskAreaField);
  $('#task-form').elements.dueDate.addEventListener('change', updateTaskPriorityChoice);
  $('#task-form').elements.repeat.addEventListener('change', updateTaskPriorityChoice);
  function availableHoursLabel(from = '09:00', until = '18:00', clock) {
    return `${formatTime(from, clock)}–${formatTime(until, clock)}`;
  }
  function updateAvailableHoursLabel() {
    const { availableFrom, availableUntil, clock } = $('#settings-form').elements;
    $('#available-hours-range').textContent = availableHoursLabel(availableFrom.value, availableUntil.value, clock.value);
  }
  function openSettings(editHours = false) {
    if (state.view !== 'settings') {
      const { clock, availableFrom, availableUntil } = $('#settings-form').elements;
      $('#settings-name-form').elements.name.value = state.settings.name;
      clock.value = state.settings.clock;
      setClockField(availableFrom, state.settings.availableFrom);
      setClockField(availableUntil, state.settings.availableUntil);
      updateAvailableHoursLabel();
      const unavailable = Boolean(account?.preferencesUnavailable);
      $('#settings-name-status').textContent = '';
      $('#settings-save-status').textContent = unavailable
        ? 'Account settings could not load. Defaults are shown. Reload before editing.'
        : '';
      for (const button of document.querySelectorAll(settingsSubmitButtons)) {
        button.disabled = unavailable || plannerSavePending;
      }
      $('#settings-timezone').textContent = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Browser local time';
      $('#settings-identity').hidden = !account?.email;
      $('#settings-email').textContent = account?.email || '';
      $('#settings-reset').hidden = !account?.canResetPassword;
      $('#settings-sign-out').hidden = !account?.signOut;
      $('#settings-delete-row').hidden = !account?.canDeleteAccount;
      $('#settings-feedback').hidden = !account?.sendFeedback;
      $('#settings-privacy').hidden = !account?.savePreferences;
      setView('settings');
    } else closeMobile();
    updateReminderSwitch();
    $('#available-hours-editor').open = editHours === true;
    if (editHours === true) $('#available-from-hour').focus();
    else $('#settings-title').focus();
  }
  async function toggleTask(id, date) {
    const t = state.tasks.find(t => t.id === id); if (!t) return;
    if (t.repeat === 'daily' || t.repeat === 'weekly') {
      const dates = new Set(t.completedDates || []); dates.has(date) ? dates.delete(date) : dates.add(date);
      t.completedDates = [...dates].sort();
    } else t.completed = !t.completed;
    if (await savePlannerChanges()) render();
  }
  // Quick-start never writes a task. It only opens the ordinary creation form
  // with suggested values, preserving the F1 make-priority choice.
  let activeQuickStart = false;
  let duplicateQuickStartApproved = false;
  function matchingQuickStart(form) {
    const title=form.elements.title.value.trim().replace(/\s+/g,' ').toLowerCase();
    return state.tasks.find(t => t.title.trim().replace(/\s+/g,' ').toLowerCase()===title &&
      t.repeat===form.elements.repeat.value && t.category===form.elements.category.value);
  }
  function updateQuickStartDuplicate() {
    const panel=$('#quickstart-duplicate');
    const form=$('#task-form');
    if (!activeQuickStart || form.elements.id.value) { panel.hidden=true; return; }
    const existing=matchingQuickStart(form);
    panel.hidden=!existing || duplicateQuickStartApproved;
    if(existing && !duplicateQuickStartApproved){
      $('#quickstart-duplicate-name').textContent=existing.title;
      panel.dataset.existingId=existing.id;
    } else panel.dataset.existingId='';
  }
  function addTemplate(key) {
    const templates = {
      learning: {title:'Language practice — 20 minutes',category:'learning',time:'',duration:20,priority:'medium',repeat:'daily',notes:'Choose a language and practice vocabulary, listening, or speaking.'},
      study: {title:'Focused study session',category:'learning',time:'',duration:45,priority:'medium',repeat:'none',notes:'Choose a topic, read or practice, and write a short summary.'},
      wellness: {title:'Stretch or take a walk',category:'wellness',time:'',duration:15,priority:'low',repeat:'daily',notes:'An optional movement break; adjust to your comfort and ability.'}
    };
    if(!templates[key])return;
    openTask('',{...templates[key],dueDate:state.selectedDate});
    activeQuickStart=true;duplicateQuickStartApproved=false;
    updateQuickStartDuplicate();
    $('#modal-title').textContent='Review suggested task';
  }
  function openEvent(id = '') {
    const e = state.events.find(e => e.id === id), f = $('#event-form'); f.reset();
    f.dataset.newRecordId = e ? '' : uid();
    f.elements.id.value = e?.id || '';
    f.elements.title.value = e?.title ?? '';
    f.elements.category.innerHTML = renderAreaOptions();
    const requestedArea = e ? e.category ?? '' : state.view === 'area' ? state.activeArea : '';
    f.elements.category.value = categories[requestedArea] ? requestedArea : '';
    f.elements.date.value = e?.date ?? state.selectedDate;
    setClockField(f.elements.time, e?.time ?? '10:00');
    f.elements.duration.value = e?.duration || 60;
    f.elements.reminder.value = e?.reminder ?? 10;
    f.elements.location.value = e?.location || '';
    $('#event-title').textContent = e ? 'Edit calendar event' : 'Add a calendar event';
    $('#event-backdrop').hidden = false; document.body.style.overflow = 'hidden';
    $('#event-backdrop').dataset.editId = id;
    if (e && !$('#delete-event')) {
      const btn = document.createElement('button'); btn.id = 'delete-event'; btn.type = 'button'; btn.className = 'quiet-button'; btn.style.marginRight = 'auto'; btn.innerHTML = `${ico('trash')} Delete`;
      $('#event-form .modal-actions').prepend(btn);
    }
    if ($('#delete-event')) $('#delete-event').hidden = !e;
    setTimeout(() => f.elements.title.focus(), 30);
  }
  function closeEvent() {
    $('#event-backdrop').hidden = true;
    document.body.style.overflow = '';
  }

  function openPeriod(id = '') {
    const period = state.timetable.find(p => p.id === id), form = $('#timetable-form');
    form.reset(); form.elements.id.value = period?.id || '';
    form.elements.subject.value = period?.subject || '';
    setClockField(form.elements.time, period?.time || '09:00');
    form.elements.duration.value = period?.duration || 60;
    form.elements.location.value = period?.location || '';
    form.elements.color.value = period?.color || 'blue';
    form.elements.showInDay.checked = period?.showInDay !== false;
    const days = period?.weekdays || [weekdayIndex(state.selectedDate)];
    form.querySelectorAll('input[name="weekday"]').forEach(box => {box.checked = days.includes(Number(box.value));});
    $('#timetable-day-error').hidden = true;
    $('#timetable-entry-title').textContent = period ? 'Edit commitment' : 'Add a recurring commitment';
    $('#delete-timetable').hidden = !period;
    $('#timetable-backdrop').hidden = false; document.body.style.overflow = 'hidden';
    setTimeout(() => form.elements.subject.focus(), 30);
  }
  function closePeriod() { $('#timetable-backdrop').hidden = true; document.body.style.overflow = ''; }
  function periodToTask(id, date) {
    const period = state.timetable.find(p => p.id === id);
    if (!period || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !period.weekdays.includes(weekdayIndex(date))) return;
    openTask('', {title:`Prepare for ${period.subject}`,category:'',dueDate:date,time:period.time,duration:Math.min(240,Number(period.duration)),repeat:'none',notes:period.location ? `Weekly schedule: ${period.subject} · ${period.location}` : `Weekly schedule: ${period.subject}`});
  }
  function openArea(id = '') {
    const area=categories[id], form=$('#area-form'); form.reset();
    form.dataset.newRecordId = area ? '' : `area-${uid()}`;
    form.elements.id.value = area ? id : '';
    form.elements.name.value = area?.name || '';
    form.elements.goal.value = area?.goal || '';
    form.elements.color.value = area?.color || 'purple';
    $('#area-title').textContent = area ? `Customize ${area.name}` : 'Create an area';
    $('#save-area').textContent = area ? 'Save changes' : 'Create area';
    $('#delete-area').hidden = !area;
    $('#area-backdrop').hidden = false; document.body.style.overflow = 'hidden';
    setTimeout(() => form.elements.name.focus(), 30);
  }
  function closeArea() { $('#area-backdrop').hidden = true; document.body.style.overflow = ''; }
  function requestDeleteArea(id) {
    const area=categories[id]; if(!area)return;
    const others=Object.entries(categories).filter(([key])=>key!==id);
    const items = [...state.tasks, ...state.events].filter(item => item.category === id);
    requestConfirmation(`Delete ${area.name}?`, items.length ? 'Choose an area for its tasks and events, or keep them with no area.' : 'This area will be removed from your workspace.', 'Delete area', async () => {
      const destination=$('#area-move-target').value;
      for (const item of items) item.category = destination;
      if(Object.hasOwn(defaultAreas,id))hiddenAreas.add(id);
      delete categories[id];
      if (!await savePlannerChanges()) return;
      state.activeArea=categories[destination]?destination:Object.keys(categories)[0];
      state.view='workspace';clearTaskSelection();
      closeArea();render();toast(`${area.name} deleted.`);
    });
    $('#area-move-wrap').hidden = !items.length;
    $('#area-move-target').innerHTML = renderAreaOptions(others);
  }
  let confirmationAction = null;
  let confirmationTrigger = null;
  function requestConfirmation(title, message, buttonLabel, action, options = {}) {
    confirmationAction = action;
    confirmationTrigger = options.trigger || null;
    $('#area-move-wrap').hidden = true;
    $('#confirm-title').textContent = title;
    $('#confirm-message').textContent = message;
    $('#confirm-proceed').textContent = buttonLabel;
    $('#confirm-cancel').textContent = options.cancelLabel || 'Keep it';
    $('#confirm-proceed').className = options.kind === 'warning' ? 'primary-button' : 'danger-button';
    $('#confirmation-backdrop .confirm-symbol').hidden = options.kind === 'warning';
    $('#confirmation-backdrop').hidden = false;
    document.body.style.overflow = 'hidden';
    $('#confirm-cancel').focus();
  }
  function closeConfirmation() {
    $('#confirmation-backdrop').hidden = true;
    confirmationAction = null;
    $('#confirm-cancel').textContent = 'Keep it';
    $('#confirm-proceed').className = 'danger-button';
    $('#confirmation-backdrop .confirm-symbol').hidden = false;
    const anotherModalOpen = ['#modal-backdrop','#event-backdrop','#area-backdrop','#timetable-backdrop'].some(selector => !$(selector).hidden);
    document.body.style.overflow = anotherModalOpen ? 'hidden' : '';
    confirmationTrigger?.focus({ preventScroll: true });
    confirmationTrigger = null;
  }
  function nextWeekday(dayIndex) { let date = today(); for (let i=0;i<7;i++) { if (parseDate(date).getDay() === dayIndex) return date; date=addDays(date,1); } return today(); }
  function parseQuickTask(text) {
    const asksReminder = /^\s*(?:remind me|set (?:a )?reminder)/i.test(text);
    const phrase = text.trim().replace(/^(?:remind me to|i (?:want|need|have) to|please|add (?:a )?task to|pick(?=\s+do\b))\s+/i, '').trim();
    const durationMatch = phrase.match(/\b(?:for\s+)?(\d{1,3})\s*(?:minutes?|mins?|m)\b/i);
    const duration = durationMatch ? Math.min(240, Math.max(5, Math.round(Number(durationMatch[1]) / 5) * 5)) : 30;
    const weekday = phrase.match(/\b(on|every)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i);
    const dayIndex = weekday ? ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].indexOf(weekday[2].toLowerCase()) : -1;
    const repeat = /\b(?:every\s*day|daily|each\s*day)\b/i.test(phrase) ? 'daily' : weekday?.[1].toLowerCase() === 'every' ? 'weekly' : 'none';
    const clock = phrase.match(/\b(?:at|by)\s+(\d{1,2})(?::(\d{2}))?\s*([ap]\.?\s*m\b\.?)?(?![\w:])/i);
    let time = '';
    if (clock) {
      const hour = Number(clock[1]);
      const minute = Number(clock[2] ?? 0);
      const meridiem = clock[3]?.[0].toLowerCase();
      if (minute < 60 && meridiem && hour >= 1 && hour <= 12) {
        time = minsToTime((hour % 12 + (meridiem === 'p' ? 12 : 0)) * 60 + minute);
      } else if (minute < 60 && !meridiem && (hour === 0 || hour > 12 && hour < 24 || hour < 10 && /^0\d$/.test(clock[1]) && clock[2])) {
        time = minsToTime(hour * 60 + minute);
      }
    }
    const areaMatches = [
      ['wellness', /\b(?:walk|exercise|workout|gym|stretch|yoga|run|fitness)\b/i],
      ['learning', /\b(?:assignment|homework|study|learn|exam|language|spanish|french|german|school|university|class)\b/i],
      ['work', /\b(?:project|client|work shift)\b/i]
    ].filter(([, pattern]) => pattern.test(phrase));
    const suggestedArea = areaMatches.length === 1 ? areaMatches[0][0] : '';
    const category = categories[suggestedArea] ? suggestedArea : '';
    let title = time ? phrase.replace(clock[0], '') : phrase;
    title = title.replace(/\b(?:every\s*day|each\s*day|daily|tomorrow|today)\b/ig, '');
    if (weekday) title = title.replace(weekday[0], '');
    if (durationMatch) title = title.replace(durationMatch[0], '');
    title = title.replace(/\s+/g, ' ').trim().replace(/[.,;]+$/, '') || phrase;
    const dueDate = /\btomorrow\b/i.test(phrase) ? addDays(today(), 1) :
      /\b(?:today|tonight)\b/i.test(phrase) ? today() : dayIndex >= 0 ? nextWeekday(dayIndex) : state.selectedDate;
    return { title: title.charAt(0).toUpperCase() + title.slice(1), duration, repeat, category, dueDate, time, reminder: asksReminder && time ? 10 : -1 };
  }
  function capturePhrase(value) {
    const phrase = value.trim();
    if (!phrase) return;
    openTask('', parseQuickTask(phrase));
    $('#modal-title').textContent = 'Review your task';
  }
  function startVoice(button) {
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    const input = button.form.querySelector('#quick-input');
    const status = button.form.querySelector('#voice-status');
    if (!Speech) {
      status.textContent = 'Voice capture is unavailable in this browser. You can type your task.';
      return;
    }
    let audioStarted = false;
    let speechDetected = false;
    let finished = false;
    function finish(message) {
      if (finished) return;
      finished = true;
      button.disabled = false;
      status.textContent = message;
    }
    function finishWithoutTranscript() {
      if (speechDetected) {
        finish('Speech was detected, but no text came back. Try again or type your task.');
      } else if (audioStarted) {
        finish('No speech was detected. Check your browser’s selected microphone or type your task.');
      } else {
        finish('Microphone capture didn’t start. Check your browser’s microphone settings or type your task.');
      }
    }
    try {
      const speech = new Speech();
      speech.lang = navigator.language || 'en-US';
      speech.interimResults = false;
      speech.maxAlternatives = 1;
      button.disabled = true;
      status.textContent = 'Starting microphone…';
      speech.onaudiostart = () => {
        if (finished) return;
        audioStarted = true;
        status.textContent = 'Listening…';
      };
      speech.onspeechstart = () => { speechDetected = true; };
      speech.onresult = event => {
        if (finished) return;
        const phrase = event.results?.[0]?.[0]?.transcript?.trim();
        if (!phrase) return;
        input.value = phrase.slice(0, input.maxLength);
        finish('Check what Dayframe heard, then choose Plan it.');
      };
      speech.onerror = event => {
        if (event.error === 'no-speech') {
          finishWithoutTranscript();
          return;
        }
        const messages = {
          'not-allowed': 'Microphone access was blocked. Allow it in your browser or type your task.',
          'service-not-allowed': 'Speech recognition is blocked. You can type your task.',
          'audio-capture': 'No microphone is available. Check your device or type your task.',
          network: 'Speech recognition could not connect. Try again or type your task.'
        };
        finish(messages[event.error] || 'Voice capture ended. Try again or type your task.');
      };
      speech.onend = finishWithoutTranscript;
      speech.start();
    } catch {
      finish('Could not start voice capture. Try again or type your task.');
    }
  }
  function autoArrange() {
    const date = state.selectedDate;
    // Never alter recurring task templates: occurrence-specific planning belongs to Daily Compass.
    const all = dailyTasks(date, false);
    const untimed = all.filter(t => !t.time && t.repeat === 'none').sort((a, b) => (priorityRank[a.priority] ?? 1) - (priorityRank[b.priority] ?? 1));
    if (!untimed.length) return toast('No one-time unscheduled tasks to arrange. Recurring templates remain unchanged.');
    const intervals = all.filter(t => DayframeDataSafety.validTime(t.time)).map(t => [timeToMins(t.time), timeToMins(t.time) + Number(t.duration)]);
    for (const event of eventsOn(date)) intervals.push([timeToMins(event.time),timeToMins(event.time)+Number(event.duration)]);
    for (const period of periodsOn(date)) intervals.push([timeToMins(period.time),timeToMins(period.time)+Number(period.duration)]);
    let cursor = 9 * 60;
    const proposal = [];
    for (const task of untimed) {
      const length=Number(task.duration);
      if (!Number.isFinite(length) || length < 5 || length > 240) continue;
      let slot=cursor;
      while (slot + length <= 21 * 60 && intervals.some(([a,b]) => slot < b + 15 && slot + length + 15 > a)) slot+=15;
      if (slot + length > 21 * 60) continue;
      proposal.push({id:task.id, title:task.title,time:minsToTime(slot)});
      intervals.push([slot,slot+length]); cursor=slot+length+15;
    }
    if (!proposal.length) return toast(`No open slots between ${formatTime('09:00')} and ${formatTime('21:00')} without crossing commitments.`);
    const preview=proposal.slice(0,5).map(p=>`${formatTime(p.time)} · ${p.title}`).join(' • ');
    requestConfirmation('Review suggested times',
      `${proposal.length} one-time task${proposal.length===1?'':'s'} will be scheduled around existing tasks, calendar events and timetable periods. Recurring tasks will not change. ${preview}${proposal.length>5?' …':''}. You can undo immediately afterward.`,
      'Accept proposed times', async () => {
        const undo=[];
        for (const entry of proposal) {
          const t=state.tasks.find(t=>t.id===entry.id && t.repeat==='none' && !t.time);
          if (t) { undo.push({id:t.id, before:t.time, after:entry.time}); t.time=entry.time; }
        }
        if (!undo.length) return;
        if (!await savePlannerChanges()) return;
        lastArrangeUndo=undo;render();toast(`Scheduled ${undo.length} task${undo.length===1?'':'s'}. Use Undo arrangement to revert.`);
      });
  }
  async function undoArrange() {
    if (!lastArrangeUndo) return;
    for (const entry of lastArrangeUndo) {
      const t=state.tasks.find(t=>t.id===entry.id);
      if (t && t.time===entry.after) t.time=entry.before;
    }
    if (!await savePlannerChanges()) return;
    lastArrangeUndo=null;render();toast('Arrangement undone.');
  }
  function setView(view) {
    clearTaskSelection();
    if (view === 'all' && state.view !== view) listingMode = 'tasks';
    state.view = view;
    closeMobile(); render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const mobileNavigation = window.matchMedia('(max-width: 780px)');
  const mobileMenu = $('#mobile-menu');
  const closeMobileMenu = $('#close-mobile-menu');
  const sidebar = $('#sidebar');
  const mobileOverlay = $('#mobile-overlay');
  const mainShell = $('.main-shell');

  function closeMobile() {
    if (!sidebar.classList.contains('open')) return;
    sidebar.classList.remove('open');
    mobileOverlay.hidden = true;
    mainShell.inert = false;
    mobileMenu.setAttribute('aria-expanded', 'false');
    if (mobileNavigation.matches) mobileMenu.focus({ preventScroll: true });
  }
  function timerStart() {
    if (sessionOutcome) return;
    if (state.focus.running) {
      tickTimer();
      if (!state.focus.running || state.focus.remaining === 0) return;
      state.focus.running = false;
      state.focus.paused = true; clearInterval(timerHandle);
    } else {
      if (state.focus.remaining <= 0) state.focus.remaining = state.focus.duration;
      if (!state.focus.paused) {
        state.focus.taskDate = today();
        void account?.recordWorkspaceActivity?.('focusStarted');
      }
      state.focus.deadline = Date.now() + state.focus.remaining * 1000;
      state.focus.running = true;
      state.focus.paused = false;
      clearInterval(timerHandle); timerHandle = setInterval(tickTimer, 250);
    }
    if (state.view === 'focus') {
      render();
      $('#timer-toggle')?.focus({preventScroll:true});
    }
  }
  function tickTimer() {
    if (!state.focus.running) return;
    state.focus.remaining = Math.max(0, Math.ceil((state.focus.deadline - Date.now()) / 1000));
    updateTimerDisplay();
    if (state.focus.remaining === 0) {
      if (plannerSavePending) return; // Finish logging after the account save settles.
      state.focus.running = false; clearInterval(timerHandle);
      if (focusMode==='break') {sessionOutcome={type:'break'};render();return;}
      const task = state.tasks.find(item => item.id === state.focus.linkedTaskId);
      const finishedAt = new Date();
      const date = fmtDate(finishedAt);
      const time = minsToTime(finishedAt.getHours() * 60 + finishedAt.getMinutes());
      const minutes = Math.round(state.focus.duration / 60);
      sessionOutcome = { type: 'pending', id: `${finishedAt.getTime()}-${uid()}`, taskId: task?.id || '', taskDate: state.focus.taskDate || date, taskName: task?.title || '',
        entry: { date, minutes, time, label: task?.title || 'Focus session' } };
      void saveCompletedFocusSession();
    }
  }
  async function saveCompletedFocusSession() {
    if (savingFocusSession || sessionOutcome?.type !== 'pending') return;
    const { id, taskId, taskDate, taskName, entry } = sessionOutcome;
    savingFocusSession = true;
    if (state.view === 'focus') render();
    try {
      await account?.saveFocusSession(id, entry);
      state.focusLog.push(entry);
      if (!save()) return;
      void account?.recordWorkspaceActivity?.('focusFinished');
      sessionOutcome = { type: 'work', taskId, taskName, date: taskDate, minutes: entry.minutes };
      state.focus.remaining = state.focus.duration;
    } catch {
      // Keep the original session ID so a retried save cannot add a second record.
    } finally {
      savingFocusSession = false;
      if (state.view === 'focus') {
        render();
        document.querySelector('.focus-outcome [data-session-action]')?.focus({preventScroll:true});
      }
    }
  }
  function updateTimerDisplay() {
    const el = $('#timer-display');
    if (!el) {
      if (sessionOutcome) document.title = 'Dayframe — Your daily command center';
      return;
    }
    const remaining = state.focus.remaining;
    const m = Math.floor(remaining / 60), s = remaining % 60;
    const label = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    el.textContent = label;
    const total = focusMode === 'break' ? BREAK_SECONDS : state.focus.duration;
    const progress = Math.round(remaining / total * 100);
    $('#timer-ring').style.setProperty('--ring', `${progress}%`);
    document.title = state.focus.running ? `${label} · Dayframe focus` : 'Dayframe — Your daily command center';
  }
  const reminderPreferenceKey = account?.reminderPreferenceKey || 'dayframe.browserReminders.local';
  let reminderPreference;
  try { reminderPreference = localStorage.getItem(reminderPreferenceKey); } catch { reminderPreference = null; }

  function remindersEnabled() {
    return typeof Notification !== 'undefined' && Notification.permission === 'granted' && reminderPreference !== 'off';
  }

  function updateReminderSwitch(message) {
    const permission = typeof Notification === 'undefined' ? 'unavailable' : Notification.permission;
    const enabled = remindersEnabled();
    const toggle = $('#enable-reminders');
    toggle.setAttribute('aria-checked', String(enabled));
    toggle.disabled = permission === 'unavailable' || permission === 'denied';
    $('#reminder-bell').setAttribute('href', enabled ? '#i-bell' : '#i-bell-off');
    $('#reminder-switch-text').textContent = enabled ? 'On' : 'Off';
    $('#reminder-status').textContent = message || ({
      denied: 'Blocked by browser.',
      unavailable: 'Unavailable in this browser.'
    }[permission] || 'While Dayframe is open.');
  }

  async function toggleBrowserReminders() {
    const toggle = $('#enable-reminders');
    let message;
    toggle.disabled = true;
    try {
      const enable = !remindersEnabled();
      if (enable && Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') return;
      reminderPreference = enable ? 'on' : 'off';
      try { localStorage.setItem(reminderPreferenceKey, reminderPreference); }
      catch { message = 'Applies to this page session.'; }
      if (enable) checkReminders();
    } catch {
      message = 'Could not change browser reminders.';
    } finally {
      updateReminderSwitch(message);
    }
  }

  const seenReminders = new Set();
  function checkReminders() {
    if (account?.isLocked?.() || plannerSavePending || !remindersEnabled()) return;
    const now = Date.now(), day = today(), tomorrow = addDays(day, 1);
    const possible = [
      ...dailyTasks(day, false).filter(t => t.time && Number(t.reminder) >= 0 && !isDone(t, day)).map(t => ({...t, date:day, key:`task-${t.id}-${day}`})),
      ...state.events.filter(e => e.date === day || e.date === tomorrow).map(e => ({...e, key:`event-${e.id}`}))
    ];
    for (const item of possible) {
      if (!item.time || Number(item.reminder) < 0) continue;
      const dueAt = parseDate(item.date).getTime() + timeToMins(item.time)*60000 - Number(item.reminder)*60000;
      if (now < dueAt || now - dueAt > 180000 || seenReminders.has(item.key)) continue;
      seenReminders.add(item.key);
      try { new Notification('Dayframe reminder', { body: item.title, tag: item.key }); } catch { toast(`Reminder: ${item.title}`); }
    }
  }
  document.addEventListener('click', async (event) => {
    const t = event.target.closest('button, a[data-template]'); if (!t) return;
    if (t.hasAttribute('data-sign-out') && account) {
      requestConfirmation('Are you sure you want to sign out?', '', 'Sign out', () => {
        t.disabled = true;
        account.signOut().catch(() => {
          t.disabled = false;
          toast('Could not sign out. Try again.');
          t.focus();
        });
      }, { kind: 'warning', cancelLabel: 'Cancel', trigger: t });
      return;
    }
    if (t.dataset.resource) { openResourceChoices(resourceCatalog.find(r => r.id === t.dataset.resource)); return; }
    if (t.dataset.topicChoice !== undefined) { const topic = state.resourceTopics?.[Number(t.dataset.topicChoice)]; if (topic) openTopicChoices(topic); return; }
    if (t.dataset.openSettings) { openSettings(); return; }
    if (t.dataset.openArea) { openArea(); return; }
    if (t.dataset.editArea) { openArea(t.dataset.editArea); return; }
    if (t.dataset.deleteArea) { requestDeleteArea(t.dataset.deleteArea); return; }
    if (t.dataset.addAreaTask) { if(categories[t.dataset.addAreaTask])openTask('',{category:t.dataset.addAreaTask}); return; }
    if (t.dataset.areaIdea !== undefined) {
      const area=state.activeArea, idea=ideasForArea(area)[Number(t.dataset.areaIdea)];
      if(idea&&categories[area])openTask('',{title:idea[1],category:area,duration:idea[2],repeat:idea[3]});
      return;
    }
    if (t.dataset.addPeriod !== undefined) { openPeriod(); return; }
    if (t.dataset.editPeriod) { openPeriod(t.dataset.editPeriod); return; }
    if (t.dataset.periodTask) { periodToTask(t.dataset.periodTask, t.dataset.periodDate || state.selectedDate); return; }
    if(t.dataset.addRitual) {openTask('',{ritual:true,repeat:'daily',dueDate:state.selectedDate,duration:20});return;}
    if (t.dataset.ritualStart) {
      const task=state.tasks.find(item=>item.id===t.dataset.ritualStart);
      if (!task || !occurs(task,today()) || isDone(task,today()))return;
      if (!prepareFocusTask(task))return toast('Reset or finish your current session before changing tasks.');
      setView('focus');toast('Ritual ready. Start focus when you are ready.');return;
    }
    if (t.dataset.ritualDone) {
      const task=state.tasks.find(item=>item.id===t.dataset.ritualDone), date=t.dataset.ritualDate;
      if(!task || task.repeat!=='daily' || !occurs(task,date))return;
      toggleTask(task.id,date);return;
    }
    if (t.dataset.ritualPriority) {
      const task=state.tasks.find(item=>item.id===t.dataset.ritualPriority),date=t.dataset.ritualDate;
      if(!task || task.repeat!=='daily' || !occurs(task,date) || isDone(task,date))return;
      const ids=priorityIdsForDate(date),selected=ids.includes(task.id);
      if(!selected&&ids.length>=3)return toast('Three priorities are already chosen. Remove one to make room.');
      if(await persistPriorityIds(date,selected?ids.filter(id=>id!==task.id):[...ids,task.id])){
        render();toast(selected?'Priority removed.':'Priority added.');
      }return;
    }
    if (t.dataset.agendaPriority) {
      const date=t.dataset.agendaDate;
      const item=state.tasks.find(task=>task.id===t.dataset.agendaPriority);
      if (!item || !occurs(item,date) || isDone(item,date))return;
      const ids=priorityIdsForDate(date);
      const selected=ids.includes(item.id);
      if (!selected && ids.length>=3)return toast('Three priorities are already chosen. Remove one to make room.');
      if (await persistPriorityIds(date,selected ? ids.filter(id=>id!==item.id) : [...ids,item.id])){
        render();toast(selected ? 'Priority removed.' : 'Priority added.');
      }
      return;
    }
    if (t.dataset.listingMode) {
      const mode = t.dataset.listingMode;
      if (mode !== listingMode) {
        listingMode = mode;
        clearTaskSelection();
        render();
        $(`[data-listing-mode="${mode}"]`)?.focus({ preventScroll: true });
      }
      return;
    }
    if (t.dataset.selectionMode) { selectingTasks = t.dataset.selectionMode === 'on'; selectedTaskIds.clear(); render(); return; }
    if (t.dataset.selectTask) {
      if (!selectingTasks) return;
      selectedTaskIds.has(t.dataset.selectTask) ? selectedTaskIds.delete(t.dataset.selectTask) : selectedTaskIds.add(t.dataset.selectTask);
      render(); return;
    }
    if (t.dataset.deleteSelected) {
      const ids = [...selectedTaskIds].filter(id => state.tasks.some(item => item.id === id));
      if (!ids.length) return;
      const label = ids.length === 1 ? state.tasks.find(item => item.id === ids[0]).title : `${ids.length} selected tasks`;
      requestConfirmation(ids.length === 1 ? 'Delete this task?' : `Delete ${ids.length} tasks?`, `“${label}” will be permanently removed from your planner, including any repeating schedule. This cannot be undone.`, ids.length === 1 ? 'Delete task' : `Delete ${ids.length} tasks`, async () => {
        const toDelete = new Set(ids);
        state.tasks = state.tasks.filter(item => !toDelete.has(item.id));
        if (!await savePlannerChanges()) return;
        clearTaskSelection(); render(); toast(`${ids.length} task${ids.length === 1 ? '' : 's'} deleted.`);
      }); return;
    }

    if(t.dataset.compassAccept){acceptCompassPlan();return;}
    if(t.dataset.compassUndo){undoCompassPlan();return;}
    if(t.dataset.compassRemove){
      requestConfirmation('Remove this saved day plan?',
        'Your saved daily plan will be removed. Original tasks, events and recurring routines will remain unchanged.',
        'Remove plan', removeCompassPlan);return;
    }
    if (t.dataset.compassOpen) { compassOpen=t.dataset.compassOpen==='yes';compassDraft=null;render();return; }
    if (t.dataset.suggestPriority || t.dataset.quickPriority) {
      const id = t.dataset.suggestPriority || t.dataset.quickPriority, date = state.selectedDate, task = state.tasks.find(x => x.id === id);
      const ids=priorityIdsForDate(date);
      if(!task||!occurs(task,date)||isDone(task,date)||ids.includes(id))return;
      if(ids.length>=3)return toast('Choose up to three priorities. Remove one first.');
      if (await persistPriorityIds(date, [...ids, id])) {
        compassDraft = null;
        render();
        toast('Priority added.');
        document.querySelector(`[data-priority-remove="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
      }
      return;
    }
    if (t.dataset.priorityRemove) {
      const ids=priorityIdsForDate(state.selectedDate).filter(id=>id!==t.dataset.priorityRemove);
      if(await persistPriorityIds(state.selectedDate,ids)){
        render();toast('Priority removed. Your task remains in the agenda.');
        const next=[...document.querySelectorAll('[data-compass-choice]')]
          .find(input=>input.dataset.compassChoice===t.dataset.priorityRemove);
        (next || document.querySelector(`[data-quick-priority="${CSS.escape(t.dataset.priorityRemove)}"]`) || document.querySelector('[data-compass-open]'))?.focus({preventScroll:true});
      }
      return;
    }
    if (t.dataset.compassFind) { compassOpen=true;compassDraft=null;render();document.querySelector('.compass-proposal:not(.compass-saved)')?.scrollIntoView({block:'nearest',behavior:'smooth'});return; }
    if (t.dataset.compassSettings) { openSettings(true); return; }
    if (t.dataset.compassEdit) { const task=state.tasks.find(item=>item.id===t.dataset.compassEdit); if(task && task.time) openTask(task.id);return;}
    if (t.dataset.compassHide) { compassDirectionVisible=false;render();return; }
    if (t.dataset.compassAdjust) {
      if (compassChosen.size > 1) {
        const tasks=[...compassChosen].map(id=>state.tasks.find(task=>task.id===id)).filter(Boolean);
        const least=tasks.slice().sort((a,b)=>(priorityRank[b.priority]??1)-(priorityRank[a.priority]??1))[0];
        if(least){
          const reduced=[...compassChosen].filter(id=>id!==least.id);
          if(!await persistPriorityIds(state.selectedDate,reduced))return;
          toast(`Removed “${least.title}” from today's priorities. The task remains in the agenda.`);
        }
      }
      compassDraft=suggestCompassDay(state.selectedDate);
      render();return;
    }
    if (t.dataset.compassFocus) {
      if (focusSessionLocked()) return toast('Reset or finish your current session before switching tasks.');
      const saved=approvedCompassPlan(state.selectedDate);
      const fromDraft=!!compassDraft&&[...compassDraft.sessions,...(compassDraft.pinned||[])].some(p=>p.id===t.dataset.compassFocus);
      const linked=state.tasks.find(task=>task.id===t.dataset.compassFocus);
      const fromSaved=priorityIdsForDate(state.selectedDate).includes(t.dataset.compassFocus);
      if(state.selectedDate!==today() || !linked || isDone(linked,today()) || (!fromDraft&&!fromSaved)) return;
      sessionOutcome=null;focusMode='work';
      prepareFocusTask(linked);
      setView('focus');toast('Your task is ready. Start focus when you are ready.');return;
    }
    if (t.dataset.setCalendarTheme) { void chooseCalendarColor(t.dataset.setCalendarTheme); return; }
    if (t.dataset.calendarPlan) { compassOpen=true;setView('today');return; }
    if (t.dataset.calendarMode) { calendarMode=t.dataset.calendarMode === 'upcoming' ? 'upcoming' : 'month';render();return; }
    if (t.dataset.view) { setView(t.dataset.view); return; }
    if (t.dataset.category) { if(!categories[t.dataset.category])return;clearTaskSelection();state.activeArea=t.dataset.category;state.view='area';closeMobile();render();return; }
    if (t.dataset.dateSelect) { clearTaskSelection(); selectDate(t.dataset.dateSelect); render(); return; }
    if (t.dataset.calendarDate) { selectDate(t.dataset.calendarDate); selectCalendarMonth(t.dataset.calendarDate.slice(0,7)); render(); return; }
    if (t.dataset.monthShift) { const d = parseDate(`${state.calendarMonth}-01`); d.setMonth(d.getMonth()+Number(t.dataset.monthShift)); selectCalendarMonth(fmtDate(d).slice(0,7)); render(); return; }
    if (t.dataset.calendarToday) { selectDate(today()); selectCalendarMonth(today().slice(0,7)); render(); return; }
    if (t.dataset.weekShift) { selectDate(addDays(state.selectedDate, Number(t.dataset.weekShift))); render(); return; }
    if (t.dataset.addWeekly) { openTask('', {category:'learning',repeat:'weekly',duration:60}); return; }
    if (t.dataset.addEvent) { openEvent(); return; }
    if (t.dataset.editEvent) { openEvent(t.dataset.editEvent); return; }
    if (t.dataset.add !== undefined) { openTask(); return; }
    if (t.dataset.edit) { openTask(t.dataset.edit); return; }
    if (t.dataset.toggle) { toggleTask(t.dataset.toggle, t.dataset.date || today()); return; }
    if (t.dataset.template) { event.preventDefault(); addTemplate(t.dataset.template); return; }
    if (t.dataset.autoPlan) { autoArrange(); return; }
    if (t.dataset.undoArrange) { undoArrange(); return; }
    if (t.dataset.exportRecovery) { downloadRecovery(); return; }
    if (t.dataset.resetInvalid) {
      if (!rawRecoveryExported) return toast('Download raw recovery data before discarding damaged records.');
      requestConfirmation('Discard unreadable saved records?', 'The damaged browser records will be permanently deleted. Your downloaded recovery JSON is the only remaining copy. No other records will be intentionally removed.', 'Discard damaged records', () => {
        if (!safeStore.discardInvalid()) return toast('Could not discard damaged records. Please keep the recovery backup.');
        location.reload();
      });return;
    }
    if (t.dataset.timerPreset) {
      if(focusSessionLocked()) return;
      const n=Number(t.dataset.timerPreset);
      if (!FOCUS_PRESETS.includes(n)) return;
      state.focus.duration=n*60;state.focus.remaining=n*60;render();
      $(`[data-timer-preset="${n}"]`)?.focus({preventScroll:true});return;
    }
  });
  $('#view-content').addEventListener('change', async (e) => {

    if(e.target.matches('[data-compass-choice]')) {
      const id=e.target.dataset.compassChoice;
      const next=new Set(priorityIdsForDate(state.selectedDate));
      if(e.target.checked) {
        if(next.size>=3){e.target.checked=false;toast('Choose up to three priorities.');return;}
        next.add(id);
      } else next.delete(id);
      if (!await persistPriorityIds(state.selectedDate, [...next])) {
        e.target.checked = priorityIdsForDate(state.selectedDate).includes(id);
        return;
      }
      compassDraft=null;render();
      toast(e.target.checked ? 'Priority saved. Start working or find time when ready.' : 'Priority removed. The task is unchanged.');
      // Replacing the UI must not strand keyboard users at the start of the page.
      // Restore focus to the same task after a priority checkbox is toggled.
      const matching=[...document.querySelectorAll('[data-compass-choice]')]
        .find(input=>input.dataset.compassChoice===id);
      const remove=[...document.querySelectorAll('[data-priority-remove]')]
        .find(button=>button.dataset.priorityRemove===id);
      (matching || remove)?.focus({preventScroll:true});
      return;
    }
    if (e.target.id === 'date-picker-inline') { selectDate(e.target.value || today()); render(); }
  });
  $('#view-content').addEventListener('submit', (e) => {
    if(e.target.id!=='custom-focus-form')return;
    e.preventDefault();
    if(focusSessionLocked())return;
    const n=Number(e.target.querySelector('#custom-focus-minutes')?.value);
    if(!Number.isInteger(n)||n<5||n>240)return toast('Choose a focus duration between 5 and 240 minutes.');
    state.focus.duration=n*60;state.focus.remaining=n*60;render();
    $('#choose-focus-duration')?.focus({preventScroll:true});
  });
  $('#view-content').addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (button?.id === 'choose-focus-task' || button?.id === 'choose-focus-duration') {
      if (!focusSessionLocked()) {
        $(button.id === 'choose-focus-task' ? '#focus-task-sheet' : '#focus-duration-sheet').showModal();
      }
      return;
    }
    if (button?.hasAttribute('data-open-focus-compass')) {
      $('#focus-task-sheet')?.close();
      selectDate(today());
      compassOpen = true;
      compassDraft = null;
      setView('today');
      const compass = $('.compass-card');
      compass?.setAttribute('tabindex', '-1');
      compass?.focus({preventScroll:true});
      compass?.scrollIntoView({block:'start'});
      return;
    }
    if (button?.hasAttribute('data-choose-focus-task')) {
      if (focusSessionLocked()) return;
      const id = button.dataset.chooseFocusTask;
      if (id) {
        const task = state.tasks.find(item => item.id === id);
        if (!task || !canPickFocusTask(task, today()) || !prepareFocusTask(task)) return;
      } else {
        state.focus.linkedTaskId = '';
      }
      const fromPriorityList = Boolean(button.closest('.focus-priorities'));
      render();
      if (fromPriorityList) $('.focus-priorities button[aria-pressed="true"]')?.focus({preventScroll:true});
      else $('#choose-focus-task')?.focus({preventScroll:true});
      return;
    }
    if (button?.id === 'timer-end') {
      requestConfirmation('End this focus session?', 'This session will be discarded. Your task stays open.',
        'End session', () => {
          if (state.focus.running) tickTimer();
          if (sessionOutcome) {
            $('.focus-outcome [data-session-action]')?.focus();
            return;
          }
          clearInterval(timerHandle);
          state.focus.running = state.focus.paused = false;
          state.focus.remaining = state.focus.duration;
          render();
          $('#timer-toggle')?.focus();
        }, { trigger: button, cancelLabel: 'Keep focusing' });
      return;
    }
    const action=e.target.closest('[data-session-action]');
    if(action){sessionAction(action.dataset.sessionAction);return;}
    if (e.target.closest('#timer-toggle')) timerStart();
    if (e.target.closest('#timer-reset') && !sessionOutcome) {
      state.focus.running=false;state.focus.paused=false;clearInterval(timerHandle);
      state.focus.remaining=focusMode==='break'?BREAK_SECONDS:state.focus.duration;render();
      $('#timer-toggle')?.focus({preventScroll:true});
    }
    const voiceButton = e.target.closest('#voice-capture');
    if (voiceButton) startVoice(voiceButton);
  });
  $('#view-content').addEventListener('submit', (e) => {
    if (e.target.id === 'quick-form') { e.preventDefault(); capturePhrase($('#quick-input').value); return; }
    if (e.target.id === 'research-form') {
      e.preventDefault(); const q = $('#research-query').value.trim(); if (!q) return;
      openTopicChoices(q);
    }
  });
  $('#task-form').addEventListener('input',(event)=>{
    if(activeQuickStart && ['title','repeat','category'].includes(event.target.name)) {
      duplicateQuickStartApproved=false;updateQuickStartDuplicate();
    }
  });
  $('#use-existing-quickstart').addEventListener('click',()=>{
    const id=$('#quickstart-duplicate').dataset.existingId;
    if(id && state.tasks.some(t=>t.id===id)) {openTask(id);toast('Opened your existing task; no duplicate created.');}
  });
  $('#create-another-quickstart').addEventListener('click',()=>{
    duplicateQuickStartApproved=true;updateQuickStartDuplicate();
    toast('Creating another matching task is allowed. Review before saving.');
  });
  $('#task-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if ($('#modal-backdrop').hidden) return;
    const f = e.currentTarget.elements;
    const title = f.title.value.trim(), date = f.dueDate.value;
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const id = f.id.value; const old = state.tasks.find(t => t.id === id);
    if(activeQuickStart && !old && matchingQuickStart(e.currentTarget) && !duplicateQuickStartApproved){
      updateQuickStartDuplicate();toast('This task already exists. Use existing or choose Create another.');return;
    }
    const areaName = f.newArea.value.trim();
    const existingArea = Object.keys(categories).find(key => categories[key].name.toLowerCase() === areaName.toLowerCase());
    const defaultArea = Object.keys(defaultAreas).find(key => !categories[key] && defaultAreas[key].name.toLowerCase() === areaName.toLowerCase());
    if (f.category.value === '+' && !areaName) {
      f.newArea.focus();
      return toast('Enter a name for the new area.');
    }
    const form = e.currentTarget;
    if (f.category.value === '+' && !existingArea && !defaultArea) form.dataset.newAreaId ||= `area-${uid()}`;
    const category = f.category.value === '+' ? existingArea || defaultArea || form.dataset.newAreaId : f.category.value;
    const values = { title: title.slice(0, 120), category, priority: f.priority.value, dueDate: date, time: f.time.value, duration: Math.max(5, Math.min(240, Number(f.duration.value) || 30)), repeat: f.repeat.value, reminder:Number(f.reminder.value), notes: f.notes.value.trim().slice(0, 500) };
    const taskId=old?.id || form.dataset.newRecordId;
    const requestedPriority = f.makePriority.checked && !f.makePriority.disabled;
    const priorityDate=date;
    const destinationIds=priorityIdsForDate(priorityDate);
    const wasPriorityForDate=destinationIds.includes(taskId);
    if (requestedPriority && !wasPriorityForDate && destinationIds.length >= 3) {
      toast('You already have three priorities for this date. Remove one before adding another.');
      updateTaskPriorityChoice();return;
    }
    if (requestedPriority && !wasPriorityForDate && !state.priorities.some(row => row.date === priorityDate) && state.priorities.length >= 730) {
      return toast('The saved priority limit has been reached for this browser.');
    }
    // When editing a task date, keep its priority record consistent with the task occurrence.
    // Updating the task and priority records together prevents half-saved relationships.
    if (old && old.dueDate!==date) {
      const oldDate=old.dueDate;
      const previous=priorityIdsForDate(oldDate);
      if(previous.includes(taskId)) setPriorityIdsInMemory(oldDate,previous.filter(item=>item!==taskId));
    }
    if (category && !categories[category]) {
      categories[category] = { name: areaName, short: areaName, color: defaultAreas[category]?.color || 'purple', goal: '' };
      hiddenAreas.delete(category);
    }
    if (old) Object.assign(old, values);
    else state.tasks.push({id:taskId,...values,completed:false,completedDates:[]});
    if (requestedPriority && !wasPriorityForDate) setPriorityIdsInMemory(priorityDate,[...destinationIds,taskId]);
    if (!requestedPriority && wasPriorityForDate) setPriorityIdsInMemory(priorityDate,destinationIds.filter(item=>item!==taskId));
    if (!await savePlannerChanges()) return;
    if (requestedPriority && !wasPriorityForDate) void account?.recordWorkspaceActivity?.('prioritiesSaved');
    compassChosen.clear();for(const key of priorityIdsForDate(state.selectedDate))compassChosen.add(key);
    closeTask(); render(); toast(requestedPriority ? 'Task saved and added to Daily Compass.' : (old ? 'Task updated.' : 'New task added.'));
  });
  $('#task-form').addEventListener('click', (e) => {
    if (e.target.closest('#delete-task')) {
      const id = $('#modal-backdrop').dataset.editId, t = state.tasks.find(t => t.id === id);
      if (t) requestConfirmation('Delete this task?', `“${t.title}” will be removed from your planner. This cannot be undone.`, 'Delete task', async () => {
        state.tasks = state.tasks.filter(item => item.id !== id);
        if (!await savePlannerChanges()) return;
        closeTask(); render(); toast('Task deleted.');
      });
    }
  });
  $('#event-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if ($('#event-backdrop').hidden) return;
    const f=e.currentTarget.elements, title=f.title.value.trim(), date=f.date.value;
    if (!title || !date || !DayframeDataSafety.validTime(f.time.value)) return;
    const category = categories[f.category.value] ? f.category.value : '';
    const values={title:title.slice(0,120),category,date,time:f.time.value,duration:Math.max(5,Math.min(720,Number(f.duration.value)||60)),reminder:Number(f.reminder.value),location:f.location.value.trim().slice(0,180)};
    const old=state.events.find(ev=>ev.id===f.id.value);
    if(old) Object.assign(old,values); else state.events.push({id:e.currentTarget.dataset.newRecordId,...values});
    if (!await savePlannerChanges()) return;
    selectDate(date); selectCalendarMonth(date.slice(0,7));
    closeEvent(); render(); toast(old?'Event updated.':'Event added to your calendar.');
  });
  $('#event-form').addEventListener('click', e=>{
    if(e.target.closest('#delete-event')) {
      const id=$('#event-backdrop').dataset.editId, ev=state.events.find(ev=>ev.id===id);
      if(ev) requestConfirmation('Delete this event?', `“${ev.title}” will be removed from your calendar. This cannot be undone.`, 'Delete event', async () => {
        state.events = state.events.filter(event => event.id !== id);
        if (!await savePlannerChanges()) return;
        closeEvent(); render(); toast('Event deleted.');
      });
    }
  });
  // Timetable validation is scoped to shared weekdays. Editing a period must
  // never count that same record as its own duplicate or scheduling conflict.
  function timetableConflicts(values, editingId) {
    const normalized = value => String(value || '').trim().replace(/\s+/g,' ').toLowerCase();
    const start = timeToMins(values.time), end = start + values.duration;
    let duplicate = null, overlapping = null;
    for (const item of state.timetable) {
      if (item.id === editingId) continue;
      const commonDays = values.weekdays.filter(day => item.weekdays.includes(day));
      if (!commonDays.length) continue;
      if (item.time === values.time && normalized(item.subject) === normalized(values.subject)) {
        duplicate = {item, commonDays};
        break;
      }
      const a = Math.max(start, timeToMins(item.time));
      const b = Math.min(end, timeToMins(item.time) + Number(item.duration));
      if (a < b && !overlapping) overlapping = {item, commonDays, start:a, end:b};
    }
    return {duplicate, overlapping};
  }
  async function persistTimetablePeriod(values, editingId) {
    const existing = state.timetable.find(period => period.id === editingId);
    if (existing) Object.assign(existing, values);
    else state.timetable.push({id:uid(),...values});
    if (!await savePlannerChanges()) return;
    closePeriod(); render(); toast(existing ? 'Commitment updated.' : 'Commitment added to your weekly schedule.');
  }
  $('#timetable-form').addEventListener('submit', e=>{
    e.preventDefault();
    const form = e.currentTarget;
    const weekdays = [...form.querySelectorAll('input[name="weekday"]:checked')].map(box => Number(box.value)).sort((a,b)=>a-b);
    $('#timetable-day-error').hidden = weekdays.length > 0;
    if (!weekdays.length) return;
    const subject = form.elements.subject.value.trim(), time = form.elements.time.value;
    const duration = Number(form.elements.duration.value);
    if (!subject || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) || !Number.isInteger(duration) || duration < 15 || duration > 480) return;
    const values = {subject:subject.slice(0,90),weekdays,time,duration,location:form.elements.location.value.trim().slice(0,90),color:form.elements.color.value,showInDay:form.elements.showInDay.checked};
    const editingId = form.elements.id.value;
    const {duplicate,overlapping} = timetableConflicts(values, editingId);
    const dayNames = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
    if (duplicate) {
      const days = duplicate.commonDays.map(i=>dayNames[i]).join(', ');
      // The user can correct the form or open the existing record for editing.
      requestConfirmation('This period already exists',
        `“${duplicate.item.subject}” is already scheduled for ${days} at ${formatTime(time)}. Edit the existing period instead of creating a duplicate.`,
        'Edit existing period', () => openPeriod(duplicate.item.id), {kind:'warning',cancelLabel:'Change details'});
      return;
    }
    if (overlapping) {
      const days = overlapping.commonDays.map(i=>dayNames[i]).join(', ');
      const interval = `${formatMinuteTime(overlapping.start)}–${formatMinuteTime(overlapping.end)}`;
      requestConfirmation('Possible scheduling conflict',
        `“${values.subject}” overlaps with “${overlapping.item.subject}” on ${days}, ${interval}. Check the time before choosing to keep both periods.`,
        'Keep both', () => persistTimetablePeriod(values,editingId), {kind:'warning',cancelLabel:'Change time'});
      return;
    }
    persistTimetablePeriod(values,editingId);
  });
  $('#delete-timetable').addEventListener('click',()=>{
    const id = $('#timetable-form').elements.id.value, period = state.timetable.find(p=>p.id===id);
    if(!period)return;
    requestConfirmation('Remove this period?', `“${period.subject}” will be removed from your weekly schedule on all selected days. Your to-do tasks will stay unchanged.`, 'Remove period',async()=>{
      state.timetable=state.timetable.filter(p=>p.id!==id);
      if (!await savePlannerChanges()) return;
      closePeriod(); render(); toast('Timetable period removed.');
    });
  });
  $('#area-form').addEventListener('submit', async e=>{
    e.preventDefault(); const f=e.currentTarget.elements,name=f.name.value.trim(),id=f.id.value; if(!name)return;
    if(Object.entries(categories).some(([key,a])=>key!==id&&a.name.toLowerCase()===name.toLowerCase()))return toast('An area with this name already exists.');
    const key=categories[id]?id:e.currentTarget.dataset.newRecordId;
    const existing=!!categories[id];
    categories[key]={name:name.slice(0,32),short:name.slice(0,32),color:f.color.value,goal:f.goal.value.trim().slice(0,240)};
    if (!await savePlannerChanges()) return;
    state.activeArea=key;state.view='area';clearTaskSelection();
    closeArea();render();toast(existing?'Area updated.':`${name} area created.`);
  });
  $('#delete-area').addEventListener('click',()=>requestDeleteArea($('#area-form').elements.id.value));
  $('#add-task-top').addEventListener('click', () => openTask());
  $('#close-modal').addEventListener('click', closeTask);
  $('#cancel-task').addEventListener('click', closeTask);
  $('#modal-backdrop').addEventListener('click', (e) => { if (e.target === e.currentTarget) closeTask(); });
  $('#confirm-cancel').addEventListener('click', closeConfirmation);
  $('#confirm-proceed').addEventListener('click', () => {
    const action = confirmationAction;
    closeConfirmation();
    if (action) action();
  });
  $('#confirmation-backdrop').addEventListener('click', e => { if (e.target === e.currentTarget) closeConfirmation(); });
  $('#close-resource').addEventListener('click', closeResourceChoices);
  $('#resource-done').addEventListener('click', closeResourceChoices);
  $('#resource-backdrop').addEventListener('click', e => { if (e.target === e.currentTarget) closeResourceChoices(); });
  $('#close-event').addEventListener('click',closeEvent);
  $('#cancel-event').addEventListener('click',closeEvent);
  $('#event-backdrop').addEventListener('click',e=>{if(e.target===e.currentTarget)closeEvent();});
  $('#close-timetable').addEventListener('click',closePeriod);
  $('#cancel-timetable').addEventListener('click',closePeriod);
  $('#timetable-backdrop').addEventListener('click',e=>{if(e.target===e.currentTarget)closePeriod();});
  $('#add-area').addEventListener('click',()=>openArea());
  $('#close-area').addEventListener('click',closeArea);
  $('#cancel-area').addEventListener('click',closeArea);
  $('#area-backdrop').addEventListener('click',e=>{if(e.target===e.currentTarget)closeArea();});
  $('#settings-btn').addEventListener('click', () => openSettings());
  $('#available-hours-editor').addEventListener('change', updateAvailableHoursLabel);
  $('#settings-clock').addEventListener('change', event => {
    const { availableFrom, availableUntil } = event.target.form.elements;
    for (const field of [availableFrom, availableUntil]) clockFields.get(field)(field.value, event.target.value);
    updateAvailableHoursLabel();
  });
  async function saveSettingsSection(localSettings, accountSettings, status, successMessage) {
    if (plannerSavePending || account?.preferencesUnavailable) return;
    const buttons = [...document.querySelectorAll(settingsSubmitButtons)];
    const navigation = [$('#sidebar'), $('.topbar')];
    plannerSavePending = true;
    navigation.forEach(element => { element.inert = true; });
    buttons.forEach(button => { button.disabled = true; });
    status.textContent = 'Saving…';
    try {
      await account?.savePreferences?.(accountSettings);
      Object.assign(state.settings, localSettings);
      if (!save()) throw new Error('Could not update the planner view');
      render();
      status.textContent = successMessage;
    } catch {
      status.textContent = 'Could not save. Try again.';
    } finally {
      buttons.forEach(button => { button.disabled = false; });
      navigation.forEach(element => { element.inert = false; });
      plannerSavePending = false;
    }
  }

  $('#settings-name-form').addEventListener('submit', event => {
    event.preventDefault();
    const settings = { name: event.currentTarget.elements.name.value.trim() };
    void saveSettingsSection(settings, settings, $('#settings-name-status'), 'Display name saved.');
  });

  $('#settings-form').addEventListener('submit', event => {
    event.preventDefault();
    const { availableFrom, availableUntil, clock } = event.currentTarget.elements;
    const from = DayframeCompass.toMin(availableFrom.value);
    const until = DayframeCompass.toMin(availableUntil.value);
    const status = $('#settings-save-status');
    if (from === null || until === null || until - from < 15 || until - from > 900) {
      status.textContent = 'Available hours must span 15 minutes to 15 hours.';
      $('#available-hours-editor').open = true;
      $('#available-from-hour').focus();
      return;
    }
    const settings = { clock: clock.value, availableFrom: availableFrom.value, availableUntil: availableUntil.value };
    void saveSettingsSection(settings, { clock: settings.clock,
      availableFromMinutes: from, availableUntilMinutes: until }, status, 'Planning preferences saved.');
  });

  $('#settings-reset').addEventListener('click', async event => {
    const button = event.currentTarget;
    const status = $('#settings-reset-status');
    button.disabled = true;
    try {
      await account.resetPassword();
      status.textContent = 'Reset link sent. Check your inbox.';
    } catch (error) {
      status.textContent = error.code === 'auth/too-many-requests'
        ? 'Too many requests. Wait a moment and try again.' : 'Could not send the reset link. Try again.';
    } finally {
      button.disabled = false;
    }
  });

  const deleteDialog = $('#account-delete-dialog');

  $('#feedback-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('[type="submit"]');
    if (!account?.sendFeedback || button.disabled) return;
    const f = form.elements;
    const message = f.message.value.trim();
    const status = $('#settings-feedback-status');
    if (!message) {
      status.textContent = 'Enter a message before sending.';
      f.message.focus();
      return;
    }
    const feedback = { message, category: f.category.value, allowReply: f.allowReply.checked };
    button.disabled = true;
    status.textContent = 'Sending…';
    try {
      await account.sendFeedback(feedback);
      if (f.message.value.trim() === message && f.category.value === feedback.category
        && f.allowReply.checked === feedback.allowReply) form.reset();
      status.textContent = 'Feedback sent. Thank you.';
    } catch {
      status.textContent = 'Could not send feedback. Try again.';
    } finally {
      button.disabled = false;
    }
  });
  $('#enable-reminders').addEventListener('click', toggleBrowserReminders);
  window.addEventListener('focus', () => {
    if (state.view === 'settings' && !$('#enable-reminders').matches(':focus')) updateReminderSwitch();
  });
  $('#global-search').addEventListener('input', (e) => {
    state.search = e.target.value.trim();
    if (state.search && state.view !== 'all') {
      listingMode = 'tasks';
      clearTaskSelection();
      state.view = 'all';
    }
    render();
  });
  mobileMenu.addEventListener('click', () => {
    sidebar.classList.add('open');
    mobileOverlay.hidden = false;
    mainShell.inert = true;
    mobileMenu.setAttribute('aria-expanded', 'true');
    closeMobileMenu.focus({ preventScroll: true });
  });
  closeMobileMenu.addEventListener('click', closeMobile);
  mobileOverlay.addEventListener('click', closeMobile);
  mobileNavigation.addEventListener('change', event => { if (!event.matches) closeMobile(); });
  document.addEventListener('keydown', (e) => {
    if (deleteDialog.open || plannerSavePending || !onboardingScreen.hidden) return;
    if (e.key === 'Escape') {
      if (!$('#confirmation-backdrop').hidden) closeConfirmation();
      else if (!$('#resource-backdrop').hidden) closeResourceChoices();
      else {
        const picker = $('.calendar-color-picker[open]');
        if (picker?.contains(document.activeElement)) {
          picker.open = false;
          picker.querySelector('summary').focus();
          return;
        }
        closeTask(); closeEvent(); closePeriod(); closeArea(); closeMobile();
      }
    }
    const isEditing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    const noModal=['#modal-backdrop','#event-backdrop','#timetable-backdrop','#area-backdrop','#confirmation-backdrop','#resource-backdrop'].every(s=>$(s).hidden);
    if (e.key === '/' && !isEditing && noModal) { e.preventDefault(); $('#global-search').focus(); }
    if (e.key.toLowerCase() === 'n' && !isEditing && noModal) { e.preventDefault(); openTask(); }
  });
  setInterval(checkReminders,30000);
  setInterval(syncLocalDay, 60000);
  render();
  appReady=true;
  const previewOnboarding = !account && new URLSearchParams(window.location?.search || '').get('onboarding') === '1';
  if ((previewOnboarding || state.settings.onboardingComplete === false) && !safeStore.issues.length && !storageFailure) openOnboarding();
  uiStateRestored = true;
  if (onboardingScreen.hidden && Number.isFinite(savedUiState.scrollY) && savedUiState.scrollY > 0) {
    requestAnimationFrame(() => {
      window.scrollTo({ top: Math.max(0, Math.min(savedUiState.scrollY, document.documentElement.scrollHeight)), behavior: 'auto' });
      persistWorkspaceUiState();
    });
  } else {
    persistWorkspaceUiState(0);
  }
  checkReminders();
})();
