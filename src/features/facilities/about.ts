import type { FacilityId } from '@/features/facilities/data';

// What the facility page says about each facility besides the plan's rules: where it is and what comes with it. Sample text; the real one comes from the gym.
export type Amenity = 'water' | 'locker' | 'dryer' | 'changing' | 'cafe' | 'lights' | 'seating' | 'ac' | 'equipment' | 'towel';

export const ABOUT: Record<FacilityId, { floor: string; hours: string; amenities: Amenity[] }> = {
  pool: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['changing', 'locker', 'dryer', 'towel', 'water', 'seating'] },
  tabletennis: { floor: 'First floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['equipment', 'ac', 'lights', 'water', 'seating', 'cafe'] },
  badminton: { floor: 'First floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['equipment', 'ac', 'lights', 'water', 'locker', 'seating'] },
  cafe: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['seating', 'water'] },
};

export const AMENITY_LABEL: Record<Amenity, string> = {
  water: 'Drinking water', locker: 'Lockers', dryer: 'Hair dryers', changing: 'Changing rooms', cafe: 'Cafeteria', lights: 'Flood lights',
  seating: 'Seating', ac: 'Air conditioned', equipment: 'Equipment (free)', towel: 'Towels',
};
