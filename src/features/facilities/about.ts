import type { FacilityId } from '@/features/facilities/data';

// What the facility page says about each facility besides the plan's rules: where it is and what comes with it. Sample text; the real one comes from the gym.
export type Amenity = 'water' | 'locker' | 'dryer' | 'changing' | 'cafe' | 'lights' | 'seating' | 'ac' | 'equipment' | 'towel';

export const ABOUT: Record<FacilityId, { floor: string; hours: string; amenities: Amenity[] }> = {
  pool: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['changing', 'locker', 'dryer', 'towel', 'water', 'seating'] },
  tabletennis: { floor: 'First floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['equipment', 'ac', 'lights', 'water', 'seating', 'cafe'] },
  badminton: { floor: 'First floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['equipment', 'ac', 'lights', 'water', 'locker', 'seating'] },
  cafe: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['seating', 'water'] },
  steam: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['changing', 'locker', 'towel', 'water'] },
  yoga: { floor: 'Second floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['equipment', 'ac', 'water', 'locker'] },
  squash: { floor: 'First floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['equipment', 'ac', 'lights', 'water', 'locker'] },
  tennis: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['equipment', 'lights', 'water', 'seating'] },
  pickleball: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['equipment', 'lights', 'water', 'seating'] },
  basketball: { floor: 'First floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['equipment', 'ac', 'lights', 'water', 'seating'] },
  football: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['lights', 'water', 'changing', 'seating'] },
  cricket: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['equipment', 'lights', 'water'] },
  snooker: { floor: 'Second floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['equipment', 'ac', 'water', 'seating', 'cafe'] },
  sauna: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['changing', 'locker', 'towel', 'water'] },
  jacuzzi: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['changing', 'locker', 'towel', 'water'] },
  spa: { floor: 'Second floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['changing', 'locker', 'towel', 'water', 'ac'] },
  kidspool: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['changing', 'locker', 'towel', 'water', 'seating'] },
  kidsplay: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['water', 'seating', 'ac'] },
  restaurant: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['seating', 'water', 'ac'] },
  library: { floor: 'Second floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['seating', 'water', 'ac', 'lights'] },
  juicebar: { floor: 'Ground floor', hours: 'Open daily 6 AM to 10 PM', amenities: ['seating', 'water'] },
};

export const AMENITY_LABEL: Record<Amenity, string> = {
  water: 'Drinking water', locker: 'Lockers', dryer: 'Hair dryers', changing: 'Changing rooms', cafe: 'Cafeteria', lights: 'Flood lights',
  seating: 'Seating', ac: 'Air conditioned', equipment: 'Equipment (free)', towel: 'Towels',
};

/** The size of each pool: length and width in metres, the shallow and the deep end. Sample numbers; the real ones come from the gym. */
export type PoolSize = { setting: 'Indoor' | 'Outdoor'; length: number; width: number; min: string; max: string };
export const POOLS: PoolSize[] = [
  { setting: 'Outdoor', length: 20, width: 10, min: "2'0 ft", max: "5'0 ft" },
  { setting: 'Indoor', length: 12, width: 6, min: "3'0 ft", max: "4'6 ft" },
];
export const poolSize = (unit: number): PoolSize => POOLS[(unit - 1) % POOLS.length];

/** One line about a single pool, table or court, for the list on the slot picker: "Indoor | Synthetic | Standard". */
export function unitInfo(id: FacilityId, unit: number): string {
  if (id === 'pool') return poolSize(unit).setting;
  if (id === 'badminton') return 'Indoor | Synthetic | Standard';
  if (id === 'tabletennis') return unit % 2 ? 'Indoor | Standard' : 'Indoor | Tournament';
  return 'Indoor';
}
