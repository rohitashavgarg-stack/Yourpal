import { useSyncExternalStore } from 'react';
import type { FacilityId } from '@/features/facilities/data';

// The member's requests to add a facility their Club plan does not include. Sample data for now; the real ones go to the gym, which approves them.
// 'plan': add the facility to the member's plan. 'pass': pay for each visit to the staff.
export type RequestOption = 'plan' | 'pass';
export type FacilityRequest = { facility: FacilityId; option: RequestOption; /** pending: Awaiting Approval. approved: Access Granted. */ status?: 'pending' | 'approved' };

let list: FacilityRequest[] = [];
const subs = new Set<() => void>();
const sub = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
const snap = () => list;

export const useRequests = () => useSyncExternalStore(sub, snap, snap);
/** The member's pending request for one facility, if they sent one. */
export const useRequestFor = (id: FacilityId) => useRequests().find((r) => r.facility === id);

/** Sends a request: the facility shows as pending until the gym answers. */
export function addRequest(r: FacilityRequest) {
  list = [...list.filter((x) => x.facility !== r.facility), r];
  subs.forEach((f) => f());
}
