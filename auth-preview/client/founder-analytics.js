const zone = 'Africa/Lagos';
const number = new Intl.NumberFormat('en-GB');
const dayLabel = new Intl.DateTimeFormat('en-GB', { timeZone: zone, day: 'numeric', month: 'short' });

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

export function drawChart(days, key, label, detail) {
  const card = element('section', null, 'chart-card');
  const heading = element('div', null, 'chart-header');
  heading.append(element('h3', label), element('p', detail));
  card.append(heading);

  const values = days.map(day => day[key]);
  const available = values.filter(validCount);
  if (!available.length) {
    card.append(element('p', 'Data unavailable in this period', 'chart-empty'));
    return card;
  }

  const chartWidth = matchMedia('(max-width: 520px)').matches ? 330 : 480;
  const chart = svgElement('svg', { viewBox: `0 0 ${chartWidth} 195`, class: `plot plot-${key}`, role: 'img', 'aria-label': label });
  const ceiling = Math.max(4, Math.ceil(Math.max(...available) / 4) * 4);
  const left = ceiling >= 1000 ? 56 : 35, right = chartWidth - 18, top = 12, bottom = 160;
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

