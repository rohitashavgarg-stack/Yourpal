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
const ILLUSTRATIONS: Partial<Record<FacilityId, ImageSourcePropType>> = {
  pool: require('../../../assets/facilities/illo-swim.webp'),
  tabletennis: require('../../../assets/facilities/illo-tt.webp'),
  badminton: require('../../../assets/facilities/illo-badminton.webp'),
};

export const illustrationFor = (id: FacilityId): ImageSourcePropType | undefined => ILLUSTRATIONS[id];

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
