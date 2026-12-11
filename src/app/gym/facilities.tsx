import React, { useState } from 'react';
import { Dimensions, Image, Platform, Pressable, ScrollView, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { hasStandInPhotos, illustrationFor, illustrationScale, illustrationShift, photoFor } from '@/features/facilities/photos';
import { router, useLocalSearchParams } from 'expo-router';
import { FacilityTile } from '@/features/facilities/FacilityTile';
import { CalendarClock, ChevronRight, ChevronUp, Clock, Navigation, Users } from '@/lib/icons';
import { CLUB, openDirections } from '@/features/facilities/location';
import { font, fontSizes, radii, fixed } from '@/design-system/tokens';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { RoundBtn } from '@/components/bits';
import { Pressy } from '@/design-system/primitives/Pressy';
import { Button } from '@/design-system/primitives/Button';
import { Card } from '@/design-system/primitives/Card';
import { Pill } from '@/design-system/primitives/Pill';
import { GlassBackdrop, ProgressiveBlur } from '@/design-system/primitives/Glass';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown } from 'react-native-reanimated';
import { duration } from '@/design-system/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SubPage } from '@/features/progress/parts';
import { FACILITIES, OFFER_CAPS, accessFor, lockedFacilities, minutesLabel, type Facility, type FacilityCaps, type FacilityId } from '@/features/facilities/data';
import { DiscoverCard } from '@/features/facilities/DiscoverCard';
import { FacilityIcon } from '@/features/facilities/FacilityIcon';
import { SlotChip } from '@/features/facilities/SlotChip';
import { BookingsSheet } from '@/features/facilities/BookingsSheet';
import { dayLabel, useBookings } from '@/features/facilities/bookings';
import { bookedIn, clock, nextOpen, slotsFor, unitName, unitTitle, type Slot } from '@/features/facilities/slots';
import { useClubMemberships } from '@/features/gym/memberships';
import { useAccessMode } from '@/features/facilities/access';

const open = (id: string, extra?: Record<string, string>) => router.push({ pathname: '/gym/facility', params: { id, ...extra } });
const openSlots = (id: string, extra?: Record<string, string>) => router.push({ pathname: '/gym/facility-slots', params: { id, ...extra } });
const bleed = { marginHorizontal: -16 } as const;

// The colour that tints the top of each facility's card (warm for racket and ball games and food, green for field sports, blue for water, violet for rest).
const TINT: Record<FacilityId, 'cAct' | 'cNutri' | 'cWater' | 'cSleep'> = {
  pool: 'cWater', tabletennis: 'cAct', badminton: 'cNutri', tennis: 'cNutri', squash: 'cAct', pickleball: 'cWater', basketball: 'cAct', football: 'cNutri', cricket: 'cNutri', snooker: 'cNutri',
  steam: 'cSleep', sauna: 'cAct', jacuzzi: 'cWater', spa: 'cSleep', yoga: 'cSleep', kidspool: 'cWater', kidsplay: 'cWater', cafe: 'cAct', restaurant: 'cAct', library: 'cSleep', juicebar: 'cNutri',
};

// Section 1: one card per facility the plan includes (the ones it does not include are not listed). Each resource with its next open times, then View all.
function FacilityCard({ f, caps, live, onViewAll }: { f: Facility; caps: FacilityCaps; /** the plan includes it: its slots and View all open. Another facility's card is only shown (its pages are not built yet) */ live: boolean; onViewAll: () => void }) {
  const { c } = useTheme();
  const all = slotsFor(f, caps, 0);
  const openCount = all.filter((s) => s.left > 0).length;
  const units = Array.from({ length: Math.min(f.units, 2) }, (_, i) => i + 1);
  const art = illustrationFor(f.id);
  const tint = c[TINT[f.id]];
  return (
    <Card variant="tight" gap={14} style={{ width: 288, overflow: 'hidden' }}>
      {/* the top of the card: a soft tint with the 3D illustration reaching into the corner */}
      {/* a colour per facility: it fades out down the card (so no hard edge at the bottom) and, with the card colour laid from the left, out to the left too */}
      <LinearGradient pointerEvents="none" colors={[`${tint}66`, `${tint}44`, `${tint}26`, `${tint}10`, `${tint}00`]} locations={[0, 0.3, 0.55, 0.8, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 170 }} />
      <LinearGradient pointerEvents="none" start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} colors={[`${c.cardLift}F2`, `${c.cardLift}A6`, `${c.cardLift}40`, `${c.cardLift}00`]} locations={[0, 0.3, 0.6, 0.9]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 170 }} />
      {/* drawn in a 156 by 104 box in the corner; a picture of a whole court or room is drawn smaller inside it, so it does not outweigh the others */}
      <Image accessible={false} source={art} resizeMode="contain" pointerEvents="none" style={{ position: 'absolute', top: 8 + illustrationShift(f.id) + (104 - 104 * illustrationScale(f.id)) / 2, right: (156 - 156 * illustrationScale(f.id)) / 2, width: 156 * illustrationScale(f.id), height: 104 * illustrationScale(f.id) }} />
      <View style={{ minHeight: 80, justifyContent: 'center', paddingRight: 120, gap: 2 }}>
        <Txt v="headline" accessibilityRole="header">{f.name}</Txt>
        <Txt v="caption" muted>{openCount > 0 ? 'slots available today' : 'No slots left today'}</Txt>
      </View>
      {units.map((u) => {
        const next = nextOpen(all, u);
        // where nothing is left today: tomorrow's first open times, each with a Tomorrow tag under the time
        const later = next.length === 0 ? nextOpen(slotsFor(f, caps, 1), u, 3) : [];
        const photo = hasStandInPhotos(f.id) ? undefined : photoFor(f.id, u);
        return (
          <View key={u} style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 52, height: 52, borderRadius: radii.md, overflow: 'hidden', backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                {photo ? <Image accessible={false} source={photo} resizeMode="cover" style={{ width: 52, height: 52 }} /> : <Image accessible={false} source={art} resizeMode="contain" style={{ width: 44, height: 44 }} />}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt numberOfLines={1} style={{ fontFamily: font.semibold }}>{unitName(f, u)}</Txt>
                <Txt v="caption" muted numberOfLines={1}>{`${caps.bookingType} · ${minutesLabel(caps.slotMinutes)}`}</Txt>
              </View>
            </View>
            {next.length > 0 ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {next.map((s) => <View key={s.start} style={{ flex: 1 }}><SlotChip slot={s} sub="Today" onPress={() => live && openSlots(f.id, { unit: String(u), start: String(s.start) })} /></View>)}
              </View>
            ) : later.length > 0 ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {later.map((s) => <View key={s.start} style={{ flex: 1 }}><SlotChip slot={s} sub="Tomorrow" onPress={() => live && openSlots(f.id, { unit: String(u), start: String(s.start), day: '1' })} /></View>)}
              </View>
            ) : <Txt v="caption" muted>Full today</Txt>}
          </View>
        );
      })}
      <Pressy accessibilityRole="button" accessibilityLabel={`View all ${f.name.toLowerCase()}`} onPress={onViewAll}
        style={{ height: 52, borderRadius: radii.pill, backgroundColor: `${c.ink}2E`, borderWidth: 1, borderColor: `${c.ink}26`, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <Txt style={{ fontFamily: font.semibold, color: c.ink }}>View all</Txt>
        <ChevronRight size={18} color={c.ink} />
      </Pressy>
    </Card>
  );
}

type Res = { f: Facility; caps: FacilityCaps; unit: number };

// A filter pill on frosted glass, so it stays readable when photos scroll under it.
function GlassPill(props: React.ComponentProps<typeof Pill>) {
  const { c } = useTheme();
  return (
    <View style={{ borderRadius: radii.lg, overflow: 'hidden' }}>
      <GlassBackdrop radius={radii.lg} frost={60} tint={`${c.surface}99`} />
      <Pill {...props} />
    </View>
  );
}

// A centred section title with a line either side, with room above it.
// A left-aligned section title.
function SectionTitle({ label }: { label: string }) {
  return <Txt v="headline" accessibilityRole="header" style={{ paddingTop: 12 }}>{label}</Txt>;
}

function DividerTitle({ label }: { label: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 28 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
      <Txt v="label" accessibilityRole="header" style={{ textAlign: 'center' }}>{label}</Txt>
      <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
    </View>
  );
}

// An icon and a short text, no box: the facts on a resource card.
function Fact({ icon, label, strong }: { icon: React.ReactNode; label: string; strong?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {icon}
      <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.xs, color: strong ? c.ink : c.muted }}>{label}</Txt>
    </View>
  );
}

// Section 2: one tall card per court, table or pool: a photo (a placeholder until the gym adds one), an availability strip, the details, the next times.
function ResourceCard({ r }: { r: Res }) {
  const { c } = useTheme();
  const { toast } = useOverlay();
  const { f, caps, unit } = r;
  const all = slotsFor(f, caps, 0).filter((s) => s.unit === unit);
  const next = nextOpen(all, unit);
  const photo = photoFor(f.id, unit);
  return (
    <Card variant="tight" gap={0} style={{ padding: 0, overflow: 'hidden', height: 340, ...(Platform.OS === 'web' ? ({ clipPath: `inset(0px round ${radii.card}px)` } as object) : null) }}>
      {/* the photo covers the whole card (a placeholder until the gym adds one); tapping it opens the resource */}
      {/* pressing dims the photo a little; it does not shrink (a shrinking photo would pull away from the card's edges) */}
      <Pressable accessibilityRole="button" accessibilityLabel={`${unitName(f, unit)}, ${f.name}`} onPress={() => open(f.id, { unit: String(unit) })}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.accentSoft, alignItems: 'center', paddingTop: 70 }}>
        {({ pressed }) => (
          <>
            {photo ? <Image accessible={false} source={photo} accessibilityIgnoresInvertColors resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} /> : <FacilityIcon f={f} size={72} color={c.accentText} />}
            {pressed ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: `${c.bg}59` }} /> : null}
          </>
        )}
      </Pressable>
      {/* no panel: the blur grows toward the bottom edge and dissolves into the photo, the text sits on it */}
      {/* like the featured card in the reference: the photo is sharp at the top and melts into a soft, deeply blurred, gently darkened area under the text */}
      <ProgressiveBlur height={200} edge="bottom" strength={2.6} wash="00" hold={0.3} />
      <LinearGradient pointerEvents="none" colors={[`${c.bg}00`, `${c.bg}12`, `${c.bg}3D`, `${c.bg}85`, `${c.bg}C2`, `${c.bg}E0`]} locations={[0, 0.15, 0.35, 0.6, 0.85, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 200 }} />
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 18, gap: 18 }}>
        <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, zIndex: 2 }}>
          <View pointerEvents="none" style={{ flex: 1, gap: 6 }}>
            <Txt v="title">{unitName(f, unit)}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Fact icon={<FacilityIcon f={f} size={14} color={c.muted} />} label={f.name} />
              <View style={{ width: 1, height: 12, backgroundColor: c.muted, opacity: 0.5 }} />
              <Fact icon={<Clock size={14} color={c.muted} />} label={minutesLabel(caps.slotMinutes)} />
            </View>
            {caps.bookingType === 'Shared' ? <Fact icon={<Users size={14} color={c.ink} />} label={`${bookedIn(all)} booked today`} strong /> : null}
          </View>
          <Pressy accessibilityRole="link" accessibilityLabel={`Directions to ${CLUB.name}`} onPress={() => openDirections(() => toast('Could not open maps'))}
            style={{ height: 34, paddingHorizontal: 12, borderRadius: radii.lg, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: `${c.ink}40` }}>
            <GlassBackdrop radius={radii.lg} frost={70} tint={`${c.ink}33`} />
            <View style={{ zIndex: 2 }}><Navigation size={14} color={c.ink} /></View>
            <Txt v="caption" style={{ zIndex: 2, fontFamily: font.semibold, color: c.ink }}>Directions</Txt>
          </Pressy>
        </View>
        <View style={{ gap: 10, zIndex: 2 }}>
          {next.length === 0 ? <Txt v="caption" pointerEvents="none" style={{ fontFamily: font.semibold }}>Full today</Txt> : null}
          {next.length > 0 ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {next.map((s: Slot) => <View key={s.start} style={{ flexBasis: '31%', flexGrow: 0 }}><SlotChip slot={s} glass onPress={() => openSlots(f.id, { unit: String(unit), start: String(s.start) })} /></View>)}
            </View>
          ) : null}
        </View>
      </View>
      {/* a thin edge all round, so the card always has an outline against the page */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radii.card, borderWidth: 1, borderColor: `${c.ink}33` }} />
    </Card>
  );
}

const FADE = 'linear-gradient(to bottom, transparent 0, #000 12px, #000 calc(100% - 22px), transparent 100%)'; // soft edges for the scrolling list in the bookings panel

// Section 3: the glass bar pinned at the bottom. Tapping it opens the bookings right there: the bar grows upward into a glass panel with the same side and bottom spacing.
function BookingsBar() {
  const { c } = useTheme();
  const bookings = useBookings();
  const { bookings: openParam } = useLocalSearchParams<{ bookings?: string }>(); // 'open' when coming from a booking confirmation
  const [openState, setOpenState] = useState(false);
  const open = openState || openParam === 'open';
  const setOpen = (v: boolean) => { setOpenState(v); if (!v && openParam) router.setParams({ bookings: '' }); };
  const [scrolled, setScrolled] = useState(false);
  const insets = useSafeAreaInsets();
  const winH = Dimensions.get('window').height;
  const gymBooks = useAccessMode() === 'view';
  if (bookings.length === 0) return null;
  const b = bookings[0];
  const f = FACILITIES.find((x) => x.id === b.facility);
  const f2 = bookings[1] ? FACILITIES.find((x) => x.id === bookings[1].facility) : undefined;
  const panelH = Math.max(320, Math.min(winH, 844) - insets.top - 82); // from the bar up to the top of the page, over the header (the browser preview window is taller than the phone)
  const shell = { borderRadius: radii.card, overflow: 'hidden' as const, borderWidth: 1, borderColor: `${c.ink}26` };
  if (open) {
    // the bar grows into a glass panel: a dark frosted ground so the list reads, and a soft blur where the list scrolls under the top and bottom edges
    return (
      <>
      {/* a black veil over the page behind the panel; a tap on it closes the panel */}
      <Animated.View entering={FadeIn.duration(duration.fadeIn)} exiting={FadeOut.duration(duration.fadeOut)} style={{ position: 'absolute', left: -40, right: -40, top: -3000, bottom: -400 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close bookings" onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: `${fixed.black}BF` }} />
      </Animated.View>
      <Animated.View entering={FadeInDown.duration(duration.fadeIn + 60)} exiting={FadeOutDown.duration(duration.fadeOut)} style={{ paddingBottom: 4 }}>
        {/* the panel is as tall as its list; once that reaches the page header it stops growing and the list scrolls inside it */}
        <View style={{ maxHeight: panelH, zIndex: 2 }}>
          {/* the list fades out into the glass at both edges (a mask, so there is no band); on a phone the usual blur shows once it has scrolled */}
          <ScrollView showsVerticalScrollIndicator={false} onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 6)} scrollEventThrottle={16}
            style={Platform.OS === 'web' ? ({ maskImage: FADE, WebkitMaskImage: FADE } as any) : undefined} contentContainerStyle={{ gap: 14, paddingTop: 12, paddingBottom: 24 }}>
            <BookingsSheet onClose={() => setOpen(false)} />
          </ScrollView>
          {Platform.OS !== 'web' && scrolled ? <ProgressiveBlur height={36} edge="top" strength={1.2} wash="40" /> : null}
        </View>
      </Animated.View>
      </>
    );
  }
  return (
    <Animated.View entering={FadeInDown.duration(duration.fadeIn)} exiting={FadeOutDown.duration(duration.fadeOut)} style={{ paddingBottom: Math.min(bookings.length - 1, 2) * 10 }}>
    {/* more bookings: the next cards peek out from under this one, each a little narrower, like a stack */}
    {Array.from({ length: Math.min(bookings.length - 1, 2) }).map((_, i, all) => (
      <View key={i} pointerEvents="none" style={{ position: 'absolute', left: 16 * (i + 1), right: 16 * (i + 1), top: 14, bottom: (all.length - 1 - i) * 10, borderRadius: radii.card, borderWidth: 1, borderColor: `${c.ink}59`, backgroundColor: i === 0 ? c.cardLift : c.surface3 }} />
    ))}
    <Pressy accessibilityRole="button" accessibilityLabel={`Your bookings, ${bookings.length} upcoming`} onPress={() => setOpen(true)}
      style={[shell, { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingRight: 16, zIndex: 1 }]}>
      <GlassBackdrop radius={radii.card} frost={40} tint={`${c.surface}D9`} />
      <View style={{ zIndex: 2, width: bookings.length > 1 ? 68 : 52, height: 52 }}>
        {/* the next booking's photo sits behind this one, offset, so the bar reads as more than one booking */}
        {bookings.length > 1 && f2 ? <View style={{ position: 'absolute', left: 16, top: 0, opacity: 0.8 }}><FacilityTile f={f2} unit={bookings[1].unit} size={52} /></View> : null}
        {f ? <FacilityTile f={f} unit={b.unit} size={52} /> : null}
      </View>
      <View style={{ flex: 1, gap: 2, zIndex: 2 }}>
        {gymBooks ? <Txt v="caption" muted>Booked by staff</Txt> : null}
        <Txt numberOfLines={1} style={{ fontFamily: font.semibold }}>{unitTitle(f!, b.unit)}</Txt>
        <Txt v="caption" numberOfLines={1} style={{ color: c.accentText, fontFamily: font.medium }}>{`${dayLabel(b.dayOffset)} · ${clock(b.start)}`}</Txt>
      </View>
            <View style={{ zIndex: 2 }}><ChevronUp size={20} color={c.muted} /></View>
    </Pressy>
    </Animated.View>
  );
}

export default function Facilities() {
  const plans = useClubMemberships();
  const bookings = useBookings();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [facility, setFacility] = useState<FacilityId | 'all'>('all');
  const included = FACILITIES.filter((f) => accessFor(f.id, plans).included);
  const locked = lockedFacilities(plans);
  const resources: Res[] = included.flatMap((f) => {
    const caps = accessFor(f.id, plans).caps!;
    return Array.from({ length: f.units }, (_, i) => ({ f, caps, unit: i + 1 }));
  }).filter((r) => (facility === 'all' || r.f.id === facility));
  return (
    <SubPage title="My Facilities" fallback="/gym" blurReach={24} blurStrength={1.8} right={<RoundBtn label="My bookings and history" onPress={() => router.push('/profile/booking-history')} glass><CalendarClock size={20} color={c.ink} /></RoundBtn>} floatingFooter={bookings.length > 0} footer={bookings.length > 0 ? <BookingsBar /> : undefined}>
      {included.length > 0 ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
            {FACILITIES.map((f) => {
              const a = accessFor(f.id, plans);
              return <FacilityCard key={f.id} f={f} caps={a.caps ?? OFFER_CAPS[f.id]} live={a.included} onViewAll={() => { if (a.included) open(f.id); }} />;
            })}
          </ScrollView>
        </>
      ) : null}
      {locked.length > 0 ? (
        <>
          <SectionTitle label="More at the gym" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
            {locked.map((f) => <DiscoverCard key={f.id} f={f} />)}
          </ScrollView>
          <Button kind="secondary" label="Explore Plans" onPress={() => router.push('/gym/more-facilities')} />
        </>
      ) : null}
      {included.length > 0 ? (
        <>
          <DividerTitle label="BROWSE ALL RESOURCES" />
          {/* the filter row stays under the header while the resources scroll beneath it (web: CSS sticky; the header is 44 px plus its padding and the safe area) */}
          <View style={[{ marginHorizontal: -16, paddingVertical: 8, zIndex: 5 }, Platform.OS === 'web' ? ({ position: 'sticky', top: insets.top + 64 } as object) : null]}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
              <GlassPill label="All" on={facility === 'all'} onPress={() => setFacility('all')} />
              {included.map((f) => <GlassPill key={f.id} label={f.name} on={facility === f.id} onPress={() => setFacility(facility === f.id ? 'all' : f.id)} />)}
            </ScrollView>
          </View>
          {resources.map((r) => <ResourceCard key={`${r.f.id}-${r.unit}`} r={r} />)}
        </>
      ) : null}
    </SubPage>
  );
}
