import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii } from '@/design-system/tokens';
import { Button } from '@/design-system/primitives/Button';
import { Clock } from '@/lib/icons';
import { FacilityTile } from '@/features/facilities/FacilityTile';
import { accessFor, facilityById, minutesLabel } from '@/features/facilities/data';
import { cancelBooking, dayLabel, useBookings, type Booking } from '@/features/facilities/bookings';
import { clock, minutesNow, unitName } from '@/features/facilities/slots';
import { useClubMemberships } from '@/features/gym/memberships';

/** "Free to cancel until 3 pm", or the late note once that time has passed. */
function cancelRule(b: Booking, freeMinutes: number) {
  if (freeMinutes === 0) return { late: false, text: 'Free to cancel any time' };
  const cutoff = b.start - freeMinutes;
  const late = b.dayOffset === 0 && minutesNow() > cutoff;
  if (late) return { late, text: 'Too late for free cancel. It still counts toward your limits' };
  return { late, text: b.dayOffset === 0 ? `Free to cancel until ${clock(cutoff)}` : `Free to cancel until ${minutesLabel(freeMinutes)} before` };
}

function Row({ b }: { b: Booking }) {
  const { c } = useTheme();
  const { closeSheet, toast } = useOverlay();
  const plans = useClubMemberships();
  const f = facilityById(b.facility)!;
  const caps = accessFor(b.facility, plans).caps;
  const rule = cancelRule(b, caps?.freeCancelMinutes ?? 0);
  return (
    <View style={{ gap: 14, padding: 14, borderRadius: radii.lg, borderWidth: 1, borderColor: c.chipLine }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <FacilityTile f={f} unit={b.unit} size={56} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: fontSizes.md }}>{`${f.name} · ${unitName(f, b.unit)}`}</Txt>
          <Txt v="caption" style={{ color: c.accentText, fontFamily: font.medium }}>{`${dayLabel(b.dayOffset)} · ${clock(b.start)} – ${clock(b.end)}`}</Txt>
          {caps ? <Txt v="caption" muted>{`${caps.bookingType} · ${minutesLabel(caps.slotMinutes)}`}</Txt> : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radii.sm, backgroundColor: c.surface2 }}>
        <Clock size={14} color={c.muted} />
        <Txt v="caption" muted style={{ flex: 1 }}>{rule.text}</Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Button kind="surface" size="medium" label="Change time" onPress={() => { closeSheet(); router.push({ pathname: '/gym/facility-slots', params: { id: b.facility, unit: String(b.unit), replace: b.id } }); }} />
        </View>
        <View style={{ flex: 1 }}>
          <Button kind="warn" size="medium" label="Cancel booking" onPress={() => { cancelBooking(b.id); toast('Booking cancelled'); }} />
        </View>
      </View>
    </View>
  );
}

/** Every upcoming booking with its cancel rule, Change time and Cancel. */
export function BookingsSheet() {
  const bookings = useBookings();
  const { closeSheet } = useOverlay();
  return (
    <>
      <View style={{ gap: 2 }}>
        <Txt v="title" accessibilityRole="header">Your bookings</Txt>
        {bookings.length > 0 ? <Txt v="caption" muted>{`${bookings.length} upcoming`}</Txt> : null}
      </View>
      {bookings.length === 0 ? <Txt muted>You have no upcoming bookings.</Txt> : bookings.map((b) => <Row key={b.id} b={b} />)}
      <Button kind="surface" label="Close" onPress={() => closeSheet()} />
    </>
  );
}
