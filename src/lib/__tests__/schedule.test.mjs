import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWeeklyTimetable,
  formatEventDate,
  SCHOOL_WEEKDAYS,
  splitEventsByDate,
} from '../schedule.ts';

describe('Staff schedule & event helpers', () => {
  it('builds a Monday-Friday timetable with sensible defaults', () => {
    const timetable = buildWeeklyTimetable([
      {
        id: 1,
        name: 'Bright Beginners',
        room_number: 'Room A',
        age_group: '3-4 Years',
        schedule: '8:30 AM – 12:30 PM',
        capacity: 20,
      },
      {
        id: 2,
        name: 'Little Explorers',
        room_number: null,
        age_group: null,
        schedule: null,
        capacity: 15,
      },
    ]);

    assert.equal(timetable.length, SCHOOL_WEEKDAYS.length);
    assert.equal(timetable[0].day, 'Monday');
    assert.equal(timetable[4].day, 'Friday');
    assert.equal(timetable[0].entries.length, 2);
    assert.equal(timetable[0].entries[0].timeRange, '8:30 AM – 12:30 PM');
    assert.equal(timetable[0].entries[1].timeRange, '8:00 AM – 12:00 PM');
    assert.equal(timetable[0].entries[1].room, 'Main Classroom');
  });

  it('splits events into ascending upcoming and descending past lists', () => {
    const { upcoming, past } = splitEventsByDate(
      [
        { id: '1', event_date: '2026-05-09', status: 'Scheduled' },
        { id: '2', event_date: '2026-03-10', status: 'Parents notified' },
        { id: '3', event_date: '2026-04-12', status: 'Parents notified' },
        { id: '4', event_date: '2026-02-01', status: 'Scheduled' },
      ],
      '2026-04-10'
    );

    assert.deepEqual(
      upcoming.map((e) => e.id),
      ['3', '1']
    );
    assert.deepEqual(
      past.map((e) => e.id),
      ['2', '4']
    );
  });

  it('formats ISO dates cleanly for display', () => {
    assert.equal(formatEventDate('2026-03-22'), '22 Mar 2026');
  });
});
