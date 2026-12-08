import { useSyncExternalStore } from 'react';

// What the gym lets the member do with the facilities in their plan: 'book' (see the slots and book them) or 'view' (see the slots only;
// the front desk books for them). Sample data; the real value is set per facility by the gym in the admin panel.
export type AccessMode = 'book' | 'view';

let mode: AccessMode = 'book';
const subs = new Set<() => void>();
const sub = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
const snap = () => mode;

export const useAccessMode = () => useSyncExternalStore(sub, snap, snap);
export const getAccessMode = () => mode;
export function setAccessMode(m: AccessMode) {
  mode = m;
  subs.forEach((f) => f());
}
