import { useSyncExternalStore } from 'react';
import type { FacilityCaps, FacilityId } from '@/features/facilities/data';
import { clock, minutesNow } from '@/features/facilities/slots';
import { OFFER_CAPS } from '@/features/facilities/offerCaps';

// The member's upcoming bookings and how many sessions they have used. Sample data for now; the real ones come from the gym.
export type Booking = { id: string; facility: FacilityId; unit: number; dayOffset: number; start: number; end: number };

let list: Booking[] = [
  { id: 'b1', facility: 'badminton', unit: 1, dayOffset: 1, start: 19 * 60, end: 20 * 60 },
  { id: 'b2', facility: 'pool', unit: 2, dayOffset: 2, start: 7 * 60, end: 8 * 60 },
];
/** A booking that is over: visited, cancelled by the member, or not turned up for. `dayOffset` is negative for days gone by. */
export type PastBooking = Booking & { status: 'attended' | 'cancelled' | 'missed' };
// Sample history; the real one comes from the gym.
let past: PastBooking[] = [
  { id: 'p1', facility: 'pool', unit: 1, dayOffset: -1, start: 7 * 60, end: 8 * 60, status: 'attended' },
  { id: 'p2', facility: 'tabletennis', unit: 2, dayOffset: -3, start: 18 * 60, end: 19 * 60, status: 'attended' },
  { id: 'p3', facility: 'badminton', unit: 1, dayOffset: -4, start: 19 * 60, end: 20 * 60, status: 'cancelled' },
  { id: 'p4', facility: 'pool', unit: 2, dayOffset: -6, start: 6 * 60, end: 7 * 60, status: 'missed' },
];
// Sessions used so far per facility: past visits plus the upcoming bookings above (a booking takes its session when it is made).
let used: Record<FacilityId, number> = { ...(Object.fromEntries(Object.keys(OFFER_CAPS).map((id) => [id, 0])) as Record<FacilityId, number>), pool: 6, tabletennis: 3, badminton: 1 };
const subs = new Set<() => void>();
const sub = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
const snap = () => list;
const snapPast = () => past;
const emit = () => subs.forEach((f) => f());

export const useBookings = () => useSyncExternalStore(sub, snap, snap);
export const usePastBookings = () => useSyncExternalStore(sub, snapPast, snapPast);

/** Books a slot and takes one session. Returns the new booking's id. */
export function addBooking(b: Omit<Booking, 'id'>): string {
  const id = 'b' + Date.now();
  list = [...list, { ...b, id }].sort((x, y) => x.dayOffset - y.dayOffset || x.start - y.start);
  used = { ...used, [b.facility]: used[b.facility] + 1 };
  emit();
  return id;
}

/** Cancels a booking. Before the free-cancel cut-off the session is given back; after it (`late`) the session stays used. */
export function cancelBooking(id: string, opts?: { late?: boolean; moving?: boolean }) {
  const b = list.find((x) => x.id === id);
  list = list.filter((x) => x.id !== id);
  if (b && !opts?.moving) past = [{ ...b, status: 'cancelled' }, ...past];
  if (b && !opts?.late) used = { ...used, [b.facility]: Math.max(0, used[b.facility] - 1) };
  emit();
}

/** The plan's sessions for a facility: how many it gives, how many are used and how many are left. Unlimited plans have no total and no left. */
export function useSessions(facility: FacilityId, caps?: FacilityCaps): { total?: number; used: number; left?: number } {
  const u = useSyncExternalStore(sub, () => used[facility], () => used[facility]);
  const total = caps?.sessions;
  return { total, used: u, left: total == null ? undefined : Math.max(0, total - u) };
}

/** "Today", "Tomorrow", "Yesterday", "Sat 6 Dec" for a day offset. */
export function dayLabel(offset: number, now = new Date()) {
  if (offset === 0) return 'Today';
  if (offset === -1) return 'Yesterday';
  if (offset === 1) return 'Tomorrow';
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Where a booking stands against its free-cancel rule: the exact cut-off ("Today, 5:00 PM") and whether it has passed. */
export function cancelCutoff(dayOffset: number, start: number, freeMinutes: number, now = new Date()): { any: boolean; late: boolean; label: string } {
  if (freeMinutes === 0) return { any: true, late: false, label: 'any time' };
  const abs = dayOffset * 1440 + start - freeMinutes; // minutes from today's midnight
  const late = abs < minutesNow(now);
  const day = Math.floor(abs / 1440);
  return { any: false, late, label: `${dayLabel(day, now)}, ${clock(((abs % 1440) + 1440) % 1440)}` };
}
