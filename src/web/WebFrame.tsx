/* eslint-disable react-hooks/refs -- the panel passes its handlers (which use a ref for the note timer) straight to its buttons */
import React, { useEffect, useState , useRef} from 'react';
import { PERSONAL_LABELS, personalStore } from '@/features/today/personalise';
import { useShell } from '@/features/shell/state';
import { router } from 'expo-router';
import { workoutUiStore } from '@/features/workout/ui';
import { newSession } from '@/features/workout/session';
import { Dimensions, Image, Platform, Pressable, ScrollView, Text, View, type ScaledSize } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { useStore } from '@/lib/store';
import { bucketOf, mealsAt, plannedMin, useDomain } from '@/lib/domain';
import { basePlans, fmtT, MEALS, TODAY_IDX } from '@/lib/data';
import { STEPS_DESIGNS, StepsDesign, stepsStore } from '@/features/today/StepsCards';
import { goalV2Store } from '@/features/goalv2/model';
import { WEEK_TARGET } from '@/features/streak/data';
import { font } from '@/theme/tokens';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { LinearGradient } from 'expo-linear-gradient';
import { createStore } from '@/lib/createStore';
import { usePathname } from 'expo-router';
import { Activity, ChartLine, Dumbbell, Flag, Heart, House, LogIn, MapPin, MessageCircle, Minus, Moon, Plus, Smartphone, SlidersHorizontal, Sun, Sunrise, Sunset, UserRound, X } from '@/lib/icons';
import { ActionChip, Choice, Dropdown, PanelCard, SwitchChip, P } from '@/web/ControlParts';
import { SITUATIONS, SITUATION_HINT, Situation, useSituation } from '@/lib/situations';
import { MISSED_AFTER, missedWkStore } from '@/features/today/WorkoutCard';
import { ptInviteStore } from '@/features/gym/ptInvite';
import { subStore } from '@/features/subscriptions/data';
import { otherWkStore } from '@/features/today/OtherWorkouts';
import { timeMin } from '@/features/plans/store';
import { planStore } from '@/lib/planState';
import { trackerDataStore } from '@/features/trackers/emptyState';
import { setP as setPlans } from '@/features/plans/store';
import { radii, fontSizes, fixed } from '@/design-system/tokens';

const PHONE_W = 390, PHONE_H = 844;
// Which version of the edge-case panel is showing: the first one (a long list) or the structured one (cards).
export const panelUiStore = createStore(() => ({ version: 'Classic' as 'Classic' | 'Structured', tab: 'Day' as 'Day' | 'Member' | 'Device' }));

export function useIsWideWeb() {
  const w = useWindow();
  return Platform.OS === 'web' && w.width >= 900;
}

function useWindow() {
  const [d, setD] = useState(Dimensions.get('window'));
  useEffect(() => {
    const s = Dimensions.addEventListener('change', ({ window }: { window: ScaledSize }) => setD(window));
    return () => s.remove();
  }, []);
  return d;
}

// On a wide web screen the app sits in an iPhone frame and the edge-case panel
// lives OUTSIDE the phone. On phones (or narrow web) the app is full-bleed and
// the panel opens from a slim tab on the right edge.
// Web preview only: phones don't show scrollbars, so hide them here (scrolling still works).
function useHideScrollbars() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const el = document.createElement('style');
    el.textContent = '* { scrollbar-width: none; -ms-overflow-style: none; } *::-webkit-scrollbar { display: none; width: 0; height: 0; }';
    document.head.appendChild(el);
    return () => { el.remove(); };
  }, []);
}

// The real iPhone picture (assets/device/iphone-frame.png, 854 by 1766): its screen is the transparent rectangle from x 33 to 820 and y 27 to 1738.
// The app is drawn at its own 390 pt width, scaled to fill that rectangle, and the picture lies on top so the bezel and the Dynamic Island cover the corners.
const FRAME_W = 854, FRAME_H = 1766, SCREEN = { x: 33, y: 27, w: 787, h: 1711 };
// The app runs a little under the bezel on both sides (BLEED picture pixels), so a seam of the page can never show between the screen and the frame, whatever the zoom of the browser.
const BLEED = 12;
const APP_W = SCREEN.w + 2 * BLEED;
const APP_H = Math.round((SCREEN.h / APP_W) * PHONE_W); // the app's height in points when its width is 390

export function WebFrame({ children }: { children: React.ReactNode }) {
  useHideScrollbars();
  const win = useWindow();
  const wide = Platform.OS === 'web' && win.width >= 900;
  // the panel starts open when there is room for it beside the phone, and a button hides or shows it
  const [panel, setPanel] = useState(win.width >= 1180);
  if (!wide) return <View style={{ flex: 1 }}>{children}</View>;
  const k = Math.min(1, (win.height - 32) / FRAME_H); // how much the picture is shrunk to fit the window
  const appScale = (APP_W * k) / PHONE_W;
  return (
    <View style={{ flex: 1, backgroundColor: P.tint }}>
      {/* the phone, in the middle of the window */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: FRAME_W * k, height: FRAME_H * k, borderRadius: 136 * k, shadowColor: fixed.shadow, shadowOpacity: 0.28, shadowRadius: 40, shadowOffset: { width: 0, height: 24 } }}>
          <View style={{ position: 'absolute', left: (SCREEN.x - BLEED) * k, top: SCREEN.y * k, width: APP_W * k, height: SCREEN.h * k, borderRadius: 108 * k, overflow: 'hidden', backgroundColor: fixed.black }}>
            <View style={{ width: PHONE_W, height: APP_H, transform: [{ scale: appScale }], transformOrigin: 'top left' as any, overflow: 'hidden' }}>
              <SafeAreaInsetsContext.Provider value={{ top: 50, bottom: 30, left: 0, right: 0 }}>
                {children}
                <StatusBarMock />
              </SafeAreaInsetsContext.Provider>
            </View>
          </View>
          <Image pointerEvents="none" accessibilityIgnoresInvertColors source={require('../../assets/device/iphone-frame.png')} style={[{ position: 'absolute', left: 0, top: 0, width: FRAME_W * k, height: FRAME_H * k }]} />
        </View>
      </View>
      <SidePanel open={panel} onToggle={() => setPanel((v) => !v)} />
    </View>
  );
}

function StatusBarMock() {
  const { c } = useTheme();
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 47, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 34, paddingTop: 8 }}>
      <Text style={{ fontFamily: font.semibold, fontSize: fontSizes.base, lineHeight: 20, color: c.ink }}>9:41</Text>
      <Text style={{ fontFamily: font.semibold, fontSize: fontSizes.xs, lineHeight: 16, color: c.ink }}>5G  100%</Text>
    </View>
  );
}

const hourLabel = (m: number) => { const h = Math.floor(m / 60); return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; };
// Hourly slider on a day-colour track: drag or tap anywhere. The whole app follows the time.
function TimeSlider({ minutes, onPick }: { minutes: number; onPick: (min: number) => void }) {
  const [w, setW] = useState(0);
  const hour = Math.max(0, Math.min(23, Math.floor(minutes / 60)));
  const from = (x: number) => { if (w <= 0) return; const h = Math.max(0, Math.min(23, Math.round((x / w) * 23))); if (h !== hour) onPick(h * 60); };
  const pct = Math.min(100, (minutes / 1380) * 100);
  return (
    <View style={{ gap: 6 }}>
      <View accessibilityRole="adjustable" accessibilityLabel={`Time of day, ${hourLabel(minutes)}`} accessibilityValue={{ text: hourLabel(minutes) }}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true}
        onResponderGrant={(e) => from(e.nativeEvent.locationX)} onResponderMove={(e) => from(e.nativeEvent.locationX)}
        style={{ height: 30, justifyContent: 'center' }}>
        <View pointerEvents="none" style={{ height: 4, borderRadius: radii.xs, backgroundColor: P.track }}>
          <View style={{ width: `${pct}%`, height: 4, borderRadius: radii.xs, backgroundColor: P.ink }} />
        </View>
        {[0, 6, 12, 18, 23].map((h) => <View key={h} pointerEvents="none" style={{ position: 'absolute', left: `${(h / 23) * 100}%`, marginLeft: -3, top: 12, width: 6, height: 6, borderRadius: radii.xs, backgroundColor: h <= hour ? P.ink : P.chip }} />)}
        <View pointerEvents="none" style={{ position: 'absolute', left: `${pct}%`, marginLeft: -11, top: 4, width: 22, height: 22, borderRadius: radii.sm, backgroundColor: fixed.white, borderWidth: 2, borderColor: P.ink, shadowColor: fixed.black, shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {['12 am', '6 am', '12 pm', '6 pm', '11 pm'].map((l) => <Text key={l} style={{ fontFamily: font.regular, fontSize: fontSizes.xs2, lineHeight: 15, color: P.muted }}>{l}</Text>)}
      </View>
    </View>
  );
}

// Kept deliberately small: goal type, member type, light / dark, steps tracker design and the time of day.
// onDone: called after a Redo so the sheet version can close itself and show a toast.
function PanelBody({ onDone, columns = 1 }: { onDone?: (msg: string) => void; columns?: 1 | 2 | 3 } = {}) {
  const [note, setNote] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const said = (msg: string) => { setNote(msg); clearTimeout(timer.current); timer.current = setTimeout(() => setNote(''), 3500); onDone?.(msg); };
  const { state, setSc, set: setApp, setProfile } = useStore();
  const shell = useShell();
  const { isDark } = useTheme();
  const plan = planStore.use();
  const trkData = trackerDataStore.use();
  const { d, set } = useDomain();
  const steps = stepsStore.use();
  const wk = workoutUiStore.use();
  const type = d.goal.type;
  const GOAL_TARGET: Record<string, number> = { 'Weight loss': 6, 'Muscle gain': 3, 'Lean body': 3, Strength: 80, Flexibility: 0, Agility: 0, 'General fitness': WEEK_TARGET, 'Not sure yet': 0 };
  const pickGoal = (v: string) => {
    set({ goal: { type: v, target: GOAL_TARGET[v] ?? 0, by: v === 'General fitness' || v === 'Not sure yet' ? '—' : d.goal.by && d.goal.by !== '—' ? d.goal.by : '30 Nov' } });
    goalV2Store.set({ extendDays: 0, lowerBy: 0, finished: false, kept: false });
  };
  // Move "now" to a minute of the day. The meals eaten so far follow the clock (everything due more than 90 minutes ago is done) and are redone only when
  // a meal slot changes, so ticking things by hand survives small moves. The check-in resets when the part of the day changes. A comeback has eaten nothing.
  const slot = (m: number) => MEALS.filter((q) => q.t + 90 <= m).length;
  const pickMinute = (m: number) => {
    const t = bucketOf(m);
    const meals = slot(m) !== slot(d.min) ? { meals: d.todayVariant === 'Comeback' ? {} : mealsAt(m), openMeal: null } : {};
    set(t !== d.time ? { min: m, time: t, ...meals, ciAt: null, ciStart: null, ciOut: null, ciExtend: 0, ciHold: null } : { min: m, ...meals });
  };
  const sit = useSituation();
  // the workouts of today are equal: each row is named after the workout and its time
  const wk1 = d.plans[TODAY_IDX];
  const wk2 = wk1?.more?.[0];
  const L1 = wk1 ? `${wk1.name}, ${wk1.time}` : 'Workout 1';
  const L2 = wk2 ? `${wk2.name}, ${wk2.time}` : 'Workout 2';
  const rows = [
    // One situation at a time: picking it sets everything it implies (and a fitting time of day).
    // Missed states on Today: a meal whose time passed with nothing logged, a workout 2 h past its time and not started, or both.
    { label: 'Missed', options: ['Nothing', 'Missed meal', 'Missed workout', 'Both'], value: '', onPick: (v: string) => {
      const wk = { wkScenario: 'Not started' as const, wkDone: null, session: null };
      missedWkStore.set({ answer: null });
      if (v === 'Nothing') { set({ ...wk, min: 1100, time: 'Evening', meals: mealsAt(1100), openMeal: null }); }
      else if (v === 'Missed meal') { const m = mealsAt(780); delete (m as any).bf; set({ ...wk, min: 780, time: 'Afternoon', meals: m, openMeal: null }); }
      else if (v === 'Missed workout') { set({ ...wk, min: 1290, time: 'Evening', meals: mealsAt(1290), openMeal: null }); }
      else { const m = mealsAt(1290); delete (m as any).sn; set({ ...wk, min: 1290, time: 'Evening', meals: m, openMeal: null }); }
      said(`Missed: ${v}`);
      router.navigate('/(tabs)' as any);
    } },
    // Existing or new member: the first section of the panel. A new member gets the opening questions (name, gender, age) and no gym welcome.
    { label: 'Member status', options: ['Existing member', 'New member'], value: sit.current === 'New member' ? 'New member' : 'Existing member', onPick: (v: string) => { if (v === 'New member') sit.pick('New member'); else if (sit.current === 'New member') sit.pick('Normal day'); said(`Member status: ${v}`); } },
    { label: 'Situation', options: (SITUATIONS as string[]).filter((x) => x !== 'New member'), value: sit.current, onPick: (v: string) => { sit.pick(v as Situation); said(`Situation: ${v}`); } },
    { label: 'Goal type', options: ['Weight loss', 'Muscle gain', 'Lean body', 'Strength', 'Flexibility', 'Agility', 'General fitness', 'Not sure yet'], value: type, onPick: pickGoal },
    // What the member sees at the top of Today: a normal day, the updates card (plan changes, messages), or the welcome-back card after a break.
    { label: 'Today shows', options: ['Regular', 'With updates', 'Comeback'], value: d.todayVariant, onPick: (v: string) => sit.pick(v === 'Regular' ? 'Normal day' : (v as Situation)) },
    // When the member trains: Today's Right now card, the Workout card and This week follow it. Set in onboarding (Schedule).
    { label: 'Workout time', options: ['Early morning', 'Morning', 'Afternoon', 'Evening'], value: state.profile.time || 'Evening', onPick: (v: string) => setProfile({ time: v }) },
    // Payment: what Today shows above everything when the membership needs attention.
    { label: 'Membership', options: ['Active', 'Expiring', 'Expired'], value: d.membership, onPick: (v: string) => set({ membership: v as any }) },
    // Meals: what the member has logged so far, or every meal of the day logged (the summary card).
    { label: 'Meals today', options: ['By time of day', 'All logged'], value: Object.keys(d.meals).length >= 4 ? 'All logged' : 'By time of day', onPick: (v: string) => set({ meals: mealsAt(v === 'All logged' ? 2000 : d.min), openMeal: null }) },
    // Plans: assigned by the coach, or not assigned (the member only tracks weight, water and Health or wearable data).
    // How many workouts today's plan holds: one, or two (Coach Vikram adds the second; the Plans tab shows a timeline and Today shows the other one inside the card).
    // The day: one workout, two workouts, or a rest day (no workout at all).
    { label: 'Workouts today', options: ['One workout', 'Two workouts', 'Rest day'], value: d.wkScenario === 'Rest day' ? 'Rest day' : d.plans[TODAY_IDX]?.more?.length ? 'Two workouts' : 'One workout', onPick: (v: string) => {
      if (v === 'Rest day') { sit.pick('Rest day'); said(v); return; }
      const day = d.plans[TODAY_IDX];
      if (!day) return;
      if (d.wkScenario === 'Rest day') sit.pick('Normal day');
      otherWkStore.set({ answer: null });
      set({ plans: { ...d.plans, [TODAY_IDX]: { ...day, more: v === 'Two workouts' ? basePlans()[TODAY_IDX]?.more : undefined } } });
      setPlans({ wi: -1 });
      said(v);
    } },
    // Every workout of today is a row named after it, with the same states. To do: before its time (the clock goes to the morning), Missed: more than two hours past it (the clock goes to the evening).
    { label: L2, options: ['To do', 'Running', 'Done', 'Missed', 'Moved', 'Skipped'],
      value: otherWkStore.get().answer === 'running' ? 'Running' : otherWkStore.get().answer === 'moved' ? 'Moved' : otherWkStore.get().answer === 'skipped' ? 'Skipped' : wk2?.done ? 'Done' : wk2 && d.min - timeMin(wk2.time) > MISSED_AFTER ? 'Missed' : 'To do',
      onPick: (v: string) => {
        const day = d.plans[TODAY_IDX];
        if (!day?.more?.length) { said('Today has one workout'); return; }
        otherWkStore.set({ answer: v === 'Running' ? 'running' : v === 'Moved' ? 'moved' : v === 'Skipped' ? 'skipped' : null });
        if (v === 'Running' && d.session) set({ session: null }); // only one workout runs at a time
        set({ plans: { ...d.plans, [TODAY_IDX]: { ...day, more: day.more.map((m, i) => (i === 0 ? { ...m, done: v === 'Done' ? 'Done 7:00 – 7:42 am' : undefined } : m)) } } });
        if (v === 'To do') pickMinute(380);
        if (v === 'Missed') pickMinute(1100);
        said(`${L2}: ${v}`);
      } },
    { label: L1, options: ['To do', 'Running', 'Done', 'Missed', 'Moved', 'Skipped'],
      value: d.session ? 'Running' : d.wkDone || d.wkScenario === 'Done' ? 'Done' : missedWkStore.get().answer === 'moved' ? 'Moved' : missedWkStore.get().answer === 'skipped' ? 'Skipped' : d.min - plannedMin(state.profile.time) > MISSED_AFTER ? 'Missed' : 'To do',
      onPick: (v: string) => {
        missedWkStore.set({ answer: null });
        if (v === 'To do') sit.pick('Normal day');
        else if (v === 'Done') sit.pick('Workout done');
        else if (v === 'Running') { if (otherWkStore.get().answer === 'running') otherWkStore.set({ answer: null }); set({ session: newSession(), wkScenario: 'Not started', wkDone: null }); } // only one workout runs at a time
        else { rows.find((r) => r.label === 'Missed')!.onPick('Missed workout'); if (v !== 'Missed') missedWkStore.set({ answer: v === 'Moved' ? 'moved' : 'skipped' }); }
        said(`${L1}: ${v}`);
      } },
    // The trackers on Today with something logged, or on a day when nothing has been logged yet (empty states).
    { label: 'Tracker data', options: ['Logged', 'Nothing logged'], value: trkData.none ? 'Nothing logged' : 'Logged', onPick: (v: string) => trackerDataStore.set({ none: v === 'Nothing logged' }) },
    { label: 'Plans', options: ['Assigned', 'Not assigned'], value: plan.assigned ? 'Assigned' : 'Not assigned', onPick: (v: string) => { planStore.set({ assigned: v === 'Assigned' }); setPlans({ noPlan: v !== 'Assigned' }); } },
    // The gym waiver: signed (the card is gone from Today) or not signed (the Sign your gym waiver card shows).
    { label: 'Waiver', options: ['Signed', 'Not signed'], value: state.profile.waiver ? 'Signed' : 'Not signed', onPick: (v: string) => setProfile({ waiver: v === 'Signed' ? { signedAt: '10 Nov 2026', path: 'M8 38 C 22 4, 40 66, 56 30 S 88 12, 112 36', w: 120, h: 60 } : undefined }) },
    // Comeback: how long the member has been away.
    { label: 'Days away (Comeback)', options: ['2 days', '4 days', '8 days', '15 days'], value: d.todayVariant === 'Comeback' ? `${d.awayDays} days` : '', onPick: (v: string) => { sit.pick('Comeback'); set({ awayDays: parseInt(v, 10) }); } },
    // A PT package invitation from Coach Vikram: waiting for your answer, accepted (starts when the current package ends) or declined.
    // A subscription payment in the app: it goes through (Payment successful) or does not (Payment failed).
    { label: 'Subscription payment', options: ['Succeeds', 'Fails'], value: subStore.get().pay, onPick: (v: string) => subStore.set({ pay: v as 'Succeeds' | 'Fails' }) },
    { label: 'PT invitation', options: ['None', 'Waiting', 'Accepted', 'Declined'], value: ({ none: 'None', waiting: 'Waiting', accepted: 'Accepted', declined: 'Declined' } as Record<string, string>)[ptInviteStore.get().state], onPick: (v: string) => ptInviteStore.set({ state: v.toLowerCase() as any, reason: '' }) },
    { label: 'Member type', options: ['Regular', 'PT member'], value: state.sc.member, onPick: (v: string) => setSc({ member: v as any }) },
    { label: 'Theme', options: ['Light', 'Dark'], value: isDark ? 'Dark' : 'Light', onPick: (v: string) => setSc({ theme: v as any }) },
    { label: 'Steps tracker design', options: STEPS_DESIGNS as string[], value: steps.design, onPick: (v: string) => stepsStore.set({ design: v as StepsDesign }) },
    // With a gym: Gym tab, check-in, coach, PT and the gym step in onboarding. Without: just the app.
    { label: 'Gym', options: ['Has a gym', 'No gym'], value: d.hasGym ? 'Has a gym' : 'No gym', onPick: (v: string) => { set({ hasGym: v === 'Has a gym' }); if (v !== 'Has a gym') router.replace('/(tabs)'); } },
    // A number that belongs to several programmes picks one after the code; one programme goes straight in.
    { label: 'Programme choice screen (login)', options: ['Shown', 'Hidden'], value: shell.s.sc.pick, onPick: (v: string) => shell.set((x) => ({ sc: { ...x.sc, pick: v as 'Shown' | 'Hidden' } })) },
    { label: 'Gym choice in onboarding', options: ['Shown', 'Hidden'], value: d.askGym ? 'Shown' : 'Hidden', onPick: (v: string) => set({ askGym: v === 'Shown' }) },
    // Undo one thing so it can be tried again.
    { label: 'Redo today', options: ['Workout', 'Meals', 'Steps', 'Check-in'], value: '', onPick: (v: string) => {
      if (v === 'Workout') { set({ wkScenario: 'Not started', wkDone: null, session: null }); said('Workout reset · ready to start again'); }
      else if (v === 'Meals') { set({ meals: mealsAt(d.min), openMeal: null }); said('Meals reset · back to the start of the day'); }
      else if (v === 'Steps') { stepsStore.set({ manual: [] }); said('Steps reset · manual steps removed'); }
      else { set({ ci: 'At the gym', ciAt: null, ciStart: null, ciOut: null, ciExtend: 0, ciHold: null }); said('Check-in reset · you can check in again'); }
    } },
    { label: 'Redo onboarding', options: ['Start over', 'Gym', 'Goal', 'Experience', 'Schedule', 'Age', 'Height', 'Weight', 'Basics', 'Health', 'Privacy'], value: '', onPick: (v: string) => {
      const at = ({ 'Start over': 'welcome', Gym: 'facility', Goal: 'goal', Experience: 'exp', Schedule: 'sched', Age: 'age', Height: 'height', Weight: 'weight', Basics: 'basics', Health: 'health', Privacy: 'consent' } as Record<string, string>)[v];
      if (v === 'Start over') setProfile({ goal: '', exp: '', injury: 'No', injuryNote: '', skipBody: false });
      setApp({ onboarded: false, onboardingStep: at });
      said(v === 'Start over' ? 'Restarting onboarding from the beginning' : `Onboarding reopened at ${v}`);
      router.replace('/onboarding');
    } },
    // The workout screen has two designs. New = full-screen clip with the sets in a bottom sheet.
    { label: 'Workout design', options: ['Current', 'New'], value: wk.design, onPick: (v: string) => { workoutUiStore.set({ design: v as 'Current' | 'New' }); said(`Workout design: ${v}`); } },
    { label: 'Open a workout', options: ['Start'], value: '', onPick: () => {
      set({ session: newSession() });
      said(wk.design === 'New' ? 'Started the workout with the 7 clip exercises' : 'Started Leg workout');
      router.push('/workout');
    } },
    // Steps need Health. Heart rate, sleep and energy also need a watch or band, which a member may not have.
    { label: 'Health (steps)', options: ['Connected', 'Not connected'], value: d.hc ? 'Connected' : 'Not connected', onPick: (v: string) => set({ hc: v === 'Connected' }) },
    { label: 'Wearable (heart rate, sleep, energy)', options: ['Has a wearable', 'No wearable'], value: d.wearable ? 'Has a wearable' : 'No wearable', onPick: (v: string) => set({ wearable: v === 'Has a wearable' }) },
  ];
  const row = (label: string) => rows.find((r) => r.label === label)!;
  const seg = (label: string) => { const r = row(label); return <Choice key={label} label={r.label} options={r.options} value={r.value} onPick={r.onPick} />; };
  const path = usePathname();
  const [open, setOpen] = useState(true);
  const hour = Math.floor(d.min / 60);
  const period = hour >= 21 || hour < 5 ? { label: 'Night', icon: Moon } : hour < 12 ? { label: 'Morning', icon: Sunrise } : hour < 17 ? { label: 'Afternoon', icon: Sun } : { label: 'Evening', icon: Sunset };
  const go = (to: string, name: string) => { router.navigate(to as any); said(`Opened ${name}`); };
  const SCREENS: { label: string; icon: any; to: string; match: (p: string) => boolean }[] = [
    { label: 'Dashboard', icon: House, to: '/(tabs)', match: (p) => p === '/' || p === '/index' || p === '/(tabs)' },
    { label: 'Plans', icon: Dumbbell, to: '/(tabs)/plans', match: (p) => p.startsWith('/plans') },
    { label: 'Progress', icon: ChartLine, to: '/(tabs)/progress', match: (p) => p.startsWith('/progress') },
    { label: 'Gym', icon: MapPin, to: '/(tabs)/gym', match: (p) => p.startsWith('/gym') },
    { label: 'Coach', icon: MessageCircle, to: '/coach', match: (p) => p.startsWith('/coach') },
    { label: 'Profile', icon: UserRound, to: '/profile', match: (p) => p.startsWith('/profile') },
    { label: 'Check-in', icon: Flag, to: '/checkin', match: (p) => p.startsWith('/checkin') },
    { label: 'Login', icon: LogIn, to: '/login', match: (p) => p.startsWith('/login') || p.startsWith('/welcome') },
  ];
  // Everything with more than a few options is a dropdown, and the yes/no options are switches on one line, so the whole panel is one short column.
  const QUICK: [string, string, number][] = [
    ['Workout', fmtT(plannedMin(state.profile.time)).full.toUpperCase(), plannedMin(state.profile.time)], ['Breakfast', '7:00 AM', 420], ['Lunch', '1:00 PM', 780],
    ['Snack', '3:30 PM', 930], ['Dinner', '8:00 PM', 1200], ['Night', '10:30 PM', 1350],
  ];
  const dd = (label: string, shown?: string) => { const r = row(label); return <Dropdown key={label} label={shown ?? r.label} options={r.options} value={r.value} onPick={r.onPick} />; };
  const timeCard = (
    <PanelCard icon={period.icon} title="Time of day" pill={{ label: hourLabel(d.min) }}>
      <TimeSlider minutes={d.min} onPick={pickMinute} />
      <Dropdown label="Jump to" options={QUICK.map(([l, t]) => `${l} ${t}`)} value="" placeholder="Workout, meals, night" short={(o) => o.split(' ').slice(1).join(' ')} onPick={(v) => { const hit = QUICK.find(([l, t]) => `${l} ${t}` === v); if (hit) pickMinute(hit[2]); }} />
    </PanelCard>
  );
  const statusCard = (
    <PanelCard icon={UserRound} title="Member status" pill={{ label: sit.current === 'New member' ? 'New' : 'Existing' }}>
      {seg('Member status')}
    </PanelCard>
  );
  const situationCard = (
    <PanelCard icon={House} title="Situation" pill={{ label: sit.current }}>
      {dd('Situation')}
      {dd('Missed')}
      {sit.current === 'Comeback' && dd('Days away (Comeback)', 'Days away')}
      <Text style={{ fontFamily: font.regular, fontSize: 11.5, lineHeight: 16, color: P.muted }}>{SITUATION_HINT[sit.current]}</Text>
      {!!d.autoNote && <View style={{ backgroundColor: '#FFF4E0', borderRadius: radii.sm, paddingVertical: 8, paddingHorizontal: 12 }}><Text style={{ fontFamily: font.medium, fontSize: fontSizes.xs, lineHeight: 16, color: '#9A5A00' }}>{d.autoNote}</Text></View>}
    </PanelCard>
  );
  const memberCard = (
    <PanelCard icon={UserRound} title="Member" pill={{ label: state.sc.member }}>
      {seg('Member type')}
      {state.sc.member === 'PT member' && dd('PT invitation')}
      {dd('Membership')}
      {dd('Goal type')}
      {dd('Plans')}
      {dd('Tracker data')}
      {dd('Subscription payment')}
      {d.hasGym && dd('Waiver')}
      {dd('Meals today')}
    </PanelCard>
  );
  // Every state of the workouts: one or two a day, the second one upcoming, missed or completed, and the main one to do, running, done, missed, moved, skipped or a rest day.
  const workoutCard = (
    <PanelCard icon={Dumbbell} title="Workout" pill={{ label: d.plans[TODAY_IDX]?.more?.length ? 'Two today' : 'One today' }}>
      {dd('Workouts today')}
      {wk2 ? dd(L2) : null}
      {dd(L1)}
      {dd('Workout time')}
    </PanelCard>
  );
  // The device and theme switches: Health, a wearable and dark mode.
  const deviceCard = (
    <PanelCard icon={Smartphone} title="Device and theme" pill={{ label: `${[d.hc, d.wearable, isDark].filter(Boolean).length} of 3 on` }}>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        <SwitchChip icon={Heart} label="Health" on={d.hc} onPress={() => row('Health (steps)').onPick(d.hc ? 'Not connected' : 'Connected')} />
        <SwitchChip icon={Activity} label="Wearable" on={d.wearable} onPress={() => row('Wearable (heart rate, sleep, energy)').onPick(d.wearable ? 'No wearable' : 'Has a wearable')} />
        <SwitchChip icon={Moon} label="Dark" on={isDark} onPress={() => row('Theme').onPick(isDark ? 'Light' : 'Dark')} />
      </View>
    </PanelCard>
  );
  // Personal Today features: each one can be switched on and off, to show Today with and without it.
  const pers = personalStore.use();
  const personalCard = (
    <PanelCard icon={Flag} title="Personalise" pill={{ label: `${PERSONAL_LABELS.filter(([k]) => pers[k]).length} of ${PERSONAL_LABELS.length} on` }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {PERSONAL_LABELS.map(([k, l]) => <View key={k} style={{ width: '48.5%' }}><SwitchChip label={l} on={pers[k]} onPress={() => personalStore.set({ [k]: !pers[k] })} /></View>)}
      </View>
    </PanelCard>
  );
  const here = SCREENS.find((sc) => sc.match(path))?.label ?? '';
  const goCard = (
    <PanelCard icon={Flag} title="Go to">
      <Dropdown label="Screen" options={SCREENS.map((sc) => sc.label)} value={here} onPick={(v) => { const sc = SCREENS.find((x) => x.label === v); if (sc) go(sc.to, sc.label); }} />
      <View style={{ flexDirection: 'row' }}><ActionChip label="Open a workout" onPress={() => row('Open a workout').onPick('Start')} /></View>
    </PanelCard>
  );
  // Going to a screen is what the panel is used for most, so it is always on top. The rest is in three tabs, so the panel is short: Day (time, situation, workout), Member (who the member is, their plan and trackers), Device (Health, theme, features).
  const tab = panelUiStore.use().tab;
  const TABS = [{ k: 'Day' as const, label: 'Day', icon: Sun }, { k: 'Member' as const, label: 'Member', icon: UserRound }, { k: 'Device' as const, label: 'Device', icon: Smartphone }];
  const columnsOf: React.ReactNode[][] = [[goCard, tab === 'Day' ? [timeCard, situationCard, workoutCard] : tab === 'Member' ? [statusCard, memberCard] : [deviceCard, personalCard]].flat()];
  const tabs = (
    <View accessibilityRole="tablist" accessibilityLabel="Panel sections" style={{ flexDirection: 'row', backgroundColor: P.tint, borderRadius: radii.pill, padding: 3, gap: 2 }}>
      {TABS.map((t) => {
        const on = t.k === tab;
        return (
          <Pressable key={t.k} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => panelUiStore.set({ tab: t.k })} style={{ flex: 1, height: 34, borderRadius: radii.pill, backgroundColor: on ? P.ink : 'transparent', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <t.icon size={14} color={on ? fixed.white : P.muted} />
            <Text style={{ fontFamily: font.semibold, fontSize: fontSizes.sm, lineHeight: 18, color: on ? fixed.white : P.muted }}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
  return (
    <View style={{ gap: 8 }}>
      <View style={{ backgroundColor: fixed.white, borderRadius: radii.md, borderWidth: 1, borderColor: P.line, paddingVertical: 8, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}><SlidersHorizontal size={15} color={fixed.white} /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: font.semibold, fontSize: fontSizes.md, lineHeight: 19, letterSpacing: -0.2, color: P.ink }}>Demo controls</Text>
          <Text style={{ fontFamily: font.regular, fontSize: fontSizes.xs2, lineHeight: 15, color: P.muted }}>Drive the prototype</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={open ? 'Collapse the controls' : 'Expand the controls'} onPress={() => setOpen((o) => !o)} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: P.tint, alignItems: 'center', justifyContent: 'center' }}>
          {open ? <Minus size={18} color={P.muted} /> : <Plus size={18} color={P.muted} />}
        </Pressable>
      </View>
      {!!note && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, zIndex: 20, backgroundColor: '#E6F6EE', borderRadius: radii.sm, paddingVertical: 8, paddingHorizontal: 12, shadowColor: fixed.shadow, shadowOpacity: 0.15, shadowRadius: 8 }}><Text style={{ fontFamily: font.medium, fontSize: fontSizes.sm, lineHeight: 18, color: '#0F8A5F' }}>✓ {note}</Text></View>}
      {open && (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
          {columnsOf.map((items, i) => <View key={i} style={{ flex: 1, gap: 8, minWidth: 0 }}>{items.map((x, k) => <React.Fragment key={k}>{x}{k === 0 ? tabs : null}</React.Fragment>)}</View>)}
        </View>
      )}
    </View>
  );
}

// One panel. The wider the window, the more columns it uses (up to three), so it needs little or no scrolling.
function SidePanel({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const win = useWindow();
  const width = Math.min(440, Math.max(320, win.width * 0.3));
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={open ? 'Hide the panel' : 'Show the panel'} accessibilityState={{ expanded: open }} onPress={onToggle}
        style={{ position: 'absolute', top: 16, right: 16, width: 40, height: 40, borderRadius: radii.pill, backgroundColor: P.bg, borderWidth: 1, borderColor: P.line, alignItems: 'center', justifyContent: 'center', zIndex: 30 }}>
        {open ? <X size={18} color={P.ink} /> : <SlidersHorizontal size={18} color={P.ink} />}
      </Pressable>
      {open ? (
        <View style={{ position: 'absolute', top: 64, right: 16, bottom: 16, width, zIndex: 20 }}>
          <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} accessibilityLabel="Edge cases and scenarios" style={{ backgroundColor: P.bg, borderRadius: radii.block, borderWidth: 1, borderColor: P.line }} contentContainerStyle={{ padding: 8 }}><PanelBody /></ScrollView>
        </View>
      ) : null}
    </>
  );
}

// Opens the same edge-case controls as a sheet. Used by the slim edge tab and by Profile → Demo controls, so they work in Expo Go too.
export function useOpenEdgeCases() {
  const { openSheet, closeSheet, toast } = useOverlay();
  return () => openSheet(<View style={{ backgroundColor: fixed.white, borderRadius: 20, padding: 12 }}><PanelBody onDone={(m) => closeSheet(() => toast(m))} /></View>, { label: 'Edge cases' });
}

// Slim tab on the right edge (phones / narrow web) — opens the same panel as a sheet.
export function EdgeTab() {
  const { openSheet, closeSheet, toast } = useOverlay();
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Scenarios and edge cases" onPress={() => openSheet(<View style={{ backgroundColor: fixed.white, borderRadius: 20, padding: 12 }}><PanelBody onDone={(m) => closeSheet(() => toast(m))} /></View>, { label: 'Edge cases' })}
      style={{ position: 'absolute', right: 0, top: '46%', width: 22, height: 52, borderTopLeftRadius: radii.sm, borderBottomLeftRadius: radii.sm, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', opacity: 0.9 }}>
      <SlidersHorizontal size={13} color={fixed.white} />
    </Pressable>
  );
}
