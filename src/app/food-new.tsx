import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Beef, Check, Salad, ChevronDown, Egg, Leaf, Pencil, Plus, Sprout, Trash2, X } from '@/lib/icons';
import { ProgressiveBlur } from '@/components/Glass';
import { Field, Pressy, Row, Txt } from '@/components/ui';
import { Button, IconButton } from '@/design-system/primitives/Button';
import { Option } from '@/design-system/primitives/Option';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii, round } from '@/design-system/tokens';
import { haptic } from '@/lib/haptics';
import { BigTitle, ListRow } from '@/features/plans/parts';
import { fmtNum, gramsText } from '@/features/plans/qty';
import { createFood, DietKind, FOOD_UNITS, Ingredient, Micro } from '@/features/plans/customFoods';

// Create a food on a page of its own: photo, name, serving, diet type, calories and macros, micros and ingredients.
// The new food joins the food library and is there picked when this page closes.
const DIETS: { k: DietKind; label: string; Icon: typeof Leaf; tone: (t: ReturnType<typeof useTheme>) => string }[] = [
  { k: 'veg', label: 'Veg', Icon: Leaf, tone: (t) => t.c.good },
  { k: 'egg', label: 'Eggetarian', Icon: Egg, tone: (t) => t.c.warn },
  { k: 'non', label: 'Non-veg', Icon: Beef, tone: (t) => t.s.danger.fg },
  { k: 'vegan', label: 'Vegan', Icon: Sprout, tone: (t) => t.c.good },
];
const MICRO_UNITS = ['mg', 'µg', 'g'];
const rid = () => Math.random().toString(36).slice(2, 8);
const num = (v: string) => parseFloat(v) || 0;
const NM = { minWidth: 0 }; // a text input is about 170 px wide by itself on the web: let it shrink inside its row
const decimal = (v: string) => v.replace(/[^0-9.]/g, '').slice(0, 6);

function Label({ children }: { children: React.ReactNode }) {
  return <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.base, lineHeight: 22, marginBottom: 10 }}>{children}</Txt>;
}

// the unit of a quantity: a field that opens a bottom sheet of units on the page; inside a sheet the units show as chips
function UnitPick({ value, options, onChange, label, inline }: { value: string; options: string[]; onChange: (u: string) => void; label: string; inline?: boolean }) {
  const { c } = useTheme();
  const { openMenu } = useOverlay();
  const box = React.useRef<ViewInstance>(null);
  if (inline) {
    return (
      <View accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => (
          <Option key={o} selected={o === value} look="fill" offLine={c.line} offFill={c.surface} radius={round(40)} height={40} padX={14} accessibilityLabel={o} onPress={() => { haptic.tick(); onChange(o); }}>
            <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.md, lineHeight: 20, color: o === value ? c.bg : c.ink }}>{o}</Txt>
          </Option>
        ))}
      </View>
    );
  }
  const open = () => box.current?.measureInWindow((x, y, w, h) => {
    haptic.tick();
    openMenu({ plain: true, anchor: { x, y, w, h }, preview: null, label, items: options.map((o) => ({ label: o, icon: (col: string) => (o === value ? <Check size={20} color={col} /> : null), onPress: () => onChange(o) })) });
  });
  return (
    <View ref={box} collapsable={false}>
    <Pressy accessibilityRole="button" accessibilityLabel={`${label}: ${value}. Change`} onPress={open} scaleTo={0.98}>
      <View style={{ minWidth: 130, height: 56, borderRadius: radii.xl, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.basePlus }}>{value}</Txt>
        <ChevronDown size={18} color={c.muted} />
      </View>
    </Pressy>
    </View>
  );
}

// one macro as a tile: its name over a field, two to a row
function MacroRow({ label, value, onChange, unit, dot, placeholder = '0' }: { label: string; value: string; onChange: (v: string) => void; unit: string; dot?: string; placeholder?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
      <Row style={{ gap: 6 }}>
        {dot ? <View style={{ width: 8, height: 8, borderRadius: round(8), backgroundColor: dot }} /> : null}
        <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.md, color: c.muted }}>{label}</Txt>
      </Row>
      <Field style={NM} value={value} onChangeText={(v) => onChange(decimal(v))} keyboardType="decimal-pad" placeholder={placeholder} accessibilityLabel={label} trailing={<Txt style={{ fontFamily: font.medium, fontSize: fontSizes.sm, color: c.muted }}>{unit}</Txt>} />
    </View>
  );
}

// the calories, the number that matters most: big, on its own
function CalorieHero({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { c } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ borderBottomWidth: focus ? 1.5 : 1, borderBottomColor: focus ? c.accent : c.line, paddingBottom: 8 }}>
      <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.md, lineHeight: 20, color: c.muted }}>Calories</Txt>
      <Row style={{ gap: 8 }}>
        <TextInput value={value} onChangeText={onChange} keyboardType="number-pad" placeholder="0" placeholderTextColor={c.muted} accessibilityLabel="Calories" onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          style={{ flex: 1, minWidth: 0, height: 60, fontFamily: font.display, fontSize: fontSizes.xl5, color: c.ink, outlineStyle: 'none' as any }} />
        <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.basePlus, color: c.muted }}>kcal</Txt>
      </Row>
    </View>
  );
}

// a section of the form: a heading and its fields on the page itself, no box around them
function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 2 }}>
        <Txt accessibilityRole="header" style={{ fontFamily: font.display, fontSize: fontSizes.xl, lineHeight: 28 }}>{title}</Txt>
        {hint ? <Txt v="caption">{hint}</Txt> : null}
      </View>
      {children}
    </View>
  );
}

// where the calories come from, as the share of protein, carbs and fat
function Split({ p, cb, f }: { p: number; cb: number; f: number }) {
  const { c } = useTheme();
  const e = [p * 4, cb * 4, f * 9];
  const sum = e[0] + e[1] + e[2];
  if (sum <= 0) return null;
  const pc = e.map((x) => Math.round((x / sum) * 100));
  const cols = [c.good, c.accent, c.warn];
  const names = ['Protein', 'Carbs', 'Fat'];
  return (
    <View accessible accessibilityLabel={`Calories from ${names.map((n, i) => `${n} ${pc[i]} percent`).join(', ')}`} style={{ gap: 8 }}>
      <Row style={{ height: 8, borderRadius: round(8), overflow: 'hidden', gap: 2 }}>
        {e.map((x, i) => (x > 0 ? <View key={names[i]} style={{ flex: x, backgroundColor: cols[i] }} /> : null))}
      </Row>
      <Row style={{ justifyContent: 'space-between' }}>
        {names.map((n, i) => <Txt key={n} v="caption">{`${n} ${pc[i]}%`}</Txt>)}
      </Row>
    </View>
  );
}

function IngredientForm({ value, onSave }: { value: Ingredient; onSave: (g: Ingredient) => void }) {
  const [g, setG] = useState(value);
  const ok = g.name.trim().length > 0 && num(g.qty) > 0;
  return (
    <View style={{ gap: 16, paddingBottom: 8 }}>
      <BigTitle>{value.id ? 'Edit ingredient' : 'Add ingredient'}</BigTitle>
      <View><Label>Name</Label><Field style={NM} value={g.name} onChangeText={(v) => setG((x) => ({ ...x, name: v }))} placeholder="For example, Flour" accessibilityLabel="Ingredient name" /></View>
      <View>
        <Label>Quantity</Label>
        <View style={{ gap: 12 }}>
          <Field style={NM} value={g.qty} onChangeText={(v) => setG((x) => ({ ...x, qty: decimal(v) }))} keyboardType="decimal-pad" placeholder="1" accessibilityLabel="Quantity" />
          <UnitPick inline label="Unit" value={g.unit} options={FOOD_UNITS} onChange={(u) => setG((x) => ({ ...x, unit: u }))} />
        </View>
      </View>
      <View><Label>Calories</Label><Field style={NM} value={g.kcal ? String(g.kcal) : ''} onChangeText={(v) => setG((x) => ({ ...x, kcal: parseInt(v.replace(/\D/g, '') || '0', 10) }))} keyboardType="number-pad" placeholder="0" accessibilityLabel="Ingredient calories" /></View>
      <Button kind="primary" label={value.id ? 'Save ingredient' : 'Add ingredient'} disabled={!ok} onPress={() => onSave({ ...g, name: g.name.trim() })} />
    </View>
  );
}

function MicroForm({ onSave }: { onSave: (m: Micro) => void }) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [unit, setUnit] = useState('mg');
  const ok = name.trim().length > 0 && num(amount) > 0;
  return (
    <View style={{ gap: 16, paddingBottom: 8 }}>
      <View style={{ gap: 4 }}><BigTitle>Add micro</BigTitle><Txt muted>For example, Iron or Vitamin C.</Txt></View>
      <View><Label>Name</Label><Field style={NM} value={name} onChangeText={setName} placeholder="Micronutrient" accessibilityLabel="Micronutrient name" /></View>
      <View>
        <Label>Amount</Label>
        <View style={{ gap: 12 }}>
          <Field style={NM} value={amount} onChangeText={(v) => setAmount(decimal(v))} keyboardType="decimal-pad" placeholder="0" accessibilityLabel="Amount" />
          <UnitPick inline label="Unit" value={unit} options={MICRO_UNITS} onChange={setUnit} />
        </View>
      </View>
      <Button kind="primary" label="Add micro" disabled={!ok} onPress={() => onSave({ id: '', name: name.trim(), amount, unit })} />
    </View>
  );
}

export default function FoodNew() {
  const theme = useTheme();
  const { c } = theme;
  const insets = useSafeAreaInsets();
  const { openSheet, closeSheet, toast } = useOverlay();
  const typed = useLocalSearchParams<{ name?: string }>().name; // what was searched for in the library and not found
  const [name, setName] = useState(typed ?? '');
  const [qty, setQty] = useState('1');
  const [unit, setUnit] = useState('Pieces');
  const [diet, setDiet] = useState<DietKind>('veg');
  const [net, setNet] = useState(''); // net weight of one serving, in grams
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [fat, setFat] = useState('');
  const [carbs, setCarbs] = useState('');
  const [micros, setMicros] = useState<Micro[]>([]);
  const [ings, setIngs] = useState<Ingredient[]>([]);
  const ok = name.trim().length > 1 && num(qty) > 0 && num(kcal) > 0;
  const fromMacros = Math.round(num(protein) * 4 + num(carbs) * 4 + num(fat) * 9); // calories the macros add up to
  const netG = ings.filter((i) => i.unit === 'Grams').reduce((a, i) => a + num(i.qty), 0);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/food-library'));

  const save = () => {
    haptic.success();
    const v = { name: name.trim(), qty: qty.trim(), unit, diet, kcal: Math.round(num(kcal)), protein: num(protein), fat: num(fat), carbs: num(carbs), fiber: 0, ingredients: ings, micros, netG: num(net) || undefined };
    createFood(v);
    toast(`${v.name} added to your library`);
    close();
  };
  const editIng = (g: Ingredient) => openSheet(
    <IngredientForm key={g.id || 'new'} value={g} onSave={(x) => closeSheet(() => setIngs((l) => (x.id ? l.map((y) => (y.id === x.id ? x : y)) : [...l, { ...x, id: rid() }])))} />, { label: 'Ingredient' });
  const addMicro = () => openSheet(<MicroForm onSave={(m) => closeSheet(() => setMicros((l) => [...l, { ...m, id: rid() }]))} />, { label: 'Add micro' });

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
      {/* the header floats over the page with the progressive blur, no colour behind it */}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 }}>
      <ProgressiveBlur height={insets.top + 68 + 30} />
      <Row style={{ gap: 10, paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 8, justifyContent: 'space-between' }}>
        <IconButton label="Close" onPress={close} glass><X size={20} color={c.ink} /></IconButton>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, lineHeight: 24 }}>Create food</Txt>
          <Txt v="caption">Your food library</Txt>
        </View>
        <View style={{ width: 44 }} />
      </Row>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 36, paddingTop: insets.top + 68, paddingBottom: insets.bottom + 120 }}>
        <View style={{ gap: 20 }}>
        <View><Label>Food name</Label><Field style={NM} value={name} onChangeText={setName} placeholder="Enter food name" accessibilityLabel="Food name" /></View>

        <View>
          <Label>Serving quantity</Label>
          <Row style={{ gap: 12 }}>
            <View style={{ flex: 1 }}><Field style={NM} value={qty} onChangeText={(v) => setQty(decimal(v))} keyboardType="decimal-pad" placeholder="1" accessibilityLabel="Serving quantity" /></View>
            <UnitPick label="Serving unit" value={unit} options={FOOD_UNITS} onChange={setUnit} />
          </Row>
          {gramsText(num(qty), unit.toLowerCase().replace(/s$/, '')) ? <Txt v="caption" style={{ marginTop: 8 }}>{`${fmtNum(num(qty))} ${unit.toLowerCase()}, ${gramsText(num(qty), unit.toLowerCase().replace(/s$/, ''))}`}</Txt> : null}
        </View>

        <View>
          <Label>Dietary type</Label>
          <View accessibilityLabel="Dietary type" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {DIETS.map((d) => (
              <Option key={d.k} selected={diet === d.k} look="fill" offLine={c.line} offFill={c.surface} radius={round(44)} height={44} padX={18} accessibilityLabel={d.label} onPress={() => { haptic.tick(); setDiet(d.k); }}>
                <Row style={{ gap: 6 }}>
                  <d.Icon size={16} color={diet === d.k ? c.bg : d.tone(theme)} />
                  <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.md, lineHeight: 20, color: diet === d.k ? c.bg : c.ink }}>{d.label}</Txt>
                </Row>
              </Option>
            ))}
          </View>
        </View>
        </View>

        <Section title="Nutrition" hint="For one serving">
          <View style={{ borderRadius: radii.card, backgroundColor: c.cardLift, borderWidth: 1, borderColor: c.line, padding: 18, gap: 18 }}>
            <CalorieHero value={kcal} onChange={(v) => setKcal(v.replace(/\D/g, '').slice(0, 4))} />
            <MacroRow label="Net weight" value={net} onChange={setNet} unit="g" placeholder={netG > 0 ? String(Math.round(netG * 10) / 10) : '0'} />
            {/* the three that make up the calories, in one row */}
            <Row style={{ gap: 10, alignItems: 'flex-start' }}>
              <MacroRow label="Protein" value={protein} onChange={setProtein} unit="g" dot={c.good} />
              <MacroRow label="Carbs" value={carbs} onChange={setCarbs} unit="g" dot={c.accent} />
              <MacroRow label="Fat" value={fat} onChange={setFat} unit="g" dot={c.warn} />
            </Row>
            <Split p={num(protein)} cb={num(carbs)} f={num(fat)} />
            {!kcal && fromMacros > 0 ? (
              <Pressy accessibilityRole="button" accessibilityLabel={`Use ${fromMacros} kcal worked out from protein, carbs and fat`} onPress={() => { haptic.tick(); setKcal(String(fromMacros)); }} scaleTo={0.98} style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' }}>
                <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.md, color: c.accentText }}>{`Use ${fromMacros} kcal from your protein, carbs and fat`}</Txt>
              </Pressy>
            ) : null}
            {micros.length ? (
              <View style={{ borderTopWidth: 1, borderTopColor: c.line }}>
                {micros.map((m) => (
                  <Row key={m.id} style={{ minHeight: 48, gap: 12 }}>
                    <Txt style={{ flex: 1, fontFamily: font.medium, fontSize: fontSizes.base }}>{m.name}</Txt>
                    <Txt muted>{`${m.amount} ${m.unit}`}</Txt>
                    <Pressy accessibilityRole="button" accessibilityLabel={`Remove ${m.name}`} hitSlop={6} onPress={() => setMicros((l) => l.filter((y) => y.id !== m.id))} style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}><Trash2 size={18} color={c.muted} /></Pressy>
                  </Row>
                ))}
              </View>
            ) : null}
            <Pressy accessibilityRole="button" accessibilityLabel="Add micros" onPress={addMicro} scaleTo={0.98} style={{ height: 48, borderRadius: round(48), borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Plus size={18} color={c.accentText} />
              <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.base, color: c.accentText }}>Add micros</Txt>
            </Pressy>
          </View>
        </Section>

        <Section title="Ingredients" hint="Optional: what the food is made of">
            {ings.map((g, i) => (
              <Row key={g.id} style={{ minHeight: 64, gap: 8, borderBottomWidth: i === ings.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.base }}>{g.name}</Txt>
                  <Txt v="caption">{`${g.qty} ${g.unit.toLowerCase()}, ${g.kcal} cal`}</Txt>
                </View>
                <Pressy accessibilityRole="button" accessibilityLabel={`Edit ${g.name}`} hitSlop={4} onPress={() => editIng(g)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Pencil size={19} color={c.muted} /></Pressy>
                <Pressy accessibilityRole="button" accessibilityLabel={`Remove ${g.name}`} hitSlop={4} onPress={() => setIngs((l) => l.filter((y) => y.id !== g.id))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Trash2 size={19} color={c.muted} /></Pressy>
              </Row>
            ))}
            {!ings.length ? (
              <View style={{ borderRadius: radii.card, backgroundColor: c.cardLift, borderWidth: 1, borderColor: c.line, padding: 20, alignItems: 'center', gap: 14 }}>
                <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: 56, height: 56, borderRadius: round(56), backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Salad size={26} color={c.muted} strokeWidth={1.6} /></View>
                <View style={{ gap: 4, alignItems: 'center' }}>
                  <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, lineHeight: 24, textAlign: 'center' }}>No ingredients yet</Txt>
                  <Txt muted style={{ fontSize: fontSizes.md, lineHeight: 20, textAlign: 'center' }}>Add what the food is made of. You can skip this.</Txt>
                </View>
                <Button kind="secondary" label="Add ingredient" icon={<Plus size={18} color={c.ink} />} onPress={() => editIng({ id: '', name: '', qty: '', unit: 'Grams', kcal: 0 })} />
              </View>
            ) : null}
            {ings.length ? <Pressy accessibilityRole="button" accessibilityLabel="Add an ingredient" onPress={() => editIng({ id: '', name: '', qty: '', unit: 'Grams', kcal: 0 })} scaleTo={0.98}
              style={{ marginTop: 8, height: 48, borderRadius: round(48), borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Plus size={18} color={c.accentText} />
              <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.base, color: c.accentText }}>Add ingredient</Txt>
            </Pressy> : null}
        </Section>
      </ScrollView>

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 16) + 6 }}>
        <Row style={{ gap: 12 }}>
          {/* a solid backing under each button, so a dimmed Save does not show the page through it */}
          <View style={{ flex: 1, borderRadius: round(60), backgroundColor: c.bg }}><Button kind="secondary" label="Cancel" onPress={close} /></View>
          <View style={{ flex: 1.5, borderRadius: round(60), backgroundColor: c.bg }}><Button kind="glassAccent" label="Save" disabled={!ok} onPress={save} /></View>
        </Row>
      </View>
    </KeyboardAvoidingView>
  );
}
