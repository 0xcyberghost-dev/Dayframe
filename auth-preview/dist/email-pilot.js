/* Private review pilot. Only the bundled fictional messages enter this processor. */
(function (root) {
  'use strict';

  const samples = [
    { id: 'presentation', subject: 'Presentation and slides', lines: [
      'Presentation is on Friday at 10:00 AM (local time).',
      'Slides are due on Thursday by 5:00 PM.'
    ] },
    { id: 'missing-time', subject: 'Appointment without a time', lines: [
      'Dentist appointment is on Monday.'
    ] },
    { id: 'missing-date', subject: 'Task without a deadline date', lines: [
      'Send the agenda is due by 5:00 PM.'
    ] },
    { id: 'reschedule', subject: 'Presentation rescheduled', lines: [
      'Presentation has moved to Friday at 11:00 AM.'
    ] },
    { id: 'cancel', subject: 'Presentation cancelled', lines: [
      'Presentation has been cancelled.'
    ] },
    { id: 'newsletter', subject: 'Monthly newsletter', lines: [
      'Here are a few highlights from last month. Thanks for reading.'
    ] },
    { id: 'unreadable', subject: 'Unreadable message', lines: null }
  ];
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function nextDate(day, receivedOn) {
    const index = weekdays.indexOf(day);
    if (index < 0) return '';
    const date = new Date(receivedOn + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() + ((index - date.getUTCDay() + 6) % 7 + 1));
    return date.toISOString().slice(0, 10);
  }

  function parseClock(label) {
    const match = label?.match(/^(\d{1,2}):([0-5]\d) (AM|PM)$/);
    if (!match || Number(match[1]) < 1 || Number(match[1]) > 12) return '';
    const hour = Number(match[1]) % 12 + (match[3] === 'PM' ? 12 : 0);
    return String(hour).padStart(2, '0') + ':' + match[2];
  }

  function extract(line, receivedOn) {
    const due = line.match(/^(.+?) (?:is|are) due(?: on ([A-Za-z]+))?(?: by (\d{1,2}:\d{2} [AP]M))?\.$/);
    if (due) return { kind: 'task', title: due[1], date: nextDate(due[2], receivedOn), time: parseClock(due[3]) };
    const cancelled = line.match(/^(.+?) has been cancell?ed\.$/);
    if (cancelled) return { kind: 'cancel', title: cancelled[1], date: '', time: '' };
    const event = line.match(/^(.+?) (has moved to|is on) ([A-Za-z]+)(?: at (\d{1,2}:\d{2} [AP]M))?( \(local time\))?\.$/);
    if (event) return {
      kind: event[2] === 'has moved to' ? 'reschedule' : 'event',
      title: event[1], date: nextDate(event[3], receivedOn),
      time: parseClock(event[4]), explicitLocalTime: Boolean(event[5])
    };
    return null;
  }

  function createInbox() {
    const messages = new Map();
    return {
      receive(sampleId, receivedOn) {
        const sample = samples.find(item => item.id === sampleId);
        if (!sample) return 'unknown';
        if (messages.has(sample.id)) return 'duplicate';
        const message = { subject: sample.subject, suggestions: [], failed: !Array.isArray(sample.lines) };
        if (!message.failed) message.suggestions = sample.lines.flatMap((line, index) => {
          const result = extract(line, receivedOn);
          return result ? [{ ...result, key: sample.id + '-' + index, source: line, status: 'pending' }] : [];
        });
        messages.set(sample.id, message);
        return 'received';
      },
      messages: () => [...messages.values()],
      pendingCount: () => [...messages.values()].reduce((count, message) =>
        count + message.suggestions.filter(item => item.status === 'pending').length, 0)
    };
  }
  root.DayframeEmailPilot = {
    createInbox,
    samples: samples.map(({ id, subject }) => ({ id, subject }))
  };
})(globalThis);
