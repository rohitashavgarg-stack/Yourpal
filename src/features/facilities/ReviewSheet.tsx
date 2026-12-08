import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii } from '@/design-system/tokens';
import { Button } from '@/design-system/primitives/Button';
import { SheetFooter } from '@/design-system/primitives/Sheet';
import { CalendarDays, CircleCheck, Clock, Ticket } from '@/lib/icons';
import { type Facility, type FacilityCaps, minutesLabel } from '@/features/facilities/data';
import { FacilityTile } from '@/features/facilities/FacilityTile';
import { addBooking, cancelBooking, cancelCutoff, dayLabel } from '@/features/facilities/bookings';
import { clock, unitName } from '@/features/facilities/slots';

/** The last look before a booking: what, when, that it costs nothing, what is left of the limits afterwards, and the cancel rule. Nothing is booked until Confirm. */
export function ReviewSheet({ f, caps, planName, dayOffset, start, end, unit, dayLeft, weekLeft, sessionsTotal, sessionsAfter, replaceId }: { f: Facility; caps: FacilityCaps; planName: string; dayOffset: number; start: number; end: number; unit: number; dayLeft: number; weekLeft: number; /** the plan's sessions for this facility (none: unlimited) and how many are left after this booking */ sessionsTotal?: number; sessionsAfter?: number; replaceId?: string }) {
  const { c, s } = useTheme();
  const { closeSheet } = useOverlay();
  const cut = cancelCutoff(dayOffset, start, caps.freeCancelMinutes);
  const sessionTitle = replaceId ? 'No extra session' : sessionsTotal == null ? 'Unlimited sessions' : '1 session will be used';
  const sessionSub = replaceId ? 'You are moving this booking' : sessionsTotal == null ? 'Your plan has no session limit' : `${sessionsAfter ?? 0} of ${sessionsTotal} left after this`;
  const confirm = () => {
    if (replaceId) cancelBooking(replaceId, { moving: true });
    const id = addBooking({ facility: f.id, unit, dayOffset, start, end });
    closeSheet();
    router.replace({ pathname: '/gym/booking-confirmed', params: { id, ...(replaceId ? { moved: '1' } : null) } });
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
  const left = (k: string, hl: string, v: string) => (
    <View style={{ flex: 1, gap: 2, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radii.md, borderWidth: 1, borderColor: c.chipLine }}>
      <Txt v="caption" muted accessibilityLabel={`${k} ${hl}`}>{k} <Txt v="caption" style={{ fontFamily: font.semibold, color: c.ink }}>{hl}</Txt></Txt>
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
        {line(<Ticket size={18} color={c.ink} />, sessionTitle, sessionSub)}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {left('Bookings left', 'today', String(dayLeft))}
        {left('Bookings left', 'this week', `${weekLeft} of ${caps.weeklyCap}`)}
      </View>
      <View style={{ gap: 4, padding: 12, borderRadius: radii.md, backgroundColor: s.warning.bg }}>
        <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.sm, color: s.warning.fg }}>{cut.any ? 'Free to cancel any time' : cut.late ? 'This slot is inside the free-cancel window' : `Free to cancel until ${cut.label}`}</Txt>
        <Txt v="caption" style={{ color: s.warning.fg }}>{cut.any ? 'Not turning up still uses the session.' : cut.late ? 'Cancelling it, or not turning up, uses the session.' : `Cancelling after that, or not turning up, uses the session.`}</Txt>
      </View>
      <SheetFooter><Button kind="glassPrimary" label="Confirm booking" onPress={confirm} /></SheetFooter>
    </>
  );
}
