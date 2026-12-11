import React from 'react';
import { Image, View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { Txt } from '@/components/ui';
import { font, fontSizes, radii } from '@/design-system/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { FACILITIES, type FacilityId } from '@/features/facilities/data';
import { illustrationFor, illustrationScale } from '@/features/facilities/photos';

/** The 3D illustration of each facility, drawn in the corner of its card on My Facilities. One picture per facility, named `illo-<facility name>.webp` in `assets/facilities/`. */
const meta = { title: 'Patterns/Facility illustrations' } satisfies Meta;
export default meta;
type S = StoryObj<typeof meta>;

/** The file of each facility's illustration, in `assets/facilities/`. */
const FILE: Record<FacilityId, string> = {
  pool: 'illo-swimming-pool.webp', tabletennis: 'illo-table-tennis.webp', badminton: 'illo-badminton-court.webp', tennis: 'illo-tennis-court.webp', squash: 'illo-squash-court.webp',
  pickleball: 'illo-pickleball-court.webp', basketball: 'illo-basketball-court.webp', football: 'illo-football-turf.webp', cricket: 'illo-cricket-nets.webp', snooker: 'illo-snooker-pool.webp',
  steam: 'illo-steam-room.webp', sauna: 'illo-sauna.webp', jacuzzi: 'illo-jacuzzi.webp', spa: 'illo-spa.webp', yoga: 'illo-yoga-studio.webp',
  kidspool: 'illo-kids-pool.webp', kidsplay: 'illo-kids-play-area.webp', cafe: 'illo-cafe.webp', restaurant: 'illo-restaurant.webp',
  library: 'illo-library.webp', juicebar: 'illo-juice-bar.webp',
};

function Tile({ name, file, source, scale = 1 }: { name: string; file: string; source: React.ComponentProps<typeof Image>['source']; scale?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ width: 200, gap: 8, padding: 12, borderRadius: radii.card, backgroundColor: c.surface }}>
      <View style={{ height: 104, alignItems: 'center', justifyContent: 'center' }}>
        <Image source={source} resizeMode="contain" accessibilityLabel={`${name} illustration`} style={{ width: 156 * scale, height: 104 * scale }} />
      </View>
      <Txt style={{ fontFamily: font.semibold }}>{name}</Txt>
      <Txt v="caption" muted style={{ fontSize: fontSizes.xs }}>{file}</Txt>
    </View>
  );
}

export const AllFacilities: S = {
  render: () => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {FACILITIES.map((f) => <Tile key={f.id} name={f.name} file={FILE[f.id]} source={illustrationFor(f.id)} scale={illustrationScale(f.id)} />)}
    </View>
  ),
};

export const SpareCricketKit: S = {
  name: 'Spare: cricket kit',
  render: () => <Tile name="Cricket kit (not used on a card yet)" file="illo-cricket-kit.webp" source={require('../../../assets/facilities/illo-cricket-kit.webp')} />,
};
