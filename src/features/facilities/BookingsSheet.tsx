import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii } from '@/design-system/tokens';
import { Pill } from '@/design-system/primitives/Pill';
import { Button } from '@/design-system/primitives/Button';
import { Clock } from '@/lib/icons';
import { FacilityTile } from '@/features/facilities/FacilityTile';
import { accessFor, facilityById, minutesLabel } from '@/features/facilities/data';
import { cancelBooking, cancelCutoff, dayLabel, useBookings, usePastBookings, type Booking, type PastBooking } from '@/features/facilities/bookings';
import { clock, unitName } from '@/features/facilities/slots';
import { useClubMemberships } from '@/features/gym/memberships';

function Row({ b }: { b: Booking }) {
  const { c, s } = useTheme();
  const { closeSheet, toast } = useOverlay();
  const plans = useClubMemberships();
  const f = facilityById(b.facility)!;
  const caps = accessFor(b.facility, plans).caps;
  const cut = cancelCutoff(b.dayOffset, b.start, caps?.freeCancelMinutes ?? 0);
  const unlimited = caps?.sessions == null;
  const [sure, setSure] = useState(false); // a late cancel asks once more: it uses the session
  const text = cut.any ? 'Free to cancel any time' : cut.late ? 'Past the free-cancel time. Cancelling uses the session' : `Free to cancel until ${cut.label}`;
  const cancel = () => {
    if (cut.late && !sure) { setSure(true); return; }
    cancelBooking(b.id, { late: cut.late });
    toast(unlimited ? 'Booking cancelled' : cut.late ? 'Booking cancelled. The session was used' : 'Booking cancelled. Your session is back');
  };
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radii.sm, backgroundColor: sure ? s.warning.bg : c.surface2 }}>
        <Clock size={14} color={sure ? s.warning.fg : c.muted} />
        <Txt v="caption" muted={!sure} style={{ flex: 1, color: sure ? s.warning.fg : undefined }}>{sure ? 'Cancelling now uses your session. It will not come back.' : text}</Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          {sure
            ? <Button kind="surface" size="medium" label="Keep booking" onPress={() => setSure(false)} />
            : <Button kind="surface" size="medium" label="Change time" onPress={() => { closeSheet(); router.push({ pathname: '/gym/facility-slots', params: { id: b.facility, unit: String(b.unit), replace: b.id } }); }} />}
        </View>
        <View style={{ flex: 1 }}>
          <Button kind="warn" size="medium" label={sure ? 'Cancel anyway' : 'Cancel booking'} onPress={cancel} />
        </View>
      </View>
    </View>
  );
}

function PastRow({ b }: { b: PastBooking }) {
  const { c, s } = useTheme();
  const f = facilityById(b.facility)!;
  const label = b.status === 'attended' ? 'Visited' : b.status === 'cancelled' ? 'Cancelled' : 'Missed';
  const color = b.status === 'attended' ? c.muted : b.status === 'missed' ? s.warning.fg : c.muted;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radii.lg, borderWidth: 1, borderColor: c.chipLine }}>
      <FacilityTile f={f} unit={b.unit} size={48} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: fontSizes.md }}>{`${f.name} · ${unitName(f, b.unit)}`}</Txt>
        <Txt v="caption" muted>{`${dayLabel(b.dayOffset)} · ${clock(b.start)} – ${clock(b.end)}`}</Txt>
      </View>
      <Txt v="caption" style={{ color, fontFamily: font.medium }}>{label}</Txt>
    </View>
  );
}

/** Upcoming bookings with their cancel rule, Change time and Cancel; and the past ones: visited, cancelled, missed. */
export function BookingsSheet({ initial }: { initial?: 'up' | 'past' } = {}) {
  const bookings = useBookings();
  const past = usePastBookings();
  const [tab, setTab] = useState<'up' | 'past'>(initial ?? (bookings.length === 0 && past.length > 0 ? 'past' : 'up'));
  const { closeSheet } = useOverlay();
  return (
    <>
      <Txt v="title" accessibilityRole="header">Your bookings</Txt>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pill label={`Upcoming (${bookings.length})`} on={tab === 'up'} onPress={() => setTab('up')} />
        <Pill label={`Past (${past.length})`} on={tab === 'past'} onPress={() => setTab('past')} />
      </View>
      {tab === 'up'
        ? (bookings.length === 0 ? <Txt muted>You have no upcoming bookings.</Txt> : bookings.map((b) => <Row key={b.id} b={b} />))
        : (past.length === 0 ? <Txt muted>No past bookings yet.</Txt> : past.map((b) => <PastRow key={b.id} b={b} />))}
      <Button kind="surface" label="Close" onPress={() => closeSheet()} />
    </>
  );
}
