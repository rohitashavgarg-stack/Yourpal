import React from 'react';
import { Text } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii } from '@/design-system/tokens';
import { Pressy } from '@/design-system/primitives/Pressy';
import { GlassBackdrop } from '@/design-system/primitives/Glass';
import { clock, type Slot } from '@/features/facilities/slots';

/** One time slot as a tappable chip: "7 am". `selected` fills it with the accent; `off` is a slot that is full. */
export function SlotChip({ slot, selected, off, onPress, sub, glass }: { slot: Slot; selected?: boolean; off?: boolean; onPress?: () => void; sub?: string; /** frosted, for sitting on a photo */ glass?: boolean }) {
  const { c } = useTheme();
  return (
    <Pressy onPress={onPress} disabled={off} accessibilityRole="button" accessibilityState={{ selected: !!selected, disabled: !!off }}
      accessibilityLabel={`${sub ? `${sub}, ` : ''}${clock(slot.start)} to ${clock(slot.end)}${off ? ', full' : ''}`}
      style={{ minHeight: 44, minWidth: 76, paddingHorizontal: 8, borderRadius: radii.sm, borderWidth: glass && !selected ? 0 : 1, alignItems: 'center', justifyContent: 'center', overflow: glass ? 'hidden' : undefined, borderColor: selected ? c.accentText : glass ? `${c.ink}33` : c.chipLine, backgroundColor: glass ? 'transparent' : selected ? c.accentSoft : c.surface2, opacity: off ? 0.4 : 1 }}>
      {glass ? <GlassBackdrop radius={radii.sm} frost={70} tint={selected ? `${c.accentSoft}CC` : `${c.ink}1F`} /> : null}
      <Text numberOfLines={1} style={{ zIndex: 2, fontFamily: font.medium, fontSize: fontSizes.sm, color: selected ? c.accentText : c.ink }}>{clock(slot.start)}</Text>
      {sub ? <Text style={{ fontFamily: font.regular, fontSize: fontSizes.xs, color: c.muted }}>{sub}</Text> : null}
    </Pressy>
  );
}
