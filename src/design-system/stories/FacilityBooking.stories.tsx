import React from 'react';
import { View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { Txt } from '@/components/ui';
import { SlotChip } from '@/features/facilities/SlotChip';
import { FacilityTile } from '@/features/facilities/FacilityTile';
import { DiscoverCard } from '@/features/facilities/DiscoverCard';
import { FACILITIES } from '@/features/facilities/data';

/** Facility booking: the pieces a member sees when booking a pool, table or court. A slot is one tappable time (SlotChip), a facility has a tile (FacilityTile) and, when the plan does not include it, a discovery card (DiscoverCard). The booking screens (slot picking, rules, review, confirmation, bookings panel, request sheet) are built from these and from ListCard, Button, Option and Callout. */
const meta = { title: 'Patterns/Facility booking' } satisfies Meta;
export default meta;
type S = StoryObj<typeof meta>;

const slot = (start: number) => ({ start, end: start + 60, unit: 1, left: 6, capacity: 20 });

/** Four states of a slot chip: open, selected, full (dimmed, not pressable) and with a day label. */
export const SlotChips: S = {
  render: () => (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <SlotChip slot={slot(7 * 60)} />
        <SlotChip slot={slot(8 * 60)} selected />
        <SlotChip slot={slot(9 * 60)} off />
        <SlotChip slot={slot(18 * 60)} sub="Tomorrow" />
      </View>
      <Txt muted>Open, selected, full, with a day label.</Txt>
    </View>
  ),
};

/** The facility tile: a photo, or an icon when the facility has no photo. */
export const Tiles: S = {
  render: () => (
    <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
      {FACILITIES.slice(0, 4).map((f) => <FacilityTile key={f.id} f={f} />)}
    </View>
  ),
};

/** The discovery card for a facility the member's plan does not include. `full` is the wide card. */
export const Discover: S = {
  render: () => (
    <View style={{ gap: 12 }}>
      <DiscoverCard f={FACILITIES[0]} />
      <DiscoverCard f={FACILITIES[2]} full />
    </View>
  ),
};
