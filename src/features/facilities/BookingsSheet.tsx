import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { fontSizes, radii } from '@/design-system/tokens';
import { Button } from '@/design-system/primitives/Button';
import { Chip } from '@/design-system/primitives/Chip';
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
    <View style={{ gap: 12, padding: 14, borderRadius: radii.lg, backgroundColor: c.surface2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt style={{ fontSize: fontSizes.lg }}>{`${f.name} · ${unitName(f, b.unit)}`}</Txt>
          <Txt muted>{`${dayLabel(b.dayOffset)} · ${clock(b.start)} – ${clock(b.end)}`}</Txt>
        </View>
        {caps ? <Chip label={caps.bookingType} /> : null}
      </View>
      <Txt v="caption" muted>{rule.text}</Txt>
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
      <Txt v="title" accessibilityRole="header">Your bookings</Txt>
      {bookings.length === 0 ? <Txt muted>You have no upcoming bookings.</Txt> : bookings.map((b) => <Row key={b.id} b={b} />)}
      <Button kind="surface" label="Close" onPress={closeSheet} />
    </>
  );
}
