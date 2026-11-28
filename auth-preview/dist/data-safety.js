/* Dayframe V2 security hardening, separate from the preserved V1.0.0 release.
 * Browser-only, no remote requests. Also exports for Node regression tests. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.DayframeDataSafety = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const JOURNAL_KEY = 'dayframe.safety.journal.v1';
  const DATA_KEYS = [
    'dayframe.tasks.v1','dayframe.settings.v1','dayframe.focus.v1',
    'dayframe.areas.v2','dayframe.hiddenAreas.v1','dayframe.events.v2','dayframe.timetable.v1',
    'dayframe.generalized.v2','dayframe.plans.v1','dayframe.priorities.v1'
  ];
  const plain = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const str = (x, limit) => typeof x === 'string' && x.length <= limit;
  const id = x => str(x, 120) && x.length > 0;
  const validDate = x => {
    if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
    const [year, month, day] = x.split('-').map(Number);
    if (year < 1900 || year > 2200) return false;
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() + 1 === month && date.getUTCDate() === day;
  };
  const validTime = x => typeof x === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x);
  const validMinutes = (x,min,max) => Number.isInteger(x) && x >= min && x <= max;
  const timeOrEmpty = x => x === '' || x == null || validTime(x);
  const validTask = t => plain(t) && id(t.id) && str(t.title,120) && t.title.trim().length > 0 && (t.category === '' || id(t.category)) && validDate(t.dueDate) && timeOrEmpty(t.time) && validMinutes(Number(t.duration),5,240) && (!t.priority || ['low','medium','high'].includes(t.priority)) && (!t.repeat || ['none','daily','weekly'].includes(t.repeat)) && (!t.notes || str(t.notes,500)) && (!t.completedDates || (Array.isArray(t.completedDates) && t.completedDates.length <= 3000 && t.completedDates.every(validDate)));
  const validEvent = e => plain(e) && id(e.id) && str(e.title,120) && e.title.trim().length > 0 && validDate(e.date) && validTime(e.time) && validMinutes(Number(e.duration || 60),5,720) && (!e.location || str(e.location,180)) && (e.category === undefined || e.category === '' || id(e.category));
  const validPeriod = p => plain(p) && id(p.id) && str(p.subject,90) && p.subject.trim().length > 0 && Array.isArray(p.weekdays) && p.weekdays.length >= 1 && p.weekdays.length <= 7 && p.weekdays.every(n=>Number.isInteger(n) && n>=0 && n<=6) && validTime(p.time) && validMinutes(Number(p.duration),15,480) && (!p.location || str(p.location,90));
  const validFocus = s => plain(s) && validDate(s.date) && validMinutes(s.minutes,0,1440) && str(s.label || '',120) && (s.time === undefined || validTime(s.time));
  const uniqueIds = records => new Set(records.map(x => x.id)).size === records.length;
  const validAreas = areas => plain(areas) && Object.entries(areas).length <= 500 && Object.entries(areas).every(([key,a]) => /^[a-z0-9-]{1,70}$/.test(key) && plain(a) && str(a.name,32) && a.name.trim() && (!a.goal || str(a.goal,240)) && ['purple','orange','blue','green'].includes(a.color));
  // An approved plan references existing tasks and owns only day-specific slots.
  // Plans do not change task dates, recurring templates, calendar events or timetables.
  const validApprovedPlan = p => plain(p) && validDate(p.date) &&
    Array.isArray(p.priorityTaskIds) && p.priorityTaskIds.length <= 3 &&
    p.priorityTaskIds.every(id) && new Set(p.priorityTaskIds).size === p.priorityTaskIds.length &&
    Array.isArray(p.sessions) && p.sessions.length <= 3 &&
    p.sessions.every(x => plain(x) && id(x.taskId) && p.priorityTaskIds.includes(x.taskId) &&
      validTime(x.start) && validMinutes(x.duration,5,240) &&
      Number(x.start.slice(0,2))*60+Number(x.start.slice(3))+x.duration<=1440) &&
    new Set(p.sessions.map(x=>x.taskId)).size === p.sessions.length &&
    p.sourceHash !== undefined && str(p.sourceHash,32) && /^[a-f0-9]{8}$/.test(p.sourceHash) &&
    p.approvedAt !== undefined && str(p.approvedAt,40) && !Number.isNaN(Date.parse(p.approvedAt));
  const validPlans = plans => Array.isArray(plans) && plans.length <= 730 &&
    plans.every(validApprovedPlan) && new Set(plans.map(x=>x.date)).size === plans.length;
  // User-selected priorities are separate from optional approved time slots.
  // Empty selections are intentional, including when overriding a legacy plan.
  const validPriorities = rows => Array.isArray(rows) && rows.length <= 730 &&
    rows.every(x => plain(x) && validDate(x.date) && Array.isArray(x.taskIds) &&
      x.taskIds.length <= 3 && x.taskIds.every(id) &&
      new Set(x.taskIds).size === x.taskIds.length &&
      str(x.updatedAt,40) && !Number.isNaN(Date.parse(x.updatedAt))) &&
    new Set(rows.map(x=>x.date)).size === rows.length;
  const shape = {
    'dayframe.plans.v1': validPlans,
    'dayframe.priorities.v1': validPriorities,
    'dayframe.tasks.v1': x => Array.isArray(x) && x.length <= 10000 && x.every(validTask) && uniqueIds(x),
    'dayframe.settings.v1': x => plain(x) && (x.onboardingComplete === undefined || typeof x.onboardingComplete === 'boolean') && (!x.name || str(x.name,40)) && (!x.clock || ['12','24'].includes(x.clock)) && (x.availableFrom===undefined || validTime(x.availableFrom)) && (x.availableUntil===undefined || validTime(x.availableUntil)) && (x.availableFrom===undefined || x.availableUntil===undefined || (Number(x.availableUntil.slice(0,2))*60+Number(x.availableUntil.slice(3)))-(Number(x.availableFrom.slice(0,2))*60+Number(x.availableFrom.slice(3)))>=15 && (Number(x.availableUntil.slice(0,2))*60+Number(x.availableUntil.slice(3)))-(Number(x.availableFrom.slice(0,2))*60+Number(x.availableFrom.slice(3)))<=900),
    'dayframe.focus.v1': x => Array.isArray(x) && x.length <= 5000 && x.every(validFocus),
    'dayframe.areas.v2': validAreas,
    'dayframe.hiddenAreas.v1': x => Array.isArray(x) && x.length <= 50 && x.every(id),
    'dayframe.events.v2': x => Array.isArray(x) && x.length <= 10000 && x.every(validEvent) && uniqueIds(x),
    'dayframe.timetable.v1': x => Array.isArray(x) && x.length <= 2000 && x.every(validPeriod) && uniqueIds(x)
  };
  function createStore(storage) {
    const issues = [];
    let trackedRaw = null;
    let conflict = false;
    const reportIssue = (key) => { if (!issues.includes(key)) issues.push(key); };
    // Optimistic guard against a second tab overwriting data that changed after load.
    function snapshot() {
      const values = Object.create(null);
      for (const key of DATA_KEYS) values[key] = storage.getItem(key);
      return values;
    }
    const changedSinceRead = (current) => trackedRaw !== null &&
      DATA_KEYS.some(key => current[key] !== trackedRaw[key]);
    function has(key) { try { return storage.getItem(key) !== null; } catch { reportIssue(key); return true; } }
    function recover() {
      let raw;
      try { raw = storage.getItem(JOURNAL_KEY); } catch { reportIssue(JOURNAL_KEY); return false; }
      if (raw === null) {
        try { trackedRaw = snapshot(); return true; }
        catch { reportIssue(JOURNAL_KEY); return false; }
      }
      try {
        const journal = JSON.parse(raw);
        if (!plain(journal) || !plain(journal.before) || !Object.keys(journal.before).every(key => DATA_KEYS.includes(key))) throw Error('Unrecognized recovery journal');
        for (const [key, value] of Object.entries(journal.before)) {
          if (value !== null && typeof value !== 'string') throw Error('Invalid journal entry');
        }
        for (const [key, value] of Object.entries(journal.before)) {
          if (value === null) storage.removeItem(key); else storage.setItem(key, value);
        }
        storage.removeItem(JOURNAL_KEY);
        trackedRaw = snapshot();
        return true;
      } catch { reportIssue(JOURNAL_KEY); return false; }
    }
    function read(key, fallback) {
      let raw;
      try { raw = storage.getItem(key); } catch { reportIssue(key); return fallback; }
      if (raw === null) return fallback;
      try { const data=JSON.parse(raw); if (data === null || (shape[key] && !shape[key](data))) throw Error('Invalid data'); return data; }
      catch { reportIssue(key); return fallback; }
    }
    function write(values) {
      if (issues.length || conflict) return false;
      const keys = Object.keys(values);
      if (!keys.length || !keys.every(key=>DATA_KEYS.includes(key))) return false;
      const before = {};
      try {
        const current = snapshot();
        if (changedSinceRead(current)) { conflict = true; return false; }
        if (trackedRaw === null) trackedRaw = current;
        for (const key of keys) before[key] = current[key];
        const after = {};
        for (const key of keys) {
          after[key] = JSON.stringify(values[key]);
          if (after[key] === undefined || (shape[key] && !shape[key](values[key]))) return false;
        }
        // Must obtain crash-recovery space before changing any application data.
        storage.setItem(JOURNAL_KEY,JSON.stringify({version:1,before}));
        try {
          for (const key of keys) storage.setItem(key,after[key]);
          storage.removeItem(JOURNAL_KEY);
          trackedRaw = Object.assign(Object.create(null), current, after);
          return true;
        } catch {
          // Best-effort rollback. If it fails, the journal remains for next startup.
          let restored = true;
          for (const key of keys) {
            try { before[key] === null ? storage.removeItem(key) : storage.setItem(key,before[key]); }
            catch { restored = false; }
          }
          if (restored) { try {storage.removeItem(JOURNAL_KEY);} catch {} }
          else reportIssue(JOURNAL_KEY);
          return false;
        }
      } catch { return false; }
    }
    function exportRaw() {
      const data={format:'dayframe-raw-recovery',version:1,exportedAt:new Date().toISOString(),values:{}};
      for (const key of DATA_KEYS) { try { data.values[key]=storage.getItem(key); } catch { data.values[key]=null; } }
      try { data.journal=storage.getItem(JOURNAL_KEY); } catch { data.journal=null; }
      return data;
    }
    function discardInvalid() {
      // Explicit user action only. Journal deletion as well, so a failed erase
      // cannot leave partially deleted user records behind.
      if (!issues.length || issues.includes(JOURNAL_KEY) || conflict ||
          !issues.every(key => DATA_KEYS.includes(key))) return false;
      const keys = [...issues];
      const before = {};
      try {
        const current = snapshot();
        if (changedSinceRead(current)) { conflict = true; return false; }
        for (const key of keys) before[key] = current[key];
        storage.setItem(JOURNAL_KEY, JSON.stringify({version:1,before}));
        try {
          for (const key of keys) storage.removeItem(key);
          storage.removeItem(JOURNAL_KEY);
          trackedRaw = Object.assign(Object.create(null), current);
          for (const key of keys) trackedRaw[key] = null;
          issues.length = 0;
          return true;
        } catch {
          let restored = true;
          for (const key of keys) {
            try { if (before[key] === null) storage.removeItem(key);
              else storage.setItem(key, before[key]); }
            catch { restored = false; }
          }
          if (restored) { try { storage.removeItem(JOURNAL_KEY); } catch { reportIssue(JOURNAL_KEY); } }
          else reportIssue(JOURNAL_KEY);
          return false;
        }
      } catch { return false; }
    }
    return {issues,has,recover,read,write,exportRaw,discardInvalid,
      get conflict() { return conflict; }};
  }
  function normalizeImport(data) {
    if (!plain(data) || data.format !== 'dayframe-backup' || ![1,2,3,4,5].includes(data.version)) throw Error('Not a recognized Dayframe backup.');
    if (!shape['dayframe.tasks.v1'](data.tasks)) throw Error('Backup tasks are invalid, duplicated, or too large.');
    const events=data.events || [], timetable=data.timetable || [], focusLog=data.focusLog || [];
    const plans=data.version>=4 ? data.plans : [];
    const priorities=data.version>=5 ? data.priorities : [];
    if (!validPlans(plans)) throw Error('Backup approved daily plans are invalid.');
    if (!validPriorities(priorities)) throw Error('Backup daily priority selections are invalid.');

    if (!shape['dayframe.events.v2'](events)) throw Error('Backup events have invalid dates, times, or IDs.');
    if (!shape['dayframe.timetable.v1'](timetable)) throw Error('Backup timetable is invalid.');
    if (!shape['dayframe.focus.v1'](focusLog)) throw Error('Backup focus history is invalid.');
    const hiddenAreas = Array.isArray(data.hiddenAreas) ? data.hiddenAreas.filter(x=>['learning','work','personal','wellness'].includes(x)) : [];
    if (data.areas !== undefined && !validAreas(data.areas)) throw Error('Backup areas are invalid.');
    const categories = Object.assign(Object.create(null),{
      learning:{name:'Learning',short:'Learning',color:'orange'},
      work:{name:'Work & projects',short:'Work',color:'blue'},
      personal:{name:'Personal',short:'Personal',color:'purple'},
      wellness:{name:'Wellbeing',short:'Wellbeing',color:'green'}
    });
    for(const key of hiddenAreas) delete categories[key];
    if(data.areas) for(const [key,area] of Object.entries(data.areas)) if(!hiddenAreas.includes(key)) categories[key]={name:area.name,short:str(area.short,32)?area.short:area.name,color:area.color,goal:area.goal || ''};
    if (data.tasks.some(t=>t.category==='cyber') && !categories.cyber) categories.cyber={name:'Cybersecurity',short:'Cybersecurity',color:'purple'};
    if (!data.tasks.every(t=>t.category === '' || Object.hasOwn(categories,t.category))) throw Error('Task refers to a missing area.');
    const tasks = data.tasks.map(t=>({ id:t.id,title:t.title,category:t.category,dueDate:t.dueDate,time:t.time||'',duration:Number(t.duration),priority:t.priority||'medium',repeat:t.repeat||'none',notes:t.notes||'',reminder:[-1,0,5,10,30].includes(Number(t.reminder))?Number(t.reminder):-1,completed:!!t.completed,completedDates:Array.isArray(t.completedDates)?[...new Set(t.completedDates)]:[] }));
    const normalizedEvents=events.map(e=>({id:e.id,title:e.title,category:e.category && Object.hasOwn(categories,e.category) ? e.category : '',date:e.date,time:e.time,duration:Number(e.duration||60),reminder:[-1,0,5,10,30].includes(Number(e.reminder))?Number(e.reminder):-1,location:e.location||''}));
    const normalizedTimetable=timetable.map(p=>({id:p.id,subject:p.subject,weekdays:[...new Set(p.weekdays)].sort((a,b)=>a-b),time:p.time,duration:Number(p.duration),location:p.location||'',color:['purple','orange','blue','green'].includes(p.color)?p.color:'blue',showInDay:p.showInDay!==false}));
    const savedFrom=data.settings?.availableFrom,savedUntil=data.settings?.availableUntil;
    const windowValid=validTime(savedFrom) && validTime(savedUntil) && (Number(savedUntil.slice(0,2))*60+Number(savedUntil.slice(3)))-(Number(savedFrom.slice(0,2))*60+Number(savedFrom.slice(3)))>=15 && (Number(savedUntil.slice(0,2))*60+Number(savedUntil.slice(3)))-(Number(savedFrom.slice(0,2))*60+Number(savedFrom.slice(3)))<=900;
    const settings = {name:str(data.settings?.name,40)?data.settings.name:'',clock:data.settings?.clock==='24'?'24':'12',availableFrom:windowValid?savedFrom:'09:00',availableUntil:windowValid?savedUntil:'18:00'};
    if (typeof data.settings?.onboardingComplete === 'boolean') settings.onboardingComplete = data.settings.onboardingComplete;
    return {tasks,events:normalizedEvents,timetable:normalizedTimetable,plans,priorities,focusLog:focusLog.map(s=>({date:s.date,minutes:s.minutes,label:s.label || 'Focus session', ...(s.time === undefined ? {} : {time:s.time})})),areas:categories,hiddenAreas,settings};
  }
  return {JOURNAL_KEY,DATA_KEYS,validDate,validTime,validTask,normalizeImport,createStore};
});
