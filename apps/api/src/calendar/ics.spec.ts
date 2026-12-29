import { buildIcs, type CalendarEvent } from './ics.js';

const shift: CalendarEvent = {
  uid: '1b2c3d4e@pitch-in',
  title: 'Setup – Community iftar',
  location: 'Main hall',
  description: '',
  startsAt: new Date('2027-01-07T16:00:00Z'),
  endsAt: new Date('2027-01-07T17:30:00Z'),
  stamp: new Date('2026-12-28T09:15:30.250Z'),
};

describe('buildIcs', () => {
  it('writes one event with UTC times and CRLF line endings', () => {
    expect(buildIcs(shift)).toBe(
      [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Pitch In//Volunteer shifts//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        'UID:1b2c3d4e@pitch-in',
        'DTSTAMP:20261228T091530Z',
        'DTSTART:20270107T160000Z',
        'DTEND:20270107T173000Z',
        'SUMMARY:Setup – Community iftar',
        'LOCATION:Main hall',
        'END:VEVENT',
        'END:VCALENDAR',
        '',
      ].join('\r\n'),
    );
  });

  it('escapes commas, semicolons, backslashes and newlines in text', () => {
    const ics = buildIcs({
      ...shift,
      location: 'Hall A, rear door; ask at desk',
      description: 'Bring gloves\nC:\\ is not a path',
    });

    expect(ics).toContain('LOCATION:Hall A\\, rear door\\; ask at desk\r\n');
    expect(ics).toContain(
      'DESCRIPTION:Bring gloves\\nC:\\\\ is not a path\r\n',
    );
  });

  it('folds lines over 75 bytes without splitting a character', () => {
    const description = 'Zoë '.repeat(40);

    const lines = buildIcs({ ...shift, description }).split('\r\n');

    expect(lines.every((line) => Buffer.byteLength(line) <= 75)).toBe(true);
    const start = lines.findIndex((line) => line.startsWith('DESCRIPTION:'));
    const end = lines.indexOf('END:VEVENT');
    const unfolded = lines
      .slice(start, end)
      .map((line, index) => (index === 0 ? line : line.slice(1)))
      .join('');
    expect(unfolded).toBe(`DESCRIPTION:${description}`);
  });
});
