import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from '@/lib/icons';
import { Field, Row, Txt } from '@/components/ui';
import { Button, IconButton } from '@/design-system/primitives/Button';
import { FoodCard } from '@/design-system/patterns/FoodCard';
import { AmountStepper } from '@/design-system/primitives/AmountStepper';
import { fmtQty, parseQty, stepFor } from '@/features/plans/qty';
import { useOverlay } from '@/components/Overlay';
import { CATALOG, CatalogItem, FoodCat, MealId, SWAPS } from '@/lib/data';
import { habitsFor } from '@/features/plans/habits';
import { Option } from '@/design-system/primitives/Option';
import { allowedFor, usePlans } from '@/features/plans/store';
import { mealLog, useDomain } from '@/lib/domain';
import { useLeaveIfPaused } from '@/lib/logGate';
import { useTheme } from '@/theme/ThemeProvider';
import { haptic } from '@/lib/haptics';
import { fontSizes, round } from '@/design-system/tokens';
import { mealById } from '@/features/today/meals';

// The food library as a full page: search, tick what you ate, add it to the meal.
export default function FoodLibrary() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { d, set } = useDomain();
  const { toast } = useOverlay();
  useLeaveIfPaused();
  const p = useLocalSearchParams<{ mealId?: MealId; replaceIdx?: string; shelf?: string }>();
  const { p: plans } = usePlans();
  const mealId = (p.mealId ?? 'sn') as MealId;
  const meal = mealById(mealId);
  // close: back to where it was opened from, or to Today when the page was opened on its own
  const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string[]>([]);
  // Swapping a planned item: the shelf Suggested comes first and holds what is related to that item. Logging something else: Most eaten comes first.
  const replaceIdx = p.replaceIdx != null ? Number(p.replaceIdx) : null;
  const repl = replaceIdx != null ? meal.items[replaceIdx] : null;
  const related: CatalogItem[] = repl ? (SWAPS[repl.n] ?? SWAPS.any).filter((o) => allowedFor(plans.diet, o.type) && `${o.q} ${o.n}`.toLowerCase() !== `${repl.q} ${repl.n}`.toLowerCase()).map((o) => ({ n: `${o.n}, ${o.q}`, k: o.k, p: o.p, type: o.type, cat: 'Meals' as FoodCat, meals: [mealId] })) : [];
  const pool = [...related, ...CATALOG.filter((x) => !related.some((o) => o.n === x.n))];
  const qq = q.toLowerCase();
  // Three shelves from what this member does at this kind of meal: what they ate last time, what they eat often, and what would suit it. Swapping puts the related foods first on Suggested.
  const H = habitsFor(mealId);
  const SHELVES = ['Last eaten', 'Often eaten', 'Suggested', 'All foods'] as const;
  const [cat, setCat] = useState<(typeof SHELVES)[number]>(p.shelf === 'often' ? 'Often eaten' : p.shelf === 'last' ? 'Last eaten' : p.shelf === 'all' ? 'All foods' : repl ? 'Suggested' : 'Last eaten');
  const habits = cat === 'All foods' ? [...CATALOG].sort((x, y) => x.n.localeCompare(y.n)).map((food) => ({ food, note: '' })) : cat === 'Last eaten' ? H.last : cat === 'Often eaten' ? H.often : [...related.map((food) => ({ food, note: `Instead of ${repl?.n.toLowerCase()}` })), ...H.suggested.filter((h) => !related.some((o) => o.n === h.food.n))];
  const noteOf = new Map(habits.map((h) => [h.food.n, h.note]));
  const res = qq ? pool.filter((x) => x.n.toLowerCase().includes(qq)) : habits.map((h) => h.food);
  // the amount picked on a card, before it is added: the food's name and its usual amount are in one string ("Poha, 1 plate")
  const [amts, setAmts] = useState<Record<string, number>>({});
  const split = (f: CatalogItem) => { const cut = f.n.lastIndexOf(', '); return { name: cut > 0 ? f.n.slice(0, cut) : f.n, qty: parseQty(cut > 0 ? f.n.slice(cut + 2) : undefined) }; };
  const curOf = (f: CatalogItem) => amts[f.n] ?? split(f).qty?.n ?? 1;
  const porOf = (f: CatalogItem) => curOf(f) / (split(f).qty?.n ?? 1);
  const kOf = (f: CatalogItem) => Math.round(f.k * porOf(f));
  const pOf = (f: CatalogItem) => Math.round(f.p * porOf(f));
  const to = (f: CatalogItem, v: number) => { const q = split(f).qty; if (!q) return; const st = stepFor(q.unit); const max = Math.max(q.n * 4, st * 10); haptic.tick(); setAmts((o) => ({ ...o, [f.n]: Math.min(max, Math.max(st, Math.round(v * 100) / 100)) })); };
  const nameOf = (f: CatalogItem) => { const q = split(f).qty; return q ? `${split(f).name}, ${fmtQty(curOf(f), q.unit)}` : f.n; };
  const picked = pool.filter((x) => sel.includes(x.n));
  const total = picked.reduce((a, x) => a + kOf(x), 0);

  const add = () => {
    if (!picked.length) return;
    const prev = d.meals;
    const cur = mealLog(d, mealId);
    if (repl && replaceIdx != null) {
      const label = picked.map((x) => nameOf(x)).join(' + ');
      set({ meals: { ...d.meals, [mealId]: { ...cur, repl: { ...cur.repl, [replaceIdx]: { n: label, k: total, p: picked.reduce((a, x) => a + pOf(x), 0), est: false, type: picked[0]?.type ?? 'veg' } }, skip: false } }, openMeal: mealId });
      haptic.success();
      toast(`Swapped ${repl.n.toLowerCase()} for ${label}`, { undo: () => set({ meals: prev }) });
      close();
      return;
    }
    set({ meals: { ...d.meals, [mealId]: { ...cur, extra: [...cur.extra, ...picked.map((x) => ({ n: nameOf(x), k: kOf(x), p: pOf(x), est: false, type: x.type ?? 'veg' }))], at: cur.at ?? d.min, skip: false } }, openMeal: mealId });
    haptic.success();
    toast(`Added to ${meal.n.toLowerCase()}. Coach sees what changed`, { undo: () => set({ meals: prev }) });
    close();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
      {/* no heading: the search box and a cross at the top right */}
      <Row style={{ gap: 10, paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 8 }}>
        <View style={{ flex: 1 }}><Field accessibilityLabel="Search the food library" value={q} onChangeText={setQ} placeholder="Search poha, dal, curd…" autoFocus /></View>
        <IconButton label="Close" onPress={close} glass><X size={20} color={c.ink} /></IconButton>
      </Row>
      <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: insets.bottom + 100 }} keyboardShouldPersistTaps="handled">
        {!qq ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 4 }}>
            {SHELVES.map((k) => (
              <Option key={k} selected={cat === k} role="tab" accessibilityLabel={k === 'Suggested' ? `Suggested for ${meal.n.toLowerCase()}` : k} offLine={c.line} radius={round(36)} height={36} padX={14} onPress={() => { haptic.tick(); setCat(k); }}>
                <Txt style={{ fontSize: fontSizes.md, lineHeight: 20, color: cat === k ? c.bg : c.ink }}>{k}</Txt>
              </Option>
            ))}
          </ScrollView>
        ) : null}
        {res.map((f, i) => {
          const on = sel.includes(f.n);
          const tog = () => setSel((l) => (on ? l.filter((x) => x !== f.n) : [...l, f.n]));
          const why = noteOf.get(f.n);
          const { name, qty } = split(f);
          const cur = curOf(f), kc = kOf(f), pr = pOf(f);
          const step = qty ? stepFor(qty.unit) : 0;
          const max = qty ? Math.max(qty.n * 4, step * 10) : 0;
          // on Last eaten the foods are grouped by the day they were eaten; on the other shelves the reason sits in the nutrition line
          const heading = !qq && cat === 'Last eaten' && why && (i === 0 || noteOf.get(res[i - 1].n) !== why) ? why : null;
          const line = `P ${pr} · C ${Math.round((kc * 0.5) / 4)} · F ${Math.round((kc * 0.3) / 9)} g`;
          return (
            <React.Fragment key={f.n}>
              {heading ? <Txt v="caption" style={{ paddingTop: i === 0 ? 0 : 10, paddingHorizontal: 4 }}>{heading}</Txt> : null}
              <FoodCard pick state={on ? 'eaten' : 'todo'} name={name} type={f.type ?? 'veg'}
                amount={qty ? <AmountStepper text={fmtQty(cur, qty.unit)} unit={qty.unit} onLess={() => to(f, cur - step)} onMore={() => to(f, cur + step)} lessDisabled={cur <= step} moreDisabled={cur >= max} /> : undefined}
                kcal={`${kc} kcal`} macros={why && cat !== 'Last eaten' ? `${why}, ${line}` : line}
                onPress={tog} onCheck={tog} onHold={() => { haptic.medium(); router.push({ pathname: '/food', params: { mid: mealId, cat: f.n } }); }}
                checkLabel={`${on ? 'Remove' : 'Pick'} ${name}`} label={`${name}, ${qty ? fmtQty(cur, qty.unit) + ', ' : ''}${kc} kcal${why ? `. ${why}` : ''}. Tap to ${on ? 'remove' : 'pick'}, hold for details`} />
            </React.Fragment>
          );
        })}
        {res.length === 0 && <Txt muted style={{ fontSize: fontSizes.md, paddingVertical: 16 }}>{qq ? 'Nothing in the library matches that. Go back and type it instead.' : `Nothing in ${cat.toLowerCase()} yet.`}</Txt>}
      </ScrollView>
      {/* a floating button over the list: no bar behind it and no line above it */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 16) + 6 }}>
        <View style={{ borderRadius: round(60), backgroundColor: c.bg }}>
          <Button kind="glassAccent" label={picked.length ? repl ? `Swap for ${total} kcal` : `Add ${total} kcal to ${meal.n.toLowerCase()}` : repl ? 'Pick a swap' : 'Pick what you ate'} disabled={!picked.length} onPress={add} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
