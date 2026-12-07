import React, { useEffect, useRef, useState } from 'react';
import { useStartWorkout } from '@/features/workout/StartSheet';
import { ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Check, MapPin, LocateOff } from '@/lib/icons';
import { FacilityTile } from '@/features/facilities/FacilityTile';
import { BookingsSheet } from '@/features/facilities/BookingsSheet';
import { dayLabel, useBookings } from '@/features/facilities/bookings';
import { facilityById } from '@/features/facilities/data';
import { clock, unitName } from '@/features/facilities/slots';
import { Pressy, Txt } from '@/components/ui';
import { Glow, PillBtn } from '@/components/bits';
import { useNavHidden } from '@/components/FloatingTabBar';
import { useOverlay } from '@/components/Overlay';
import { fmtT } from '@/lib/data';
import { useDomain, workoutState } from '@/lib/domain';
import { useLogsPaused } from '@/lib/logGate';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { haptic } from '@/lib/haptics';
import { mmss, useNow } from '@/lib/useNow';
import { ciTime } from './WeekCard';
import { useCheckIn } from '@/features/checkin/useCheckIn';
import { elapsedMin, limitOf } from '@/features/checkin/logic';
import { radii, fontSizes, fixed } from '@/design-system/tokens';
import { IconBadge } from '@/design-system/primitives/IconBadge';
import { FadeIn } from '@/design-system/primitives/FadeIn';

export type CiMode = 'none' | 'here' | 'near' | 'in' | 'out' | 'off';
export function useCiMode(): CiMode {
  const { d } = useDomain();
  if (d.session || !d.hasGym) return 'none';
  if (d.ciOut) return 'out';
  if (d.ciStart != null || ciTime(d) != null) return 'in';
  return d.ci === 'At the gym' ? 'here' : d.ci === 'Near (25 m)' ? 'near' : d.ci === 'Location off' ? 'off' : 'none';
}

// Floats above the tab bar and follows it down when the nav hides on scroll.
function Floating({ children, lift = 0 }: { children: React.ReactNode; lift?: number }) {
  const insets = useSafeAreaInsets();
  const hidden = useNavHidden();
  const navBottom = Math.max(insets.bottom - 6, 14);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: (hidden?.value ?? 0) * 20 }] }));
  return (
    <FadeIn style={[{ position: 'absolute', left: 16, right: 16, bottom: navBottom + 74 + lift, zIndex: 4 }, a]}>
      {children}
    </FadeIn>
  );
}

const BAR = { height: 52, borderRadius: radii.xl, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 12, paddingRight: 6, shadowColor: fixed.shadow, shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 3 } as const;

function MiniWorkout() {
  const { d } = useDomain();
  const now = useNow(true, 500);
  const s = d.session!;
  const resting = s.rest && s.rest.endAt > now;
  return (
    <Pressy accessibilityRole="button" accessibilityLabel="Leg workout in progress, resume" onPress={() => router.push('/workout')} scaleTo={0.98} style={[BAR, { backgroundColor: fixed.dark }]}>
      <Glow />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.md, color: fixed.white }}>Leg workout in progress</Txt>
        <Txt style={{ fontFamily: font.mono, fontSize: fontSizes.xs, color: 'rgba(255,255,255,0.7)' }}>{resting ? `Rest ${mmss((s.rest!.endAt - now) / 1000)}` : mmss(((s.pausedAt ?? now) - s.startAt) / 1000).padStart(5, '0')}</Txt>
      </View>
      <View style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, backgroundColor: fixed.white, justifyContent: 'center' }}><Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.sm, color: fixed.dark }}>Resume</Txt></View>
    </Pressy>
  );
}

function CheckInItem() {
  const { c } = useTheme();
  const { d, set } = useDomain();
  const { toast } = useOverlay();
  const startWorkout = useStartWorkout();
  const A = useCheckIn();
  const mode = useCiMode();
  const paused = useLogsPaused();
  const now = useNow(mode === 'in', 15000);
  if (d.session) return <MiniWorkout />;
  const st = workoutState(d);
  // the workout is done for today: no nudge to check in; a member who is checked in still sees the timer and Check out
  if (mode === 'none' || paused || (st === 'done' && mode !== 'in')) return null;
  const at = ciTime(d);
  let bg: string = c.surface, fg: string = c.ink, icBg: string = c.surface2, title = '', sub = '', btn = '', act: (() => void) | null = null, border = true;
  let icon = <MapPin size={17} color={fg} />;
  let chip = '';
  let progress: number | null = null;
  let open: (() => void) | null = () => router.push('/checkin');
  let pillTone: 'ink' | 'white' | 'soft' = 'ink';
  if (mode === 'here' || mode === 'near') {
    const here = mode === 'here';
    if (here) icBg = c.accentSoft;
    title = here ? 'You made it to Wulf Fitness' : 'Almost at Wulf Fitness';
    sub = here ? 'You are inside the check-in area' : 'You are 25 m away. Check-in opens at 20 m.';
    btn = here ? 'Check in' : 'Map';
    pillTone = here ? 'ink' : 'soft';
    act = () => router.push('/checkin');
  } else if (mode === 'in') {
    icBg = c.goodSoft; pillTone = 'soft';
    const mins = Math.max(0, Math.floor(elapsedMin(d, now)));
    title = 'You are checked in';
    chip = `${mins} min`;
    progress = Math.min(1, mins / limitOf(d));
    sub = `Since ${fmtT(at!).full}. ${st === 'todo' ? 'Leg workout is next.' : st === 'done' ? 'Workout done.' : 'Rest day.'}`;
    if (st === 'todo') { btn = 'Start workout'; act = () => startWorkout(); }
    else { btn = 'Check out'; act = A.checkOut; }
    icon = <Check size={16} strokeWidth={2.6} color={c.good} />;
  } else if (mode === 'out') {
    bg = c.surface; icBg = c.goodSoft;
    const o = d.ciOut!;
    title = `You checked out at ${fmtT(o.at).full}`;
    sub = `${o.mins} minutes at the gym.${o.auto === 'time' ? ' Checked out automatically.' : o.auto === 'left' ? ' You left the gym.' : ''}`;
    icon = <Check size={17} strokeWidth={2.6} color={c.good} />;
  } else {
    title = 'Location is off'; sub = 'Turn it on to check in, or ask the front desk to mark you.'; btn = 'Turn on'; open = null;
    act = () => { set({ ci: 'At the gym' }); haptic.success(); toast('Location on. We only check it while the app is open'); };
    icon = <LocateOff size={17} color={fg} />;
  }
  const label = `${title}${chip ? ` ${chip}` : ""}. ${sub}`;
  return (
    <>
      <View accessibilityRole="summary" style={[BAR, { backgroundColor: bg }, border && { borderWidth: 1, borderColor: fixed.white + '2E' }]}>
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radii.xl, backgroundColor: fixed.white + '14' }} />
        <Pressy accessibilityRole={open ? 'button' : undefined} accessibilityLabel={label} disabled={!open} onPress={open ?? undefined} scaleTo={0.98} haptics={false} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10, height: 52 }}>
          <IconBadge size={32} radius={radii.md} bg={icBg}>{icon}</IconBadge>
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Txt numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: fontSizes.md, color: fg, flexShrink: 1 }}>{title}</Txt>
              {!!chip && (
                <View style={{ height: 20, paddingHorizontal: 8, borderRadius: radii.sm, backgroundColor: c.goodSoft, justifyContent: 'center' }}>
                  <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.xs2, lineHeight: 15, color: c.good }}>{chip}</Txt>
                </View>
              )}
            </View>
            <Txt numberOfLines={1} style={{ fontSize: fontSizes.xs, color: fg, opacity: 0.72 }}>{sub}</Txt>
          </View>
        </Pressy>
        {btn && act ? <PillBtn h={36} label={btn} tone={pillTone} onPress={act} style={{ paddingHorizontal: 14 }} /> : null}
        {progress != null && (
          <View pointerEvents="none" style={{ position: 'absolute', left: 18, right: 18, bottom: 0, height: 3, borderRadius: radii.xs, backgroundColor: c.goodSoft, overflow: 'hidden' }}>
            <View style={{ width: `${Math.round(progress * 100)}%`, height: '100%', backgroundColor: c.good }} />
          </View>
        )}
      </View>
    </>
  );
}

// Whether the check-in / workout bar has anything to say right now (the same rules as the bar itself).
function useCheckInShown(): boolean {
  const { d } = useDomain();
  const mode = useCiMode();
  const paused = useLogsPaused();
  if (d.session) return true;
  const st = workoutState(d);
  return !(mode === 'none' || paused || (st === 'done' && mode !== 'in'));
}

// The member's next facility booking, as a bar like the check-in one. Tapping the bar opens the facilities; Manage opens the bookings.
function BookingItem() {
  const { c } = useTheme();
  const { openSheet } = useOverlay();
  const next = useBookings()[0];
  const f = next ? facilityById(next.facility) : undefined;
  if (!next || !f) return null;
  const when = `${dayLabel(next.dayOffset)} · ${clock(next.start)}`;
  return (
    <View accessibilityRole="summary" style={[BAR, { backgroundColor: c.surface, borderWidth: 1, borderColor: fixed.white + '2E' }]}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radii.xl, backgroundColor: fixed.white + '14' }} />
      <Pressy accessibilityRole="button" accessibilityLabel={`Next booking: ${f.name}, ${unitName(f, next.unit)}, ${when}`} onPress={() => router.push('/gym/facilities')} scaleTo={0.98} haptics={false} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <FacilityTile f={f} unit={next.unit} size={32} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: fontSizes.md, color: c.ink }}>{`${f.name} · ${unitName(f, next.unit)}`}</Txt>
          <Txt numberOfLines={1} style={{ fontSize: fontSizes.xs, color: c.accentText }}>{`Next booking · ${when}`}</Txt>
        </View>
      </Pressy>
      <PillBtn h={36} label="Manage" tone="soft" onPress={() => openSheet(<BookingsSheet />, { label: 'Your bookings' })} style={{ paddingHorizontal: 14 }} />
    </View>
  );
}

// The bars above the tab bar. With the check-in (or workout) bar and a booking bar both, they sit side by side and slide: the second peeks in at the edge.
export function CheckInBar({ lift = 0 }: { lift?: number } = {}) {
  const showCi = useCheckInShown();
  const hasBooking = useBookings().length > 0;
  const [w, setW] = useState(0);
  const scroller = useRef<ScrollViewInstance>(null);
  const at = useRef(0); // which bar is showing
  const pausedUntil = useRef(0); // the member is swiping: leave the bars alone for a while
  const both = showCi && hasBooking;
  const item = Math.max(0, w - 20);
  // the bars change on their own every few seconds, back and forth, until the member takes over
  useEffect(() => {
    if (!both || item === 0) return;
    const t = setInterval(() => {
      if (Date.now() < pausedUntil.current) return;
      at.current = at.current === 0 ? 1 : 0;
      scroller.current?.scrollTo({ x: at.current * (item + 8), animated: true });
    }, 4500);
    return () => clearInterval(t);
  }, [both, item]);
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => { at.current = e.nativeEvent.contentOffset.x > (item + 8) / 2 ? 1 : 0; };
  if (!showCi && !hasBooking) return null;
  if (!(showCi && hasBooking)) return <Floating lift={lift}>{showCi ? <CheckInItem /> : <BookingItem />}</Floating>;
  return (
    <Floating lift={lift}>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w > 0 ? (
          <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} snapToInterval={item + 8} decelerationRate="fast" onScrollBeginDrag={() => { pausedUntil.current = Date.now() + 9000; }} onMomentumScrollEnd={settle} scrollEventThrottle={64} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            <View style={{ width: item }}><CheckInItem /></View>
            <View style={{ width: item }}><BookingItem /></View>
          </ScrollView>
        ) : <View style={{ height: 52 }} />}
      </View>
    </Floating>
  );
}

/** The next-booking bar floating above the tab bar on its own (the Gym page). Nothing when there is no upcoming booking. */
export function BookingBar() {
  const has = useBookings().length > 0;
  if (!has) return null;
  return <Floating><BookingItem /></Floating>;
}
