import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii } from '@/design-system/tokens';
import { Pill } from '@/design-system/primitives/Pill';
import { Pressy } from '@/design-system/primitives/Pressy';
import { SubPage } from '@/design-system/primitives/SubPage';
import { CalendarClock, CalendarX, ChevronRight, CircleCheck } from '@/lib/icons';
import { Hint } from '@/features/progress/parts';
import { FACILITIES, facilityById, minutesLabel, type FacilityId } from '@/features/facilities/data';
import { FacilityTile } from '@/features/facilities/FacilityTile';
import { BookingsSheet } from '@/features/facilities/BookingsSheet';
import { dayLabel, useBookings, usePastBookings, type Booking, type PastBooking } from '@/features/facilities/bookings';
import { CLUB } from '@/features/facilities/location';
import { clock, unitName } from '@/features/facilities/slots';

type Item = Booking & { status: 'upcoming' | PastBooking['status'] };

// One booking: the photo, when and where on top; what became of it and what to do next underneath.
function BookingCard({ b }: { b: Item }) {
  const { c, s } = useTheme();
  const { openFloating, closeFloating } = useOverlay();
  const f = facilityById(b.facility)!;
  const cancelled = b.status === 'cancelled';
  const when = `${dayLabel(b.dayOffset)} · ${clock(b.start)}`;
  const status = b.status === 'upcoming'
    ? { icon: <CalendarClock size={16} color={c.accentText} />, text: 'Upcoming', color: c.accentText }
    : b.status === 'attended'
      ? { icon: <CircleCheck size={16} color={s.success.fg} />, text: 'Attended · 1 session used', color: c.muted }
      : b.status === 'missed'
        ? { icon: <CalendarX size={16} color={s.warning.fg} />, text: 'No-show · session used', color: s.warning.fg }
        : { icon: <CalendarX size={16} color={c.muted} />, text: 'Cancelled', color: c.muted };
  const act = b.status === 'upcoming' ? 'Manage' : 'Book again';
  const go = () => b.status === 'upcoming'
    ? openFloating(<BookingsSheet initial="up" onClose={closeFloating} />)
    : router.push({ pathname: '/gym/facility-slots', params: { id: b.facility, unit: String(b.unit) } });
  return (
    <View style={{ borderRadius: radii.lg, borderWidth: 1, borderColor: c.chipLine, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, backgroundColor: c.surface2 }}>
        <FacilityTile f={f} unit={b.unit} size={64} />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt v="caption" muted numberOfLines={1} style={cancelled ? { textDecorationLine: 'line-through' } : undefined}>{`${when} · ${minutesLabel(b.end - b.start)}`}</Txt>
          <Txt numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: fontSizes.lg }}>{`${f.name} · ${unitName(f, b.unit)}`}</Txt>
          <Txt v="caption" muted numberOfLines={1}>{CLUB.name}</Txt>
        </View>
      </View>
      <Pressy accessibilityRole="button" accessibilityLabel={`${act}: ${f.name}, ${unitName(f, b.unit)}, ${when}`} onPress={go}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, minHeight: 48 }}>
        {status.icon}
        <Txt v="caption" style={{ flex: 1, color: status.color }}>{status.text}</Txt>
        <Txt v="caption" style={{ fontFamily: font.medium, color: c.ink }}>{act}</Txt>
        <ChevronRight size={16} color={c.muted} />
      </Pressy>
    </View>
  );
}

// Every booking in one place: what is coming up, then everything that is over (attended, cancelled, no-show). Filter by facility.
export default function BookingHistory() {
  const upcoming = useBookings();
  const past = usePastBookings();
  const [fac, setFac] = useState<FacilityId | 'all'>('all');
  const keep = <T extends Booking>(l: T[]) => l.filter((x) => fac === 'all' || x.facility === fac);
  const up: Item[] = keep(upcoming).map((x) => ({ ...x, status: 'upcoming' as const }));
  const gone: Item[] = keep(past);
  const used = FACILITIES.filter((f) => f.id !== 'cafe');
  return (
    <SubPage title="Booking history" fallback="/profile">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
        <Pill label="All" on={fac === 'all'} onPress={() => setFac('all')} />
        {used.map((f) => <Pill key={f.id} label={f.name} on={fac === f.id} onPress={() => setFac(f.id)} />)}
      </ScrollView>
      {up.length === 0 && gone.length === 0 ? <Hint>No bookings yet. Book a facility and it shows here.</Hint> : null}
      {up.length > 0 ? (
        <>
          <Txt v="title" style={{ paddingHorizontal: 4, paddingTop: 4 }}>Upcoming bookings</Txt>
          <View style={{ gap: 12 }}>{up.map((b) => <BookingCard key={b.id} b={b} />)}</View>
        </>
      ) : null}
      {gone.length > 0 ? (
        <>
          <Txt v="title" style={{ paddingHorizontal: 4, paddingTop: 12 }}>Past bookings</Txt>
          <View style={{ gap: 12 }}>{gone.map((b) => <BookingCard key={b.id} b={b} />)}</View>
        </>
      ) : null}
    </SubPage>
  );
}
