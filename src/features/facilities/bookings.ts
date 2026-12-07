import { useSyncExternalStore } from 'react';
import type { FacilityId } from '@/features/facilities/data';

// The member's upcoming bookings. Sample list for now; the real ones come from the gym.
export type Booking = { id: string; facility: FacilityId; unit: number; dayOffset: number; start: number; end: number };

let list: Booking[] = [
  { id: 'b1', facility: 'badminton', unit: 1, dayOffset: 1, start: 19 * 60, end: 20 * 60 },
  { id: 'b2', facility: 'pool', unit: 2, dayOffset: 2, start: 7 * 60, end: 8 * 60 },
];
const subs = new Set<() => void>();
const sub = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
const snap = () => list;

export const useBookings = () => useSyncExternalStore(sub, snap, snap);
export function addBooking(b: Omit<Booking, 'id'>): string { const id = 'b' + Date.now(); list = [...list, { ...b, id }].sort((x, y) => x.dayOffset - y.dayOffset || x.start - y.start); subs.forEach((f) => f()); return id; }
export function cancelBooking(id: string) { list = list.filter((b) => b.id !== id); subs.forEach((f) => f()); }

/** "Today", "Tomorrow", "Sat 6 Dec" for a day offset. */
export function dayLabel(offset: number, now = new Date()) {
  if (offset === 0) return 'Today';
  if (offset === 1) return 'Tomorrow';
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}
