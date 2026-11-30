import { describe, expect, test } from '@jest/globals';

import {
  dayKeyOf,
  dayStatus,
  hasOpeningInfo,
  isClosedOn,
  isSlotWithinHours,
  weekSchedule,
  type OpeningInfo,
} from '@/logic/opening-hours';

// 2026-11-30 is a Monday, 2026-12-01 a Tuesday, 2026-12-06 a Sunday.
const MON = new Date(2026, 10, 30);
const TUE = new Date(2026, 11, 1);
const SUN = new Date(2026, 11, 6);

const kampung: OpeningInfo = {
  openingHours: { tue: { open: '11:00', close: '21:00' }, sun: { open: '17:00', close: '02:00' } },
  closedDays: ['mon'],
};

describe('what customers see', () => {
  test('a day the owner marked closed is "closed today"', () => {
    expect(dayKeyOf(MON)).toBe('mon');
    expect(dayStatus(kampung, MON)).toEqual({ kind: 'closed' });
  });

  test('a day with hours is open with those hours', () => {
    expect(dayStatus(kampung, TUE)).toEqual({ kind: 'open', open: '11:00', close: '21:00' });
  });

  test('no hours from the owner: unknown, never "closed"', () => {
    expect(hasOpeningInfo({})).toBe(false);
    expect(dayStatus({}, MON)).toEqual({ kind: 'unknown' });
    expect(isClosedOn({}, MON)).toBe(false);
  });

  test('the week starts on Monday and shows each day', () => {
    const week = weekSchedule(kampung);
    expect(week.map((d) => d.day)).toEqual(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']);
    expect(week[0].status.kind).toBe('closed');
    expect(week[2].status.kind).toBe('unknown');
  });
});

describe('booking', () => {
  test('a closed day cannot be booked at any time (before: it could)', () => {
    expect(isSlotWithinHours(kampung, MON, '12:00')).toBe(false);
    expect(isSlotWithinHours(kampung, MON, '18:00')).toBe(false);
  });

  test('only times from opening until before closing', () => {
    expect(isSlotWithinHours(kampung, TUE, '10:30')).toBe(false);
    expect(isSlotWithinHours(kampung, TUE, '11:00')).toBe(true);
    expect(isSlotWithinHours(kampung, TUE, '20:30')).toBe(true);
    expect(isSlotWithinHours(kampung, TUE, '21:00')).toBe(false);
  });

  test('closing after midnight: evening slots count, lunch does not', () => {
    expect(isSlotWithinHours(kampung, SUN, '12:00')).toBe(false);
    expect(isSlotWithinHours(kampung, SUN, '17:00')).toBe(true);
    expect(isSlotWithinHours(kampung, SUN, '21:00')).toBe(true);
  });

  test('unknown hours never block a booking', () => {
    expect(isSlotWithinHours({}, MON, '12:00')).toBe(true);
    expect(isSlotWithinHours(kampung, new Date(2026, 11, 2), '12:00')).toBe(true); // Wednesday, not set
  });

  test('broken times from the owner are ignored instead of blocking', () => {
    const broken: OpeningInfo = { openingHours: { tue: { open: '11', close: '' } } };
    expect(dayStatus(broken, TUE)).toEqual({ kind: 'unknown' });
    expect(isSlotWithinHours(broken, TUE, '12:00')).toBe(true);
  });
});
