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
import { Check, Minus, Plus } from '@/lib/icons';
import { Hint, SubPage } from '@/features/progress/parts';
import { facilityById, useFacilityAccess, type FacilityId } from '@/features/facilities/data';
import { unitInfo } from '@/features/facilities/about';
import { photoFor } from '@/features/facilities/photos';
import { ReviewSheet } from '@/features/facilities/ReviewSheet';
import { slotsFor, unitName, type Slot } from '@/features/facilities/slots';
import { dayLabel, useBookings } from '@/features/facilities/bookings';

const weekOf = (offset: number, now = new Date()) => Math.floor((offset + ((now.getDay() + 6) % 7)) / 7); // Monday to Sunday
const MAX_SLOTS = 3; // the longest stay: this many slots back to back

/** "6 - 7 PM", "5:30 - 6:30 PM", "11 PM - 12 AM": minutes after midnight to a short range. */
function range(a: number, b: number) {
  const part = (m: number) => { const h24 = Math.floor(m / 60) % 24; const mm = m % 60; return { t: `${h24 % 12 === 0 ? 12 : h24 % 12}${mm ? `:${String(mm).padStart(2, '0')}` : ''}`, ap: h24 < 12 ? 'AM' : 'PM' }; };
  const x = part(a); const y = part(b);
  return x.ap === y.ap ? `${x.t} - ${y.t} ${y.ap}` : `${x.t} ${x.ap} - ${y.t} ${y.ap}`;
}
/** "30 min", "1 hr", "1.5 hr" */
const stay = (m: number) => (m < 60 ? `${m} min` : `${m / 60} hr`);

// The slot picker, opened from the facility page with "Book slots": pick a day and how long, pick a time, then pick which court (or pool, or table) is free then.
// The plan's rules set how far ahead, how many a day and a week.
export default function FacilitySlotsScreen() {
  const { c } = useTheme();
  const { openSheet } = useOverlay();
  const { id, unit: unitP, start: startP, replace: replaceP } = useLocalSearchParams<{ id?: string; unit?: string; start?: string; replace?: string }>();
  const f = facilityById(id);
  const a = useFacilityAccess((f?.id ?? 'pool') as FacilityId);
  const bookings = useBookings();
  const [day, setDay] = useState(0);
  const [count, setCount] = useState(1); // slots back to back
  const [pick, setPick] = useState<number | null>(startP ? Number(startP) : null);
  const [chosenUnit, setChosenUnit] = useState<number | null>(unitP ? Number(unitP) : null);
  const caps = a.caps;
  const all = useMemo(() => (f && caps ? slotsFor(f, caps, day) : []), [f, caps, day]);

  // For this length of stay: at each start time, the units that are free for the whole stay.
  const free = useMemo(() => {
    const out = new Map<number, { unit: number; left: number; end: number }[]>();
    if (!f || !caps) return out;
    const key = new Map<string, Slot>();
    for (const s of all) key.set(`${s.unit}:${s.start}`, s);
    for (const s of all) {
      if (unitP && s.unit !== Number(unitP)) continue;
      let left = s.left; let end = s.end; let ok = s.left > 0;
      for (let k = 1; ok && k < count; k++) {
        const nx = key.get(`${s.unit}:${s.start + k * caps.slotMinutes}`);
        if (!nx || nx.left === 0) ok = false; else { left = Math.min(left, nx.left); end = nx.end; }
      }
      if (ok) out.set(s.start, [...(out.get(s.start) ?? []), { unit: s.unit, left, end }]);
    }
    return out;
  }, [all, count, f, caps, unitP]);
  const starts = [...free.keys()].sort((x, y) => x - y);
  const units = useMemo(() => (pick != null ? free.get(pick) ?? [] : []), [free, pick]);
  // the member's choice if it is still free at this time, else the first free one
  const selUnit = units.some((u) => u.unit === chosenUnit) ? chosenUnit : units[0]?.unit ?? null;
  const picked = units.find((u) => u.unit === selUnit);

  if (!f) return <SubPage title="Facility" fallback="/gym/membership"><Txt muted>This facility is not here any more.</Txt></SubPage>;
  if (!a.included || !caps) return <SubPage title={f.name} fallback="/gym/membership"><Hint>Add a Club membership at the front desk to use this facility.</Hint></SubPage>;

  const mine = bookings.filter((b) => b.facility === f.id && b.id !== replaceP); // the booking being changed does not count against the limits
  const dayUsed = mine.filter((b) => b.dayOffset === day).length;
  const weekUsed = mine.filter((b) => weekOf(b.dayOffset) === weekOf(day)).length;
  const dayFull = dayUsed >= caps.dailyCap;
  const weekFull = weekUsed >= caps.weeklyCap;
  const blocked = dayFull || weekFull;
  const shared = caps.bookingType === 'Shared';
  const ok = !!picked && !blocked;
  const monthOf = (d: number) => { const dt = new Date(); dt.setDate(dt.getDate() + d); return dt.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase(); };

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

  const stepper = (label: string, sign: 'minus' | 'plus', off: boolean, onPress: () => void) => (
    <Pressy accessibilityRole="button" accessibilityLabel={label} disabled={off} onPress={onPress} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.35 : 1 }}>
      {sign === 'minus' ? <Minus size={16} color={c.bg} /> : <Plus size={16} color={c.bg} />}
    </Pressy>
  );

  const timeCard = (s: number) => {
    const on = pick === s;
    const n = free.get(s)!.length;
    return (
      <Pressy key={s} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={range(s, s + count * caps.slotMinutes)} onPress={() => setPick(s)} disabled={blocked}
        style={{ flexBasis: '47%', flexGrow: 1, minHeight: 64, borderRadius: radii.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 2, borderColor: on ? c.accentText : c.chipLine, backgroundColor: on ? c.accentSoft : undefined }}>
        <Text numberOfLines={1} style={{ fontFamily: font.medium, fontSize: fontSizes.md, color: on ? c.accentText : c.ink }}>{range(s, s + count * caps.slotMinutes)}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: fontSizes.xs, color: c.muted }}>{`${n} ${f.unit}${n === 1 ? '' : 's'}`}</Text>
      </Pressy>
    );
  };

  const unitRow = (u: { unit: number; left: number }) => {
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
          <Text style={{ fontFamily: font.medium, fontSize: fontSizes.sm, color: c.ink }}>{shared ? `${u.left} places left` : 'Included in your plan'}</Text>
        </View>
        <View style={{ width: 26, height: 26, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 0 : 2, borderColor: c.muted, backgroundColor: on ? c.accent : undefined }}>
          {on ? <Check size={16} color={c.bg} /> : null}
        </View>
      </Pressable>
    );
  };

  const review = () => {
    if (!picked || pick == null) return;
    openSheet(<ReviewSheet f={f} caps={caps} planName={a.plan!.name} dayOffset={day} start={pick} end={picked.end} unit={picked.unit} replaceId={replaceP}
      dayLeft={Math.max(0, caps.dailyCap - dayUsed - 1)} weekLeft={Math.max(0, caps.weeklyCap - weekUsed - 1)} />, { label: 'Review booking' });
  };

  const bar = (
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

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: radii.md, borderWidth: 1, borderColor: c.chipLine }}>
        <Txt style={{ fontFamily: font.semibold }}>Duration</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.ink, borderRadius: radii.sm }}>
          {stepper('Shorter', 'minus', count <= 1, () => { setCount(count - 1); setPick(null); })}
          <Text style={{ minWidth: 52, textAlign: 'center', fontFamily: font.medium, fontSize: fontSizes.sm, color: c.bg }}>{stay(count * caps.slotMinutes)}</Text>
          {stepper('Longer', 'plus', count >= MAX_SLOTS, () => { setCount(count + 1); setPick(null); })}
        </View>
      </View>

      <Txt v="title" style={{ paddingHorizontal: 4, paddingTop: 8 }}>Time slots available</Txt>
      {blocked ? <Hint>{dayFull ? `You have used your ${caps.dailyCap} booking${caps.dailyCap === 1 ? '' : 's'} for ${dayLabel(day).toLowerCase()}.` : `You have used your ${caps.weeklyCap} bookings for this week.`}</Hint> : null}
      {starts.length === 0 ? <Hint>{count > 1 ? 'No slots long enough on this day. Try a shorter stay.' : 'No slots left on this day.'}</Hint> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, opacity: blocked ? 0.5 : 1 }}>{starts.map(timeCard)}</View>
      )}

      {pick != null && units.length > 0 ? (
        <>
          <Txt v="title" style={{ paddingHorizontal: 4, paddingTop: 12 }}>{`${units.length} ${f.unit}${units.length === 1 ? '' : 's'} available`}</Txt>
          <View style={{ gap: 18 }}>{units.map(unitRow)}</View>
        </>
      ) : null}
    </SubPage>
  );
}
