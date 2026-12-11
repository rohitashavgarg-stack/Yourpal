import type { ImageSourcePropType } from 'react-native';
import type { FacilityId } from '@/features/facilities/data';

// Sample photos of each pool, table and court. The real ones come from the gym.
const PHOTOS: Partial<Record<FacilityId, ImageSourcePropType[]>> = {
  pool: [require('../../../assets/facilities/pool-1.webp'), require('../../../assets/facilities/pool-2.webp'), require('../../../assets/facilities/pool-3.webp')],
  tabletennis: [require('../../../assets/facilities/tt-1.webp'), require('../../../assets/facilities/tt-2.webp')],
  badminton: [require('../../../assets/facilities/court-1.webp'), require('../../../assets/facilities/court-2.png')],
  // stand-in photos until the gym adds real ones for these three
  steam: [require('../../../assets/facilities/pool-3.webp')],
  yoga: [require('../../../assets/facilities/tt-2.webp')],
  squash: [require('../../../assets/facilities/court-1.webp')],
  cafe: [require('../../../assets/facilities/cafe-1.webp'), require('../../../assets/facilities/cafe-2.webp'), require('../../../assets/facilities/cafe-3.webp'), require('../../../assets/facilities/cafe-4.webp')],
};

// The 3D illustration shown in the corner of each facility's card.
const ILLUSTRATIONS: Record<FacilityId, ImageSourcePropType> = {
  pool: require('../../../assets/facilities/illo-swimming-pool.webp'),
  tabletennis: require('../../../assets/facilities/illo-table-tennis.webp'),
  badminton: require('../../../assets/facilities/illo-badminton-court.webp'),
  tennis: require('../../../assets/facilities/illo-tennis-court.webp'),
  squash: require('../../../assets/facilities/illo-squash-court.webp'),
  pickleball: require('../../../assets/facilities/illo-pickleball-court.webp'),
  basketball: require('../../../assets/facilities/illo-basketball-court.webp'),
  football: require('../../../assets/facilities/illo-football-turf.webp'),
  cricket: require('../../../assets/facilities/illo-cricket-nets.webp'),
  snooker: require('../../../assets/facilities/illo-snooker-pool.webp'),
  steam: require('../../../assets/facilities/illo-steam-room.webp'),
  sauna: require('../../../assets/facilities/illo-sauna.webp'),
  jacuzzi: require('../../../assets/facilities/illo-jacuzzi.webp'),
  spa: require('../../../assets/facilities/illo-spa.webp'),
  yoga: require('../../../assets/facilities/illo-yoga-studio.webp'),
  kidspool: require('../../../assets/facilities/illo-kids-pool.webp'),
  kidsplay: require('../../../assets/facilities/illo-kids-play-area.webp'),
  cafe: require('../../../assets/facilities/illo-cafe.webp'),
  restaurant: require('../../../assets/facilities/illo-restaurant.webp'),
  library: require('../../../assets/facilities/illo-library.webp'),
  juicebar: require('../../../assets/facilities/illo-juice-bar.webp'),
};

/** Facilities whose photos above are stand-ins for the gym's own: a small thumbnail shows the illustration instead, so it is not a picture of something else. */
export const hasStandInPhotos = (id: FacilityId) => id === 'steam' || id === 'yoga' || id === 'squash';

/** How big an illustration is drawn, as a share of its box (a picture that sits small in its frame can be drawn larger than 100%). A picture of a whole court or room fills its frame to the edges, so it reads bigger than a picture of one object with space around it; those are drawn smaller. */
const ILLUSTRATION_SCALE: Partial<Record<FacilityId, number>> = { tennis: 0.78, yoga: 0.78, squash: 0.78, steam: 0.92, sauna: 0.78, jacuzzi: 0.88, cricket: 1.3, juicebar: 1.3 };
export const illustrationScale = (id: FacilityId): number => ILLUSTRATION_SCALE[id] ?? 1;

/** How far an illustration is moved down from its usual spot, in points: a picture drawn larger than its box would otherwise reach above the card's top edge. */
const ILLUSTRATION_SHIFT: Partial<Record<FacilityId, number>> = { juicebar: 10 };
export const illustrationShift = (id: FacilityId): number => ILLUSTRATION_SHIFT[id] ?? 0;

export const illustrationFor = (id: FacilityId): ImageSourcePropType => ILLUSTRATIONS[id];

/** Every photo of a facility, for its gallery. */
export const photosOf = (id: FacilityId): ImageSourcePropType[] => PHOTOS[id] ?? [];

/** The photo of one unit (1-based). Units beyond the photos we have reuse them in turn. */
export function photoFor(id: FacilityId, unit: number): ImageSourcePropType | undefined {
  const list = PHOTOS[id];
  return list ? list[(unit - 1) % list.length] : undefined;
}

// The wide hero photo at the top of each facility page: shown big and blurred into the page. A facility without one has no photo up there.
const HEROES: Partial<Record<FacilityId, ImageSourcePropType>> = {
  pool: require('../../../assets/facilities/pool-hero.webp'),
  tabletennis: require('../../../assets/facilities/tt-hero.webp'),
  badminton: require('../../../assets/facilities/badminton-hero.webp'),
  cafe: require('../../../assets/facilities/cafe-1.webp'),
};
export const heroFor = (id: FacilityId): ImageSourcePropType | undefined => HEROES[id];

/** Where a hero photo sits in its box, for a photo whose subject is off to one side: it is drawn wider than the box and shifted, so that side shows. */
export const heroFrame = (id: FacilityId): { left: string; width: string } | undefined => (id === 'tabletennis' ? { left: '-52%', width: '152%' } : undefined);
