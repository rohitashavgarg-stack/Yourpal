import { useClubMemberships, type ClubMembership } from '@/features/gym/memberships';

// The club's facilities. Sample list; the real one comes from the gym. What a member may do at each one
// (daily and weekly bookings, how far ahead, free cancellation) is set by their Club plan, not here.
export type FacilityId = 'pool' | 'tabletennis' | 'badminton' | 'cafe';
/** The rules a Club plan sets for one facility (the same ones the gym sets in the admin panel). */
export type FacilityCaps = {
  slotMinutes: number;                       // slot length
  bookingType: 'Private' | 'Shared';         // Private: one booking takes the whole resource. Shared: several members share one slot
  advanceDays: number;                       // book up to this many days ahead
  dailyCap: number;                          // max bookings per member per day, across all resources of the facility
  weeklyCap: number;                         // max bookings per member per week
  lastMinuteMinutes: number;                 // a slot can still be booked until this long before it starts (0: none)
  freeCancelMinutes: number;                 // free cancellation until this long before the slot (0: any time)
  sessions?: number;                         // sessions the plan gives for this facility; leave out for unlimited
};
export type Facility = { id: FacilityId; name: string; blurb: string; icon: 'pool' | 'sport' | 'cafe'; /** how many of the facility's resources the club has, and what they are called */ units: number; unit: string };

export const FACILITIES: Facility[] = [
  { id: 'pool', name: 'Swimming Pool', blurb: 'Lap lanes and open swim', icon: 'pool', units: 2, unit: 'pool' },
  { id: 'tabletennis', name: 'Table Tennis', blurb: 'Play a friendly match', icon: 'sport', units: 4, unit: 'table' },
  { id: 'badminton', name: 'Badminton', blurb: 'Indoor courts', icon: 'sport', units: 2, unit: 'court' },
  { id: 'cafe', name: 'Cafe', blurb: 'Smoothies, coffee and light meals', icon: 'cafe', units: 1, unit: 'cafe' },
];

export const facilityById = (id?: string) => FACILITIES.find((f) => f.id === id);

/** What the club has, as one short line: "2 pools", "4 tables", "2 courts". */
export const unitsLine = (f: Facility) => `${f.units} ${f.unit}${f.units === 1 ? '' : 's'}`;

/** "1 hour", "30 min", "2 hours" for a length in minutes. */
export const minutesLabel = (m: number) => (m < 60 ? `${m} min` : m % 60 === 0 ? `${m / 60} hour${m === 60 ? '' : 's'}` : `${m} min`);

/** The plan that counts right now: an Active Club plan. A paused, suspended, upcoming or past plan unlocks nothing. */
export const activeClubPlan = (plans: ClubMembership[]) => plans.find((p) => p.status === 'Active');

export type Access = { included: boolean; plan?: ClubMembership; caps?: FacilityCaps; line: string };

/** Does the member's Club plan include this facility, and with what limits. No plan, or a plan without it: "Not included". */
export function accessFor(id: FacilityId, plans: ClubMembership[]): Access {
  const plan = activeClubPlan(plans);
  const caps = plan?.perFacility[id];
  if (!plan || !plan.facilities.includes(id) || !caps) return { included: false, line: 'Not included in your plan' };
  return { included: true, plan, caps, line: `Included in ${plan.name}` };
}

/** The same lookup for every screen: the member's access to one facility, from their Club plan. */
export function useFacilityAccess(id: FacilityId): Access {
  return accessFor(id, useClubMemberships());
}
