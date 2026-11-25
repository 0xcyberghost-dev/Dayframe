'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
require('../dist/email-pilot.js');

const { createInbox } = globalThis.DayframeEmailPilot;
const receivedOn = '2026-11-25';

test('one received message yields separate event and task proposals without duplicate delivery', () => {
  const inbox = createInbox();
  assert.equal(inbox.receive('presentation', receivedOn), 'received');
  assert.equal(inbox.receive('presentation', receivedOn), 'duplicate');
  assert.deepEqual(inbox.messages()[0].suggestions.map(({ kind, date, time }) => [kind, date, time]), [
    ['event', '2026-11-27', '10:00'],
    ['task', '2026-11-26', '17:00']
  ]);
  assert.equal(inbox.pendingCount(), 2);
  assert.equal(createInbox().pendingCount(), 0);
});

test('missing details stay blank and changes and cancellations remain proposals', () => {
  const inbox = createInbox();
  for (const id of ['missing-time', 'missing-date', 'reschedule', 'cancel']) inbox.receive(id, receivedOn);
  const [event, task, move, cancel] = inbox.messages().map(message => message.suggestions[0]);
  assert.equal(event.time, '');
  assert.equal(event.explicitLocalTime, false);
  assert.equal(task.date, '');
  assert.equal(task.time, '17:00');
  assert.deepEqual([move.kind, move.time, move.status], ['reschedule', '11:00', 'pending']);
  assert.deepEqual([cancel.kind, cancel.status], ['cancel', 'pending']);
});

test('non-actionable and unreadable samples have separate outcomes', () => {
  const inbox = createInbox();
  inbox.receive('newsletter', receivedOn);
  inbox.receive('unreadable', receivedOn);
  assert.deepEqual(inbox.messages().map(message => message.failed), [false, true]);
  assert.equal(inbox.pendingCount(), 0);
});
