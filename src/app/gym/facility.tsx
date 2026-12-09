import React, { useEffect, useRef, useState } from 'react';
import { Image, ImageSourcePropType, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FadeIn } from '@/design-system/primitives/FadeIn';
import { router, useLocalSearchParams } from 'expo-router';
import { Txt } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii } from '@/design-system/tokens';
import { Button, IconButton } from '@/design-system/primitives/Button';
import { GlassBackdrop } from '@/design-system/primitives/Glass';
import { Pressy } from '@/design-system/primitives/Pressy';
import { Hint, SubPage } from '@/features/progress/parts';
import { useOverlay } from '@/components/Overlay';
import { X, Armchair, CalendarCheck, CircleCheck, CalendarDays, CalendarX, ChevronRight, Clock, Coffee, Droplet, Hourglass, Lightbulb, Lock, MapPin, Navigation, Repeat, Shirt, Snowflake, Square, Trophy, Users, Wind } from '@/lib/icons';
import { CLUB, openDirections } from '@/features/facilities/location';
import { useRequestFor } from '@/features/facilities/requests';
import { RequestSheet } from '@/features/facilities/RequestSheet';
import { facilityById, OFFER_CAPS, minutesLabel, unitsLine, useFacilityAccess, type FacilityId } from '@/features/facilities/data';
import { useSessions } from '@/features/facilities/bookings';
import { ABOUT, AMENITY_LABEL, type Amenity } from '@/features/facilities/about';
import { FacilityIcon } from '@/features/facilities/FacilityIcon';
import { heroFor, photoFor, photosOf } from '@/features/facilities/photos';
import { slotsFor, unitName } from '@/features/facilities/slots';

const AMENITY_ICON: Record<Amenity, typeof Droplet> = { water: Droplet, locker: Lock, dryer: Wind, changing: Shirt, cafe: Coffee, lights: Lightbulb, seating: Armchair, ac: Snowflake, equipment: Trophy, towel: Square };
// The photos full screen: one at a time, swipe sideways, a counter at the top and a close button.
function PhotoViewer({ shots, start, title, onClose }: { shots: ImageSourcePropType[]; start: number; title: string; onClose: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [at, setAt] = useState(start);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // The keyboard arrows move one photo on web; swiping does it on a phone. The counter follows the scroll.
  const go = (i: number) => { const n = Math.max(0, Math.min(shots.length - 1, i)); setAt(n); scroller.current?.scrollTo({ x: n * box.w, y: 0, animated: true }); };
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(at + 1); else if (e.key === 'ArrowLeft') go(at - 1); else if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <FadeIn style={[StyleSheet.absoluteFill, { zIndex: 100, backgroundColor: c.bg }]}>
      <View onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={{ flex: 1 }}>
        {box.w > 0 ? (
          <ScrollView ref={scroller} horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentOffset={{ x: start * box.w, y: 0 }} scrollEventThrottle={16}
            onScroll={(e) => setAt(Math.round(e.nativeEvent.contentOffset.x / box.w))} onMomentumScrollEnd={(e) => setAt(Math.round(e.nativeEvent.contentOffset.x / box.w))} style={{ flex: 1 }}>
            {shots.map((g, i) => (
              <View key={i} style={{ width: box.w, height: box.h, alignItems: 'center', justifyContent: 'center' }}>
                <Image source={g} accessibilityLabel={`${title}, photo ${i + 1} of ${shots.length}`} resizeMode="contain" style={{ width: box.w, height: box.h }} />
              </View>
            ))}
          </ScrollView>
        ) : null}
      </View>
      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 12, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton label="Close photos" onPress={onClose} glass><X size={20} color={c.ink} /></IconButton>
        <Txt accessibilityLiveRegion="polite" style={{ fontFamily: font.semibold, fontSize: fontSizes.md, lineHeight: 20 }}>{`${at + 1} of ${shots.length}`}</Txt>
        <View style={{ width: 44 }} />
      </View>
    </FadeIn>
  );
}

const TILE = 168, TALL = 252, SHORT = 120, GAP = 12; // the gallery tiles at the top

// One facility, before booking: the photo, where it is, what the plan allows, what comes with it, the gallery and the policies. "Book slots" goes on to the slot picker.
export default function FacilityScreen() {
  const { c } = useTheme();
  const { toast, openSheet } = useOverlay();
  const { id, unit: unitP } = useLocalSearchParams<{ id?: string; unit?: string }>();
  const f = facilityById(id);
  const [viewer, setViewer] = useState<number | null>(null); // the photo shown full screen, if any
  const a = useFacilityAccess((f?.id ?? 'pool') as FacilityId);
  const request = useRequestFor((f?.id ?? 'pool') as FacilityId);
  const sess = useSessions((f?.id ?? 'pool') as FacilityId, a.caps);
  if (!f) return <SubPage title="Facility" fallback="/gym/facilities"><Txt muted>This facility is not here any more.</Txt></SubPage>;
  const unit = unitP ? Number(unitP) : 0;
  const caps = a.caps;
  const rules = caps ?? (f ? OFFER_CAPS[f.id] : undefined); // a facility not in the plan shows the usual rules, as what the member would get
  const about = ABOUT[f.id];
  // the photos for the strip at the top: the picked unit's first, then the wide photo and the rest, each once
  const shots = [...(unit ? [photoFor(f.id, unit)] : []), heroFor(f.id), ...photosOf(f.id)].filter((x, i, l): x is NonNullable<typeof x> => !!x && l.indexOf(x) === i);
  const book = () => router.push({ pathname: '/gym/facility-slots', params: { id: f.id, ...(unit ? { unit: String(unit) } : null) } });
  // Today's slots: for a Private facility whole slots that are free or taken; for a Shared one the places in them.
  const today = caps ? slotsFor(f, caps, 0) : [];
  const tally = (list: typeof today) => {
    const total = list.reduce((n, x) => n + 1, 0);
    const booked = list.reduce((n, x) => n + (x.left === 0 ? 1 : 0), 0);
    return { total, booked, free: total - booked };
  };
  const heading = (t: string) => <Txt v="label" style={{ paddingHorizontal: 6, paddingTop: 24 }}>{t}</Txt>;

  const detail = (icon: React.ReactNode, text: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{icon}<Txt v="caption" style={{ color: c.muted, flex: 1 }}>{text}</Txt></View>
  );

  // One number of the stats card: a big value with a small label under it.
  const stat = (value: string, label: string, last?: boolean) => (
    <View key={label} style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: 14, borderRightWidth: last ? 0 : 1, borderRightColor: c.chipLine }}>
      <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, color: c.ink }}>{value}</Txt>
      <Txt v="caption" muted numberOfLines={1}>{label}</Txt>
    </View>
  );
  const bar = (
    <View style={{ borderRadius: radii.card, overflow: 'hidden', borderWidth: 1, borderColor: `${c.ink}26`, paddingLeft: 20, paddingRight: 8, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <GlassBackdrop radius={radii.card} frost={40} tint={`${c.surface}D9`} />
      <View style={{ flex: 1, zIndex: 2 }}>
        <Txt numberOfLines={1} style={{ fontFamily: font.semibold }}>{unit ? unitName(f, unit) : f.name}</Txt>
        <Txt v="caption" muted numberOfLines={1}>{caps ? (a.canBook ? `${caps.bookingType} · ${minutesLabel(caps.slotMinutes)} slots` : 'Booked by staff') : request ? 'Request sent' : 'Not in your plan'}</Txt>
      </View>
      <View style={{ width: 168, zIndex: 2 }}>
        {a.included
          ? <Button kind="glassPrimary" label={a.canBook ? 'Book slots' : 'View slots'} onPress={book} />
          : <Button kind="glassPrimary" label={request ? 'Request sent' : 'Request to add'} disabled={!!request} onPress={() => openSheet(<RequestSheet f={f} />, { label: `Request ${f.name}` })} />}
      </View>
    </View>
  );

  const openGallery = (i = 0) => setViewer(i);

  // the strip: a tall tile, then two stacked, and so on, sliding sideways
  const tile = (src: (typeof shots)[number], h: number, key: string) => (
    <Pressy key={key} accessibilityRole="button" accessibilityLabel="Open photo full screen" onPress={() => openGallery(Math.max(0, shots.indexOf(src)))} scaleTo={0.98} style={{ width: TILE, height: h, borderRadius: radii.lg, overflow: 'hidden', backgroundColor: c.surface2 }}>
      <Image source={src} accessibilityIgnoresInvertColors resizeMode="cover" style={{ width: '100%', height: '100%' }} />
    </Pressy>
  );
  const strip: React.ReactNode[] = [];
  for (let i = 0; i < shots.length;) {
    strip.push(tile(shots[i], TALL, `t${i}`)); i += 1;
    if (i < shots.length - 1) { strip.push(<View key={`s${i}`} style={{ gap: GAP }}>{tile(shots[i], SHORT, `a${i}`)}{tile(shots[i + 1], SHORT, `b${i}`)}</View>); i += 2; }
  }

  return (
    <FadeIn key={unit} style={{ flex: 1 }}>
    <SubPage title="" fallback="/gym/facilities" floatingFooter footer={bar}>
            {shots.length > 0 ? (
        <View style={{ marginTop: -(44 + 24) }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={TILE + GAP} decelerationRate="fast" style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: GAP }}>{strip}</ScrollView>
          <Pressy accessibilityRole="button" accessibilityLabel="View all photos" onPress={() => openGallery(0)}
            style={{ position: 'absolute', right: 8, bottom: 12, height: 38, paddingHorizontal: 16, borderRadius: radii.pill, overflow: 'hidden', borderWidth: 1, borderColor: `${c.ink}40`, alignItems: 'center', justifyContent: 'center' }}>
            <GlassBackdrop radius={radii.pill} frost={80} tint={`${c.ink}26`} />
            <Txt v="caption" style={{ zIndex: 2, fontFamily: font.semibold, color: c.ink }}>View gallery</Txt>
          </Pressy>
        </View>
      ) : (
        <View style={{ height: 160, borderRadius: radii.lg, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}><FacilityIcon f={f} size={64} color={c.accentText} /></View>
      )}

      <View style={{ gap: 4, paddingHorizontal: 2, paddingTop: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Txt accessibilityRole="header" style={{ flex: 1, fontFamily: font.semibold, fontSize: fontSizes.xl2, lineHeight: 32 }}>{unit ? unitName(f, unit) : f.name}</Txt>
          <Pressy accessibilityRole="link" accessibilityLabel="Directions" onPress={() => openDirections(() => toast('Could not open maps'))} style={{ height: 32, paddingHorizontal: 12, borderRadius: radii.lg, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <GlassBackdrop radius={radii.lg} frost={70} tint={`${c.ink}33`} />
              <View style={{ zIndex: 2 }}><Navigation size={14} color={c.ink} /></View>
              <Txt v="caption" style={{ zIndex: 2, fontFamily: font.semibold, color: c.ink }}>Directions</Txt>
          </Pressy>
        </View>
        <Txt style={{ color: c.muted }}>{unit ? `${f.name} · ${CLUB.name}` : `${f.blurb} · ${unitsLine(f)}`}</Txt>
      </View>

      <View style={{ gap: 4, paddingHorizontal: 2 }}>
        {detail(<MapPin size={14} color={c.muted} />, `${CLUB.name} · ${about.floor}`)}
        {detail(<Clock size={14} color={c.muted} />, about.hours)}
      </View>

      {caps ? (() => {
        const t = tally(today.filter((x) => !unit || x.unit === unit));
        return (
          <View style={{ flexDirection: 'row', borderRadius: radii.lg, borderWidth: 1, borderColor: c.chipLine, overflow: 'hidden' }}>
            {stat(`${t.free}/${t.total}`, 'slots free today')}
            {stat(sess.total == null ? 'Unlimited' : `${sess.left} of ${sess.total}`, 'sessions left', true)}
          </View>
        );
      })() : null}

      {heading(`${f.units} ${f.unit.toUpperCase()}${f.units === 1 ? '' : 'S'} AVAILABLE`)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {Array.from({ length: f.units }, (_, i) => i + 1).slice(0, 8).map((u) => (
          <Pressy key={u} accessibilityRole="button" accessibilityLabel={unitName(f, u)} onPress={() => { if (u !== unit) router.setParams({ unit: String(u) }); }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 14, borderRadius: radii.md, backgroundColor: u === unit ? c.accentSoft : c.surface2, borderWidth: 1, borderColor: u === unit ? c.accentText : 'transparent' }}>
            <FacilityIcon f={f} size={18} color={c.ink} />
            <Txt style={{ fontFamily: font.medium }}>{unitName(f, u)}</Txt>
            {caps ? <Txt v="caption" muted>{`${tally(today.filter((x) => x.unit === u)).free} free`}</Txt> : null}
          </Pressy>
        ))}
      </View>

      {!a.included ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radii.lg, backgroundColor: c.cardLift, borderWidth: 1, borderColor: c.chipLine }}>
          <View style={{ width: 40, height: 40, borderRadius: radii.md, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>{request ? <CircleCheck size={20} color={c.accentText} /> : <Lock size={20} color={c.accentText} />}</View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.md }}>{request ? 'Request sent' : 'Not in your plan'}</Txt>
            <Txt v="caption" muted>{request ? `${CLUB.name} will be in touch. You pay the staff.` : 'Ask the gym to add it to your plan.'}</Txt>
          </View>
        </View>
      ) : null}

      {rules ? (
        <>
          {heading(caps ? "YOUR PLAN'S RULES" : 'RULES ONCE ADDED')}
          <RowCard>
            <InfoRow icon={CalendarDays} title="Book up to" value={`${rules.advanceDays} days ahead`} />
            <InfoRow icon={CalendarCheck} title="Bookings per day" value={String(rules.dailyCap)} />
            <InfoRow icon={Repeat} title="Bookings per week" value={String(rules.weeklyCap)} />
            <InfoRow icon={Hourglass} title="Last-minute limit" value={rules.lastMinuteMinutes === 0 ? 'None' : `${minutesLabel(rules.lastMinuteMinutes)} before`} />
            <InfoRow icon={CalendarX} title="Free cancellation" value={rules.freeCancelMinutes === 0 ? 'Any time' : `${minutesLabel(rules.freeCancelMinutes)} before`} last />
          </RowCard>
        </>
      ) : null}
    </SubPage>
    {viewer !== null ? <PhotoViewer shots={shots} start={viewer} title={unit ? unitName(f, unit) : f.name} onClose={() => setViewer(null)} /> : null}
    </FadeIn>
  );
}

// A bordered list, like the policies list in the reference: a plain icon, a bold title, and a chevron or a value on the right.
function RowCard({ children }: { children: React.ReactNode }) {
  const { c } = useTheme();
  return <View style={{ borderRadius: radii.card, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 16 }}>{children}</View>;
}
function InfoRow({ icon: I, title, value, onPress, last }: { icon: typeof Users; title: string; value?: string; onPress?: () => void; last?: boolean }) {
  const { c } = useTheme();
  const body = (
    <>
      <I size={20} color={c.ink} />
      <Txt style={{ flex: 1, fontFamily: font.semibold }}>{title}</Txt>
      {value ? <Txt style={{ fontFamily: font.semibold, color: c.muted }}>{value}</Txt> : <ChevronRight size={18} color={c.muted} />}
    </>
  );
  const st = { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line } as const;
  return onPress ? <Pressy accessibilityRole="button" onPress={onPress} scaleTo={1} style={st}>{body}</Pressy> : <View style={st}>{body}</View>;
}
