'use strict';

const dayMs = 24 * 60 * 60 * 1000;
const sampleDay = Date.UTC(2026, 10, 22);
const joinedTotals = [1, 2, 2, 3, 3, 4, 5, 5, 6, 7, 7, 8, 9, 10, 11, 11, 12, 13, 13, 14, 15, 16, 16, 17, 18, 19, 19, 20, 22, 24];
const activityTotals = [2, 3, 1, 5, 4, 3, 6, 8, 4, 5, 9, 7, 5, 10, 11, 7, 8, 12, 13, 8, 10, 15, 13, 9, 17, 14, 18, 11, 16];
const hourlyActivity = { 6: 1, 8: 3, 9: 1, 11: 2, 13: 4, 14: 2, 17: 3, 19: 2, 20: 2, 22: 1 };
const hourlyVisitors = {
  6: [2], 8: [2, 5, 7], 9: [7, 23], 11: [5, 13], 13: [7, 13, 24],
  14: [2, 24], 17: [5, 7, 20], 19: [13, 20], 20: [21, 23], 22: [21]
};
const days = joinedTotals.length;
const hourMs = 60 * 60 * 1000;
const lagosOffset = hourMs;
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' });
const hourFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: true, timeZone: 'Africa/Lagos' });
const rangeOptions = [
  { key: 'today', label: 'Today' },
  ...[3, 7, 14, 30].map(days => ({ key: String(days), label: `${days} days` }))
];

const distinct = lists => new Set(lists.flat());

function todayRows() {
  return Array.from({ length: 24 }, (_, hour) => ({
    label: hourFormat.format(sampleDay - lagosOffset + hour * hourMs),
    joined: joinedTotals.at(-2) + Number(hour >= 9) + Number(hour >= 13),
    visitors: hourlyVisitors[hour] || [],
    activity: hourlyActivity[hour] || 0
  }));
}

function sampleVisitors(joined, index) {
  const count = Math.min(joined, Math.floor(joined * 0.35) + index % 4 + 1);
  return Array.from({ length: count }, (_, offset) => 1 + (index * 3 + offset) % joined);
}

function trendsFor(rawRange) {
  const range = rangeOptions.find(option => option.key === rawRange) ?? rangeOptions[3];
  const hourly = range.key === 'today';
  const firstIndex = hourly ? days - 1 : days - Number(range.key);
  const today = todayRows();
  const rows = hourly ? today : joinedTotals.slice(firstIndex).map((joined, index) => {
    const dayIndex = firstIndex + index;
    const date = sampleDay - (days - 1 - dayIndex) * dayMs;
    const isToday = dayIndex === days - 1;
    return {
      label: dateFormat.format(date),
      joined,
      visitors: isToday ? [...distinct(today.map(row => row.visitors))] : sampleVisitors(joined, dayIndex),
      activity: isToday ? today.reduce((sum, row) => sum + row.activity, 0) : activityTotals[dayIndex]
    };
  });

  const joinedBefore = joinedTotals[firstIndex - 1] ?? 0;
  const visitors = distinct(rows.map(row => row.visitors));
  const newVisitors = [...visitors].filter(id => id > joinedBefore).length;

  return {
    range: range.key,
    hourly,
    dateCaption: hourly
      ? `${dateFormat.format(sampleDay)} 2026 · Lagos time`
      : `${rows[0].label} – ${rows.at(-1).label} 2026`,
    newSignups: rows.at(-1).joined - joinedBefore,
    uniqueVisitors: visitors.size,
    newVisitors,
    returningVisitors: visitors.size - newVisitors,
    actions: rows.reduce((sum, row) => sum + row.activity, 0),
    rows: rows.map(row => ({ ...row, visitors: row.visitors.length }))
  };
}

module.exports = { rangeOptions, trendsFor, totalJoined: joinedTotals.at(-1) };
