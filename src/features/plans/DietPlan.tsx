/* eslint-disable react-hooks/immutability, react-hooks/purity, react-hooks/refs -- reanimated shared values are written from gesture and animation callbacks; Date.now() is read inside event handlers, not during render; refs are read and written in gesture-handler callbacks, not during render */
import React, { useEffect, useState } from 'react';
import { useLogGate, useLogsPaused } from '@/lib/logGate';
import { ScrollView, View } from 'react-native';
import Animated, { Easing, interpolateColor, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle } from 'react-native-svg';
import { router } from 'expo-router';
import { ArrowRightLeft, ChevronDown, Clock, Minus, MoreHorizontal, Plus } from '@/lib/icons';
import { Button, Card, IconButton, Pressy, Row, Txt } from '@/components/ui';
import { FoodMark, Tag } from '@/components/bits';
import { useOverlay } from '@/components/Overlay';
import { CatalogItem, KCAL_TARGET, MACRO_TARGET, MealId, MEALS } from '@/lib/data';
import { Habit, habitsFor } from './habits';
import { Option } from '@/design-system/primitives/Option';
import { mealLog, totals, useDomain } from '@/lib/domain';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { haptic } from '@/lib/haptics';
import { inr } from '@/lib/useNow';
import { nextMeal } from '@/features/today/meals';
import { useDietActions } from './dietActions';
import { dietOpenMeal } from './openers';
import { QuickLogSheet } from '@/features/today/QuickLogSheet';
import { ItemMenuSheet, SwapSheet } from './Sheets';
import { QtySheet } from './QtySheet';
import { fmtClock, TimeSheet } from './TimeSheet';
import { FoodActionsSheet } from './FoodActionsSheet';
import { isOffTime, suggestAt } from './mealTime';
import { fmtNum, fmtQty, Qty, splitFood, stepFor, unitLabel } from './qty';
import { DItem, dietItems, dietTotals, relDay, setP, useCountUp, usePlans } from './store';
import { PastDiet } from './PastDiet';
import { radii, fontSizes, fixed, round } from '@/design-system/tokens';
import { Chevron } from '@/design-system/primitives/Chevron';
import { AmountStepper } from '@/design-system/primitives/AmountStepper';
import { ProgressBar } from '@/design-system/primitives/ProgressBar';
import { FadeIn } from '@/design-system/primitives/FadeIn';
import { FoodCard } from '@/design-system/patterns/FoodCard';

const ACircle = Animated.createAnimatedComponent(Circle);

// ---------- Summary: kcal ring + macro bars ----------
export function KcalRing({ k }: { k: number }) {
  const C = 2 * Math.PI * 48;
  const v = useSharedValue(0);
  useEffect(() => { v.value = withTiming(Math.min(1, k / KCAL_TARGET), { duration: 900, easing: Easing.out(Easing.cubic) }); }, [k]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: C * (1 - v.value) }));
  const shown = useCountUp(Math.round(k), 700);
  const { c } = useTheme();
  return (
    <View accessible accessibilityLabel={`Eaten ${Math.round(k)} of ${KCAL_TARGET} kcal`} style={{ width: 120, height: 120 }}>
      <Svg width={120} height={120} viewBox="0 0 120 120">
        <Circle cx={60} cy={60} r={48} fill="none" stroke={c.surface2} strokeWidth={10} />
        <ACircle cx={60} cy={60} r={48} fill="none" stroke={c.cAct} strokeWidth={10} strokeLinecap="round" strokeDasharray={`${C}`} animatedProps={props} transform="rotate(-90 60 60)" />
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Txt style={{ fontFamily: font.display, fontSize: fontSizes.xl3, lineHeight: 32 }}>{inr(shown)}</Txt>
        <Txt style={{ fontSize: fontSizes.xs2, lineHeight: 15, color: c.muted, marginTop: 2, textAlign: 'center' }}>{`of ${inr(KCAL_TARGET)}`}</Txt>
        <Txt style={{ fontSize: fontSizes.xs2, lineHeight: 15, color: c.muted, textAlign: 'center' }}>kcal</Txt>
      </View>
    </View>
  );
}

export function MacroBar({ l, v, target, col }: { l: string; v: number; target: number; col: string }) {
  const shown = useCountUp(Math.round(v), 700);
  const w = useSharedValue(0);
  useEffect(() => { w.value = withTiming(Math.min(100, (v / target) * 100), { duration: 800, easing: Easing.out(Easing.cubic) }); }, [v, target]);
  const a = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return (
    <View accessible accessibilityLabel={`${l} ${Math.round(v)} of ${target} grams`} style={{ gap: 4 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.sm }}>{l}</Txt>
        <Txt v="mono" muted style={{ fontSize: fontSizes.xs }}>{shown} / {target} g</Txt>
      </Row>
      <ProgressBar height={6} color={col} fillStyle={a} />
    </View>
  );
}

// Marking eaten is one tap; undoing it is a deliberate two-step, so browsing other days can't flip food by accident.
export function UndoEatenSheet({ what, onConfirm }: { what: string; onConfirm: () => void }) {
  const { closeSheet } = useOverlay();
  return (
    <View style={{ gap: 12, paddingBottom: 8 }}>
      <Txt v="title" style={{ fontSize: fontSizes.xl2, lineHeight: 29 }}>Mark as not eaten?</Txt>
      <Txt muted style={{ fontSize: fontSizes.base, lineHeight: 22 }}>{what} will go back to your plan and leave today’s totals.</Txt>
      <Button kind="primary" label="Mark as not eaten" onPress={() => closeSheet(onConfirm)} />
      <Button kind="secondary" label="Keep as eaten" onPress={() => closeSheet()} />
    </View>
  );
}

// The amount of one food: always a direct − / + stepper (no dropdown, no extra tap). Hold the number for units and reset.
function QtyControl({ mid, it, qty, locked }: { mid: MealId; it: DItem; qty: Qty; locked: boolean }) {
  const { c } = useTheme();
  const A = useDietActions();
  const { openSheet } = useOverlay();
  const step = stepFor(qty.unit);
  const cur = Math.round(qty.n * it.por * 100) / 100;
  const max = Math.max(qty.n * 4, step * 10);
  const changed = Math.abs(it.por - 1) > 0.001;
  const text = `${fmtNum(cur)} ${unitLabel(qty.unit)}`;
  const go = (v: number) => {
    const n = Math.min(max, Math.max(step, Math.round(v * 100) / 100));
    if (n !== cur) { haptic.tick(); A.setPor(mid, it.key, n / qty.n); }
  };

  if (locked) return <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.sm, lineHeight: 18, color: c.muted }}>{text}</Txt>;

  return (
    <View style={{ alignSelf: 'flex-start' }}>
      <AmountStepper text={text} unit={qty.unit} onLess={() => go(cur - step)} onMore={() => go(cur + step)} lessDisabled={cur <= step} moreDisabled={cur >= max}
        accessibilityLabel={`Amount ${text}${changed ? ', changed from plan' : ''}. Hold for units and reset`}
        onLongPress={() => { haptic.medium(); openSheet(<QtySheet mid={mid} itemKey={it.key} />, { label: 'Change amount' }); }} />
      {changed && <View accessibilityLabel="Changed from plan" style={{ position: 'absolute', top: 0, right: 0, width: 8, height: 8, borderRadius: radii.xs, backgroundColor: c.warn }} />}
    </View>
  );
}

// ---------- One food card ----------
// The look is the FoodCard pattern (src/design-system/patterns/FoodCard.tsx); this reads the member's day and does the logging.
function ItemRow({ mid, it, simple }: { mid: MealId; it: DItem; simple: boolean }) {
  const A = useDietActions();
  const { d } = useDomain();
  const { p } = usePlans();
  // the page opens the first meal with nothing eaten; once a food in this meal is ticked or skipped that would be the next meal, so pin this one open until the member closes it
  const pin = () => { if (p.openMeal == null) setP({ openMeal: mid }); };
  const { openSheet } = useOverlay();
  const { gate: logGate } = useLogGate();
  const kShown = useCountUp(Math.round(it.k * it.por), 700, Math.round(it.k * it.por));
  const food = splitFood(it);
  const amountText = food.qty ? fmtQty(Math.round(food.qty.n * it.por * 100) / 100, food.qty.unit) : '';
  const macros = simple ? (it.swapped ? 'Swapped' : it.mine ? 'Added by you' : 'As planned') : `P ${Math.round(it.p * it.por)} · C ${Math.round(it.c * it.por)} · F ${Math.round(it.f * it.por)} g`;
  const onSwap = logGate(() => { haptic.light(); openSheet(it.kind === 'plan' ? <QuickLogSheet mealId={mid} mode="sugg" replaceIdx={it.idx} /> : <SwapSheet mid={mid} itemKey={it.key} always={false} />, { label: 'Swap item' }); });
  const onSkip = () => { pin(); if (it.mine) A.deleteExtra(mid, it); else A.skipItem(mid, it); };
  const openFood = () => { haptic.medium(); router.push({ pathname: '/food', params: { mid, k: String(it.idx), extra: it.mine ? '1' : '0' } }); };
  const more = () => openSheet(<FoodActionsSheet name={it.n} eaten={it.st === 'eaten'} planned={!it.mine} onReplace={onSwap} onDelete={onSkip} onNotConsumed={() => A.eat(mid, it, false)} />, { label: it.n });
  // Checking a food records the time it was eaten. On the first food of a meal, when that is far from the meal's own time, ask first.
  const meal = MEALS.find((q) => q.id === mid)!;
  const check = () => {
    pin();
    if (mealLog(d, mid).at == null && isOffTime(meal.t, d.min)) {
      openSheet(<TimeSheet title={`When did you eat ${meal.n}?`} initial={suggestAt(meal.t, d.min)} max={d.min} saveLabel="Mark as eaten" onSave={(min) => { A.eat(mid, it, true); A.setMealTime(mid, min); }} />, { label: 'Ate at' });
      return;
    }
    A.eat(mid, it, true);
  };
  return (
    <FoodCard state={it.st} name={food.name} type={it.type} tag={it.mine ? 'Yours' : undefined}
      amount={food.qty ? <QtyControl mid={mid} it={it} qty={food.qty} locked={false} /> : undefined} amountText={amountText}
      kcal={`${kShown} kcal`} macros={macros} note="Skipped for today"
      onCheck={check} onMore={it.st === 'eaten' ? more : undefined} onHold={openFood} onSwap={onSwap} onSkip={onSkip} skipLabel={it.mine ? 'Delete' : 'Skip'}
      checkLabel={`Mark eaten: ${it.n}`} label={`${food.name}${amountText ? `, ${amountText}` : ''}, ${it.st === 'skipped' ? 'skipped for today' : `${kShown} kcal`}. Hold for nutrition and recipe`} />
  );
}

// ---------- Meal accordion card ----------
function MealCard({ mid, open }: { mid: MealId; open: boolean }) {
  const { c } = useTheme();
  const { d, set } = useDomain();
  const { p } = usePlans();
  const A = useDietActions();
  const { openSheet, toast } = useOverlay();
  const { gate } = useLogGate();
  const m = MEALS.find((x) => x.id === mid)!;
  const items = dietItems(d, p, mid);
  const simple = p.detail === 'Simple';
  const eaten = items.filter((i) => i.st === 'eaten').length;
  const total = items.filter((i) => i.st !== 'skipped').length;
  const all = items.length > 0 && eaten > 0 && items.every((i) => i.st === 'eaten' || i.st === 'skipped');
  let kc = 0, mp = 0; items.forEach((i) => { if (i.st !== 'skipped') { kc += i.k * i.por; mp += i.p * i.por; } });
  const sub = (all ? 'All eaten' : eaten ? `${eaten} of ${total} eaten` : `${items.length} items`) + (simple ? '' : ` · ~${Math.round(kc)} kcal · P ${Math.round(mp)} g`);
  const paused = useLogsPaused();
  const addElse = () => openSheet(<QuickLogSheet mealId={mid} mode="scan" />, { label: 'Ate something else' });
  // Quick add: what the member ate the last time at this kind of meal, and what they eat most often. One tap adds it. Never one that is already in this meal.
  const base = (n: string) => n.split(',')[0].trim().toLowerCase();
  const taken = new Set(items.map((i) => base(i.n)));
  const habits = habitsFor(mid);
  const [quick, setQuick] = useState<'last' | 'often'>('last');
  const quickList = (quick === 'last' ? habits.last : habits.often).filter((h) => !taken.has(base(h.food.n)));
  const addOften = gate((x: CatalogItem) => {
    const prev = d.meals;
    const cur = mealLog(d, mid);
    set({ meals: { ...d.meals, [mid]: { ...cur, extra: [...cur.extra, { n: x.n, k: x.k, p: x.p, est: false, type: x.type ?? 'veg' }], at: cur.at ?? d.min, skip: false } } });
    haptic.success();
    toast(`Added ${base(x.n)} to ${m.n.toLowerCase()}. Coach sees what changed`, { undo: () => set({ meals: prev }) });
  });
  // The meal has no check of its own: foods are checked one by one. The time it was eaten shows once a food is checked, and can be changed.
  const at = mealLog(d, mid).at;
  const pickTime = () => openSheet(<TimeSheet title={`When did you eat ${m.n}?`} initial={at ?? d.min} max={d.min} onSave={(v) => A.setMealTime(mid, v)} />, { label: 'Ate at' });

  return (
    // the meal is a standard card: lighter fill and the thin gradient stroke; the food cards inside keep their dotted outline
    <Card style={{ padding: 6, borderRadius: radii.card }}>
      <Row style={{ gap: 6 }}>
        <Pressy accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${m.n}, ${sub}`}
          onPress={() => setP({ openMeal: open ? 'none' : mid })} scaleTo={0.985} haptics={false} style={{ flex: 1, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10 }}>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontFamily: font.semibold, fontSize: 16 }}>{m.n}</Txt>
            <Txt muted style={{ fontSize: fontSizes.sm }}>{sub}</Txt>
          </View>
          <Chevron open={open} />
        </Pressy>
        {eaten > 0 && at != null && (
          <Pressy accessibilityRole="button" accessibilityLabel={`Ate at ${fmtClock(at)}. Change the time`} onPress={pickTime} scaleTo={0.96}
            style={{ height: 32, paddingHorizontal: 12, marginRight: 6, borderRadius: radii.pill, borderWidth: 1, borderColor: c.chipLine, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Clock size={14} color={c.muted} />
            <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.sm, lineHeight: 18 }}>{fmtClock(at)}</Txt>
          </Pressy>
        )}
      </Row>
      {open && (
        <FadeIn style={{ gap: 6, paddingHorizontal: 4, paddingTop: 4, paddingBottom: 6 }}>
          {items.map((it) => <ItemRow key={it.key} mid={mid} it={it} simple={simple} />)}
          {!paused && (habits.last.length > 0 || habits.often.length > 0) && (
            <View style={{ gap: 8, paddingTop: 8 }}>
              {/* two quick lists, one at a time: what was eaten last time and what is eaten often, as small cards to slide through */}
              <Row style={{ gap: 6, paddingHorizontal: 6 }}>
                {(['last', 'often'] as const).map((k) => (
                  <Option key={k} selected={quick === k} role="tab" accessibilityLabel={k === 'last' ? 'Last eaten' : 'Often eaten'} offLine={c.line} radius={round(32)} height={32} padX={12} onPress={() => { haptic.tick(); setQuick(k); }}>
                    <Txt style={{ fontSize: fontSizes.sm, lineHeight: 18, color: quick === k ? c.bg : c.ink }}>{k === 'last' ? 'Last eaten' : 'Often eaten'}</Txt>
                  </Option>
                ))}
              </Row>
              {quickList.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 6 }}>
                  {quickList.map((h) => <QuickFood key={h.food.n} h={h} onAdd={() => addOften(h.food)} />)}
                </ScrollView>
              ) : <Txt v="caption" style={{ paddingHorizontal: 6 }}>Everything here is already in this meal.</Txt>}
            </View>
          )}
          {!paused && <AteElse onPress={addElse} />}
        </FadeIn>
      )}
    </Card>
  );
}

// One food to add in one tap: a small dotted card with the name, the amount and calories, the line that says why it is here and a plus.
function QuickFood({ h, onAdd }: { h: Habit; onAdd: () => void }) {
  const { c } = useTheme();
  const cut = h.food.n.lastIndexOf(', ');
  const name = cut > 0 ? h.food.n.slice(0, cut) : h.food.n;
  const amount = cut > 0 ? h.food.n.slice(cut + 2) : '';
  return (
    <Pressy accessibilityRole="button" accessibilityLabel={`Add ${h.food.n}, ${h.food.k} kcal. ${h.note}`} onPress={onAdd} scaleTo={0.97}
      style={{ width: 158, borderRadius: radii.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.chipLine, backgroundColor: c.surface, padding: 10, gap: 4 }}>
      <Row style={{ gap: 6 }}>
        <FoodMark type={h.food.type ?? 'veg'} size={12} />
        <Txt numberOfLines={1} style={{ flex: 1, fontFamily: font.medium, fontSize: fontSizes.md, lineHeight: 20 }}>{name}</Txt>
      </Row>
      <Txt v="caption" numberOfLines={1}>{`${amount ? amount + ', ' : ''}${h.food.k} kcal`}</Txt>
      <Row style={{ justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <Txt v="caption" numberOfLines={1} style={{ flex: 1 }}>{h.note}</Txt>
        <View style={{ width: 28, height: 28, borderRadius: round(28), backgroundColor: c.surface3, alignItems: 'center', justifyContent: 'center' }}><Plus size={16} color={c.ink} /></View>
      </Row>
    </Pressy>
  );
}

function AteElse({ onPress }: { onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Button kind="dashed" size="fill" label="Ate something else?" accessibilityLabel="Ate something else? Log it" icon={<Plus size={16} color={c.ink} />} onPress={onPress} />
  );
}

// ---------- Diet segment ----------
export function DietPlan() {
  const { c } = useTheme();
  const { d } = useDomain();
  const { p } = usePlans();
  const paused = useLogsPaused();

  if (p.noPlan) {
    return (
      <FadeIn i={0}>
        <Card style={{ padding: 22, gap: 10 }}>
          <Tag label="Diet plan on the way" bg={c.accentSoft} fg={c.accentText} />
          <Txt v="headline">Coach Vikram shares your diet after the assessment</Txt>
          <Txt muted style={{ fontSize: fontSizes.md }}>Until then you can log what you eat.</Txt>
          {!paused && <Button kind="secondary" small label="Log a meal" onPress={() => router.push({ pathname: '/plans/log', params: { meal: dietOpenMeal(d) } })} style={{ alignSelf: 'flex-start' }} />}
        </Card>
      </FadeIn>
    );
  }

  // a day that has gone by shows what was logged on it, to read
  if (relDay(p) < 0) return <PastDiet week={p.week} day={p.day} />;

  const t = dietTotals(d, p);
  const openId = p.openMeal === 'none' ? null : p.openMeal ?? nextMeal(d) ?? 'lu';
  const onPlan = totals(d).onPlan;
  const overBy = Math.max(0, Math.round(t.k - KCAL_TARGET));
  return (
    <>
      <FadeIn i={0}>
        <Card style={{ paddingVertical: 16, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <KcalRing k={t.k} />
          <View style={{ flex: 1, gap: 10, minWidth: 0 }}>
            <MacroBar l="Protein" v={t.p} target={MACRO_TARGET.p} col={c.accent} />
            <MacroBar l="Carbs" v={t.c} target={MACRO_TARGET.c} col={c.cNutri} />
            <MacroBar l="Fat" v={t.f} target={MACRO_TARGET.f} col={c.cFat} />
          </View>
        </Card>
      </FadeIn>
      <FadeIn i={1}>
        {overBy > 0 && (
          <FadeIn accessibilityRole="alert" style={{ marginTop: 8, padding: 12, borderRadius: radii.md, backgroundColor: c.warnSoft }}>
            <Txt style={{ fontSize: fontSizes.sm, lineHeight: 19, color: c.warn }}>You&apos;re about {inr(overBy)} kcal over today. That&apos;s okay. Keep your next meal light and have some water.</Txt>
          </FadeIn>
        )}
      </FadeIn>
      <FadeIn i={2}>
        <Row style={{ gap: 16, paddingHorizontal: 6, paddingVertical: 2 }}>
          {(['veg', 'egg', 'nv'] as const).map((ty) => (
            <Row key={ty} style={{ gap: 5 }}><FoodMark type={ty} size={13} /><Txt v="caption">{ty === 'veg' ? 'Veg' : ty === 'egg' ? 'Egg' : 'Non-veg'}</Txt></Row>
          ))}
        </Row>
      </FadeIn>
      {MEALS.map((m, i) => <FadeIn key={m.id} i={3 + i}><MealCard mid={m.id} open={openId === m.id} /></FadeIn>)}
      <FadeIn i={3 + MEALS.length}>
        <View accessible accessibilityLabel={`This week: ${7 + onPlan} of 12 meals on plan`} style={{ gap: 2, paddingHorizontal: 6, paddingTop: 8, paddingBottom: 12 }}>
          <Row style={{ alignItems: 'baseline', gap: 6 }}>
            <Txt style={{ fontFamily: font.display, fontSize: fontSizes.xl4, lineHeight: 39, letterSpacing: -0.6 }}>{7 + onPlan}</Txt>
            <Txt muted style={{ fontFamily: font.display, fontSize: fontSizes.xl2, lineHeight: 29 }}>of 12</Txt>
          </Row>
          <Txt muted style={{ fontSize: fontSizes.sm }}>meals on plan this week</Txt>
        </View>
      </FadeIn>
    </>
  );
}
