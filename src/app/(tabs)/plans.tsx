/* eslint-disable react-hooks/set-state-in-effect -- the effect resets local state when its input changes, as designed */
import React, { useEffect, useRef, useState } from 'react';
import { useLogsPaused } from '@/lib/logGate';
import { ScrollView, View, type ScrollViewInstance, type ViewInstance } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAnimatedReaction, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Donut, Dumbbell, Lock, MoreHorizontal, Moon, UtensilsCrossed } from '@/lib/icons';
import { TabScreen } from '@/components/TabScreen';
import { GymHeader } from '@/components/GymHeader';
import { Pressy, Row, Segmented, Txt } from '@/components/ui';
import { IconButton } from '@/design-system/primitives/Button';
import { useOverlay } from '@/components/Overlay';
import { basePlans, TODAY_IDX } from '@/lib/data';
import { mealLog, useDomain } from '@/lib/domain';
import { MEALS } from '@/lib/data';
import { useScenarios } from '@/lib/store';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { StickyEdit, StickyLog, StickyStart, useCanEdit, useCanLog, useCanStart, WorkoutPlan } from '@/features/plans/WorkoutPlan';
import { DietPlan } from '@/features/plans/DietPlan';
import { DietMenuSheet, PlanMenuSheet } from '@/features/plans/Sheets';
import { applyCoachUpdate, COACH_HL } from '@/features/plans/content';
import { haptic } from '@/lib/haptics';
import { DAYL, dayDate, dateOf, monthOf, dayWorkouts, Diet, relDay, resetPlans, setP, usePlans } from '@/features/plans/store';
import { StickyDietEdit, usePastDayLogged } from '@/features/plans/PastDiet';
import { PlansCalendarSheet } from '@/features/plans/PlansCalendarSheet';
import { DayTimeline } from '@/features/plans/DayTimeline';
import { radii, fontSizes, round } from '@/design-system/tokens';
import { Callout } from '@/design-system/primitives/Callout';
import { IconBadge } from '@/design-system/primitives/IconBadge';
import { FadeIn } from '@/design-system/primitives/FadeIn';
import { CheckInBar } from '@/features/today/CheckInBar';

const JUMP: [string, number][] = [['Today (Wed)', TODAY_IDX], ['Past day (Mon)', 0], ['Rest day (Tue)', 1], ['Future (Thu)', 3]];

const WEEKS = [-2, -1, 0, 1, 2, 3]; // two back, this week, three ahead
const CARD_W = 54, CARD_H = 72, MONTH_W = 44, MONTH_SPACE = 6, GAP = 6; // the day cards are 54 by 72; the month card has a little more room on both sides

// Every day of those weeks in one row, with a month card (NOV, DEC) where a new month starts. x is where each one begins, to scroll a week to the left edge.
type StripItem = { k: 'month'; label: string; x: number } | { k: 'day'; wk: number; i: number; x: number };
const STRIP: StripItem[] = (() => {
  const out: StripItem[] = [];
  let x = 0, last = -1;
  for (const wk of WEEKS) for (let i = 0; i < 7; i++) {
    const dt = dayDate(i, wk);
    if (dt.getMonth() !== last) { out.push({ k: 'month', label: dt.toLocaleString('en-US', { month: 'short' }).toUpperCase(), x }); x += MONTH_W + 2 * MONTH_SPACE + GAP; last = dt.getMonth(); }
    out.push({ k: 'day', wk, i, x }); x += CARD_W + GAP;
  }
  return out;
})();
const weekX = (wk: number) => (STRIP.find((it) => it.k === 'day' && it.wk === wk && it.i === 0)?.x ?? 0);
const range = (wk: number) => { const a = dayDate(0, wk), z = dayDate(6, wk); const m = (d: Date) => d.toLocaleString('en-US', { month: 'short' }); return `${a.getDate()} ${m(a)} to ${z.getDate()} ${m(z)}`; };

// The week as a row of day cards you can scroll, with the week's dates above it, arrows to move a week and a calendar behind the dates.
function DayStrip() {
  const { c } = useTheme();
  const { d } = useDomain();
  const { p } = usePlans();
  const { openSheet } = useOverlay();
  const isW = p.seg === 'workout';
  const paused = useLogsPaused();
  const pastLogged = usePastDayLogged();
  const ref = useRef<ScrollViewInstance>(null);
  const [ready, setReady] = useState(false);
  // the strip follows the week on screen: on first layout, and whenever the week changes (arrows, calendar, a deep link)
  useEffect(() => { const t = setTimeout(() => ref.current?.scrollTo({ x: weekX(p.week), animated: ready }), 30); return () => clearTimeout(t); }, [p.week, ready]);
  const go = (step: number) => { const k = WEEKS.indexOf(p.week) + step; if (k < 0 || k >= WEEKS.length) return; haptic.tick(); setP({ week: WEEKS[k], wi: -1 }); };
  const first = p.week <= WEEKS[0], lastWeek = p.week >= WEEKS[WEEKS.length - 1];
  return (
    <View style={{ marginBottom: 12, gap: 12 }}>
      <Row style={{ justifyContent: 'space-between', paddingHorizontal: 4 }}>
        <Pressy accessibilityRole="button" accessibilityLabel={`${range(p.week)}. Open the calendar`} onPress={() => openSheet(<PlansCalendarSheet />, { label: 'Pick a day' })} scaleTo={0.97} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 }}>
          <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.xl, lineHeight: 28 }}>{range(p.week)}</Txt>
          <ChevronDown size={18} color={c.muted} />
        </Pressy>
        <Row style={{ gap: 8 }}>
          <IconButton label="Earlier week" onPress={() => go(-1)} disabled={first} size={44} radius={radii.pill}><ChevronLeft size={20} color={first ? c.muted : c.ink} /></IconButton>
          <IconButton label="Later week" onPress={() => go(1)} disabled={lastWeek} size={44} radius={radii.pill}><ChevronRight size={20} color={lastWeek ? c.muted : c.ink} /></IconButton>
        </Row>
      </Row>
      <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Days, scroll for earlier or later weeks" onLayout={() => setReady(true)} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: GAP }}>
        {STRIP.map((it) => {
          if (it.k === 'month') {
            return (
              <View key={'m' + it.x} accessible accessibilityLabel={it.label} style={{ width: MONTH_W, height: CARD_H, marginHorizontal: MONTH_SPACE, borderRadius: radii.md, backgroundColor: c.surface3, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                <Txt style={{ width: CARD_H, textAlign: 'center', transform: [{ rotate: '-90deg' }], fontFamily: font.semibold, fontSize: fontSizes.sm, lineHeight: 19, letterSpacing: 1.5, color: c.muted }}>{it.label}</Txt>
              </View>
            );
          }
          const { wk, i } = it;
          const pw = { ...p, week: wk };
          const list = dayWorkouts(d, pw, i);
          const plan = list[0] ?? null;
          const allDone = list.length > 0 && list.every((x) => !!x.done); // a day is logged when every workout of it is
          const on = i === p.day && wk === p.week;
          const isToday = wk === 0 && i === TODAY_IDX;
          const rel = Math.sign(wk * 7 + i - TODAY_IDX);
          // workout: a check when logged, a moon on a rest day. diet: a check once a meal is logged, a doughnut when there is no diet plan, a blue dot for a planned day
          const dietLogged = !isW && !p.noPlan && (rel < 0 ? pastLogged(wk, i) : rel === 0 && wk === 0 ? MEALS.some((m) => mealLog(d, m.id).at != null) : false);
          const dot = isW ? (plan ? c.accent : 'transparent') : !p.noPlan ? c.accent : 'transparent';
          const logged = isW && allDone;
          const locked = isW && paused && !!plan && !allDone;
          const missed = (isW ? !!plan && !allDone && rel < 0 && wk === 0 : !p.noPlan && !dietLogged && rel < 0) && !paused;
          const rest = isW && !plan;
          const noDiet = !isW && p.noPlan;
          return (
            <Pressy key={`${wk}:${i}`} accessibilityRole="button" accessibilityState={{ selected: on }}
              accessibilityLabel={`${DAYL[i]} ${dateOf(i, wk)} ${monthOf(i, wk)}${isToday ? ', today' : ''}${isW ? (plan ? `${locked ? '' : ', ' + plan.name}${logged ? ', logged' : locked ? ', locked' : missed ? ', not logged' : ''}` : ', rest day') : ''}`}
              onPress={() => setP({ day: i, week: wk, wi: -1 })} scaleTo={0.94}
              style={{ width: CARD_W, height: CARD_H, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: on ? c.ink : c.surface2, borderWidth: isToday ? 1.5 : 0, borderColor: c.accent }}>
              <Txt style={{ fontSize: fontSizes.xs2, lineHeight: 14, color: on ? c.bg : c.muted }}>{DAYL[i]}</Txt>
              <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, lineHeight: 24, color: on ? c.bg : c.ink }}>{dateOf(i, wk)}</Txt>
              {/* the mark under the date always gets the same 16 px slot, so a check, a lock or a dot never moves the numbers */}
              <View style={{ height: 16, minWidth: 16, alignItems: 'center', justifyContent: 'center' }}>
                {locked ? <Lock size={11} color={c.muted} />
                : logged || dietLogged ? <IconBadge size={14} bg={c.good}><Check size={9} color={c.bg} strokeWidth={4} /></IconBadge>
                : rest ? <Moon size={12} color={on ? c.bg : c.muted} />
                : noDiet ? <Donut size={12} color={on ? c.bg : c.muted} />
                : missed ? <View style={{ width: 12, height: 12, borderRadius: round(12), borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.warn }} />
                : <View style={{ width: 4, height: 4, borderRadius: radii.xs, backgroundColor: dot }} />}
              </View>
            </Pressy>
          );
        })}
      </ScrollView>
    </View>
  );
}

export default function Plans() {
  const { c } = useTheme();
  const { d, set } = useDomain();
  const { p } = usePlans();
  const { openSheet, toast } = useOverlay();
  const params = useLocalSearchParams<{ day?: string; seg?: string }>();

  // Deep links from Today (a future day in "This week", "Re-plan my week").
  useEffect(() => {
    const day = params.day != null ? Number(params.day) : NaN;
    if (!Number.isNaN(day) && day >= 0 && day < 7) setP({ day, week: 0, wi: -1 });
    if (params.seg === 'diet' || params.seg === 'workout') setP({ seg: params.seg });
  }, [params.day, params.seg]);

  const isW = p.seg === 'workout';
  const openMenu = () => {
    if (p.noPlan) { toast('Menu opens once Coach Vikram shares your plan'); return; }
    openSheet(isW ? <PlanMenuSheet /> : <DietMenuSheet />, { label: isW ? 'Plan menu' : 'Diet menu' });
  };

  useScenarios({
    title: 'Plans',
    rows: [
      { label: 'Plan type', options: ['Workout', 'Diet'], value: isW ? 'Workout' : 'Diet', onPick: (v) => setP({ seg: v === 'Diet' ? 'diet' : 'workout' }) },
      { label: 'Coach updated the plan', options: ['Off', 'On'], value: d.coachUpdated ? 'On' : 'Off', onPick: (v) => {
        const on = v === 'On';
        if (!on && p.applied) set({ plans: basePlans() });
        set({ coachUpdated: on }); setP({ applied: false, hl: [] });
      } },
      { label: 'Plan change request', options: ['None', 'Requested', 'Ready'], value: { none: 'None', requested: 'Requested', ready: 'Ready' }[d.planReq], onPick: (v) => set({ planReq: v.toLowerCase() as any }) },
      { label: 'No plan yet (before assessment)', options: ['Off', 'On'], value: p.noPlan ? 'On' : 'Off', onPick: (v) => setP({ noPlan: v === 'On' }) },
      { label: 'Mid-workout when the update arrives', options: ['Off', 'On'], value: p.mid ? 'On' : 'Off', onPick: (v) => setP({ mid: v === 'On' }) },
      { label: 'Connection', options: ['Online', 'Offline'], value: d.offline ? 'Offline' : 'Online', onPick: (v) => set({ offline: v === 'Offline' }) },
      { label: 'Diet type (plan + swaps)', options: ['Veg', 'Eggetarian', 'Non-veg'], value: p.diet, onPick: (v) => setP({ diet: v as Diet }) },
      { label: 'Detail level', options: ['Detailed', 'Simple'], value: p.detail, onPick: (v) => setP({ detail: v as any }) },
      { label: 'Camera (scan food)', options: ['Allowed', 'Denied'], value: p.cam, onPick: (v) => setP({ cam: v as any, camOk: null }) },
      { label: 'Scan result', options: ['Works', 'Fails'], value: d.scanFails ? 'Fails' : 'Works', onPick: (v) => set({ scanFails: v === 'Fails' }) },
      { label: 'Jump to day', options: JUMP.map((j) => j[0]), value: JUMP.find((j) => j[1] === p.day)?.[0] ?? '', onPick: (v) => setP({ week: 0, day: JUMP.find((j) => j[0] === v)![1], seg: 'workout' }) },
    ],
    actions: [
      { label: 'Apply Coach update now', run: () => { set((s) => ({ plans: applyCoachUpdate(s.plans), planReq: 'none', coachUpdated: true })); setP({ applied: true, hl: COACH_HL, day: TODAY_IDX, seg: 'workout' }); } },
      { label: 'Reset this prototype', run: () => { resetPlans(); set({ plans: basePlans(), planReq: 'none', coachUpdated: false, pastLogs: {} }); } },
    ],
  }, [p.seg, p.noPlan, p.mid, p.diet, p.detail, p.cam, p.day, p.applied, d.coachUpdated, d.planReq, d.offline, d.scanFails]);

  const paused = useLogsPaused();
  // a day with two or more workouts shows the timeline of cards; each workout's Start, Log and Edit live on its own page
  const multi = isW && !p.noPlan && dayWorkouts(d, p, p.day).length > 1;
  const canStart = useCanStart() && !paused && !multi;
  const canLog = useCanLog() && !paused && !multi;
  const canEdit = useCanEdit() && !paused && !multi;
  const canEditDiet = !isW && !p.noPlan && relDay(p) < 0 && !paused; // a past day's meals can be changed too
  const insets = useSafeAreaInsets();
  const sy = useSharedValue(0);
  const startRef = useRef<ViewInstance>(null);
  const [floating, setFloating] = useState(false);
  const under = insets.top + 8 + 56 + 8; // below this the page content is hidden behind the header
  // while scrolling, ask where the Start button in the page is right now; once it has gone under the header the floating one takes over
  const check = () => startRef.current?.measureInWindow((_x, y, _w, h) => { if (h > 0) setFloating(y + h < under); });
  useAnimatedReaction(() => Math.round(sy.value / 12), (v, prev) => { if (v !== prev) scheduleOnRN(check); }, [under]);
  return (
    <View style={{ flex: 1 }}>
    <TabScreen title="Plans" scrollY={sy} header={<GymHeader />} compactTitle={false} bottomPad={canStart || canLog || canEdit || canEditDiet ? 190 : 130} titleRight={(
      <Row style={{ gap: 8 }}>
        <Segmented iconOnly edge accessibilityLabel="Plan type" value={p.seg} onChange={(v) => setP({ seg: v })}
          options={[{ value: 'workout', label: 'Workout' }, { value: 'diet', label: 'Diet' }]}
          icons={{ workout: (col) => <Dumbbell size={20} color={col} />, diet: (col) => <UtensilsCrossed size={20} color={col} /> }} />
        {!paused && <IconButton label={isW ? 'Plan menu' : 'Diet menu'} onPress={openMenu} size={52} radius={radii.xl} bg={c.cardLift} edge>
          <MoreHorizontal size={22} color={c.ink} />
        </IconButton>}
      </Row>
    )}>
      {d.offline && (
        <FadeIn style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: radii.md, backgroundColor: c.warnSoft }}>
          <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.sm, color: c.warn }}>You&apos;re offline · changes save on this phone and sync later</Txt>
        </FadeIn>
      )}
      {paused && (
        <Callout accessibilityLabel="Plans are view only">
          <Row style={{ gap: 12, alignItems: 'flex-start' }}>
            <IconBadge size={36} radius={radii.sm} bg={c.surface3}><Lock size={17} color={c.muted} /></IconBadge>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.base, lineHeight: 21 }}>Plans are view only</Txt>
              <Txt muted style={{ fontSize: fontSizes.sm, lineHeight: 19 }}>Renew at Wulf Fitness reception to start workouts, log meals or change your plan.</Txt>
            </View>
          </Row>
        </Callout>
      )}
      <DayStrip />
      <View key={p.seg} style={{ gap: isW ? 24 : 12 }}>
        {multi ? <DayTimeline /> : isW ? <WorkoutPlan startRef={startRef} /> : <DietPlan />}
      </View>
    </TabScreen>
    <CheckInBar lift={(floating && (canStart || canLog)) || canEdit || canEditDiet ? 64 : 0} />
    {floating && (canStart ? <StickyStart /> : canLog ? <StickyLog /> : null)}
    {canEdit && <StickyEdit />}
    {canEditDiet && <StickyDietEdit />}
    </View>
  );
}
