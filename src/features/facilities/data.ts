import { useClubMemberships, type ClubMembership } from '@/features/gym/memberships';
import { useAccessMode } from '@/features/facilities/access';

// The club's facilities. Sample list; the real one comes from the gym. What a member may do at each one
// (daily and weekly bookings, how far ahead, free cancellation) is set by their Club plan, not here.
export type FacilityId = 'pool' | 'tabletennis' | 'badminton' | 'tennis' | 'squash' | 'pickleball' | 'basketball' | 'football' | 'cricket' | 'snooker' | 'steam' | 'sauna' | 'jacuzzi' | 'spa' | 'yoga' | 'kidspool' | 'kidsplay' | 'cafe' | 'restaurant' | 'library' | 'juicebar';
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
export type Facility = { id: FacilityId; name: string; blurb: string; icon: 'pool' | 'sport' | 'cafe' | 'steam' | 'yoga'; /** how many of the facility's resources the club has, and what they are called */ units: number; unit: string };

export const FACILITIES: Facility[] = [
  { id: 'pool', name: 'Swimming Pool', blurb: 'Lap lanes and open swim', icon: 'pool', units: 2, unit: 'pool' },
  { id: 'tabletennis', name: 'Table Tennis', blurb: 'Play a friendly match', icon: 'sport', units: 4, unit: 'table' },
  { id: 'badminton', name: 'Badminton Court', blurb: 'Indoor courts', icon: 'sport', units: 2, unit: 'court' },
  { id: 'tennis', name: 'Tennis Court', blurb: 'Hard courts under lights', icon: 'sport', units: 2, unit: 'court' },
  { id: 'squash', name: 'Squash Court', blurb: 'Glass-back indoor courts', icon: 'sport', units: 2, unit: 'court' },
  { id: 'pickleball', name: 'Pickleball Court', blurb: 'Fast, friendly doubles', icon: 'sport', units: 2, unit: 'court' },
  { id: 'basketball', name: 'Basketball Court', blurb: 'A full-size court', icon: 'sport', units: 1, unit: 'court' },
  { id: 'football', name: 'Football Turf', blurb: 'Five-a-side turf under lights', icon: 'sport', units: 2, unit: 'turf' },
  { id: 'cricket', name: 'Cricket Nets', blurb: 'Net practice lanes', icon: 'sport', units: 3, unit: 'net' },
  { id: 'snooker', name: 'Snooker & Pool', blurb: 'Full-size tables', icon: 'sport', units: 2, unit: 'table' },
  { id: 'steam', name: 'Steam Room', blurb: 'Unwind after your workout', icon: 'steam', units: 2, unit: 'room' },
  { id: 'sauna', name: 'Sauna', blurb: 'Dry heat to unwind', icon: 'steam', units: 2, unit: 'room' },
  { id: 'jacuzzi', name: 'Jacuzzi', blurb: 'Warm jets after your workout', icon: 'steam', units: 2, unit: 'jacuzzi' },
  { id: 'spa', name: 'Spa', blurb: 'Massage and treatments', icon: 'steam', units: 2, unit: 'room' },
  { id: 'yoga', name: 'Yoga Studio', blurb: 'Guided classes and open floor', icon: 'yoga', units: 1, unit: 'studio' },
  { id: 'kidspool', name: 'Kids Pool', blurb: 'A shallow pool for little swimmers', icon: 'pool', units: 1, unit: 'pool' },
  { id: 'kidsplay', name: 'Kids Play Area', blurb: 'A safe space to play', icon: 'sport', units: 1, unit: 'area' },
  { id: 'cafe', name: 'Cafe', blurb: 'Smoothies, coffee and light meals', icon: 'cafe', units: 1, unit: 'cafe' },
  { id: 'restaurant', name: 'Restaurant', blurb: 'Sit-down meals', icon: 'cafe', units: 1, unit: 'restaurant' },
  { id: 'library', name: 'Library', blurb: 'Quiet reading and study space', icon: 'yoga', units: 1, unit: 'library' },
  { id: 'juicebar', name: 'Juice Bar', blurb: 'Fresh juices and smoothies', icon: 'cafe', units: 1, unit: 'bar' },
];

export { OFFER_CAPS } from '@/features/facilities/offerCaps';

/** The facilities the gym offers to add to a plan (More at the gym and its page): the ones the member's plan does not include. The other cards on My Facilities only show how a facility looks with its illustration. */
export const OFFERED: FacilityId[] = ['cafe', 'steam', 'yoga', 'squash'];

export const facilityById = (id?: string) => FACILITIES.find((f) => f.id === id);

/** What the club has, as one short line: "2 pools", "4 tables", "2 courts". */
export const unitsLine = (f: Facility) => `${f.units} ${f.unit}${f.units === 1 ? '' : 's'}`;

/** "1 hour", "30 min", "2 hours" for a length in minutes. */
export const minutesLabel = (m: number) => (m < 60 ? `${m} min` : m % 60 === 0 ? `${m / 60} hour${m === 60 ? '' : 's'}` : `${m} min`);

/** The facilities to offer this member: the offered ones their plan does not include. */
export const lockedFacilities = (plans: ClubMembership[]) => OFFERED.map((id) => facilityById(id)!).filter((f) => !accessFor(f.id, plans).included);

/** The plan that counts right now: an Active Club plan. A paused, suspended, upcoming or past plan unlocks nothing. */
export const activeClubPlan = (plans: ClubMembership[]) => plans.find((p) => p.status === 'Active');

export type Access = { included: boolean; /** included and the gym lets the member book it (false: view only, staff book for them) */ canBook: boolean; plan?: ClubMembership; caps?: FacilityCaps; line: string };

/** Does the member's Club plan include this facility, and with what limits. No plan, or a plan without it: "Not included". */
export function accessFor(id: FacilityId, plans: ClubMembership[]): Access {
  const plan = activeClubPlan(plans);
  const caps = plan?.perFacility[id];
  if (!plan || !plan.facilities.includes(id) || !caps) return { included: false, canBook: false, line: 'Not included in your plan' };
  return { included: true, canBook: true, plan, caps, line: `Included in ${plan.name}` };
}

/** The same lookup for every screen: the member's access to one facility, from their Club plan. */
export function useFacilityAccess(id: FacilityId): Access {
  const a = accessFor(id, useClubMemberships());
  const mode = useAccessMode();
  return { ...a, canBook: a.included && mode === 'book' };
}
