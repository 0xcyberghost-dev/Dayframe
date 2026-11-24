'use strict';

const { rangeOptions, trendsFor, totalJoined } = require('./sample-data.cjs');
const chartWidth = 480;
const chartHeight = 195;
const plot = { left: 34, right: 466, top: 12, bottom: 161 };
const numberFormat = new Intl.NumberFormat('en-GB');

function renderChart(rows, key, kind, title, description) {
  const isLine = kind === 'line';
  const max = Math.max(4, Math.ceil(Math.max(...rows.map(row => row[key])) / 4) * 4);
  const y = value => plot.bottom - (value / max) * (plot.bottom - plot.top);
  const width = plot.right - plot.left;
  const step = width / (isLine ? rows.length - 1 : rows.length);
  const x = i => plot.left + (i + (isLine ? 0 : 0.5)) * step;
  const grid = Array.from({ length: 5 }, (_, index) => {
    const value = (max / 4) * index;
    return `<line class="grid-line" x1="${plot.left}" x2="${plot.right}" y1="${y(value)}" y2="${y(value)}"/>
<text class="axis-label" x="${plot.left - 9}" y="${y(value) + 4}" text-anchor="end">${value}</text>`;
  }).join('');
  const last = rows.length - 1;
  const ticks = [...new Set([0, Math.round(last / 3), Math.round(last * 2 / 3), last])];
  const dates = ticks.map((index, tick) => `<text class="axis-label" x="${x(index)}" y="186"
text-anchor="${tick === 0 ? 'start' : tick === ticks.length - 1 ? 'end' : 'middle'}">${rows[index].label}</text>`).join('');
  let series;
  if (isLine) {
    const points = rows.map((row, index) => `${x(index)},${y(row[key])}`).join(' ');
    const finalY = y(rows.at(-1)[key]);
    series = `<polygon class="line-area" points="${plot.left},${plot.bottom} ${points} ${plot.right},${plot.bottom}"/>
<polyline class="trend-line" points="${points}"/><circle class="trend-end" cx="${plot.right}" cy="${finalY}" r="4"/>`;
  } else {
    const barWidth = Math.min(27, step * 0.64);
    series = rows.map((row, index) => {
      const top = y(row[key]);
      return `<rect class="activity-bar${index === rows.length - 1 ? ' is-latest' : ''}" x="${x(index) - barWidth / 2}"
y="${top}" width="${barWidth}" height="${plot.bottom - top}" rx="3"><title>${row.label} · ${row[key]}</title></rect>`;
    }).join('');
  }

  return `<svg class="plot plot-${key}" viewBox="0 0 ${chartWidth} ${chartHeight}" role="img" aria-label="${title}. ${description}">
${grid}${series}${dates}</svg>`;
}

function renderTrends(rawRange) {
  const { rows, range, hourly, dateCaption, newSignups, uniqueVisitors, newVisitors, returningVisitors, actions } = trendsFor(rawRange);
  const unit = hourly ? 'hour' : 'day';

  return `<section id="trends" class="trends" aria-labelledby="trends-title">
    <header class="trends-header">
      <div><h2 id="trends-title">Progress over time</h2><p>${dateCaption}</p></div>
      <nav class="ranges" aria-label="Chart date range">
        ${rangeOptions.map(option => `<a href="/admin?days=${option.key}#trends"${range === option.key ? ' aria-current="true"' : ''}>${option.label}</a>`).join('')}
      </nav>
    </header>
    <div class="chart-grid">
      <section class="chart-card" aria-labelledby="growth-title">
        <div class="chart-header"><div><h3 id="growth-title">User growth</h3><p>Total registered beta accounts by ${unit}</p></div><span class="change">+${numberFormat.format(newSignups)} sign-ups</span></div>
        ${renderChart(rows, 'joined', 'line', 'Cumulative registered accounts', `${newSignups} sign-ups in this period`)}
      </section>
      <section class="chart-card" aria-labelledby="visitor-title">
        <div class="chart-header"><div><h3 id="visitor-title">Signed-in visits</h3><p>Distinct accounts that opened Dayframe each ${unit}</p></div><span class="change visits">${numberFormat.format(uniqueVisitors)} unique</span></div>
        ${renderChart(rows, 'visitors', 'bar', 'Signed-in visitors', `${uniqueVisitors} distinct accounts in this period`)}
        <p class="visitor-breakdown">${newVisitors} signed up this period · ${returningVisitors} signed up earlier</p>
      </section>
      <section class="chart-card" aria-labelledby="activity-title">
        <div class="chart-header"><div><h3 id="activity-title">${hourly ? 'Hourly' : 'Daily'} activity</h3><p>Priorities saved, tasks completed, and focus sessions finished</p></div><span class="change activity">${numberFormat.format(actions)} actions</span></div>
        ${renderChart(rows, 'activity', 'bar', 'Planner actions', `${actions} actions in this period`)}
      </section>
    </div>
    <details class="chart-data"><summary>View ${hourly ? 'hourly' : 'daily'} values</summary>
      <div class="table-scroll"><table><caption class="sr-only">Sample accounts, unique visitors and actions by ${unit}</caption>
        <thead><tr><th scope="col">${hourly ? 'Time' : 'Date'}</th><th scope="col">Joined to date</th><th scope="col">Visitors</th><th scope="col">Actions</th></tr></thead>
        <tbody>${rows.toReversed().map(row => `<tr><th scope="row">${row.label}</th><td>${row.joined}</td><td>${row.visitors}</td><td>${row.activity}</td></tr>`).join('')}</tbody>
      </table></div>
    </details>
  </section>`;
}

module.exports = { renderTrends, totalJoined };
