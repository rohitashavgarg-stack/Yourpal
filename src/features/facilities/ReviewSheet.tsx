import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { fontSizes, radii } from '@/design-system/tokens';
import { Button } from '@/design-system/primitives/Button';
import { SheetFooter } from '@/design-system/primitives/Sheet';
import { type Facility, type FacilityCaps, minutesLabel } from '@/features/facilities/data';
import { addBooking, cancelBooking, dayLabel } from '@/features/facilities/bookings';
import { clock, unitName } from '@/features/facilities/slots';

/** The last look before a booking: what, when, that it costs nothing, what is left of the limits afterwards, and the cancel rule. Nothing is booked until Confirm. */
export function ReviewSheet({ f, caps, planName, dayOffset, start, end, unit, dayLeft, weekLeft, replaceId }: { f: Facility; caps: FacilityCaps; planName: string; dayOffset: number; start: number; end: number; unit: number; dayLeft: number; weekLeft: number; replaceId?: string }) {
  const { c } = useTheme();
  const { closeSheet, toast } = useOverlay();
  const row = (k: string, v: string) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Txt muted>{k}</Txt><Txt style={{ flexShrink: 1, textAlign: 'right' }}>{v}</Txt>
    </View>
  );
  const free = caps.freeCancelMinutes === 0 ? 'Free to cancel any time.' : `Free to cancel until ${minutesLabel(caps.freeCancelMinutes)} before.`;
  const confirm = () => {
    if (replaceId) cancelBooking(replaceId);
    addBooking({ facility: f.id, unit, dayOffset, start, end });
    closeSheet();
    toast(`${replaceId ? 'Moved to' : 'Booked'} ${f.name}, ${dayLabel(dayOffset)} ${clock(start)}`);
    router.replace('/gym/facilities');
  };
  return (
    <>
      <Txt v="title" accessibilityRole="header">Review booking</Txt>
      <View style={{ gap: 6, padding: 14, borderRadius: radii.lg, backgroundColor: c.surface2 }}>
        <Txt style={{ fontSize: fontSizes.lg }}>{`${f.name} · ${unitName(f, unit)}`}</Txt>
        <Txt muted>{`${dayLabel(dayOffset)} · ${clock(start)} – ${clock(end)}`}</Txt>
        <Txt v="caption" muted>{caps.bookingType === 'Private' ? `Private: the ${f.unit} is yours for the slot` : 'Shared: you join other members'}</Txt>
      </View>
      <View style={{ gap: 10, padding: 14, borderRadius: radii.lg, backgroundColor: c.accentSoft }}>
        <Txt style={{ color: c.accentText }}>{`Included in ${planName}`}</Txt>
        <Txt v="caption" muted>Nothing to pay. Already covered.</Txt>
      </View>
      <View style={{ gap: 8 }}>
        {row('Left today after this', String(dayLeft))}
        {row('Left this week after this', `${weekLeft} of ${caps.weeklyCap}`)}
      </View>
      <Txt v="caption" muted>{`${free} Cancelling later still counts toward your limits.`}</Txt>
      <SheetFooter><Button kind="glassPrimary" label="Confirm booking" onPress={confirm} /></SheetFooter>
    </>
  );
}
