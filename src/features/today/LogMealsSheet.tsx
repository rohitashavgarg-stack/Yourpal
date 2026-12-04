import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button, Pressy, Row, Txt } from '@/components/ui';
import { Plus } from '@/lib/icons';
import { QuickLogSheet } from './QuickLogSheet';
import { SheetFooter } from '@/design-system/primitives/Sheet';
import { CheckCircle, FoodMark, Tag } from '@/components/bits';
import { CATALOG, MealId, MEALS, OFTEN } from '@/lib/data';
import { Extra, mealLog, useDomain, useMeals } from '@/lib/domain';
import { useLogGate } from '@/lib/logGate';
import { useOverlay } from '@/components/Overlay';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { radii, fontSizes } from '@/design-system/tokens';
import { fmtQty, parseQty, stepFor } from '@/features/plans/qty';
import { AmountStepper } from '@/design-system/primitives/AmountStepper';
import { FoodCard } from '@/design-system/patterns/FoodCard';
import { toastCopy } from '@/lib/microcopy';
import { TimeSheet } from '@/features/plans/TimeSheet';
import { QuickChip } from '@/features/plans/QuickChip';
import { habitsFor } from '@/features/plans/habits';
import { CardEdge } from '@/design-system/primitives/CardEdge';

// What the sheet edits before it is saved: which planned foods were eaten, how much of each, and the foods added with "Ate something else".
// held: foods added to the meal that are marked as not consumed. They stay in the meal as an unticked card.
export type MealDraft = { eaten: number[]; por: Record<number, number>; extra: Extra[]; held: Extra[] };

// "Log meal" on the meals card and on the update card both open this for the meal that is due (lunch, dinner...). It looks like the meal card
// in Plans: the meal with its item count, calories and protein, one row per food with an amount stepper and the macros under it, and a big
// circle to tick what was eaten. Tap a row to tick it, hold it to open the food's page. Nothing is saved until "Save meal": closing the
// sheet leaves the meal as it was. (Foods added with "Ate something else" are saved by that sheet, and come back here already in the list.)
export function LogMealsSheet({ mealId, draft: start }: { mealId: MealId; draft?: Partial<MealDraft> }) {
  const { c } = useTheme();
  const { d, set } = useDomain();
  const { patch } = useMeals();
  const { gate } = useLogGate();
  const { closeSheet, openSheet, toast } = useOverlay();
  const m = MEALS.find((q) => q.id === mealId)!;
  const x = mealLog(d, mealId);
  const [dr, setDr] = useState<MealDraft>({ eaten: start?.eaten ?? x.eaten, por: start?.por ?? x.por ?? {}, extra: start?.extra ?? x.extra, held: start?.held ?? x.held ?? [] });

  const tick = gate((k: number) => { haptic.light(); setDr((s) => ({ ...s, eaten: s.eaten.includes(k) ? s.eaten.filter((i) => i !== k) : [...s.eaten, k] })); });
  const total = m.items.length + dr.extra.length + dr.held.length, eatenN = dr.eaten.length + dr.extra.length;
  const allOn = eatenN === total;
  const tickAll = gate(() => { haptic.light(); setDr((s) => ({ ...s, eaten: allOn ? [] : m.items.map((_, k) => k), extra: allOn ? s.extra : [...s.extra, ...s.held], held: allOn ? s.held : [] })); });
  const setAmount = gate((k: number, por: number) => { haptic.tick(); setDr((s) => ({ ...s, por: { ...s.por, [k]: por } })); });
  // a food added to the meal: unticking it keeps it in the meal as an unticked card, ticking it again logs it
  const untickExtra = gate((j: number) => { haptic.light(); setDr((s) => ({ ...s, extra: s.extra.filter((_, i) => i !== j), held: [...s.held, s.extra[j]] })); });
  const tickHeld = gate((j: number) => { haptic.success(); setDr((s) => ({ ...s, held: s.held.filter((_, i) => i !== j), extra: [...s.extra, s.held[j]] })); });
  // the amount of an added food: its name, calories and protein follow the amount
  const setExtraAmount = (held: boolean, j: number, v: number) => {
    haptic.tick();
    setDr((s) => {
      const list = held ? s.held : s.extra;
      const e = list[j];
      const cut = e.n.lastIndexOf(', ');
      const q = cut > 0 ? parseQty(e.n.slice(cut + 2)) : null;
      if (!q) return s;
      const ratio = v / q.n;
      const next = list.map((y, i) => (i === j ? { ...y, n: `${e.n.slice(0, cut)}, ${fmtQty(v, q.unit)}`, k: Math.round(e.k * ratio), p: Math.round(e.p * ratio) } : y));
      return held ? { ...s, held: next } : { ...s, extra: next };
    });
  };
  // something that is not on the plan: scan the plate, write it or pick from the catalogue; then back here with what was ticked so far
  const elseFood = gate(() => closeSheet(() => openSheet(<QuickLogSheet mealId={mealId} mode="scan" backTo={() => openSheet(<LogMealsSheet mealId={mealId} draft={{ eaten: dr.eaten, por: dr.por, held: dr.held }} />, { label: 'Log meal' })} />, { label: 'Log a meal' })));
  const openFood = (k: number, extra: boolean) => closeSheet(() => router.push({ pathname: '/food', params: { mid: mealId, k: String(k), extra: extra ? '1' : '0' } }));
  // foods this member often eats: the ones that suit this meal first, then the rest of the most eaten, never one already on the plan or already added
  const base = (n: string) => n.split(',')[0].trim().toLowerCase();
  const taken = new Set([...m.items.map((it) => base(it.n)), ...dr.extra.map((e) => base(e.n)), ...dr.held.map((e) => base(e.n))]);
  const oftenAll = CATALOG.filter((x) => OFTEN.includes(x.n) && !taken.has(base(x.n)));
  const often = [...oftenAll.filter((x) => x.meals.includes(mealId)), ...oftenAll.filter((x) => !x.meals.includes(mealId))].slice(0, 3);
  const addOften = gate((x: (typeof CATALOG)[number]) => { haptic.light(); setDr((s) => ({ ...s, extra: [...s.extra, { n: x.n, k: x.k, p: x.p, est: false, type: x.type ?? 'veg' }] })); });
  // "Same as yesterday": what was eaten the last time at this kind of meal, in one tap. Like the diet page, it goes once a food from it is in the meal.
  const habits = habitsFor(mealId);
  const usedLast = [...dr.extra, ...dr.held].some((e) => habits.last.some((h) => base(h.food.n) === base(e.n)));
  const lastFree = usedLast ? [] : habits.last.filter((h) => !taken.has(base(h.food.n)));
  const lastList = lastFree.filter((h) => h.note === lastFree[0]?.note);
  const addLast = gate(() => {
    if (!lastList.length) return;
    haptic.success();
    setDr((s) => ({ ...s, extra: [...s.extra, ...lastList.map((h) => ({ n: h.food.n, k: h.food.k, p: h.food.p, est: false, type: h.food.type ?? ('veg' as const) }))] }));
  });
  const anyEaten = dr.eaten.length > 0 || dr.extra.length > 0;
  const commit = (at?: number) => {
    const prev = d.meals;
    patch(mealId, { eaten: dr.eaten, por: dr.por, extra: dr.extra, held: dr.held, skip: false, at: anyEaten ? at ?? x.at ?? d.min : x.at });
    haptic.success();
    toast(toastCopy.mealSaved(m.n), { undo: () => set({ meals: prev }) });
  };
  // Save asks when the meal was eaten. It is already set to now (or to the time the meal already has), so the usual case is one more tap.
  const save = gate(() => {
    if (!anyEaten) { closeSheet(() => commit()); return; }
    closeSheet(() => openSheet(
      <TimeSheet title={`When did you eat ${m.n}?`} initial={x.at ?? d.min} max={d.min} saveLabel="Save meal" onSave={commit}
        onCancel={() => openSheet(<LogMealsSheet mealId={mealId} draft={{ eaten: dr.eaten, por: dr.por, extra: dr.extra, held: dr.held }} />, { label: 'Log meal' })} />,
      { label: 'Ate at' },
    ));
  });
  const skip = gate(() => {
    if (x.skip) { patch(mealId, { skip: false }); return; }
    const prev = d.meals;
    patch(mealId, { skip: true, eaten: [] });
    closeSheet(() => toast(toastCopy.mealSkipped(m.n), { undo: () => set({ meals: prev }) }));
  });

  // calories and protein follow the drafted amounts
  const now = m.items.map((it, k) => {
    const r = x.repl[k];
    const por = dr.por[k] ?? 1;
    return r ? { n: r.n, k: r.k, p: r.p, replaced: true } : { n: it.n, k: Math.round(it.k * por), p: Math.round(it.p * por), replaced: false };
  });
  const kcal = now.reduce((a, n) => a + n.k, 0) + dr.extra.reduce((a, e) => a + e.k, 0), prot = now.reduce((a, n) => a + n.p, 0) + dr.extra.reduce((a, e) => a + e.p, 0);

  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 8 }}>
        <Row style={{ justifyContent: 'space-between', paddingBottom: 2 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, lineHeight: 24 }}>{m.n}</Txt>
            <Txt v="caption">{`${allOn ? 'All eaten' : eatenN ? `${eatenN} of ${total} eaten` : `${total} items`} · ~${kcal} kcal · P ${prot} g`}</Txt>
          </View>
          <CheckCircle on={allOn} size={40} tone="good" label={allOn ? 'Unmark all' : 'Mark all as eaten'} onPress={tickAll} />
        </Row>
        {m.items.map((it, k) => {
          const on = dr.eaten.includes(k);
          const n = now[k];
          const qty = n.replaced ? null : parseQty(it.q);
          const por = dr.por[k] ?? 1;
          const step = qty ? stepFor(qty.unit) : 0;
          const cur = qty ? Math.round(qty.n * por * 100) / 100 : 0;
          const max = qty ? Math.max(qty.n * 4, step * 10) : 0;
          const to = (v: number) => qty && setAmount(k, Math.min(max, Math.max(step, Math.round(v * 100) / 100)) / qty.n);
          return (
            <FoodCard key={k} pick state={on ? 'eaten' : 'todo'} name={n.n} type={it.type}
              amount={qty ? <AmountStepper text={fmtQty(cur, qty.unit)} unit={qty.unit} onLess={() => to(cur - step)} onMore={() => to(cur + step)} lessDisabled={cur <= step} moreDisabled={cur >= max} /> : undefined}
              amountText={qty ? fmtQty(cur, qty.unit) : ''} kcal={`${n.k} kcal`} macros={`P ${n.p} · C ${Math.round((n.k * 0.5) / 4)} · F ${Math.round((n.k * 0.3) / 9)} g`}
              onPress={() => tick(k)} onCheck={() => tick(k)} onHold={() => { haptic.medium(); openFood(k, false); }}
              checkLabel={`Mark ${n.n} as eaten`} label={`${n.n}. ${on ? 'Eaten' : 'Not eaten'}. Tap to ${on ? 'unmark' : 'mark as eaten'}, hold for details`} />
          );
        })}
        {[...dr.extra.map((e, j) => ({ e, j, held: false })), ...dr.held.map((e, j) => ({ e, j, held: true }))].map(({ e, j, held }) => {
          // like the diet card: the name, an amount stepper, the calories and the macros. Tap to tick or untick it; unticked it stays in the meal.
          const cut = e.n.lastIndexOf(', ');
          const name = cut > 0 ? e.n.slice(0, cut) : e.n;
          const qty = cut > 0 ? parseQty(e.n.slice(cut + 2)) : null;
          const step = qty ? stepFor(qty.unit) : 0;
          const cur = qty ? qty.n : 0;
          const max = qty ? Math.max(qty.n * 4, step * 10) : 0;
          const to = (v: number) => setExtraAmount(held, j, Math.min(max, Math.max(step, Math.round(v * 100) / 100)));
          const toggle = held ? () => tickHeld(j) : () => untickExtra(j);
          return (
            <FoodCard key={`${held ? 'h' : 'x'}${j}`} pick state={held ? 'todo' : 'eaten'} name={name} type={e.type ?? 'veg'}
              amount={qty ? <AmountStepper text={fmtQty(cur, qty.unit)} unit={qty.unit} onLess={() => to(cur - step)} onMore={() => to(cur + step)} lessDisabled={cur <= step} moreDisabled={cur >= max} /> : undefined}
              amountText={qty ? fmtQty(cur, qty.unit) : ''} kcal={`${e.k} kcal`} macros={`P ${e.p} · C ${Math.round((e.k * 0.5) / 4)} · F ${Math.round((e.k * 0.3) / 9)} g`}
              onPress={toggle} onCheck={toggle} onHold={held ? undefined : () => { haptic.medium(); openFood(j, true); }}
              checkLabel={`${held ? 'Mark' : 'Unmark'} ${e.n} as eaten`} label={`${e.n}, added by you. ${held ? 'Not eaten' : 'Eaten'}. Tap to ${held ? 'mark as eaten' : 'unmark'}`} />
          );
        })}
        {lastList.length > 0 && (
          <View style={{ borderRadius: radii.md, overflow: 'hidden', minHeight: 64, paddingVertical: 12, paddingLeft: 14, paddingRight: 6, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View pointerEvents="none" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: c.surface3, opacity: 0.8 }} />
            <CardEdge radius={radii.md} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt v="caption">{`Same as ${lastList[0].note === 'Yesterday' ? 'yesterday' : lastList[0].note}`}</Txt>
              <Txt numberOfLines={1} style={{ fontFamily: font.medium, fontSize: fontSizes.base, lineHeight: 22 }}>{lastList.map((h) => base(h.food.n).replace(/^./, (ch) => ch.toUpperCase())).join(', ')}</Txt>
              <Txt v="caption">{`${lastList.reduce((a, h) => a + h.food.k, 0)} kcal`}</Txt>
            </View>
            <CheckCircle on={false} size={30} tone="good" label={`Add ${lastList.map((h) => base(h.food.n)).join(' and ')}`} onPress={addLast} />
          </View>
        )}
        {often.length ? (
          <View style={{ gap: 8 }}>
            <Txt v="caption" style={{ paddingHorizontal: 6 }}>{`Often ate ${m.n.toLowerCase()}`}</Txt>
            <Row style={{ gap: 8, flexWrap: 'wrap', paddingHorizontal: 6 }}>
              {often.map((x) => <QuickChip key={x.n} food={x} onAdd={() => addOften(x)} />)}
            </Row>
          </View>
        ) : null}
        <Row style={{ gap: 8 }}>
          <Button kind="dashed" size="fill" label="Ate something else?" accessibilityLabel="Ate something else? Log it" icon={<Plus size={16} color={c.ink} />} onPress={elseFood} style={{ flex: 1.5 }} />
          <Button kind="quiet" size="fill" muted={!x.skip} label={x.skip ? 'Undo skip' : 'Skip meal'} onPress={skip} style={{ flex: 1 }} />
        </Row>
      </View>
      {/* pinned under the list, so Save meal stays in view however many foods the meal has */}
      <SheetFooter><Button kind="glassPrimary" label="Save meal" onPress={save} /></SheetFooter>
    </View>
  );
}
