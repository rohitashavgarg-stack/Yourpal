import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii, onDark } from '@/design-system/tokens';
import { LinearGradient } from 'expo-linear-gradient';
import { Pill } from '@/design-system/primitives/Pill';
import { Button } from '@/design-system/primitives/Button';
import { Pressy } from '@/design-system/primitives/Pressy';
import { Clock, X } from '@/lib/icons';
import { RoundBtn } from '@/components/bits';
import { FacilityTile } from '@/features/facilities/FacilityTile';
import { accessFor, facilityById, minutesLabel } from '@/features/facilities/data';
import { cancelBooking, cancelCutoff, dayLabel, useBookings, usePastBookings, type Booking, type PastBooking } from '@/features/facilities/bookings';
import { clock, unitName } from '@/features/facilities/slots';
import { useClubMemberships } from '@/features/gym/memberships';
import { useAccessMode } from '@/features/facilities/access';

function Row({ b }: { b: Booking }) {
  const { c } = useTheme();
  const { closeSheet, toast, openDialog } = useOverlay();
  const plans = useClubMemberships();
  const gymBooks = useAccessMode() === 'view'; // the gym made this booking: the member cannot change or cancel it
  const f = facilityById(b.facility)!;
  const caps = accessFor(b.facility, plans).caps;
  const cut = cancelCutoff(b.dayOffset, b.start, caps?.freeCancelMinutes ?? 0);
  const unlimited = caps?.sessions == null;
  const text = cut.any ? 'Free to cancel any time' : cut.late ? 'Past the free-cancel time. Cancelling uses the session' : `Free to cancel until ${cut.label}`;
  // Cancelling always asks first, in a pop-up that says what happens to the session.
  const cancel = () => openDialog({
    title: 'Cancel this booking?',
    body: `${f.name} · ${unitName(f, b.unit)}, ${dayLabel(b.dayOffset)} ${clock(b.start)}. ${unlimited ? 'The slot goes back to other members.' : cut.late ? 'It is past the free-cancel time, so this uses your session and it will not come back.' : 'Your session comes back to you.'}`,
    confirmLabel: 'Yes, cancel booking', cancelLabel: 'Keep booking', destructive: true,
    onConfirm: () => { cancelBooking(b.id, { late: cut.late }); toast(unlimited ? 'Booking cancelled' : cut.late ? 'Booking cancelled. The session was used' : 'Booking cancelled. Your session is back'); },
  });
  return (
    <View style={{ borderRadius: radii.lg, borderWidth: 1, borderColor: `${c.ink}40`, backgroundColor: c.cardLift, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
        <FacilityTile f={f} unit={b.unit} size={56} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: fontSizes.md }}>{`${f.name} · ${unitName(f, b.unit)}`}</Txt>
          <Txt v="caption" style={{ color: c.accentText, fontFamily: font.medium }}>{`${dayLabel(b.dayOffset)} · ${clock(b.start)} – ${clock(b.end)}`}</Txt>
          {caps ? <Txt v="caption" muted>{`${caps.bookingType} · ${minutesLabel(caps.slotMinutes)}`}</Txt> : null}
        </View>
      </View>
      <LinearGradient colors={[c.heroFrom, `${c.heroFrom}00`]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 14 }}>
        <Clock size={15} color={onDark.text} />
        <Txt v="caption" style={{ flex: 1, color: onDark.text, fontFamily: font.medium }}>{gymBooks ? 'Booked by staff. Ask the staff to change it' : text}</Txt>
      </LinearGradient>
      {gymBooks ? null : (
        <View style={{ flexDirection: 'row', gap: 10, padding: 14 }}>
          <View style={{ flex: 1 }}>
            <Button kind="glassClear" size="medium" label="Change time" onPress={() => { closeSheet(); router.push({ pathname: '/gym/facility-slots', params: { id: b.facility, unit: String(b.unit), replace: b.id } }); }} />
          </View>
          <View style={{ flex: 1.2 }}>
            <Button kind="warn" size="medium" label="Cancel booking" onPress={cancel} />
          </View>
        </View>
      )}
    </View>
  );
}

function PastRow({ b }: { b: PastBooking }) {
  const { c, s } = useTheme();
  const f = facilityById(b.facility)!;
  const label = b.status === 'attended' ? 'Attended' : b.status === 'cancelled' ? 'Cancelled' : 'No-show';
  const color = b.status === 'attended' ? c.muted : b.status === 'missed' ? s.warning.fg : c.muted;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radii.lg, borderWidth: 1, borderColor: `${c.ink}40`, backgroundColor: c.cardLift }}>
      <FacilityTile f={f} unit={b.unit} size={48} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: fontSizes.md }}>{`${f.name} · ${unitName(f, b.unit)}`}</Txt>
        <Txt v="caption" muted>{`${dayLabel(b.dayOffset)} · ${clock(b.start)} – ${clock(b.end)}`}</Txt>
      </View>
      <Txt v="caption" style={{ color, fontFamily: font.medium }}>{label}</Txt>
    </View>
  );
}

/** Upcoming bookings with their cancel rule, Change time and Cancel; and the past ones: attended, cancelled, no-show. */
export function BookingsSheet({ initial, onClose }: { initial?: 'up' | 'past'; onClose?: () => void } = {}) {
  const bookings = useBookings();
  const past = usePastBookings();
  const [tab, setTab] = useState<'up' | 'past'>(initial ?? (bookings.length === 0 && past.length > 0 ? 'past' : 'up'));
  const { closeSheet } = useOverlay();
  const { c } = useTheme();
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: onClose ? 'center' : 'flex-start', gap: 12 }}>
        {onClose ? null : <Txt v="title" accessibilityRole="header" style={{ flex: 1 }}>Your bookings</Txt>}
        {onClose
          ? <Pressy accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={{ width: 44, height: 44, borderRadius: radii.pill, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}><X size={20} color={c.bg} /></Pressy>
          : <RoundBtn label="Close" onPress={() => closeSheet()} size={44} glass><X size={20} color={c.ink} /></RoundBtn>}
      </View>
      {onClose ? null : (
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: onClose ? 'center' : 'flex-start' }}>
          <Pill label={`Upcoming (${bookings.length})`} offBorder={`${c.ink}59`} on={tab === 'up'} onPress={() => setTab('up')} />
          <Pill label={`Past (${past.length})`} offBorder={`${c.ink}59`} on={tab === 'past'} onPress={() => setTab('past')} />
        </View>
      )}
      {tab === 'up' || onClose
        ? (bookings.length === 0 ? <Txt muted>You have no upcoming bookings.</Txt> : bookings.map((b) => <Row key={b.id} b={b} />))
        : (past.length === 0 ? <Txt muted>No past bookings yet.</Txt> : past.map((b) => <PastRow key={b.id} b={b} />))}
    </>
  );
}
