import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii } from '@/design-system/tokens';
import { Button } from '@/design-system/primitives/Button';
import { SheetFooter } from '@/design-system/primitives/Sheet';
import { CalendarDays, CircleCheck, Clock } from '@/lib/icons';
import { type Facility, type FacilityCaps, minutesLabel } from '@/features/facilities/data';
import { FacilityTile } from '@/features/facilities/FacilityTile';
import { addBooking, cancelBooking, dayLabel } from '@/features/facilities/bookings';
import { clock, unitName } from '@/features/facilities/slots';

/** The last look before a booking: what, when, that it costs nothing, what is left of the limits afterwards, and the cancel rule. Nothing is booked until Confirm. */
export function ReviewSheet({ f, caps, planName, dayOffset, start, end, unit, dayLeft, weekLeft, replaceId }: { f: Facility; caps: FacilityCaps; planName: string; dayOffset: number; start: number; end: number; unit: number; dayLeft: number; weekLeft: number; replaceId?: string }) {
  const { c } = useTheme();
  const { closeSheet, toast } = useOverlay();
  const free = caps.freeCancelMinutes === 0 ? 'Free to cancel any time.' : `Free to cancel until ${minutesLabel(caps.freeCancelMinutes)} before.`;
  const confirm = () => {
    if (replaceId) cancelBooking(replaceId);
    addBooking({ facility: f.id, unit, dayOffset, start, end });
    closeSheet();
    toast(`${replaceId ? 'Moved to' : 'Booked'} ${f.name}, ${dayLabel(dayOffset)} ${clock(start)}`);
    router.replace('/gym/facilities');
  };
  const line = (icon: React.ReactNode, title: string, sub: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 36, height: 36, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2 }}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.sm }}>{title}</Txt>
        <Txt v="caption" muted>{sub}</Txt>
      </View>
    </View>
  );
  const left = (k: string, v: string) => (
    <View style={{ flex: 1, gap: 2, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radii.md, borderWidth: 1, borderColor: c.chipLine }}>
      <Txt v="caption" muted>{k}</Txt>
      <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.lg }}>{v}</Txt>
    </View>
  );
  return (
    <>
      <Txt v="title" accessibilityRole="header">Review booking</Txt>
      <View style={{ gap: 16, padding: 14, borderRadius: radii.lg, borderWidth: 1, borderColor: c.chipLine }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <FacilityTile f={f} unit={unit} size={56} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: fontSizes.md }}>{`${f.name} · ${unitName(f, unit)}`}</Txt>
            <Txt v="caption" muted>{caps.bookingType === 'Private' ? `Private: the ${f.unit} is yours` : 'Shared: you join other members'}</Txt>
          </View>
        </View>
        <View style={{ height: 1, backgroundColor: c.chipLine }} />
        {line(<CalendarDays size={18} color={c.ink} />, dayLabel(dayOffset), 'Date')}
        {line(<Clock size={18} color={c.ink} />, `${clock(start)} – ${clock(end)}`, minutesLabel(end - start))}
        {line(<CircleCheck size={18} color={c.accentText} />, `Included in ${planName}`, 'Nothing to pay. Already covered.')}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {left('Left today after this', String(dayLeft))}
        {left('Left this week after this', `${weekLeft} of ${caps.weeklyCap}`)}
      </View>
      <Txt v="caption" muted>{`${free} Cancelling later still counts toward your limits.`}</Txt>
      <SheetFooter><Button kind="glassPrimary" label="Confirm booking" onPress={confirm} /></SheetFooter>
    </>
  );
}
