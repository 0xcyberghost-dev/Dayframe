const zone = 'Africa/Lagos';
const number = new Intl.NumberFormat('en-GB');
const dayLabel = new Intl.DateTimeFormat('en-GB', { timeZone: zone, day: 'numeric', month: 'short' });
const fullDay = new Intl.DateTimeFormat('en-GB', { timeZone: zone, dateStyle: 'medium' });
const ranges = [[1, 'Today'], [3, '3 days'], [7, '7 days'], [14, '14 days'], [30, '30 days']];
const recentDayCount = 5;

function element(tag, contents, className) {
  const node = document.createElement(tag);
  if (contents != null) node.textContent = contents;
  if (className) node.className = className;
  return node;
}

function svgElement(tag, attributes, contents) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (contents != null) node.textContent = contents;
  return node;
}

export function validCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function display(value) {
  return validCount(value) ? number.format(value) : '—';
}

export function metricCards(metrics, className = '') {
  const cards = element('dl', null, `metrics ${className}`);
  for (const [label, value, style, detail] of metrics) {
    const card = element('div', null, `metric ${style || ''}`);
    const total = element('dd');
    total.append(element('strong', display(value)));
    if (detail) total.append(element('span', detail));
    card.append(element('dt', label), total);
    cards.append(card);
  }
  return cards;
}

function drawChart(days, key, label, detail) {
  const card = element('section', null, key === 'registered' ? 'chart-card chart-card-growth' : 'chart-card');
  const heading = element('div', null, 'chart-header');
  heading.append(element('h3', label), element('p', detail));
  card.append(heading);

  const values = days.map(day => day[key]);
  const available = values.filter(validCount);
  if (!available.length) {
    card.append(element('p', 'Awaiting activity data', 'chart-empty'));
    return card;
  }

  const chart = svgElement('svg', { viewBox: '0 0 480 195', class: `plot plot-${key}`, role: 'img', 'aria-label': label });
  const ceiling = Math.max(4, Math.ceil(Math.max(...available) / 4) * 4);
  const left = ceiling >= 1000 ? 56 : 35, right = 462, top = 12, bottom = 160;
  const slot = (right - left) / days.length;
  const x = index => left + slot * (index + .5);
  const y = value => bottom - (bottom - top) * value / ceiling;
  for (let step = 0; step <= 4; step++) {
    const value = ceiling * step / 4;
    chart.append(
      svgElement('line', { class: 'grid-line', x1: left, x2: right, y1: y(value), y2: y(value) }),
      svgElement('text', { class: 'axis-label', x: left - 7, y: y(value) + 4, 'text-anchor': 'end' }, number.format(value))
    );
  }
  const last = days.length - 1;
  const ticks = new Set([0, Math.round(last / 3), Math.round(last * 2 / 3), last]);
  for (const index of ticks) {
    chart.append(svgElement('text', {
      class: 'axis-label', x: index === 0 && last > 0 ? left : index === last && last > 0 ? right : x(index),
      y: 186, 'text-anchor': last === 0 ? 'middle' : index === 0 ? 'start' : index === last ? 'end' : 'middle'
    }, dayLabel.format(Date.parse(days[index].date))));
  }

  if (key === 'registered') {
    const points = values.map((value, index) => `${x(index)},${y(value)}`).join(' ');
    if (values.length > 1) {
      chart.append(
        svgElement('polygon', { class: 'line-area', points: `${x(0)},${bottom} ${points} ${x(last)},${bottom}` }),
        svgElement('polyline', { class: 'trend-line', points })
      );
    }
    chart.append(svgElement('circle', { class: 'trend-end', cx: x(last), cy: y(values[last]), r: 4 }));
  } else {
    const width = Math.min(27, slot * .65);
    for (const [index, value] of values.entries()) {
      const measured = validCount(value);
      const height = measured ? Math.max(1, bottom - y(value)) : 0;
      const mark = measured
        ? svgElement('rect', { class: `activity-bar${index === last ? ' is-latest' : ''}`,
          x: x(index) - width / 2, y: bottom - height, width, height, rx: 3 })
        : svgElement('text', { class: 'axis-label', x: x(index), y: bottom - 4, 'text-anchor': 'middle' }, '–');
      mark.append(svgElement('title', {}, `${dayLabel.format(Date.parse(days[index].date))} · ${measured ? display(value) : 'Unavailable'}`));
      chart.append(mark);
    }
  }
  card.append(chart);
  return card;
}

function dailyTable(days, trackingStartedOn) {
  const content = element('div', null, 'daily-values-content');
  const table = element('table');
  table.append(element('caption', 'Analytics by Lagos calendar day', 'sr-only'));
  const header = table.createTHead().insertRow();
  for (const label of ['Date', 'Registered', 'New sign-ups', 'Visitors', 'Actions']) {
    const cell = element('th', label);
    cell.scope = 'col';
    header.append(cell);
  }
  const recent = table.createTBody();
  const earlierCount = Math.max(0, days.length - recentDayCount);
  const earlier = earlierCount ? table.createTBody() : null;
  if (earlier) {
    earlier.id = 'earlier-daily-values';
    earlier.hidden = true;
  }
  let hasMissingActivity = false;
  for (const [index, day] of [...days].reverse().entries()) {
    const row = (index < recentDayCount ? recent : earlier).insertRow();
    const heading = element('th', dayLabel.format(Date.parse(day.date)));
    heading.scope = 'row';
    row.append(heading);
    for (const [column, value] of [day.registered, day.signups, day.visitors, day.actions].entries()) {
      const cell = row.insertCell();
      if (validCount(value)) {
        cell.textContent = display(value);
        if (column === 1 && value > 0) cell.className = 'daily-values-signup';
      } else {
        hasMissingActivity = true;
        const dash = element('span', '—', 'daily-values-dash');
        dash.setAttribute('aria-hidden', 'true');
        cell.append(dash, element('span', 'Unavailable', 'sr-only'));
      }
    }
  }
  content.append(table);
  if (hasMissingActivity) {
    const start = Date.parse(trackingStartedOn);
    const legend = element('p', null, 'daily-values-legend');
    const dash = element('span', '—');
    dash.setAttribute('aria-hidden', 'true');
    const explanation = element('span');
    if (Number.isFinite(start)) {
      explanation.append('Visitor and action tracking began on ', element('strong', dayLabel.format(start)), '.');
    } else {
      explanation.textContent = 'Visitor and action data is unavailable for these dates.';
    }
    legend.id = 'daily-values-legend';
    legend.append(dash, explanation);
    table.setAttribute('aria-describedby', legend.id);
    content.append(legend);
  }
  if (earlier) {
    const showEarlier = `Show ${earlierCount} earlier ${earlierCount === 1 ? 'day' : 'days'}`;
    const toggle = element('button', showEarlier, 'daily-values-toggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-controls', earlier.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', () => {
      earlier.hidden = !earlier.hidden;
      toggle.setAttribute('aria-expanded', String(!earlier.hidden));
      toggle.textContent = earlier.hidden ? showEarlier : 'Hide earlier days';
    });
    content.append(toggle);
  }
  return content;
}

export function analyticsPanel(summary) {
  if (!Array.isArray(summary.days) || summary.days.length !== 30 ||
      !summary.days.every(day => day && typeof day.date === 'string' && Number.isFinite(Date.parse(day.date)) &&
        validCount(day.registered) && validCount(day.signups))) return null;

  const panel = element('section', null, 'founder-analytics');
  const title = element('h2', 'Analytics');
  title.id = 'analytics-title';
  panel.setAttribute('aria-labelledby', title.id);
  const header = element('header', null, 'trends-header');
  const heading = element('div');
  const dates = element('p');
  dates.setAttribute('role', 'status');
  heading.append(title, dates);
  const filters = element('div', null, 'ranges analytics-ranges');
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', 'Chart date range');
  const content = element('div');
  const table = element('details', null, 'chart-data daily-values');
  const tableHeading = element('summary');
  const tableLabels = element('span');
  const tableRange = element('span', null, 'daily-values-range');
  tableLabels.append(element('span', 'Daily values', 'daily-values-title'), tableRange);
  const chevron = element('span', null, 'daily-values-chevron');
  chevron.setAttribute('aria-hidden', 'true');
  tableHeading.append(tableLabels, chevron);
  table.append(tableHeading);
  header.append(heading, filters);
  panel.append(header, content, table);

  function selectRange(length) {
    for (const button of filters.children) button.setAttribute('aria-pressed', String(Number(button.value) === length));
    const days = summary.days.slice(-length);
    const recent = days.at(-1);
    const signups = days.reduce((sum, day) => sum + day.signups, 0);
    const actions = days.reduce((sum, day) => sum + (validCount(day.actions) ? day.actions : 0), 0);
    const observed = days.filter(day => validCount(day.visitors) && validCount(day.actions)).length;
    const period = summary.periodTotals?.[length] ?? {};
    dates.textContent = length === 1 ? fullDay.format(Date.parse(recent.date))
      : `${dayLabel.format(Date.parse(days[0].date))} – ${fullDay.format(Date.parse(recent.date))}`;
    tableRange.textContent = fullDay.formatRange(Date.parse(days[0].date), Date.parse(recent.date));

    const totals = metricCards([
      ['New sign-ups', signups, 'signups'],
      ['Unique visitors', observed ? period.uniqueVisitors : null, 'visitors'],
      ['Planner actions', observed ? actions : null, 'actions']
    ], 'period-metrics');
    totals.setAttribute('aria-label', 'Selected period totals');
    const grid = element('div', null, 'chart-grid');
    const growth = drawChart(days, 'registered', 'User growth', 'Total registered accounts by day');
    const visits = drawChart(days, 'visitors', 'Signed-in visits', 'Distinct accounts that opened Dayframe each day');
    if (observed && validCount(period.newVisitors) && validCount(period.earlierVisitors)) {
      visits.append(element('p', `${display(period.newVisitors)} signed up this period · ${display(period.earlierVisitors)} signed up earlier`, 'visitor-breakdown'));
    }
    grid.append(growth, visits, drawChart(days, 'actions', 'Daily activity', 'Priorities saved, tasks completed, and focus sessions finished'));
    content.replaceChildren(totals, grid);
    if (observed < length) {
      const note = observed ? 'Visit and action totals cover the recorded days only.' : 'Workspace visits and planner actions will appear after tracking starts.';
      content.append(element('p', note, 'analytics-coverage'));
    }
    table.querySelector('.daily-values-content')?.remove();
    table.append(dailyTable(days, summary.activityStartedOn));
  }

  for (const [length, label] of ranges) {
    const button = element('button', label);
    button.type = 'button';
    button.value = length;
    button.addEventListener('click', () => selectRange(length));
    filters.append(button);
  }

  selectRange(14);
  return panel;
}
