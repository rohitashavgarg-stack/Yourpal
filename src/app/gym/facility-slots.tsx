import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { fontSizes, radii } from '@/design-system/tokens';
import { Button } from '@/design-system/primitives/Button';
import { IconBadge } from '@/design-system/primitives/IconBadge';
import { Pill } from '@/design-system/primitives/Pill';
import { Pressy } from '@/design-system/primitives/Pressy';
import { Chip } from '@/design-system/primitives/Chip';
import { Hint, SubPage } from '@/features/progress/parts';
import { facilityById, minutesLabel, unitsLine, useFacilityAccess, type FacilityId } from '@/features/facilities/data';
import { FacilityIcon } from '@/features/facilities/FacilityIcon';
import { SlotChip } from '@/features/facilities/SlotChip';
import { ReviewSheet } from '@/features/facilities/ReviewSheet';
import { clock, slotsFor, unitName } from '@/features/facilities/slots';
import { dayLabel, useBookings } from '@/features/facilities/bookings';

const weekOf = (offset: number, now = new Date()) => Math.floor((offset + ((now.getDay() + 6) % 7)) / 7); // Monday to Sunday

// The slot picker, opened from the facility page with "Book slots": pick a day, a court (or "Any"), and a time. The plan's rules set how far ahead, how many a day and a week.
export default function FacilitySlotsScreen() {
  const { c } = useTheme();
  const { openSheet } = useOverlay();
  const { id, unit: unitP, start: startP, replace: replaceP } = useLocalSearchParams<{ id?: string; unit?: string; start?: string; replace?: string }>();
  const f = facilityById(id);
  const a = useFacilityAccess((f?.id ?? 'pool') as FacilityId);
  const bookings = useBookings();
  const [day, setDay] = useState(0);
  const [unit, setUnit] = useState<number>(unitP ? Number(unitP) : 0); // 0: any
  const [pick, setPick] = useState<number | null>(startP ? Number(startP) : null);
  const caps = a.caps;
  const all = useMemo(() => (f && caps ? slotsFor(f, caps, day) : []), [f, caps, day]);
  if (!f) return <SubPage title="Facility" fallback="/gym/membership"><Txt muted>This facility is not here any more.</Txt></SubPage>;
  if (!a.included || !caps) return <SubPage title={f.name} fallback="/gym/membership"><Hint>Add a Club membership at the front desk to use this facility.</Hint></SubPage>;

  const mine = bookings.filter((b) => b.facility === f.id && b.id !== replaceP); // the booking being changed does not count against the limits
  const dayUsed = mine.filter((b) => b.dayOffset === day).length;
  const weekUsed = mine.filter((b) => weekOf(b.dayOffset) === weekOf(day)).length;
  const dayFull = dayUsed >= caps.dailyCap;
  const weekFull = weekUsed >= caps.weeklyCap;
  const blocked = dayFull || weekFull;

  // One chip per start time. With a unit chosen only that unit's slots; with "Any" the first free unit at that time.
  const byStart = new Map<number, (typeof all)[number]>();
  for (const s of all) {
    if (unit && s.unit !== unit) continue;
    const have = byStart.get(s.start);
    if (!have || (have.left === 0 && s.left > 0)) byStart.set(s.start, s);
  }
  const slots = [...byStart.values()];
  const chosen = pick != null ? byStart.get(pick) : undefined;
  const ok = chosen && chosen.left > 0 && !blocked;
  const shared = caps.bookingType === 'Shared';

  const dayCard = (d: number) => {
    const dt = new Date(); dt.setDate(dt.getDate() + d);
    const on = d === day;
    return (
      <Pressy key={d} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={dayLabel(d)} onPress={() => { setDay(d); setPick(null); }}
        style={{ width: 56, minHeight: 64, borderRadius: radii.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 2, borderColor: on ? c.accentText : c.chipLine, backgroundColor: on ? c.accentSoft : c.surface2 }}>
        <Text style={{ fontFamily: font.regular, fontSize: fontSizes.xs, color: c.muted }}>{d === 0 ? 'Today' : dt.toLocaleDateString('en-GB', { weekday: 'short' })}</Text>
        <Text style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, color: on ? c.accentText : c.ink }}>{dt.getDate()}</Text>
      </Pressy>
    );
  };

  const review = () => {
    if (!chosen) return;
    openSheet(<ReviewSheet f={f} caps={caps} planName={a.plan!.name} dayOffset={day} start={chosen.start} end={chosen.end} unit={chosen.unit} replaceId={replaceP}
      dayLeft={Math.max(0, caps.dailyCap - dayUsed - 1)} weekLeft={Math.max(0, caps.weeklyCap - weekUsed - 1)} />, { label: 'Review booking' });
  };

  return (
    <SubPage title={f.name} fallback="/gym/facilities" floatingFooter
      footer={<Button kind="glassPrimary" label={chosen ? `${replaceP ? 'Change to' : 'Review'} · ${dayLabel(day)} ${clock(chosen.start)}` : 'Pick a time'} disabled={!ok} onPress={review} />}>
      <View style={{ gap: 6, paddingTop: 4, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt muted>{`${f.blurb} · ${unitsLine(f)}`}</Txt>
          <View style={{ alignSelf: 'flex-start' }}><Chip label={`${caps.bookingType} · ${minutesLabel(caps.slotMinutes)} slots`} /></View>
        </View>
        <IconBadge size={52} radius={radii.lg} bg={c.accentSoft}><FacilityIcon f={f} size={26} color={c.accentText} /></IconBadge>
      </View>

      <Txt v="label" style={{ paddingHorizontal: 6 }}>DAY</Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
        {Array.from({ length: caps.advanceDays + 1 }, (_, d) => dayCard(d))}
      </ScrollView>

      {f.units > 1 ? (
        <>
          <Txt v="label" style={{ paddingHorizontal: 6 }}>{f.unit.toUpperCase()}</Txt>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            <Pill label="Any" on={unit === 0} onPress={() => { setUnit(0); setPick(null); }} />
            {Array.from({ length: f.units }, (_, i) => i + 1).map((u) => <Pill key={u} label={unitName(f, u)} on={unit === u} onPress={() => { setUnit(u); setPick(null); }} />)}
          </ScrollView>
        </>
      ) : null}

      <Txt v="label" style={{ paddingHorizontal: 6 }}>TIMES</Txt>
      {blocked ? <Hint>{dayFull ? `You have used your ${caps.dailyCap} booking${caps.dailyCap === 1 ? '' : 's'} for ${dayLabel(day).toLowerCase()}.` : `You have used your ${caps.weeklyCap} bookings for this week.`}</Hint> : null}
      {slots.length === 0 ? <Hint>No slots left on this day.</Hint> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, opacity: blocked ? 0.5 : 1 }}>
          {slots.map((s) => <SlotChip key={s.start} slot={s} selected={pick === s.start} off={s.left === 0 || blocked}
            sub={shared ? (s.left === 0 ? 'Full' : `${s.capacity - s.left} booked`) : undefined} onPress={() => setPick(s.start)} />)}
        </View>
      )}
    </SubPage>
  );
}
