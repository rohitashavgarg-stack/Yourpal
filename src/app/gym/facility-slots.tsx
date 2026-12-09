import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { fontSizes, radii } from '@/design-system/tokens';
import { Button } from '@/design-system/primitives/Button';
import { GlassBackdrop } from '@/design-system/primitives/Glass';
import { Pressy } from '@/design-system/primitives/Pressy';
import { Check } from '@/lib/icons';
import { Hint, SubPage } from '@/features/progress/parts';
import { facilityById, useFacilityAccess, type FacilityId } from '@/features/facilities/data';
import { unitInfo } from '@/features/facilities/about';
import { photoFor } from '@/features/facilities/photos';
import { ReviewSheet } from '@/features/facilities/ReviewSheet';
import { daySlots, unitName, type DaySlot } from '@/features/facilities/slots';
import { dayLabel, useBookings, useSessions } from '@/features/facilities/bookings';

const weekOf = (offset: number, now = new Date()) => Math.floor((offset + ((now.getDay() + 6) % 7)) / 7); // Monday to Sunday

/** "6 - 7 PM", "5:30 - 6:30 PM", "11 PM - 12 AM": minutes after midnight to a short range. */
function range(a: number, b: number) {
  const part = (m: number) => { const h24 = Math.floor(m / 60) % 24; const mm = m % 60; return { t: `${h24 % 12 === 0 ? 12 : h24 % 12}${mm ? `:${String(mm).padStart(2, '0')}` : ''}`, ap: h24 < 12 ? 'AM' : 'PM' }; };
  const x = part(a); const y = part(b);
  return x.ap === y.ap ? `${x.t} - ${y.t} ${y.ap}` : `${x.t} ${x.ap} - ${y.t} ${y.ap}`;
}

/** What one time shows: the slot states plus "yours" (the member already has it). */
type Cell = 'available' | 'few' | 'full' | 'yours' | 'unavailable' | 'past';

// The slot picker, opened from the facility page with "Book slots": pick a resource (or Any), a day and a time; every time shows whether it is open, nearly full, full, yours, closed or past.
// With Any, the free courts (or pools, or tables) at that time are listed to choose from. The plan's rules set how far ahead, how many a day and a week, and how many sessions in all.
export default function FacilitySlotsScreen() {
  const { c } = useTheme();
  const { openSheet, toast } = useOverlay();
  const { id, unit: unitP, start: startP, replace: replaceP, day: dayP } = useLocalSearchParams<{ id?: string; unit?: string; start?: string; replace?: string; day?: string }>();
  const f = facilityById(id);
  const a = useFacilityAccess((f?.id ?? 'pool') as FacilityId);
  const bookings = useBookings();
  const caps = a.caps;
  const sess = useSessions((f?.id ?? 'pool') as FacilityId, caps);
  const [day, setDay] = useState(Number(dayP) || 0); // a card on the Facilities page can open tomorrow
  const [pick, setPick] = useState<number | null>(startP ? Number(startP) : null);
  const [chosenUnit, setChosenUnit] = useState<number | null>(unitP ? Number(unitP) : null); // opened for one pool, court or table: that one is ticked first
  const all = useMemo(() => (f && caps ? daySlots(f, caps, day) : []), [f, caps, day]);

  // The member's own bookings of this facility on the day (the one being changed does not count): "unit:start".
  const yours = useMemo(() => new Set(bookings.filter((b) => b.facility === f?.id && b.dayOffset === day && b.id !== replaceP).map((b) => `${b.unit}:${b.start}`)), [bookings, f, day, replaceP]);

  // Every start time with the slots at it (for the chosen resource), what it shows, and the slots that can still be booked.
  const times = useMemo(() => {
    const by = new Map<number, DaySlot[]>();
    for (const sl of all) { by.set(sl.start, [...(by.get(sl.start) ?? []), sl]); }
    return [...by.entries()].sort((x, y) => x[0] - y[0]).map(([start, slots]) => {
      const open = slots.filter((x) => x.state === 'available' || x.state === 'few');
      const mine = slots.some((x) => yours.has(`${x.unit}:${start}`));
      const cell: Cell = mine ? 'yours' : open.some((x) => x.state === 'available') ? 'available' : open.length ? 'few' : slots.every((x) => x.state === 'past') ? 'past' : slots.some((x) => x.state === 'full') ? 'full' : 'unavailable';
      return { start, cell, open: mine ? [] : open };
    });
  }, [all, yours]);
  const here = pick != null ? times.find((t) => t.start === pick) : undefined;
  const open = here?.open ?? [];
  // the member's choice if it is still free at this time, else the first free one
  const selUnit = (open.some((u) => u.unit === chosenUnit) ? chosenUnit : open[0]?.unit ?? null);
  const picked = open.find((u) => u.unit === selUnit);

  if (!f) return <SubPage title="Facility" fallback="/gym/facilities"><Txt muted>This facility is not here any more.</Txt></SubPage>;
  if (!a.included || !caps) return <SubPage title={f.name} fallback="/gym/facilities"><Hint>Ask the staff to add a Club membership to use this facility.</Hint></SubPage>;

  const mine = bookings.filter((b) => b.facility === f.id && b.id !== replaceP); // the booking being changed does not count against the limits
  const dayUsed = mine.filter((b) => b.dayOffset === day).length;
  const weekUsed = mine.filter((b) => weekOf(b.dayOffset) === weekOf(day)).length;
  const dayFull = dayUsed >= caps.dailyCap;
  const weekFull = weekUsed >= caps.weeklyCap;
  const noSessions = sess.left === 0 && !replaceP; // changing a booking gives its session back first
  const viewOnly = a.included && !a.canBook; // the plan includes it but the gym books for the member: the times are for looking at
  const blocked = !viewOnly && (dayFull || weekFull || noSessions);
  const shared = caps.bookingType === 'Shared';
  const ok = !!picked && !blocked;
  const monthOf = (d: number) => { const dt = new Date(); dt.setDate(dt.getDate() + d); return dt.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase(); };
  const unitsWord = (n: number) => `${f.unit}${n === 1 ? '' : 's'}`;

  const dayCard = (d: number) => {
    const dt = new Date(); dt.setDate(dt.getDate() + d);
    const on = d === day;
    return (
      <Pressy key={d} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={dayLabel(d)} onPress={() => { setDay(d); setPick(null); }}
        style={{ width: 56, minHeight: 64, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: on ? c.ink : undefined }}>
        <Text style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, color: on ? c.bg : c.ink }}>{String(dt.getDate()).padStart(2, '0')}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: fontSizes.sm, color: on ? c.bg : c.muted }}>{d === 0 ? 'Today' : dt.toLocaleDateString('en-GB', { weekday: 'short' })}</Text>
      </Pressy>
    );
  };

  const timeCard = (t: { start: number; cell: Cell; open: DaySlot[] }) => {
    const on = !viewOnly && pick === t.start && (t.cell === 'available' || t.cell === 'few');
    // another booking, at any facility, already covers this time
    const clash = !viewOnly && (t.cell === 'available' || t.cell === 'few') && bookings.some((b) => b.id !== replaceP && !(b.facility === f.id) && b.dayOffset === day && b.start < t.start + caps.slotMinutes && b.end > t.start);
    const selectable = (t.cell === 'available' || t.cell === 'few') && !clash;
    const sub = clash ? 'You have a booking' : on ? 'Selected' : t.cell === 'available' ? (t.open.length > 1 ? `${t.open.length} ${unitsWord(t.open.length)} free` : 'Available') : t.cell === 'few' ? 'Few places left' : t.cell === 'full' ? 'Full' : t.cell === 'yours' ? 'Booked by you' : t.cell === 'unavailable' ? 'Unavailable' : 'Past';
    const subColor = on || t.cell === 'yours' ? c.accentText : c.muted; // availability is told by the words, all in grey
    const dim = t.cell === 'past' ? 0.45 : t.cell === 'unavailable' ? 0.7 : 1;
    return (
      <Pressy key={t.start} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !selectable }} accessibilityLabel={`${range(t.start, t.start + caps.slotMinutes)}, ${sub}`} onPress={() => { if (viewOnly) { toast('Ask the staff to book this time'); return; } if (clash) { toast('You already have a booking at this time'); return; } setPick(t.start); }} disabled={(!selectable && !clash) || blocked}
        style={{ flexBasis: '47%', flexGrow: 1, minHeight: 64, borderRadius: radii.md, borderWidth: 1, borderStyle: t.cell === 'unavailable' ? 'dashed' : 'solid', alignItems: 'center', justifyContent: 'center', gap: 2, opacity: selectable && blocked ? 0.5 : dim,
          borderColor: on || t.cell === 'yours' ? c.accentText : c.chipLine, backgroundColor: on || t.cell === 'yours' ? c.accentSoft : t.cell === 'full' || t.cell === 'unavailable' ? c.surface2 : undefined }}>
        <Text numberOfLines={1} style={{ fontFamily: font.medium, fontSize: fontSizes.md, color: on || t.cell === 'yours' ? c.accentText : selectable || t.cell === 'past' ? c.ink : c.muted }}>{range(t.start, t.start + caps.slotMinutes)}</Text>
        <Text numberOfLines={1} style={{ fontFamily: font.regular, fontSize: fontSizes.xs, color: subColor }}>{sub}</Text>
      </Pressy>
    );
  };

  const unitRow = (u: DaySlot) => {
    const on = selUnit === u.unit;
    const photo = photoFor(f.id, u.unit);
    return (
      <Pressable key={u.unit} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={unitName(f, u.unit)} onPress={() => setChosenUnit(u.unit)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 84, height: 64, borderRadius: radii.sm, overflow: 'hidden', backgroundColor: c.surface2 }}>
          {photo ? <Image source={photo} accessibilityIgnoresInvertColors resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : null}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: fontSizes.md, color: c.ink }}>{unitName(f, u.unit)}</Text>
          <Text numberOfLines={1} style={{ fontFamily: font.regular, fontSize: fontSizes.sm, color: c.muted }}>{unitInfo(f.id, u.unit)}</Text>
          <Text style={{ fontFamily: font.medium, fontSize: fontSizes.sm, color: c.ink }}>{shared ? (u.state === 'few' ? `Few places left · ${u.left}` : `${u.left} places left`) : 'Included in your plan'}</Text>
        </View>
        <View style={{ width: 26, height: 26, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 0 : 2, borderColor: c.muted, backgroundColor: on ? c.accent : undefined }}>
          {on ? <Check size={16} color={c.bg} /> : null}
        </View>
      </Pressable>
    );
  };

  // the free pools, courts or tables at the chosen time, right under the row of that time
  const unitsSection = (
    <View style={{ gap: 14, paddingTop: 12 }}>
      <Txt v="title" style={{ paddingHorizontal: 4 }}>{`${open.length} ${unitsWord(open.length)} available`}</Txt>
      <View style={{ gap: 18 }}>{open.map(unitRow)}</View>
    </View>
  );

  const review = () => {
    if (!picked || pick == null) return;
    openSheet(<ReviewSheet f={f} caps={caps} planName={a.plan!.name} dayOffset={day} start={pick} end={picked.end} unit={picked.unit} replaceId={replaceP}
      dayLeft={Math.max(0, caps.dailyCap - dayUsed - 1)} weekLeft={Math.max(0, caps.weeklyCap - weekUsed - 1)}
      sessionsTotal={sess.total} sessionsAfter={sess.left == null ? undefined : replaceP ? sess.left : Math.max(0, sess.left - 1)} />, { label: 'Review booking' });
  };

  const bar = viewOnly ? (
    <View style={{ borderRadius: radii.card, overflow: 'hidden', borderWidth: 1, borderColor: `${c.ink}26`, paddingHorizontal: 20, paddingVertical: 14 }}>
      <GlassBackdrop radius={radii.card} frost={40} tint={`${c.surface}D9`} />
      <View style={{ zIndex: 2, gap: 2 }}>
        <Txt style={{ fontFamily: font.semibold }}>Ask the staff to book</Txt>
        <Txt v="caption" muted>Tell them the time you like. They will book it for you.</Txt>
      </View>
    </View>
  ) : (
    <View style={{ borderRadius: radii.card, overflow: 'hidden', borderWidth: 1, borderColor: `${c.ink}26`, paddingLeft: 20, paddingRight: 8, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <GlassBackdrop radius={radii.card} frost={40} tint={`${c.surface}D9`} />
      <View style={{ flex: 1, zIndex: 2 }}>
        <Txt numberOfLines={1} style={{ fontFamily: font.semibold }}>{picked ? `1 ${f.unit} selected` : `Pick a time`}</Txt>
        <Txt v="caption" muted numberOfLines={1}>{picked && pick != null ? `${dayLabel(day)} · ${range(pick, picked.end)}` : dayLabel(day)}</Txt>
      </View>
      <View style={{ width: 150, zIndex: 2 }}>
        <Button kind="glassPrimary" label={replaceP ? 'Change' : 'Proceed'} disabled={!ok} onPress={review} />
      </View>
    </View>
  );

  return (
    <SubPage title={f.name} fallback="/gym/facilities" floatingFooter footer={bar}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 32, height: 64, borderRadius: radii.md, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <Text numberOfLines={1} style={{ width: 64, textAlign: 'center', transform: [{ rotate: '-90deg' }], fontFamily: font.semibold, fontSize: fontSizes.sm, color: c.ink }}>{monthOf(day)}</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1, marginRight: -16 }} contentContainerStyle={{ paddingRight: 16, gap: 2 }}>
          {Array.from({ length: caps.advanceDays + 1 }, (_, d) => dayCard(d))}
        </ScrollView>
      </View>


      <Txt v="title" style={{ paddingHorizontal: 4 }}>Time slots available</Txt>
      {blocked ? <Hint>{noSessions ? 'No sessions left. Contact the staff to renew.' : dayFull ? `You have used your ${caps.dailyCap} booking${caps.dailyCap === 1 ? '' : 's'} for ${dayLabel(day).toLowerCase()}. Next available from ${dayLabel(day + 1).toLowerCase()}.` : `You have used your ${caps.weeklyCap} ${f.name.toLowerCase()} bookings this week. Next available from Monday.`}</Hint> : null}
      {times.length === 0 ? <Hint>There are no slots on this day.</Hint> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{times.map(timeCard)}</View>
      )}
      {!viewOnly && pick != null && open.length > 0 ? unitsSection : null}
    </SubPage>
  );
}
