import { collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query, serverTimestamp, setDoc, startAfter } from 'firebase/firestore';
import { hosted } from './firebase-client.js';
import { drawChart, metricCards, validCount } from './founder-analytics.js';

export const pages = [
  { path: '/admin', label: 'Overview', show: overview },
  { path: '/admin/analytics', label: 'Analytics', show: analytics },
  { path: '/admin/feedback', label: 'Feedback', show: feedback },
  { path: '/admin/users', label: 'Users', show: users },
  { path: '/admin/health', label: 'App health', show: health },
  { path: '/admin/security', label: 'Security', show: security },
  { path: '/admin/super-admin', label: 'Super Admin', show: superAdmin }
];

const zone = 'Africa/Lagos';
const date = new Intl.DateTimeFormat('en-GB', { timeZone: zone, dateStyle: 'medium' });
const time = new Intl.DateTimeFormat('en-GB', { timeZone: zone, dateStyle: 'medium', timeStyle: 'short', hour12: true });
const rangeOptions = [[1, 'Today'], [3, '3 days'], [7, '7 days'], [14, '14 days'], [30, '30 days']];
const categories = { problem: 'Problem report', suggestion: 'Suggestion', other: 'Other feedback', bug: 'Bug', confusing: 'Confusing experience', idea: 'Feature idea' };
const states = { new: 'New', investigating: 'Investigating', fixed: 'Fixed' };

function el(tag, value, style) {
  const node = document.createElement(tag);
  if (value != null) node.textContent = value;
  if (style) node.className = style;
  return node;
}

function panel(title, copy) {
  const region = el('section', null, 'admin-panel');
  region.append(el('h2', title));
  if (copy) region.append(el('p', copy));
  return region;
}

function link(label, href) {
  const node = el('a', label);
  node.href = href;
  return node;
}

function formatTime(value) {
  const instant = value?.toMillis?.() ?? Date.parse(value);
  return Number.isFinite(instant) ? `${time.format(instant).replace(/\b(am|pm)\b/g, part => part.toUpperCase())} WAT` : 'Data unavailable';
}

function table(headers, rows, label) {
  const container = el('div', null, 'table-scroll admin-table');
  container.tabIndex = 0;
  container.setAttribute('role', 'region');
  container.setAttribute('aria-label', label);
  const node = el('table');
  const top = node.createTHead().insertRow();
  for (const heading of headers) {
    const cell = el('th', heading);
    cell.scope = 'col';
    top.append(cell);
  }
  const body = node.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = value ?? 'Data unavailable';
  }
  container.append(node);
  return container;
}

async function metrics(db) {
  return (await getDocFromServer(doc(db, 'founderOverview', 'summary'))).data() ?? {};
}

function options(items, className, label, initial, update) {
  const group = el('div', null, className);
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', label);
  function select(value) {
    for (const button of group.children) button.setAttribute('aria-pressed', String(String(value) === button.value));
    update(value);
  }
  for (const [value, label] of items) {
    const button = el('button', label);
    button.type = 'button';
    button.value = value;
    button.setAttribute('aria-pressed', String(value === initial));
    button.addEventListener('click', () => select(value));
    group.append(button);
  }
  return group;
}

function period(summary, length) {
  const days = (Array.isArray(summary.days) ? summary.days : [])
    .filter(item => item && typeof item.date === 'string' && Number.isFinite(Date.parse(item.date))).slice(-length);
  const activation = days.filter(day => day.activation).reduce((total, day) => ({
    eligible: (total?.eligible ?? 0) + day.activation.eligible,
    pending: (total?.pending ?? 0) + day.activation.pending,
    opened: (total?.opened ?? 0) + day.activation.opened,
    planned: (total?.planned ?? 0) + day.activation.planned
  }), null);
  const visits = days.filter(item => validCount(item.visitors)).length;
  return {
    days, activation,
    signups: days.length === length && days.every(item => validCount(item.signups))
      ? days.reduce((total, item) => total + item.signups, 0) : null,
    visits,
    totals: visits ? summary.periodTotals?.[length] ?? {} : {},
    label: days.length ? `${date.format(Date.parse(days[0].date))}${days.length > 1 ? ' – ' + date.format(Date.parse(days.at(-1).date)) : ''} · WAT` : 'No metrics snapshot published'
  };
}

function linkedCards(entries) {
  const cards = metricCards(entries);
  entries.forEach((entry, index) => {
    const label = cards.children[index].querySelector('dt');
    label.replaceChildren(link(entry[0], entry[4]));
  });
  return cards;
}

async function reportsPage(db, cursor) {
  const constraints = [orderBy('createdAt', 'desc')];
  if (cursor) constraints.push(startAfter(cursor));
  const result = await getDocsFromServer(query(collection(db, 'betaFeedback'), ...constraints, limit(30)));
  const reports = await Promise.all(result.docs.map(async item => {
    const triage = (await getDocFromServer(doc(db, 'founderFeedbackTriage', item.id))).data();
    return { id: item.id, ...item.data(), triage: triage ?? { status: 'new', note: '', group: '' } };
  }));
  return { reports, cursor: result.docs.length === 30 ? result.docs.at(-1) : null };
}

async function overview(view, db, user) {
  const [snapshot, feedback, monitoring] = await Promise.allSettled([
    metrics(db), reportsPage(db), apiAvailable() ? adminRequest(user, 'security/alerts', {}) : null
  ]);
  const summary = snapshot.value ?? {};
  const open = (feedback.value?.reports ?? []).filter(report => report.triage.status !== 'fixed');
  const analyticsBox = el('section', null, 'admin-dashboard');
  const data = el('div', null, 'admin-dashboard-body');
  const dates = el('p');
  dates.setAttribute('aria-live', 'polite');
  const filters = options(rangeOptions, 'admin-filters', 'Overview date range', 14, render);
  function render(length) {
    const selected = period(summary, length);
    dates.textContent = selected.label;
    const websiteVisitors = summary.websiteTraffic?.endDate === selected.days.at(-1)?.date
      ? summary.websiteTraffic?.periodTotals?.[length] : null;
    const cards = linkedCards([
      ['Website visitors', websiteVisitors, 'primary', validCount(websiteVisitors) ? 'Selected period · GA4' : 'GA4 reporting unavailable', '/admin/analytics?tab=traffic'],
      ['New sign-ups', selected.signups, '', 'Selected period', '/admin/analytics?tab=activation'],
      ['Active planners', selected.totals.planningUsers, '', 'Selected period · tracked actions', '/admin/analytics?tab=usage'],
      ['Open feedback', feedback.status === 'fulfilled' ? open.length : null, '', feedback.value?.cursor ? 'In latest 30 reports' : 'Current status', '/admin/feedback']
    ]);
    const chart = drawChart(selected.days, 'signups', 'Growth progression', 'New sign-ups by day · WAT');
    chart.classList.add('hero-chart');
    const firstPlans = selected.days.map(day => ({ ...day, firstPlans: day.activation?.eligible ? day.activation.planned : null }));
    if (firstPlans.some(day => validCount(day.firstPlans))) chart.append(drawChart(firstPlans, 'firstPlans', 'First useful plans', 'Completed within 24 hours of sign-up, by sign-up date'));
    data.replaceChildren(cards, chart);
  }
  analyticsBox.append(filters, dates, data);
  render(14);
  view.append(analyticsBox);
  const attention = panel('Unresolved feedback', feedback.status === 'rejected' ? 'Feedback unavailable.' : open.length ? '' : 'No unresolved reports in the latest feedback.');
  const list = el('ul');
  for (const report of open.slice(0, 4)) {
    const item = el('li');
    item.append(link(`${categories[report.category] ?? 'Feedback'} · ${String(report.message).slice(0, 72)}`, `/admin/feedback#report-${encodeURIComponent(report.id)}`));
    list.append(item);
  }
  attention.append(list, link('Open feedback inbox', '/admin/feedback'));
  const unresolvedAlerts = monitoring.value?.filter(row => !row.reviewed);
  const alerts = panel('Security alerts', unresolvedAlerts
    ? unresolvedAlerts.length ? `${unresolvedAlerts.length} suspected bursts to review` : 'No alerts in the monitored signal.'
    : 'Alert signals are unavailable.');
  if (unresolvedAlerts?.length) {
    const latest = unresolvedAlerts[0];
    alerts.append(el('p', `Latest · ${latest.count} denied admin service requests · ${formatTime(latest.start)}`));
  }
  alerts.append(link('View signal coverage', '/admin/security'));
  const accountTotal = panel('Lifetime registrations on record', validCount(summary.registeredAccounts)
    ? `${summary.registeredAccounts.toLocaleString('en-GB')} accounts currently recorded by Firebase Authentication`
    : 'Data unavailable');
  if (summary.generatedAt) accountTotal.append(el('p', `Snapshot refreshed ${formatTime(summary.generatedAt)}`));
  const extra = el('div', null, 'admin-section-grid');
  extra.append(accountTotal, attention, alerts);
  view.append(extra);
}

async function analytics(view, db) {
  const summary = await metrics(db);
  let active = new URLSearchParams(location.search).get('tab');
  if (!['traffic', 'activation', 'usage'].includes(active)) active = 'traffic';
  let length = 14;
  const data = el('div', null, 'admin-dashboard');
  function show() {
    const selection = period(summary, length);
    const { days, totals, visits } = selection;
    const dateInfo = el('p', selection.label);
    dateInfo.setAttribute('role', 'status');
    const coverage = visits && visits < length ? `Workspace activity covers ${visits} of ${length} selected days.` : '';
    data.replaceChildren(dateInfo);
    if (coverage) data.append(el('p', coverage));
    if (active === 'traffic') {
      const traffic = summary.websiteTraffic?.endDate === days.at(-1)?.date ? summary.websiteTraffic : null;
      const websiteVisitors = traffic?.periodTotals?.[length];
      data.append(metricCards([
        ['Website visitors', websiteVisitors, '', validCount(websiteVisitors) ? 'Selected period · GA4' : 'GA4 reporting unavailable'],
        ['Signed-in users', totals.uniqueVisitors, 'visitors', 'Distinct accounts that opened Dayframe'],
        ['Active planners', totals.planningUsers, 'actions', 'Added or scheduled work, saved a priority, or completed a task']
      ]), drawChart(days, 'visitors', 'Signed-in workspace visits', 'Distinct accounts per day'),
      table(['Date', 'Website visitors', 'Signed-in users'], [...days].reverse().map(day => [day.date, traffic?.days?.[day.date], day.visitors]), 'Exact traffic values'),
      panel('Traffic sources', 'Tracking not started for campaign, search, social, referral, and direct or unknown traffic.'),
      panel('Approximate country'));
      data.lastChild.append(table(['Country', 'Website visitors', 'Sign-ups'], [['Unknown', null, null]], 'Country totals'));
    } else if (active === 'activation') {
      const cohort = selection.activation;
      const percent = (count, total) => total ? new Intl.NumberFormat('en-GB', { style: 'percent', maximumFractionDigits: 1 }).format(count / total) : '—';
      const completion = value => cohort?.eligible ? percent(value, cohort.eligible) + ' of measured sign-ups' : 'Data unavailable';
      const chartDays = days.map(day => ({ ...day, firstPlans: day.activation?.eligible ? day.activation.planned : null }));
      data.append(metricCards([
        ['Measured sign-ups', cohort?.eligible, '', cohort ? `${cohort.pending} still in their first 24 hours` : 'Tracking not started'],
        ['Opened within 24 hours', cohort?.eligible ? cohort.opened : null, '', completion(cohort?.opened)],
        ['First useful plan', cohort?.eligible ? cohort.planned : null, '', completion(cohort?.planned)]
      ]), drawChart(chartDays, 'firstPlans', 'First useful plans', 'Accounts that planned within 24 hours, grouped by sign-up day'),
        table(['Date', 'All sign-ups', 'Measured sign-ups', 'Pending', 'Opened within 24h', 'First plan within 24h'],
          [...days].reverse().map(day => [day.date, day.signups, day.activation?.eligible, day.activation?.pending,
            day.activation?.eligible ? day.activation.opened : null, day.activation?.eligible ? day.activation.planned : null]), 'Daily activation steps'),
        panel('24-hour activation', 'A first useful plan requires adding a task or event and then prioritizing, scheduling, or completing something within 24 hours of sign-up.'));
      if (summary.lifecycleStartedAt) data.lastChild.append(el('p', `Coverage from ${formatTime(summary.lifecycleStartedAt)}`));
      const retention = panel('Following-week retention', 'Recent sign-up cohorts with a complete Monday–Sunday return week. Return means at least one tracked planning action.');
      if (summary.retention?.length) retention.append(table(['Sign-up week', 'Accounts', 'Returned', 'Retention'],
        summary.retention.map(week => [week.week, week.accounts, week.returned, percent(week.returned, week.accounts)]), 'Weekly retention'));
      else retention.append(el('p', 'No measured cohorts have completed a return week.'));
      data.append(retention);
    } else {
      data.append(drawChart(days, 'actions', 'Planner activity', 'Priorities saved, tasks completed, and focus sessions finished'),
        table(['Feature', 'Distinct users', 'Total actions'], [
          ['Priorities saved', totals.features?.prioritiesSaved?.users, totals.features?.prioritiesSaved?.actions],
          ['Tasks completed', totals.features?.tasksCompleted?.users, totals.features?.tasksCompleted?.actions],
          ['Focus sessions started', totals.focusStarted?.users, totals.focusStarted?.actions],
          ['Focus sessions finished', totals.features?.focusFinished?.users, totals.features?.focusFinished?.actions]
        ], 'Feature usage totals'),
        table(['Date', 'Priorities saved', 'Tasks completed', 'Focus started', 'Focus finished', 'Recorded actions'],
          [...days].reverse().map(day => [day.date, day.prioritiesSaved, day.tasksCompleted, day.focusStarted, day.focusFinished, day.actions]), 'Exact daily feature values'),
        panel('Founder and tagged test activity', 'These accounts are included in the totals above. Test accounts need an explicit tag.'));
      data.lastChild.append(table(['Group', 'Distinct users', 'Recorded actions'], [
        ['Founder and tagged test accounts', totals.internal?.users, totals.internal?.actions]
      ], 'Identified internal activity'));
    }
  }
  view.append(options([['traffic', 'Traffic'], ['activation', 'Activation'], ['usage', 'Feature usage']],
    'admin-tabs', 'Analytics views', active, value => { active = value; show(); }),
  options(rangeOptions, 'admin-filters', 'Analytics date range', length, value => { length = value; show(); }), data);
  show();
}

function labeled(label, input) {
  const wrapper = el('label', label);
  input.setAttribute('aria-label', label);
  wrapper.append(input);
  return wrapper;
}

function select(values) {
  const control = el('select');
  for (const [value, label] of values) {
    const option = el('option', label);
    option.value = value;
    control.append(option);
  }
  return control;
}

function reportCard(report, db, related) {
  const card = el('details');
  card.id = `report-${report.id}`;
  card.open = location.hash === '#' + encodeURI(card.id);
  const heading = el('summary', `${categories[report.category] ?? 'Feedback'} · ${states[report.triage.status] ?? 'New'} · ${report.message.slice(0, 70)}`);
  card.append(heading, el('p', report.message), el('p', formatTime(report.createdAt)));
  const context = [report.screen && `Screen ${report.screen}`, report.appVersion && `Version ${report.appVersion}`].filter(Boolean);
  if (context.length) card.append(el('p', context.join(' · ')));
  if (report.replyEmail) card.append(el('p', `Reply to ${report.replyEmail}`));
  if (related) card.append(el('p', `${related.reports} reports from ${related.people} distinct accounts in loaded results`));

  const form = el('form', null, 'admin-fields');
  const state = select(Object.entries(states));
  state.value = report.triage.status;
  const group = el('input');
  group.maxLength = 80;
  group.value = report.triage.group;
  const note = el('textarea');
  note.maxLength = 2000;
  note.value = report.triage.note;
  const save = el('button', 'Save report');
  const status = el('p');
  status.setAttribute('role', 'status');
  form.append(labeled('Report status', state), labeled('Related issue group', group), labeled('Internal note', note), save, status);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    save.disabled = true;
    try {
      const triage = { status: state.value, group: group.value.trim(), note: note.value.trim() };
      await setDoc(doc(db, 'founderFeedbackTriage', report.id), { ...triage, updatedAt: serverTimestamp() });
      report.triage = triage;
      heading.textContent = `${categories[report.category] ?? 'Feedback'} · ${states[triage.status]} · ${report.message.slice(0, 70)}`;
      status.textContent = 'Saved.';
    } catch {
      status.textContent = 'Couldn’t save this report. Try again.';
    } finally {
      save.disabled = false;
    }
  });
  card.append(form);
  return card;
}

async function feedback(view, db) {
  const inbox = panel('Feedback inbox');
  const search = el('input');
  search.type = 'search';
  const category = select([['', 'All categories'], ...Object.entries(categories)]);
  const state = select([['', 'All statuses'], ...Object.entries(states)]);
  const fields = el('div', null, 'admin-fields');
  fields.append(labeled('Search loaded reports', search), labeled('Category', category), labeled('Filter by status', state));
  const list = el('div', null, 'report-list');
  const status = el('p');
  status.setAttribute('role', 'status');
  const more = el('button', 'Load older reports', 'quiet');
  more.hidden = true;
  const entries = [];
  let cursor;
  let loadFailed = false;

  function render() {
    const term = search.value.trim().toLowerCase();
    const filtered = entries.filter(report =>
      (!category.value || report.category === category.value) &&
      (!state.value || report.triage.status === state.value) &&
      [report.message, report.triage.group, report.triage.note, report.screen, report.appVersion]
        .some(value => String(value ?? '').toLowerCase().includes(term)));
    const groups = new Map();
    for (const report of entries) {
      if (!report.triage.group) continue;
      const key = report.triage.group.toLowerCase();
      const group = groups.get(key) ?? { reports: 0, people: new Set() };
      group.reports++;
      if (report.uid) group.people.add(report.uid);
      groups.set(key, group);
    }
    list.replaceChildren(...filtered.map(report => {
      const group = groups.get(report.triage.group.toLowerCase());
      return reportCard(report, db, group && { reports: group.reports, people: group.people.size });
    }));
    status.textContent = loadFailed ? 'Couldn’t load feedback. Try again.'
      : filtered.length ? `${filtered.length} reports shown · ${entries.length} loaded`
      : entries.length ? 'No loaded reports match your filters.' : 'No feedback yet.';
  }

  async function load() {
    more.disabled = true;
    try {
      const result = await reportsPage(db, cursor);
      cursor = result.cursor;
      entries.push(...result.reports);
      loadFailed = false;
    } catch {
      loadFailed = true;
    }
    more.textContent = loadFailed ? 'Retry' : 'Load older reports';
    more.hidden = !loadFailed && !cursor;
    more.disabled = false;
    render();
  }

  search.addEventListener('input', render);
  category.addEventListener('change', render);
  state.addEventListener('change', render);
  more.addEventListener('click', load);
  inbox.append(fields, status, list, more);
  view.append(inbox);
  await load();
  const selected = location.hash.slice(1);
  if (selected) {
    const report = document.getElementById(selected);
    if (report) report.scrollIntoView({ block: 'start' });
  }
}

function apiAvailable() {
  return !hosted || __DAYFRAME_ADMIN_SERVICE__;
}

async function adminRequest(user, endpoint, body) {
  const token = await user.getIdToken();
  const result = await fetch(`/api/admin/${endpoint}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store'
  });
  if (result.status === 404 && endpoint === 'users/lookup') return null;
  if (!result.ok) throw new Error('Admin request failed');
  return result.json();
}

async function users(view, db, user) {
  const lookup = panel('Account lookup', apiAvailable() ? 'Search for an exact email address or Firebase UID.' : 'Account lookup and account actions require the admin service.');
  view.append(lookup);
  if (apiAvailable()) {
    const field = el('input');
    field.required = true;
    field.maxLength = 320;
    field.autocomplete = 'off';
    const form = el('form', null, 'admin-fields');
    const search = el('button', 'Find account');
    const status = el('p');
    status.setAttribute('role', 'status');
    const result = el('div');
    form.append(labeled('Email or Firebase UID', field), search);
    lookup.append(form, status, result);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      result.replaceChildren();
      search.disabled = true;
      status.textContent = 'Searching…';
      try {
        const account = await adminRequest(user, 'users/lookup', { value: field.value.trim() });
        status.textContent = account ? '' : 'No account matches that email or UID.';
        if (account) renderAccount(account);
      } catch {
        status.textContent = 'Couldn’t look up the account. Try again.';
      } finally {
        search.disabled = false;
      }
    });
    function renderAccount(account) {
      const action = account.suspended ? 'Restore account' : 'Suspend account';
      const card = panel(account.email || 'Account');
      card.append(table(['Field', 'Value'], [
        ['Firebase UID', account.uid], ['Created', formatTime(account.createdAt)],
        ['Sign-in methods', account.providers.join(', ') || 'None recorded'],
        ['Status', account.disabled ? 'Disabled' : account.suspended ? 'Suspension pending' : 'Active'],
        ['Latest recorded workspace open', formatTime(account.lastOpen)]
      ], 'Account metadata'));
      result.replaceChildren(card);
      if (account.owner || (account.disabled && !account.suspended)) return;
      const controls = el('form', null, 'admin-fields');
      const reason = el('textarea');
      reason.required = true;
      reason.maxLength = 300;
      const confirm = el('input');
      confirm.type = 'checkbox';
      confirm.required = true;
      const submit = el('button', action);
      controls.append(labeled('Reason', reason), labeled(`Confirm ${action.toLowerCase()}`, confirm), submit);
      card.append(controls);
      controls.addEventListener('submit', async event => {
        event.preventDefault();
        submit.disabled = true;
        try {
          const changed = await adminRequest(user, 'users/access', { uid: account.uid, suspend: !account.suspended, reason: reason.value.trim() });
          if (!changed) throw new Error('Unavailable');
          renderAccount(changed);
          status.textContent = account.suspended ? 'Account restored.' : 'Account suspended.';
        } catch {
          status.textContent = 'Couldn’t complete the account action. Look up the account again to check its status.';
          submit.disabled = false;
        }
      });
    }
  }
  const queue = panel('Deletion requests');
  view.append(queue);
  try {
    const result = await getDocsFromServer(query(collection(db, 'accountDeletionRequests'), orderBy('requestedAt'), limit(30)));
    if (result.empty) queue.append(el('p', 'No pending requests.'));
    else queue.append(table(['Email', 'Requested', 'Firebase UID'], result.docs.map(item =>
      [item.data().email, formatTime(item.data().requestedAt), item.id]), 'Pending deletion requests'));
  } catch {
    queue.append(el('p', 'Data unavailable.'));
  }
}

async function health(view, db) {
  const status = panel('Error tracking', 'Recorded workspace errors in the last 30 WAT calendar days. Repeat errors with the same code count once per account per minute.');
  const summary = await metrics(db);
  const stageLabels = { 'workspace-load': 'Workspace loading', 'task-save': 'Saving a task',
    'event-save': 'Saving an event' };
  if (summary.healthIssues?.length) status.append(table(
    ['Stage', 'Code', 'Version', 'Device', 'First seen', 'Last seen', 'Error reports', 'Affected accounts'],
    summary.healthIssues.map(row => [stageLabels[row.stage], row.code, row.version, row.device, formatTime(row.first),
      formatTime(row.last), row.count, row.users]), 'Recorded app errors'));
  else status.append(el('p', 'No recorded workspace error reports are available in this snapshot.'));
  if (summary.healthIssuesTruncated) status.append(el('p', 'Showing the 40 most recently observed error groups.'));
  status.append(el('p', 'Sign-up, sign-in, and priority save error telemetry is unavailable.'));
  view.append(status);
}

async function security(view, _db, user) {
  const status = panel('Signal coverage');
  status.append(table(['Signal', 'Coverage'], [
    ['Bursts of failed sign-ins', 'Requires Firebase provider telemetry'],
    ['Repeated denied admin requests', apiAvailable() ? 'Verified callers denied by the admin service' : 'Requires the admin service'],
    ['Rate-limit spikes', 'Provider data unavailable']
  ], 'Security signal coverage'));
  view.append(status);
  if (!apiAvailable()) return;
  const alerts = panel('Suspected activity', 'Verified admin service denials may warrant review when five or more occur in an hour.');
  view.append(alerts);
  const list = el('div', null, 'report-list');
  alerts.append(list);
  async function load() {
    try {
      const rows = await adminRequest(user, 'security/alerts', {});
      list.replaceChildren();
      if (!rows?.length) return list.append(el('p', 'No suspected activity in the monitored signal.'));
      for (const row of rows) {
        const alert = panel('Repeated admin service denials', `${row.count} denied requests · ${formatTime(row.start)} to ${formatTime(row.end)}`);
        alert.append(el('p', row.reviewed ? 'Reviewed' : 'Needs review'));
        if (!row.reviewed) {
          const review = el('button', 'Mark reviewed', 'quiet');
          review.type = 'button';
          review.addEventListener('click', async () => {
            review.disabled = true;
            try {
              await adminRequest(user, 'security/review', { id: row.id, count: row.count });
              await load();
            } catch {
              alert.append(el('p', 'Couldn’t save the review. Refresh to try again.'));
              review.disabled = false;
            }
          });
          alert.append(review);
        }
        list.append(alert);
      }
    } catch {
      list.textContent = 'Couldn’t load monitored alerts.';
    }
  }
  await load();
}

async function superAdmin(view, _db, user) {
  view.append(panel('Access status', 'Super Admin access verified. The configured owner is protected from account actions.'));
  const history = panel('Audit history');
  view.append(history);
  if (!apiAvailable()) {
    history.append(el('p', 'Audit history requires the admin service.'));
    return;
  }
  try {
    const rows = await adminRequest(user, 'audit', {});
    if (rows?.length) history.append(table(['Time', 'Actor', 'Action', 'Target', 'Outcome'],
      rows.map(row => [formatTime(row.time), row.actor, row.action, row.target, row.outcome]), 'Sensitive admin actions'));
    else history.append(el('p', 'No actions recorded.'));
  } catch {
    history.append(el('p', 'Audit history unavailable.'));
  }
}

export function renderPage(page, view, db, user) {
  return page.show(view, db, user);
}
