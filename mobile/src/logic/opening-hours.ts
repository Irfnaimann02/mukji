// Opening hours and closed days for customers (owners set them in the Owner Portal, SQL 039).
// Before, only the Owner Portal read them: customers could not see a closed day and could
// book a table on it. Most places (imported from licence data or Kakao) have no hours at
// all, so "unknown" is a real answer: we never say "closed" without the owner saying so.

import {
  OPENING_DAYS,
  isClockTime,
  type OpeningDayKey,
  type WeeklyOpeningHours,
} from '@/logic/owner-restaurant-management';

export type OpeningInfo = {
  openingHours?: WeeklyOpeningHours;
  closedDays?: OpeningDayKey[];
};

// Date.getDay(): 0 = Sunday.
const DAY_KEY_BY_JS_DAY: OpeningDayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function dayKeyOf(date: Date): OpeningDayKey {
  return DAY_KEY_BY_JS_DAY[date.getDay()];
}

function hoursFor(info: OpeningInfo, day: OpeningDayKey): { open: string; close: string } | null {
  const hours = info.openingHours?.[day];
  if (!hours || !isClockTime(hours.open) || !isClockTime(hours.close)) return null;
  return hours;
}

export function hasOpeningInfo(info: OpeningInfo): boolean {
  return (info.closedDays?.length ?? 0) > 0 || OPENING_DAYS.some((day) => hoursFor(info, day.key) !== null);
}

export type DayStatus =
  | { kind: 'closed' } // the owner marked this day closed
  | { kind: 'open'; open: string; close: string }
  | { kind: 'unknown' }; // nothing set for this day

export function dayStatus(info: OpeningInfo, date: Date): DayStatus {
  const key = dayKeyOf(date);
  if (info.closedDays?.includes(key)) return { kind: 'closed' };
  const hours = hoursFor(info, key);
  return hours ? { kind: 'open', open: hours.open, close: hours.close } : { kind: 'unknown' };
}

export function isClosedOn(info: OpeningInfo, date: Date): boolean {
  return dayStatus(info, date).kind === 'closed';
}

// Can a table be booked at 'HH:MM' on this day? Unknown hours never block a booking.
// A slot must start before closing time. Late closing (e.g. 17:00-02:00) is handled:
// then the evening slots from opening time count.
export function isSlotWithinHours(info: OpeningInfo, date: Date, slot: string): boolean {
  const status = dayStatus(info, date);
  if (status.kind === 'closed') return false;
  if (status.kind === 'unknown') return true;
  const { open, close } = status;
  if (open === close) return true; // open all day
  if (open < close) return slot >= open && slot < close;
  return slot >= open || slot < close; // closes after midnight
}

// The whole week for the restaurant page, Monday first.
export function weekSchedule(info: OpeningInfo): { day: OpeningDayKey; status: DayStatus }[] {
  return OPENING_DAYS.map((day) => {
    if (info.closedDays?.includes(day.key)) return { day: day.key, status: { kind: 'closed' } as const };
    const hours = hoursFor(info, day.key);
    return {
      day: day.key,
      status: hours ? ({ kind: 'open', open: hours.open, close: hours.close } as const) : ({ kind: 'unknown' } as const),
    };
  });
}

const DAY_SHORT: Record<'en' | 'ko', Record<OpeningDayKey, string>> = {
  en: { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' },
  ko: { mon: '월', tue: '화', wed: '수', thu: '목', fri: '금', sat: '토', sun: '일' },
};

export function dayShortLabel(day: OpeningDayKey, language: 'en' | 'ko'): string {
  return DAY_SHORT[language][day];
}
