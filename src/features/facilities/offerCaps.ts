import type { FacilityCaps, FacilityId } from '@/features/facilities/data';

/** The usual rules for a facility the member's plan does not include, shown on its page as what they would get. Sample; the gym sets the real ones when it adds the facility.
 *  The order here is the order of the cards on My Facilities, and the Club Gold sample plan starts from these rules. */
export const OFFER_CAPS: Record<FacilityId, FacilityCaps> = {
  pool: { slotMinutes: 60, bookingType: 'Shared', advanceDays: 7, dailyCap: 1, weeklyCap: 4, lastMinuteMinutes: 60, freeCancelMinutes: 120 },
  tabletennis: { slotMinutes: 45, bookingType: 'Private', advanceDays: 3, dailyCap: 1, weeklyCap: 3, lastMinuteMinutes: 30, freeCancelMinutes: 120 },
  badminton: { slotMinutes: 60, bookingType: 'Private', advanceDays: 3, dailyCap: 1, weeklyCap: 3, lastMinuteMinutes: 60, freeCancelMinutes: 240 },
  tennis: { slotMinutes: 60, bookingType: 'Private', advanceDays: 3, dailyCap: 1, weeklyCap: 3, lastMinuteMinutes: 60, freeCancelMinutes: 240 },
  squash: { slotMinutes: 45, bookingType: 'Private', advanceDays: 3, dailyCap: 1, weeklyCap: 3, lastMinuteMinutes: 30, freeCancelMinutes: 120 },
  pickleball: { slotMinutes: 60, bookingType: 'Private', advanceDays: 3, dailyCap: 1, weeklyCap: 3, lastMinuteMinutes: 30, freeCancelMinutes: 120 },
  basketball: { slotMinutes: 60, bookingType: 'Private', advanceDays: 3, dailyCap: 1, weeklyCap: 3, lastMinuteMinutes: 60, freeCancelMinutes: 240 },
  football: { slotMinutes: 60, bookingType: 'Private', advanceDays: 3, dailyCap: 1, weeklyCap: 2, lastMinuteMinutes: 60, freeCancelMinutes: 240 },
  cricket: { slotMinutes: 30, bookingType: 'Private', advanceDays: 3, dailyCap: 1, weeklyCap: 3, lastMinuteMinutes: 30, freeCancelMinutes: 120 },
  snooker: { slotMinutes: 60, bookingType: 'Private', advanceDays: 3, dailyCap: 1, weeklyCap: 3, lastMinuteMinutes: 30, freeCancelMinutes: 120 },
  steam: { slotMinutes: 30, bookingType: 'Private', advanceDays: 3, dailyCap: 1, weeklyCap: 4, lastMinuteMinutes: 15, freeCancelMinutes: 60 },
  sauna: { slotMinutes: 30, bookingType: 'Private', advanceDays: 3, dailyCap: 1, weeklyCap: 4, lastMinuteMinutes: 15, freeCancelMinutes: 60 },
  jacuzzi: { slotMinutes: 30, bookingType: 'Private', advanceDays: 3, dailyCap: 1, weeklyCap: 3, lastMinuteMinutes: 15, freeCancelMinutes: 60 },
  spa: { slotMinutes: 60, bookingType: 'Private', advanceDays: 3, dailyCap: 1, weeklyCap: 2, lastMinuteMinutes: 60, freeCancelMinutes: 240 },
  yoga: { slotMinutes: 60, bookingType: 'Shared', advanceDays: 7, dailyCap: 1, weeklyCap: 5, lastMinuteMinutes: 60, freeCancelMinutes: 120 },
  kidspool: { slotMinutes: 60, bookingType: 'Shared', advanceDays: 7, dailyCap: 1, weeklyCap: 4, lastMinuteMinutes: 60, freeCancelMinutes: 120 },
  kidsplay: { slotMinutes: 60, bookingType: 'Shared', advanceDays: 3, dailyCap: 1, weeklyCap: 4, lastMinuteMinutes: 30, freeCancelMinutes: 60 },
  cafe: { slotMinutes: 60, bookingType: 'Shared', advanceDays: 3, dailyCap: 1, weeklyCap: 3, lastMinuteMinutes: 30, freeCancelMinutes: 60 },
  library: { slotMinutes: 60, bookingType: 'Shared', advanceDays: 7, dailyCap: 1, weeklyCap: 5, lastMinuteMinutes: 30, freeCancelMinutes: 60 },
  juicebar: { slotMinutes: 30, bookingType: 'Shared', advanceDays: 3, dailyCap: 1, weeklyCap: 4, lastMinuteMinutes: 15, freeCancelMinutes: 30 },
  restaurant: { slotMinutes: 60, bookingType: 'Shared', advanceDays: 3, dailyCap: 1, weeklyCap: 3, lastMinuteMinutes: 30, freeCancelMinutes: 60 },
};
