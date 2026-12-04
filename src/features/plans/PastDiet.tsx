import React, { useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Row, Txt } from '@/components/ui';
import { MACRO_TARGET, MEALS } from '@/lib/data';
import { Pencil } from '@/lib/icons';
import { useNavHidden } from '@/components/FloatingTabBar';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { fontSizes, radii } from '@/design-system/tokens';
import { AmountStepper } from '@/design-system/primitives/AmountStepper';
import { haptic } from '@/lib/haptics';
import { fmtNum, parseQty, stepFor, unitLabel } from './qty';
import { FadeIn } from '@/design-system/primitives/FadeIn';
import { FoodCard } from '@/design-system/patterns/FoodCard';
import { DAYL, dateOf, monthOf, usePlans } from './store';
import { fmtClock } from './TimeSheet';
import { KcalRing, MacroBar } from './DietPlan';

// A day that has gone by, as it was logged: the totals, then each meal with what was eaten and when. One "Edit logged day" button floats at the bottom for the
// whole day: it puts every meal in edit mode (tap a food to tick or untick it), and Save keeps the change (the meal says "Edited by you").
// The log of earlier days comes from the phone's history; until that is connected these are sample days made from the day, so every past day on the strip has something to read.

type PastItem = { n: string; q: string; k: number; p: number; c: number; f: number; type?: 'veg' | 'egg' | 'nv'; eaten: boolean; yours?: boolean };
type PastMeal = { id: string; name: string; status: 'eaten' | 'partly' | 'skipped' | 'none'; at: number | null; items: PastItem[]; edited?: boolean };

export function dietDay(week: number, day: number): PastMeal[] {
  const s = week * 7 + day + 30; // days from a fixed start, kept positive
  return MEALS.map((m, mi) => {
    const r = (s * 3 + mi * 5) % 9;
    const status: PastMeal['status'] = r === 0 ? 'skipped' : r === 1 ? 'none' : r === 2 ? 'partly' : 'eaten';
    const at = status === 'skipped' || status === 'none' ? null : m.t + ((s * 11 + mi * 7) % 40) - 10;
    const planned: PastItem[] = m.items.map((it, k) => ({ ...it, eaten: status === 'eaten' || (status === 'partly' && k === 0) }));
    // some days an extra food was added on top
    const extra: PastItem[] = status !== 'skipped' && status !== 'none' && (s + mi) % 5 === 0 ? [{ n: 'Banana', q: '1', k: 105, p: 1, c: 27, f: 0, type: 'veg', eaten: true, yours: true }] : [];
    return { id: m.id, name: m.n, status, at, items: [...planned, ...extra] };
  });
}

// The member's changes to past days, kept for the session, and the day being edited right now (with its ticks).
type Store = { saved: Record<string, PastMeal>; editing: string | null; draft: Record<string, { on: boolean; por: number }[]> };
let store: Store = { saved: {}, editing: null, draft: {} };
const subs = new Set<() => void>();
const subscribe = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
const get = () => store;
const put = (next: Partial<Store>) => { store = { ...store, ...next }; subs.forEach((f) => f()); };
const dayKey = (week: number, day: number) => `${week}-${day}`;
const withEdits = (week: number, day: number) => dietDay(week, day).map((m) => store.saved[`${dayKey(week, day)}-${m.id}`] ?? m);

const startEdit = (week: number, day: number) => put({ editing: dayKey(week, day), draft: Object.fromEntries(withEdits(week, day).map((m) => [m.id, m.items.map((x) => ({ on: x.eaten, por: 1 }))])) });
const cancelEdit = () => put({ editing: null, draft: {} });
const saveEdit = (week: number, day: number) => {
  const saved = { ...store.saved };
  withEdits(week, day).forEach((m) => {
    const ticks = store.draft[m.id] ?? m.items.map((x) => ({ on: x.eaten, por: 1 }));
    if (ticks.every((v, i) => v.on === m.items[i].eaten && v.por === 1)) return; // untouched meals stay as they were
    const items = m.items.map((x, i) => scaled(x, ticks[i].por, ticks[i].on));
    const n = items.filter((x) => x.eaten).length;
    const meal = MEALS.find((q) => q.id === m.id)!;
    saved[`${dayKey(week, day)}-${m.id}`] = { ...m, items, edited: true, status: n === 0 ? 'none' : n === items.length ? 'eaten' : 'partly', at: n === 0 ? null : m.at ?? meal.t };
  });
  put({ saved, editing: null, draft: {} });
};
const toggle = (id: string, k: number) => put({ draft: { ...store.draft, [id]: (store.draft[id] ?? []).map((v, j) => (j === k ? { ...v, on: !v.on } : v)) } });
const setPor = (id: string, k: number, por: number) => put({ draft: { ...store.draft, [id]: (store.draft[id] ?? []).map((v, j) => (j === k ? { ...v, por } : v)) } });

// A food at another amount: the amount text, calories and macros all scale together.
const scaled = (x: PastItem, por: number, eaten: boolean): PastItem => {
  const q = parseQty(x.q);
  const r = (v: number) => Math.round(v * por);
  return { ...x, eaten, q: q ? `${fmtNum(Math.round(q.n * por * 100) / 100)}${q.unit ? ' ' + q.unit : ''}` : x.q, k: r(x.k), p: r(x.p), c: r(x.c), f: r(x.f) };
};

/** Whether any food was eaten on a past day (with the member's changes). Reading it inside a component re-draws when a day is saved. */
export const usePastDayLogged = () => { const st = useSyncExternalStore(subscribe, get, get); void st; return (week: number, day: number) => withEdits(week, day).some((m) => m.items.some((i) => i.eaten)); };

/** The floating button of a past diet day: "Edit logged day", or Cancel and Save while the day is being edited. */
export function StickyDietEdit() {
  const { p } = usePlans();
  const s = useSyncExternalStore(subscribe, get, get);
  const insets = useSafeAreaInsets();
  const hidden = useNavHidden();
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: (hidden?.value ?? 0) * 20 }] }));
  const bottom = Math.max(insets.bottom - 6, 14) + 84;
  const editing = s.editing === dayKey(p.week, p.day);
  return (
    <FadeIn pointerEvents="box-none" style={[{ position: 'absolute', left: 16, right: 16, bottom }, lift]}>
      {editing ? (
        <Row style={{ gap: 8 }}>
          <View style={{ flex: 1 }}><Button kind="glassClear" label="Cancel" onPress={cancelEdit} /></View>
          <View style={{ flex: 1 }}><Button kind="glassPrimary" label="Save changes" onPress={() => saveEdit(p.week, p.day)} /></View>
        </Row>
      ) : <Button kind="glassPrimary" label="Edit logged day" icon={<Pencil size={18} />} onPress={() => startEdit(p.week, p.day)} />}
    </FadeIn>
  );
}

export function PastDiet({ week, day }: { week: number; day: number }) {
  const { c } = useTheme();
  const s = useSyncExternalStore(subscribe, get, get);
  const editing = s.editing === dayKey(week, day);
  const meals = withEdits(week, day);
  const t = { k: 0, p: 0, c: 0, f: 0 };
  meals.forEach((m) => m.items.forEach((i, k) => { const dr = editing ? s.draft[m.id]?.[k] : undefined; const v = dr ? scaled(i, dr.por, dr.on) : i; if (v.eaten) { t.k += v.k; t.p += v.p; t.c += v.c; t.f += v.f; } }));
  const name = `${DAYL[day]} ${dateOf(day, week)} ${monthOf(day, week)}`;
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
      <Txt v="label" accessibilityRole="header" style={{ paddingHorizontal: 6 }}>{`${name}, ${editing ? 'TICK FOODS AND CHANGE AMOUNTS' : 'WHAT YOU LOGGED'}`.toUpperCase()}</Txt>
      {meals.map((m, i) => {
        const ticks = editing ? s.draft[m.id] : undefined;
        const shown = m.items.map((x, k) => (ticks ? scaled(x, ticks[k].por, ticks[k].on) : x));
        const eatenN = shown.filter((x) => x.eaten).length;
        const kcal = shown.reduce((a, x) => a + (x.eaten ? x.k : 0), 0);
        const base = !editing && m.status === 'skipped' ? 'Skipped' : !editing && m.status === 'none' ? 'Not logged' : `${eatenN} of ${m.items.length} eaten, ${kcal} kcal`;
        const sub = m.edited && !editing ? `${base} · Edited by you` : base;
        return (
          <FadeIn key={m.id} i={1 + i}>
            <Card style={{ padding: 6, borderRadius: radii.card }}>
              <Row style={{ gap: 6, minHeight: 56, paddingHorizontal: 10 }}>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.lg }}>{m.name}</Txt>
                  <Txt muted style={{ fontSize: fontSizes.sm }}>{sub}</Txt>
                </View>
                {m.at != null && !editing ? <Txt muted style={{ fontFamily: font.medium, fontSize: fontSizes.sm }}>{fmtClock(m.at)}</Txt> : null}
              </Row>
              {m.status !== 'skipped' || editing ? (
                <View style={{ gap: 6, paddingHorizontal: 4, paddingTop: 4, paddingBottom: 6 }}>
                  {shown.map((it, k) => {
                    const on = it.eaten;
                    const q = parseQty(m.items[k].q);
                    const por = ticks?.[k].por ?? 1;
                    const step = q ? stepFor(q.unit) : 0;
                    const cur = q ? Math.round(q.n * por * 100) / 100 : 0;
                    const max = q ? Math.max(q.n * 4, step * 10) : 0;
                    const go = (v: number) => { if (!q) return; const n = Math.min(max, Math.max(step, Math.round(v * 100) / 100)); if (n !== cur) { haptic.tick(); setPor(m.id, k, n / q.n); } };
                    return (
                      <FoodCard key={it.n} state={on ? 'eaten' : 'skipped'} amountAlways pick={editing} onPress={editing ? () => toggle(m.id, k) : undefined}
                        name={it.n} type={it.type} amountText={editing && q ? undefined : it.q}
                        amount={editing && q ? <AmountStepper text={`${fmtNum(cur)} ${unitLabel(q.unit)}`} unit={q.unit} onLess={() => go(cur - step)} onMore={() => go(cur + step)} lessDisabled={cur <= step} moreDisabled={cur >= max} accessibilityLabel={`Amount of ${it.n}: ${fmtNum(cur)} ${unitLabel(q.unit)}`} /> : undefined} kcal={`${it.k} kcal`} macros={on && !editing ? `P ${it.p} · C ${it.c} · F ${it.f} g` : undefined}
                        tag={it.yours ? 'Yours' : undefined} note={on ? undefined : m.status === 'none' ? 'Not logged' : 'Not eaten'} label={`${it.n}, ${it.q}, ${on ? `eaten, ${it.k} kcal` : 'not eaten'}`} />
                    );
                  })}
                </View>
              ) : null}
            </Card>
          </FadeIn>
        );
      })}
    </>
  );
}
