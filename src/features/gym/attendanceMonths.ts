// Earlier months of attendance, for looking back. September is VISITS in data.ts; these are sample months made from a simple pattern
// (mostly Monday, Wednesday and Friday). The real log comes from the gym.
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SEPTEMBER = new Date(2026, 8, 1);

export type PastMonth = { name: string; days: number; lead: number; visits: Record<number, 'c'>; count: number };

/** The month `back` months before September 2026. lead is how many empty cells come before the 1st (the app's calendar has 1 Sep on a Monday). */
export function pastMonth(back: number): PastMonth {
  const first = new Date(2026, 8 - back, 1);
  const days = new Date(2026, 9 - back, 0).getDate();
  const gap = Math.round((first.getTime() - SEPTEMBER.getTime()) / 86400000);
  const lead = ((gap % 7) + 7) % 7;
  const visits: PastMonth['visits'] = {};
  for (let d = 1; d <= days; d++) {
    const w = (lead + d - 1) % 7;
    if ([0, 2, 4].includes(w) || (d + back) % 5 === 0) visits[d] = 'c';
  }
  return { name: first.toLocaleString('en-US', { month: 'long' }), days, lead, visits, count: Object.keys(visits).length };
}

/** The day's name in that month, like "Fri 28". */
export const dayName = (m: PastMonth, d: number) => `${DOW[(m.lead + d - 1) % 7]} ${d}`;

// The check-in and check-out time of a visit. The phone or the biometric device checks the member in; they check out themselves, and a member who does not is checked out
// automatically 90 minutes after check in. Sample times made from the day, until the gym's own log is connected.
export const AUTO_OUT_MIN = 90;
export type VisitInfo = { inAt: number; outAt: number; auto: boolean; tag: 'Location' | 'Front desk'; logged: boolean };
const KNOWN: Record<number, { inAt: number; outAt: number; auto: boolean; tag: 'Location' | 'Front desk'; logged: boolean }> = {
  24: { inAt: 18 * 60 + 42, outAt: 20 * 60 + 3, auto: false, tag: 'Location', logged: true },
  20: { inAt: 19 * 60 + 5, outAt: 20 * 60 + 35, auto: true, tag: 'Front desk', logged: true },
  18: { inAt: 18 * 60 + 10, outAt: 19 * 60 + 22, auto: false, tag: 'Location', logged: true },
  13: { inAt: 18 * 60 + 50, outAt: 20 * 60 + 20, auto: true, tag: 'Location', logged: false },
};
/** A visit on day d. month 0 is September, 1 is August and so on. */
export function visitInfo(month: number, d: number): VisitInfo {
  if (month === 0 && KNOWN[d]) return KNOWN[d];
  const inAt = 17 * 60 + ((d * 37 + month * 11) % 150);
  const dur = 50 + ((d * 13 + month * 7) % 60);
  const auto = dur >= AUTO_OUT_MIN || d % 4 === 0;
  return { inAt, outAt: inAt + (auto ? AUTO_OUT_MIN : dur), auto, tag: d % 2 ? 'Location' : 'Front desk', logged: true };
}
/** 1110 becomes "6:30 pm". */
export const clock = (m: number) => { const h = Math.floor(m / 60) % 24, mm = m % 60; return `${h % 12 === 0 ? 12 : h % 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
export const DOW_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
