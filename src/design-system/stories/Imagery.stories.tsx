import React from 'react';
import { Image, View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { Txt } from '@/components/ui';
import { font, fontSizes, radii } from '@/design-system/tokens';
import { useTheme } from '@/theme/ThemeProvider';

/** Every picture the app ships besides the 21 facility illustrations (those are under "Facility illustrations"): where it lives in `assets/` and where it is used. */
const meta = { title: 'Patterns/Imagery' } satisfies Meta;
export default meta;
type S = StoryObj<typeof meta>;

type Src = React.ComponentProps<typeof Image>['source'];
type Item = { name: string; file: string; where: string; source: Src; wide?: boolean };

function Tile({ name, file, where, source, wide }: Item) {
  const { c } = useTheme();
  return (
    <View style={{ width: wide ? 260 : 200, gap: 8, padding: 12, borderRadius: radii.card, backgroundColor: c.surface }}>
      <View style={{ height: 120, alignItems: 'center', justifyContent: 'center' }}>
        <Image source={source} resizeMode="contain" accessibilityLabel={name} style={{ width: '100%', height: 120 }} />
      </View>
      <Txt style={{ fontFamily: font.semibold }}>{name}</Txt>
      <Txt v="caption" muted style={{ fontSize: fontSizes.xs }}>{file}</Txt>
      <Txt v="caption" muted>{where}</Txt>
    </View>
  );
}

const Grid = ({ items }: { items: Item[] }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{items.map((i) => <Tile key={i.file} {...i} />)}</View>;

export const PageEndArt: S = {
  name: 'Page end art',
  render: () => <Grid items={[{ name: 'Today end', file: 'illustrations/today-end.webp', where: 'PageEnd, the end of Today', source: require('../../../assets/illustrations/today-end.webp'), wide: true }]} />,
};

export const FacilityPhotos: S = {
  name: 'Facility photos',
  render: () => (
    <Grid items={[
      { name: 'Pool hero', file: 'facilities/pool-hero.webp', where: 'Facility detail, Swimming Pool', source: require('../../../assets/facilities/pool-hero.webp') },
      { name: 'Pool 1', file: 'facilities/pool-1.webp', where: 'Swimming Pool gallery', source: require('../../../assets/facilities/pool-1.webp') },
      { name: 'Pool 2', file: 'facilities/pool-2.webp', where: 'Swimming Pool gallery', source: require('../../../assets/facilities/pool-2.webp') },
      { name: 'Pool 3', file: 'facilities/pool-3.webp', where: 'Swimming Pool gallery, stand-in for Steam Room', source: require('../../../assets/facilities/pool-3.webp') },
      { name: 'Table tennis hero', file: 'facilities/tt-hero.webp', where: 'Facility detail, Table Tennis', source: require('../../../assets/facilities/tt-hero.webp') },
      { name: 'Table tennis 1', file: 'facilities/tt-1.webp', where: 'Table Tennis gallery', source: require('../../../assets/facilities/tt-1.webp') },
      { name: 'Table tennis 2', file: 'facilities/tt-2.webp', where: 'Table Tennis gallery, stand-in for Yoga Studio', source: require('../../../assets/facilities/tt-2.webp') },
      { name: 'Badminton hero', file: 'facilities/badminton-hero.webp', where: 'Facility detail, Badminton Court', source: require('../../../assets/facilities/badminton-hero.webp') },
      { name: 'Court 1', file: 'facilities/court-1.webp', where: 'Badminton gallery, stand-in for Squash Court', source: require('../../../assets/facilities/court-1.webp') },
      { name: 'Court 2', file: 'facilities/court-2.png', where: 'Badminton gallery', source: require('../../../assets/facilities/court-2.png') },
      { name: 'Cafe 1', file: 'facilities/cafe-1.webp', where: 'Cafe gallery', source: require('../../../assets/facilities/cafe-1.webp') },
      { name: 'Cafe 2', file: 'facilities/cafe-2.webp', where: 'Cafe gallery', source: require('../../../assets/facilities/cafe-2.webp') },
      { name: 'Cafe 3', file: 'facilities/cafe-3.webp', where: 'Cafe gallery', source: require('../../../assets/facilities/cafe-3.webp') },
      { name: 'Cafe 4', file: 'facilities/cafe-4.webp', where: 'Cafe gallery', source: require('../../../assets/facilities/cafe-4.webp') },
      { name: 'Booking confirmed', file: 'facilities/booking-confirmed.webp', where: 'Booking confirmed page', source: require('../../../assets/facilities/booking-confirmed.webp') },
    ]} />
  ),
};

export const ExerciseArt: S = {
  name: 'Exercise art',
  render: () => (
    <Grid items={[
      { name: 'Squat', file: 'exercises/squat.webp', where: 'Exercise page, Squat', source: require('../../../assets/exercises/squat.webp') },
      { name: 'Leg press', file: 'exercises/leg-press.webp', where: 'Exercise page', source: require('../../../assets/exercises/leg-press.webp') },
      { name: 'Walking lunges', file: 'exercises/walking-lunges.webp', where: 'Exercise page', source: require('../../../assets/exercises/walking-lunges.webp') },
      { name: 'Leg curl', file: 'exercises/leg-curl.webp', where: 'Exercise page', source: require('../../../assets/exercises/leg-curl.webp') },
      { name: "Farmer's carry", file: 'exercises/farmers-carry.webp', where: 'Exercise page', source: require('../../../assets/exercises/farmers-carry.webp') },
      { name: 'Plank', file: 'exercises/plank.webp', where: 'Exercise page, Plank', source: require('../../../assets/exercises/plank.webp') },
    ]} />
  ),
};

export const FormVideoStills: S = {
  name: 'Form video stills',
  render: () => (
    <Grid items={[
      { name: 'Crunch', file: 'exercises/thumbs/crunch.jpg', where: 'Still of crunch.mp4', source: require('../../../assets/exercises/thumbs/crunch.jpg') },
      { name: 'Leg raise crunch', file: 'exercises/thumbs/leg-raise-crunch.jpg', where: 'Still of leg-raise-crunch.mp4', source: require('../../../assets/exercises/thumbs/leg-raise-crunch.jpg') },
      { name: 'Back extension', file: 'exercises/thumbs/back-extension.jpg', where: 'Still of back-extension.mp4', source: require('../../../assets/exercises/thumbs/back-extension.jpg') },
      { name: 'Ball crunch', file: 'exercises/thumbs/ball-crunch.jpg', where: 'Still of ball-crunch.mp4', source: require('../../../assets/exercises/thumbs/ball-crunch.jpg') },
      { name: 'Triceps dip', file: 'exercises/thumbs/triceps-dip.jpg', where: 'Still of triceps-dip.mp4', source: require('../../../assets/exercises/thumbs/triceps-dip.jpg') },
      { name: 'Front squat', file: 'exercises/thumbs/front-squat.jpg', where: 'Still of front-squat.mp4', source: require('../../../assets/exercises/thumbs/front-squat.jpg') },
      { name: 'Bench press', file: 'exercises/thumbs/bench-press.jpg', where: 'Still of bench-press.mp4', source: require('../../../assets/exercises/thumbs/bench-press.jpg') },
    ]} />
  ),
};

export const BrandAndDevice: S = {
  name: 'Brand, progress and device',
  render: () => (
    <Grid items={[
      { name: 'Gym logo', file: 'brand/wulf-logo.webp', where: 'GymLogoMark; replace with the gym\'s own', source: require('../../../assets/brand/wulf-logo.webp') },
      { name: 'Trainer', file: 'brand/trainer.jpg', where: 'PersonAvatar, coach', source: require('../../../assets/brand/trainer.jpg') },
      { name: 'Profile', file: 'brand/profile.png', where: 'PersonAvatar, member', source: require('../../../assets/brand/profile.png') },
      { name: 'Progress before', file: 'progress/before.jpg', where: 'Progress photos', source: require('../../../assets/progress/before.jpg') },
      { name: 'Progress after', file: 'progress/after.jpg', where: 'Progress photos', source: require('../../../assets/progress/after.jpg') },
      { name: 'Phone frame', file: 'device/iphone-frame.png', where: 'Web preview only', source: require('../../../assets/device/iphone-frame.png') },
    ]} />
  ),
};
