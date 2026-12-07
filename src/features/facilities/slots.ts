import { facilityById, type Facility, type FacilityCaps } from '@/features/facilities/data';

// Sample availability. The real slots come from the gym; this stands in until then, and is steady for a given day so the screens do not shuffle.
export type Slot = {
  start: number;      // minutes after midnight
  end: number;
  unit: number;       // 1-based: Court 1, Pool 2
  left: number;       // places left (Private: 1 or 0)
  capacity: number;   // Private: 1. Shared: the gym's capacity for the slot
};

const OPEN = 6 * 60;   // sample opening hours: 6 am to 9 pm
const CLOSE = 21 * 60;
export const SHARED_CAPACITY = 20;

const hash = (n: number) => { let x = (n ^ 0x9e3779b9) >>> 0; x = Math.imul(x ^ (x >>> 16), 0x45d3d36b) >>> 0; x = Math.imul(x ^ (x >>> 13), 0x45d3d36b) >>> 0; return (x ^ (x >>> 16)) >>> 0; };

export const minutesNow = (d = new Date()) => d.getHours() * 60 + d.getMinutes();

/** "7:00 AM", "7:30 AM", "12:00 PM" for minutes after midnight. */
export function clock(m: number) {
  const h24 = Math.floor(m / 60) % 24; const mm = m % 60; const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(mm).padStart(2, '0')} ${h24 < 12 ? 'AM' : 'PM'}`;
}

/** Every slot of one facility on one day (`dayOffset` 0 is today), for all its units. Slots that can no longer be booked today are left out. */
export function slotsFor(f: Facility, caps: FacilityCaps, dayOffset: number, now = new Date()): Slot[] {
  const out: Slot[] = [];
  const shared = caps.bookingType === 'Shared';
  const day = Math.floor(now.getTime() / 86400000) + dayOffset;
  const fi = ['pool', 'tabletennis', 'badminton', 'cafe'].indexOf(f.id);
  for (let unit = 1; unit <= f.units; unit++) {
    for (let s = OPEN; s + caps.slotMinutes <= CLOSE; s += caps.slotMinutes) {
      if (dayOffset === 0 && s - caps.lastMinuteMinutes <= minutesNow(now)) continue;
      const h = hash(day * 1009 + fi * 97 + unit * 13 + s);
      const taken = h % 100 < (s >= 17 * 60 && s < 20 * 60 ? 55 : 30); // evenings fill first
      const left = shared ? (taken ? (h >>> 8) % 4 : 4 + ((h >>> 8) % (SHARED_CAPACITY - 3))) : taken ? 0 : 1;
      out.push({ start: s, end: s + caps.slotMinutes, unit, left, capacity: shared ? SHARED_CAPACITY : 1 });
    }
  }
  return out.sort((a, b) => a.start - b.start || a.unit - b.unit);
}

export const unitName = (f: Facility, unit: number) => `${f.unit.charAt(0).toUpperCase()}${f.unit.slice(1)} ${unit}`;

/** The next few open slots of one unit today, for the chips on the Facilities screen. */
export const nextOpen = (all: Slot[], unit: number, n = 3) => all.filter((s) => s.unit === unit && s.left > 0).slice(0, n);

export { facilityById };

/** How many places are already taken across some slots: for a Shared facility, the people who have booked. */
export const bookedIn = (slots: Slot[]) => slots.reduce((n, s) => n + (s.capacity - s.left), 0);
