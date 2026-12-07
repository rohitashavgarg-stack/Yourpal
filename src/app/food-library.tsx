import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import type { ViewInstance } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, Images, Plus, Search, UtensilsCrossed, X } from '@/lib/icons';
import { Field, Row, Txt } from '@/components/ui';
import { Button, IconButton } from '@/design-system/primitives/Button';
import { FoodCard } from '@/design-system/patterns/FoodCard';
import { useOverlay } from '@/components/Overlay';
import { CATALOG, CatalogItem, FoodCat, MealId, SWAPS } from '@/lib/data';
import { habitsFor } from '@/features/plans/habits';
import { Option } from '@/design-system/primitives/Option';
import { allowedFor, usePlans } from '@/features/plans/store';
import { mealLog, useDomain } from '@/lib/domain';
import { useLeaveIfPaused } from '@/lib/logGate';
import { useTheme } from '@/theme/ThemeProvider';
import { haptic } from '@/lib/haptics';
import { font, fontSizes, round } from '@/design-system/tokens';
import { AmountStepper } from '@/design-system/primitives/AmountStepper';
import { clearJustCreated, toCatalog, useCustomFoods } from '@/features/plans/customFoods';
import { fmtQty, gramsText, parseQty, stepFor } from '@/features/plans/qty';
import { mealById } from '@/features/today/meals';
import { AteSomethingElse } from '@/features/today/AteSomethingElse';

// A food in the library is "Name, amount": the name, and how much of it ("1 plate"). The amount can be changed on the card before the food is added.
const splitName = (n: string) => { const i = n.lastIndexOf(', '); return i > 0 ? { name: n.slice(0, i), qty: parseQty(n.slice(i + 2)) } : { name: n, qty: null }; };
const estC = (k: number) => Math.round((k * 0.5) / 4);
const estF = (k: number) => Math.round((k * 0.3) / 9);

// The food library as a full page: search, tick what you ate, add it to the meal.
export default function FoodLibrary() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { d, set } = useDomain();
  const { toast, openSheet, openMenu } = useOverlay();
  const photoBtn = React.useRef<ViewInstance>(null);
  useLeaveIfPaused();
  const p = useLocalSearchParams<{ mealId?: MealId; replaceIdx?: string; shelf?: string }>();
  const { p: plans } = usePlans();
  const mealId = (p.mealId ?? 'sn') as MealId;
  const meal = mealById(mealId);
  // close: back to where it was opened from, or to Today when the page was opened on its own
  const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string[]>([]);
  const [por, setPor] = useState<Record<string, number>>({}); // how much of the usual amount, by food: 1 is as listed
  // Swapping a planned item: the shelf Suggested comes first and holds what is related to that item. Logging something else: Most eaten comes first.
  const replaceIdx = p.replaceIdx != null ? Number(p.replaceIdx) : null;
  const repl = replaceIdx != null ? meal.items[replaceIdx] : null;
  const related: CatalogItem[] = repl ? (SWAPS[repl.n] ?? SWAPS.any).filter((o) => allowedFor(plans.diet, o.type) && `${o.q} ${o.n}`.toLowerCase() !== `${repl.q} ${repl.n}`.toLowerCase()).map((o) => ({ n: `${o.n}, ${o.q}`, k: o.k, p: o.p, type: o.type, cat: 'Meals' as FoodCat, meals: [mealId] })) : [];
  const custom = useCustomFoods();
  const mine: CatalogItem[] = custom.list.map(toCatalog);
  const pool = [...mine, ...related, ...CATALOG.filter((x) => !related.some((o) => o.n === x.n))];
  const qq = q.toLowerCase();
  // Three shelves from what this member does at this kind of meal: what they ate last time, what they eat often, and what would suit it. Swapping puts the related foods first on Suggested.
  const H = habitsFor(mealId);
  const SHELVES = ['Last eaten', 'Often eaten', 'Suggested', 'All foods'] as const;
  const [cat, setCat] = useState<(typeof SHELVES)[number]>(p.shelf === 'often' ? 'Often eaten' : p.shelf === 'last' ? 'Last eaten' : p.shelf === 'all' ? 'All foods' : repl ? 'Suggested' : 'Last eaten');
  const habits = cat === 'All foods' ? [...mine, ...[...CATALOG].sort((x, y) => x.n.localeCompare(y.n))].map((food) => ({ food, note: '' })) : cat === 'Last eaten' ? H.last : cat === 'Often eaten' ? H.often : [...related.map((food) => ({ food, note: `Instead of ${repl?.n.toLowerCase()}` })), ...H.suggested.filter((h) => !related.some((o) => o.n === h.food.n))];
  const noteOf = new Map(habits.map((h) => [h.food.n, h.note]));
  // a food just made on the Create food page comes back picked, on All foods where it is the first one
  const [seen, setSeen] = useState<string | null>(null);
  if (custom.justCreated && custom.justCreated !== seen) { setSeen(custom.justCreated); setCat('All foods'); setSel((l) => (l.includes(custom.justCreated!) ? l : [...l, custom.justCreated!])); }
  useEffect(() => { if (custom.justCreated) clearJustCreated(); }, [custom.justCreated]);
  const res = qq ? pool.filter((x) => x.n.toLowerCase().includes(qq)) : habits.map((h) => h.food);
  // each picked food at the amount chosen on its card: the name and the numbers follow the amount
  const scaled = (x: CatalogItem) => {
    const m = por[x.n] ?? 1;
    const { name, qty } = splitName(x.n);
    return { ...x, n: qty ? `${name}, ${fmtQty(Math.round(qty.n * m * 100) / 100, qty.unit)}` : x.n, k: Math.round(x.k * m), p: Math.round(x.p * m) };
  };
  const picked = pool.filter((x) => sel.includes(x.n)).map(scaled);
  const total = picked.reduce((a, x) => a + x.k, 0);

  const add = () => {
    if (!picked.length) return;
    const prev = d.meals;
    const cur = mealLog(d, mealId);
    if (repl && replaceIdx != null) {
      const label = picked.map((x) => x.n).join(' + ');
      set({ meals: { ...d.meals, [mealId]: { ...cur, repl: { ...cur.repl, [replaceIdx]: { n: label, k: total, p: picked.reduce((a, x) => a + x.p, 0), est: false, type: picked[0]?.type ?? 'veg' } }, skip: false } }, openMeal: mealId });
      haptic.success();
      toast(`Swapped ${repl.n.toLowerCase()} for ${label}`, { undo: () => set({ meals: prev }) });
      close();
      return;
    }
    set({ meals: { ...d.meals, [mealId]: { ...cur, extra: [...cur.extra, ...picked.map((x) => ({ n: x.n, k: x.k, p: x.p, est: false, type: x.type ?? 'veg' }))], at: cur.at ?? d.min, skip: false } }, openMeal: mealId });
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
      <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, padding: 16, gap: 8, paddingBottom: insets.bottom + 100 }} keyboardShouldPersistTaps="handled">
        {!qq ? (
          <Row style={{ gap: 8, paddingBottom: 4 }}>
            {SHELVES.map((k) => (
              <Option key={k} selected={cat === k} role="tab" accessibilityLabel={k === 'Suggested' ? `Suggested for ${meal.n.toLowerCase()}` : k} offLine={c.line} radius={round(36)} height={36} padX={14} onPress={() => { haptic.tick(); setCat(k); }}>
                <Txt style={{ fontSize: fontSizes.md, lineHeight: 20, color: cat === k ? c.bg : c.ink }}>{k}</Txt>
              </Option>
            ))}
          </Row>
        ) : null}
        {res.map((f, i) => {
          const on = sel.includes(f.n);
          // the note (Yesterday, Mon, 18 times this month) heads the cards that share it
          const head = !qq ? noteOf.get(f.n) : undefined;
          const newHead = !!head && (i === 0 || noteOf.get(res[i - 1].n) !== head);
          const tog = () => setSel((l) => (on ? l.filter((x) => x !== f.n) : [...l, f.n]));
          const why = noteOf.get(f.n);
          const { name, qty } = splitName(f.n);
          const m = por[f.n] ?? 1;
          const step = qty ? stepFor(qty.unit) : 0;
          const cur = qty ? Math.round(qty.n * m * 100) / 100 : 0;
          const max = qty ? Math.max(qty.n * 4, step * 10) : 0;
          const go = (v: number) => { if (!qty) return; const n = Math.min(max, Math.max(step, Math.round(v * 100) / 100)); if (n !== cur) { haptic.tick(); setPor((o) => ({ ...o, [f.n]: n / qty.n })); } };
          const k = Math.round(f.k * m);
          const macros = `P ${Math.round((f.p) * m)} · C ${Math.round((f.c ?? estC(f.k)) * m)} · F ${Math.round((f.f ?? estF(f.k)) * m)} g`;
          const amountText = qty ? fmtQty(cur, qty.unit) : '';
          return (
            <React.Fragment key={f.n}>
            {newHead ? <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.base, color: c.muted, paddingTop: i === 0 ? 0 : 12, paddingHorizontal: 4 }}>{head}</Txt> : null}
            <FoodCard state="todo" solid checked={on} name={name} type={f.type ?? 'veg'} kcal={`${k} kcal`} macros={macros} onPress={tog} onCheck={tog} onHold={() => { haptic.medium(); router.push({ pathname: '/food', params: { mid: mealId, cat: f.n } }); }} checkLabel={f.n}
              amount={qty ? <AmountStepper text={amountText} unit={qty.unit} onLess={() => go(cur - step)} onMore={() => go(cur + step)} lessDisabled={cur <= step} moreDisabled={cur >= max} accessibilityLabel={`Amount ${amountText}`} note={gramsText(cur, qty.unit, name) || undefined} /> : undefined}
              label={`${f.n}${why ? `. ${why}` : ''}. Tap to pick, hold for details`} />
            </React.Fragment>
          );
        })}
        {res.length === 0 && qq ? (
          <View style={{ flex: 1, minHeight: 360, alignItems: 'center', justifyContent: 'center', gap: 20, paddingHorizontal: 16 }}>
            {/* an empty plate with a magnifier on its rim */}
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: 132, height: 132, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 124, height: 124, borderRadius: round(124), backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 88, height: 88, borderRadius: round(88), borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
                  <UtensilsCrossed size={36} color={c.muted} strokeWidth={1.5} />
                </View>
              </View>
              <View style={{ position: 'absolute', right: 2, bottom: 6, width: 48, height: 48, borderRadius: round(48), backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: c.bg }}>
                <Search size={22} color={c.bg} strokeWidth={2.2} />
              </View>
            </View>
            <View style={{ gap: 6, alignItems: 'center' }}>
              <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.xl, lineHeight: 28, textAlign: 'center' }}>No food found</Txt>
              <Txt muted style={{ fontSize: fontSizes.base, lineHeight: 22, textAlign: 'center' }}>{`Nothing in the library matches "${q.trim()}". Add it yourself and it joins your library.`}</Txt>
            </View>
            <Button kind="primary" label="Add it manually" icon={<Plus size={18} color={c.bg} />} onPress={() => router.push({ pathname: '/food-new', params: { name: q.trim() } })} />
          </View>
        ) : null}
        {res.length === 0 && !qq ? <Txt muted style={{ fontSize: fontSizes.md, paddingVertical: 16 }}>{`Nothing in ${cat.toLowerCase()} yet.`}</Txt> : null}
      </ScrollView>
      {/* a floating button over the list: no bar behind it and no line above it */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 16) + 6 }}>
        <Row style={{ gap: 10 }}>
          <IconButton label="Create a food" onPress={() => router.push('/food-new')} glass><Plus size={22} color={c.ink} /></IconButton>
          <View ref={photoBtn} collapsable={false}>
            <IconButton label="Add from a photo: take one or choose from your gallery" glass onPress={() => photoBtn.current?.measureInWindow((x, y, w, h) => {
              const go = (start: 'camera' | 'gallery') => openSheet(<AteSomethingElse mealId={mealId} replaceIdx={replaceIdx ?? undefined} backTo={close} fromLibrary start={start} />, { label: 'Add from a photo' });
              openMenu({ plain: true, anchor: { x, y, w, h }, preview: null, label: 'Add from a photo', items: [
                { label: 'Take photo', icon: (col) => <Camera size={20} color={col} />, onPress: () => go('camera') },
                { label: 'Choose from gallery', icon: (col) => <Images size={20} color={col} />, onPress: () => go('gallery') },
              ] });
            })}><Camera size={22} color={c.ink} /></IconButton>
          </View>
          {/* a backing exactly the size of the button, so a dimmed one does not show the cards through it and nothing shows around it */}
          <View style={{ flex: 1, borderRadius: round(60), backgroundColor: picked.length ? 'transparent' : c.bg }}>
            <Button kind="glassAccent" label={picked.length ? repl ? `Swap for ${total} kcal` : `Add ${total} kcal to ${meal.n.toLowerCase()}` : repl ? 'Pick a swap' : 'Pick what you ate'} disabled={!picked.length} onPress={add} />
          </View>
        </Row>
      </View>
    </KeyboardAvoidingView>
  );
}
