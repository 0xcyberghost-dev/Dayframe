'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');

const app = readFileSync('dist/app.js', 'utf8');

test('weekly schedule create and edit use the account persistence transaction', () => {
  const start = app.indexOf('async function persistTimetablePeriod');
  const end = app.indexOf("\n  $('#timetable-form')", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const saveHandler = app.slice(start, end);
  assert.match(saveHandler, /await savePlannerChanges\(\)/);
  assert.doesNotMatch(saveHandler, /if \(!save\(\)\)/);
});

test('weekly schedule deletion uses the account persistence transaction', () => {
  const start = app.indexOf("$('#delete-timetable').addEventListener");
  const end = app.indexOf("$('#area-form').addEventListener", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const deleteHandler = app.slice(start, end);
  assert.match(deleteHandler, /await savePlannerChanges\(\)/);
  assert.doesNotMatch(deleteHandler, /\n\s*save\(\);/);
});
