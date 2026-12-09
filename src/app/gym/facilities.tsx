import React, { useState } from 'react';
import { Dimensions, Image, Platform, Pressable, ScrollView, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { illustrationFor, photoFor } from '@/features/facilities/photos';
import { router, useLocalSearchParams } from 'expo-router';
import { FacilityTile } from '@/features/facilities/FacilityTile';
import { CalendarClock, ChevronRight, CircleCheck, Lock, Ticket, ChevronUp, Clock, Navigation, Users } from '@/lib/icons';
import { CLUB, openDirections } from '@/features/facilities/location';
import { font, fontSizes, radii, round } from '@/design-system/tokens';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { Pill } from '@/design-system/primitives/Pill';
import { RoundBtn } from '@/components/bits';
import { Pressy } from '@/design-system/primitives/Pressy';
import { Card } from '@/design-system/primitives/Card';
import { GlassBackdrop, ProgressiveBlur } from '@/design-system/primitives/Glass';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { duration } from '@/design-system/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Hint, SubPage } from '@/features/progress/parts';
import { FACILITIES, accessFor, minutesLabel, unitsLine, type Facility, type FacilityCaps, type FacilityId } from '@/features/facilities/data';
import { FacilityIcon } from '@/features/facilities/FacilityIcon';
import { SlotChip } from '@/features/facilities/SlotChip';
import { BookingsSheet } from '@/features/facilities/BookingsSheet';
import { dayLabel, useBookings } from '@/features/facilities/bookings';
import { bookedIn, clock, nextOpen, slotsFor, unitName, type Slot } from '@/features/facilities/slots';
import { useClubMemberships } from '@/features/gym/memberships';
import { ABOUT } from '@/features/facilities/about';
import { useRequestFor } from '@/features/facilities/requests';
import { useAccessMode } from '@/features/facilities/access';

const open = (id: string, extra?: Record<string, string>) => router.push({ pathname: '/gym/facility', params: { id, ...extra } });
const openSlots = (id: string, extra?: Record<string, string>) => router.push({ pathname: '/gym/facility-slots', params: { id, ...extra } });
const bleed = { marginHorizontal: -16 } as const;

type Res = { f: Facility; caps: FacilityCaps; unit: number };

// Section 1: one card per facility the plan includes (the ones it does not include are not listed). Each resource with its next open times, then View all.
function FacilityCard({ f, caps, onViewAll, full }: { f: Facility; caps: FacilityCaps; onViewAll: () => void; /** The only card on the page: it takes the whole width instead of leaving a gap beside it. */ full?: boolean }) {
  const { c } = useTheme();
  const all = slotsFor(f, caps, 0);
  const openCount = all.filter((s) => s.left > 0).length;
  const units = Array.from({ length: Math.min(f.units, 2) }, (_, i) => i + 1);
  const art = illustrationFor(f.id);
  const tint = f.id === 'tabletennis' ? c.cAct : f.id === 'badminton' ? c.cNutri : c.cWater;
  return (
    <Card variant="tight" gap={14} style={{ ...(full ? null : { width: 288 }), overflow: 'hidden' }}>
      {/* the top of the card: a soft tint with the 3D illustration reaching into the corner */}
      {/* a colour per facility: it fades out down the card (so no hard edge at the bottom) and, with the card colour laid from the left, out to the left too */}
      <LinearGradient pointerEvents="none" colors={[`${tint}66`, `${tint}44`, `${tint}26`, `${tint}10`, `${tint}00`]} locations={[0, 0.3, 0.55, 0.8, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 170 }} />
      <LinearGradient pointerEvents="none" start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} colors={[`${c.cardLift}F2`, `${c.cardLift}A6`, `${c.cardLift}40`, `${c.cardLift}00`]} locations={[0, 0.3, 0.6, 0.9]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 170 }} />
      {art ? <Image source={art} resizeMode="contain" pointerEvents="none" style={{ position: 'absolute', top: 8, right: 0, width: 156, height: 104 }} /> : null}
      <View style={{ minHeight: 80, justifyContent: 'center', paddingRight: 120, gap: 2 }}>
        <Txt v="headline" accessibilityRole="header">{f.name}</Txt>
        <Txt v="caption" muted>{openCount > 0 ? 'slots available today' : 'No slots left today'}</Txt>
      </View>
      {units.map((u) => {
        const next = nextOpen(all, u);
        // where nothing is left today: tomorrow's first open times, each with a Tomorrow tag under the time
        const later = next.length === 0 ? nextOpen(slotsFor(f, caps, 1), u, 3) : [];
        const photo = photoFor(f.id, u);
        return (
          <View key={u} style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 52, height: 52, borderRadius: radii.md, overflow: 'hidden', backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                {photo ? <Image source={photo} resizeMode="cover" style={{ width: 52, height: 52 }} /> : <FacilityIcon f={f} size={22} color={c.muted} />}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt numberOfLines={1} style={{ fontFamily: font.semibold }}>{unitName(f, u)}</Txt>
                <Txt v="caption" muted numberOfLines={1}>{`${caps.bookingType} · ${minutesLabel(caps.slotMinutes)}`}</Txt>
              </View>
            </View>
            {next.length > 0 ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {next.map((s) => <View key={s.start} style={{ flex: 1 }}><SlotChip slot={s} sub="Today" onPress={() => openSlots(f.id, { unit: String(u), start: String(s.start) })} /></View>)}
              </View>
            ) : later.length > 0 ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {later.map((s) => <View key={s.start} style={{ flex: 1 }}><SlotChip slot={s} sub="Tomorrow" onPress={() => openSlots(f.id, { unit: String(u), start: String(s.start), day: '1' })} /></View>)}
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

// A facility the member's plan does not include: the same card as the ones above, but quiet, with a lock. It opens the facility's page, where it can be requested.
function LockedCard({ f }: { f: Facility }) {
  const { c } = useTheme();
  const req = useRequestFor(f.id);
  const art = illustrationFor(f.id);
  const photo = photoFor(f.id, 1);
  const about = ABOUT[f.id];
  return (
    <Pressy accessibilityRole="button" accessibilityLabel={`${f.name}, not in your plan. ${req ? 'Request sent' : 'See details'}`} onPress={() => router.push({ pathname: '/gym/facility', params: { id: f.id } })} scaleTo={0.98}
      style={{ width: 248, borderRadius: radii.lg, overflow: 'hidden', backgroundColor: c.surface2 }}>
      {/* the photo, with the lock in its corner (a tick once requested); the panel below rises over its bottom edge with rounded top corners */}
      <View style={{ height: 150, alignItems: 'center', justifyContent: 'center' }}>
        {photo ? <Image source={photo} accessibilityIgnoresInvertColors resizeMode="cover" pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} />
          : art ? <Image source={art} resizeMode="contain" pointerEvents="none" style={{ width: 130, height: 90, opacity: 0.6 }} /> : <FacilityIcon f={f} size={44} color={c.muted} />}
        <View style={{ position: 'absolute', top: 10, left: 10, width: 32, height: 32, borderRadius: round(32), overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          <GlassBackdrop radius={16} frost={70} tint={`${c.ink}33`} />
          <View style={{ zIndex: 2 }}>{req ? <CircleCheck size={15} color={c.ink} /> : <Lock size={15} color={c.ink} />}</View>
        </View>
      </View>
      <View style={{ marginTop: -18, borderTopLeftRadius: radii.lg, borderTopRightRadius: radii.lg, backgroundColor: c.cardLift, paddingHorizontal: 14, paddingTop: 16, paddingBottom: 14, gap: 8 }}>
        <Txt v="headline" numberOfLines={1} accessibilityRole="header">{f.name}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Fact icon={<FacilityIcon f={f} size={14} color={c.muted} />} label={unitsLine(f)} />
          <View style={{ width: 1, height: 12, backgroundColor: c.muted, opacity: 0.5 }} />
          <Fact icon={<Clock size={14} color={c.muted} />} label={about.hours.replace('Open daily ', '')} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 2 }}>
          <Ticket size={14} color={c.accentText} />
          <Txt v="caption" numberOfLines={1} style={{ flex: 1, fontFamily: font.semibold, color: c.accentText }}>{req ? 'The gym will be in touch' : 'Request to add it to your plan'}</Txt>
          <ChevronRight size={14} color={c.accentText} />
        </View>
      </View>
    </Pressy>
  );
}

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
function SectionTitle({ label }: { label: string }) {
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
            {photo ? <Image source={photo} accessibilityIgnoresInvertColors resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} /> : <FacilityIcon f={f} size={72} color={c.accentText} />}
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
  const tall = bookings.length > 2;
  const panelH = Math.max(320, Math.min(winH, 844) - insets.top - 82); // from the bar up to the top of the page, over the header (the browser preview window is taller than the phone)
  const shell = { borderRadius: radii.card, overflow: 'hidden' as const, borderWidth: 1, borderColor: `${c.ink}26` };
  if (open) {
    // the bar grows into a glass panel: a dark frosted ground so the list reads, and a soft blur where the list scrolls under the top and bottom edges
    return (
      <Animated.View entering={FadeInDown.duration(duration.fadeIn + 60)} exiting={FadeOutDown.duration(duration.fadeOut)} style={[shell, { paddingHorizontal: 12, paddingBottom: 12, paddingTop: 6 }]}>
        <GlassBackdrop radius={radii.card} frost={60} tint={`${c.surface}8C`} />
        {/* up to 2 bookings the panel is as tall as its list, no scroll; from 3 it opens up to the top of the page and the list scrolls inside it */}
        {tall ? (
          <View style={{ height: panelH, zIndex: 2 }}>
            {/* the list fades out into the glass at both edges (a mask, so there is no band); on a phone the usual blur shows once it has scrolled */}
            <ScrollView showsVerticalScrollIndicator={false} onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 6)} scrollEventThrottle={16}
              style={Platform.OS === 'web' ? ({ maskImage: FADE, WebkitMaskImage: FADE } as any) : undefined} contentContainerStyle={{ gap: 14, paddingTop: 12, paddingBottom: 24 }}>
              <BookingsSheet onClose={() => setOpen(false)} />
            </ScrollView>
            {Platform.OS !== 'web' && scrolled ? <ProgressiveBlur height={36} edge="top" strength={1.2} wash="40" /> : null}
          </View>
        ) : (
          <View style={{ gap: 14, zIndex: 2, paddingVertical: 4 }}>
            <BookingsSheet onClose={() => setOpen(false)} />
          </View>
        )}
      </Animated.View>
    );
  }
  return (
    <Animated.View entering={FadeInDown.duration(duration.fadeIn)} exiting={FadeOutDown.duration(duration.fadeOut)}>
    <Pressy accessibilityRole="button" accessibilityLabel={`Your bookings, ${bookings.length} upcoming`} onPress={() => setOpen(true)}
      style={[shell, { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingRight: 16 }]}>
      <GlassBackdrop radius={radii.card} frost={40} tint={`${c.surface}D9`} />
      <View style={{ zIndex: 2 }}>{f ? <FacilityTile f={f} unit={b.unit} size={52} /> : null}</View>
      <View style={{ flex: 1, gap: 2, zIndex: 2 }}>
        {gymBooks ? <Txt v="caption" muted>Booked by staff</Txt> : null}
        <Txt numberOfLines={1} style={{ fontFamily: font.semibold }}>{`${f?.name} · ${unitName(f!, b.unit)}`}</Txt>
        <Txt v="caption" numberOfLines={1} style={{ color: c.accentText, fontFamily: font.medium }}>{`${dayLabel(b.dayOffset)} · ${clock(b.start)}${bookings.length > 1 ? ` · +${bookings.length - 1} more` : ''}`}</Txt>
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
  const locked = FACILITIES.filter((f) => !accessFor(f.id, plans).included);
  const resources: Res[] = included.flatMap((f) => {
    const caps = accessFor(f.id, plans).caps!;
    return Array.from({ length: f.units }, (_, i) => ({ f, caps, unit: i + 1 }));
  }).filter((r) => (facility === 'all' || r.f.id === facility));
    return (
    <SubPage title="My Facilities" fallback="/gym" blurReach={24} blurStrength={1.8} right={<RoundBtn label="My bookings and history" onPress={() => router.push('/profile/booking-history')} glass><CalendarClock size={20} color={c.ink} /></RoundBtn>} floatingFooter={bookings.length > 0} footer={bookings.length > 0 ? <BookingsBar /> : undefined}>
      {included.length === 0 ? <Hint>Facilities come with a Club membership. Ask the staff to add one.</Hint> : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
            {included.map((f) => <FacilityCard key={f.id} f={f} caps={accessFor(f.id, plans).caps!} onViewAll={() => open(f.id)} />)}
          </ScrollView>
          {locked.length > 0 ? (
            <>
              <SectionTitle label="ADD TO YOUR PLAN" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
                {locked.map((f) => <LockedCard key={f.id} f={f} />)}
              </ScrollView>
            </>
          ) : null}
          <SectionTitle label="BROWSE ALL RESOURCES" />
          {/* the filter row stays under the header while the resources scroll beneath it (web: CSS sticky; the header is 44 px plus its padding and the safe area) */}
          <View style={[{ marginHorizontal: -16, paddingVertical: 8, zIndex: 5 }, Platform.OS === 'web' ? ({ position: 'sticky', top: insets.top + 64 } as object) : null]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            <GlassPill label="All" on={facility === 'all'} onPress={() => setFacility('all')} />
            {included.map((f) => <GlassPill key={f.id} label={f.name} on={facility === f.id} onPress={() => setFacility(facility === f.id ? 'all' : f.id)} />)}
          </ScrollView>
          </View>
          {resources.map((r) => <ResourceCard key={`${r.f.id}-${r.unit}`} r={r} />)}
          {resources.length === 0 ? <Hint>Nothing matches this filter.</Hint> : null}
        </>
      )}
    </SubPage>
  );
}
