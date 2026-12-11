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
// What makes each facility's sample slots differ. The first seven keep the numbers they had; new facilities go on the end.
const SEED: string[] = ['pool', 'tabletennis', 'badminton', 'cafe', 'steam', 'yoga', 'squash', 'tennis', 'pickleball', 'basketball', 'football', 'cricket', 'snooker', 'sauna', 'jacuzzi', 'spa', 'kidspool', 'kidsplay', 'restaurant', 'library', 'juicebar'];

const hash = (n: number) => { let x = (n ^ 0x9e3779b9) >>> 0; x = Math.imul(x ^ (x >>> 16), 0x45d3d36b) >>> 0; x = Math.imul(x ^ (x >>> 13), 0x45d3d36b) >>> 0; return (x ^ (x >>> 16)) >>> 0; };

export const minutesNow = (d = new Date()) => d.getHours() * 60 + d.getMinutes();

/** "7:00 AM", "7:30 AM", "12:00 PM" for minutes after midnight. */
export function clock(m: number) {
  const h24 = Math.floor(m / 60) % 24; const mm = m % 60; const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(mm).padStart(2, '0')} ${h24 < 12 ? 'AM' : 'PM'}`;
}

/** What a slot is like for a member: open, nearly full (shared), full, closed for upkeep, or no longer bookable. "Booked by you" is worked out where the member's bookings are known. */
export type SlotState = 'available' | 'few' | 'full' | 'unavailable' | 'past';
export type DaySlot = Slot & { state: SlotState };
export const FEW_LEFT = 3; // a Shared slot with this many places or fewer left reads "Few places left"

/** Every slot of one facility on one day (`dayOffset` 0 is today), for all its units, each with its state. Past slots and slots closed for upkeep are included. */
export function daySlots(f: Facility, caps: FacilityCaps, dayOffset: number, now = new Date()): DaySlot[] {
  const out: DaySlot[] = [];
  const shared = caps.bookingType === 'Shared';
  const day = Math.floor(now.getTime() / 86400000) + dayOffset;
  const fi = SEED.indexOf(f.id);
  for (let unit = 1; unit <= f.units; unit++) {
    for (let s = OPEN; s + caps.slotMinutes <= CLOSE; s += caps.slotMinutes) {
      const h = hash(day * 1009 + fi * 97 + unit * 13 + s);
      const taken = h % 100 < (s >= 17 * 60 && s < 20 * 60 ? 55 : 30); // evenings fill first
      const left = shared ? (taken ? (h >>> 8) % 4 : 4 + ((h >>> 8) % (SHARED_CAPACITY - 3))) : taken ? 0 : 1;
      const past = dayOffset === 0 && s - caps.lastMinuteMinutes <= minutesNow(now);
      const upkeep = unit === 1 && (day + fi) % 4 === 0 && s >= 12 * 60 && s < 14 * 60; // sample: the first one is cleaned at midday every few days
      const state: SlotState = past ? 'past' : upkeep ? 'unavailable' : left === 0 ? 'full' : shared && left <= FEW_LEFT ? 'few' : 'available';
      out.push({ start: s, end: s + caps.slotMinutes, unit, left: upkeep ? 0 : left, capacity: shared ? SHARED_CAPACITY : 1, state });
    }
  }
  return out.sort((a, b) => a.start - b.start || a.unit - b.unit);
}

/** Every slot of one facility on one day that is still bookable or taken: past slots and slots closed for upkeep are left out. */
export function slotsFor(f: Facility, caps: FacilityCaps, dayOffset: number, now = new Date()): Slot[] {
  return daySlots(f, caps, dayOffset, now).filter((s) => s.state !== 'past' && s.state !== 'unavailable').map(({ state: _state, ...slot }) => slot);
}

export const unitName = (f: Facility, unit: number) => `${f.unit.charAt(0).toUpperCase()}${f.unit.slice(1)} ${unit}`;

/** Where a booking is, as one line: "Table Tennis · Table 2". A name that already ends in the unit word ("Badminton Court") reads "Badminton Court 2", and a facility with one unit is just its name. */
export function unitTitle(f: Facility, unit: number) {
  if (f.name.toLowerCase().endsWith(f.unit)) return f.units === 1 ? f.name : `${f.name} ${unit}`;
  return `${f.name} · ${unitName(f, unit)}`;
}

/** The next few open slots of one unit today, for the chips on the Facilities screen. */
export const nextOpen = (all: Slot[], unit: number, n = 3) => all.filter((s) => s.unit === unit && s.left > 0).slice(0, n);

export { facilityById };

/** How many places are already taken across some slots: for a Shared facility, the people who have booked. */
export const bookedIn = (slots: Slot[]) => slots.reduce((n, s) => n + (s.capacity - s.left), 0);
