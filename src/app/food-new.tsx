import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ChevronDown, Pencil, Plus, Trash2, X } from '@/lib/icons';
import { Field, Pressy, Row, Txt } from '@/components/ui';
import { Button, IconButton } from '@/design-system/primitives/Button';
import { Option } from '@/design-system/primitives/Option';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii, round } from '@/design-system/tokens';
import { haptic } from '@/lib/haptics';
import { BigTitle, ListRow } from '@/features/plans/parts';
import { createFood, DietKind, FOOD_UNITS, Ingredient, Micro } from '@/features/plans/customFoods';

// Create a food on a page of its own: photo, name, serving, diet type, calories and macros, micros and ingredients.
// The new food joins the food library and is there picked when this page closes.
const DIETS: { k: DietKind; label: string }[] = [
  { k: 'veg', label: 'Veg' },
  { k: 'egg', label: 'Eggetarian' },
  { k: 'non', label: 'Non-veg' },
  { k: 'vegan', label: 'Vegan' },
];
const MICRO_UNITS = ['mg', 'µg', 'g'];
const rid = () => Math.random().toString(36).slice(2, 8);
const num = (v: string) => parseFloat(v) || 0;
const NM = { minWidth: 0 }; // a text input is about 170 px wide by itself on the web: let it shrink inside its row
const decimal = (v: string) => v.replace(/[^0-9.]/g, '').slice(0, 6);

function Label({ children }: { children: React.ReactNode }) {
  return <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.base, lineHeight: 22, marginBottom: 10 }}>{children}</Txt>;
}

// the unit of a quantity: a field that opens a list of units
function UnitPick({ value, options, onChange, label }: { value: string; options: string[]; onChange: (u: string) => void; label: string }) {
  const { c } = useTheme();
  const { openSheet, closeSheet } = useOverlay();
  const open = () => openSheet(
    <View>
      <BigTitle style={{ paddingBottom: 8 }}>{label}</BigTitle>
      {options.map((o, i) => <ListRow key={o} label={o} chevron={false} last={i === options.length - 1} onPress={() => closeSheet(() => onChange(o))} />)}
    </View>, { label });
  return (
    <Pressy accessibilityRole="button" accessibilityLabel={`${label}: ${value}. Change`} onPress={open} scaleTo={0.98}
      style={{ minWidth: 130, height: 56, borderRadius: radii.xl, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.basePlus }}>{value}</Txt>
      <ChevronDown size={18} color={c.muted} />
    </Pressy>
  );
}

// one macro as a tile: its name over a field, two to a row
function MacroRow({ label, value, onChange, unit }: { label: string; value: string; onChange: (v: string) => void; unit: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
      <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.md, color: c.muted }}>{label}</Txt>
      <Field style={NM} value={value} onChangeText={(v) => onChange(decimal(v))} keyboardType="decimal-pad" placeholder="0" accessibilityLabel={label} trailing={<Txt style={{ fontFamily: font.medium, fontSize: fontSizes.sm, color: c.muted }}>{unit}</Txt>} />
    </View>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <View style={{ paddingHorizontal: 4, gap: 2 }}>
        <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, lineHeight: 24 }}>{title}</Txt>
        {hint ? <Txt v="caption">{hint}</Txt> : null}
      </View>
      <View style={{ borderRadius: radii.card, backgroundColor: c.cardLift, padding: 16, gap: 20 }}>{children}</View>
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
        <Row style={{ gap: 12 }}>
          <View style={{ flex: 1 }}><Field style={NM} value={g.qty} onChangeText={(v) => setG((x) => ({ ...x, qty: decimal(v) }))} keyboardType="decimal-pad" placeholder="1" accessibilityLabel="Quantity" /></View>
          <UnitPick label="Unit" value={g.unit} options={FOOD_UNITS} onChange={(u) => setG((x) => ({ ...x, unit: u }))} />
        </Row>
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
        <Row style={{ gap: 12 }}>
          <View style={{ flex: 1 }}><Field style={NM} value={amount} onChangeText={(v) => setAmount(decimal(v))} keyboardType="decimal-pad" placeholder="0" accessibilityLabel="Amount" /></View>
          <UnitPick label="Unit" value={unit} options={MICRO_UNITS} onChange={setUnit} />
        </Row>
      </View>
      <Button kind="primary" label="Add micro" disabled={!ok} onPress={() => onSave({ id: '', name: name.trim(), amount, unit })} />
    </View>
  );
}

export default function FoodNew() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { openSheet, closeSheet, toast } = useOverlay();
  const [name, setName] = useState('');
  const [qty, setQty] = useState('1');
  const [unit, setUnit] = useState('Pieces');
  const [diet, setDiet] = useState<DietKind>('veg');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [fat, setFat] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fiber, setFiber] = useState('');
  const [micros, setMicros] = useState<Micro[]>([]);
  const [ings, setIngs] = useState<Ingredient[]>([]);
  const [photo, setPhoto] = useState<string | undefined>();
  const ok = name.trim().length > 1 && num(qty) > 0 && num(kcal) > 0;
  const netG = ings.filter((i) => i.unit === 'Grams').reduce((a, i) => a + num(i.qty), 0);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/food-library'));

  const takePhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      const res = perm.granted ? await ImagePicker.launchCameraAsync({ quality: 0.7 }) : await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
      if (!res.canceled && res.assets[0]) setPhoto(res.assets[0].uri);
    } catch { toast('The camera could not open'); }
  };
  const save = () => {
    haptic.success();
    const v = { name: name.trim(), qty: qty.trim(), unit, diet, kcal: Math.round(num(kcal)), protein: num(protein), fat: num(fat), carbs: num(carbs), fiber: num(fiber), ingredients: ings, micros, photo };
    createFood(v);
    toast(`${v.name} added to your library`);
    close();
  };
  const editIng = (g: Ingredient) => openSheet(
    <IngredientForm key={g.id || 'new'} value={g} onSave={(x) => closeSheet(() => setIngs((l) => (x.id ? l.map((y) => (y.id === x.id ? x : y)) : [...l, { ...x, id: rid() }])))} />, { label: 'Ingredient' });
  const addMicro = () => openSheet(<MicroForm onSave={(m) => closeSheet(() => setMicros((l) => [...l, { ...m, id: rid() }]))} />, { label: 'Add micro' });

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
      <Row style={{ gap: 10, paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 8, justifyContent: 'space-between' }}>
        <IconButton label="Close" onPress={close} glass><X size={20} color={c.ink} /></IconButton>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, lineHeight: 24 }}>Create food</Txt>
          <Txt v="caption">Your food library</Txt>
        </View>
        <View style={{ width: 44 }} />
      </Row>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 28, paddingBottom: insets.bottom + 120 }}>
        <Pressy accessibilityRole="button" accessibilityLabel={photo ? 'Retake the food photo' : 'Take a photo of the food'} onPress={takePhoto} scaleTo={0.99}
          style={{ height: 172, borderRadius: radii.card, overflow: 'hidden', backgroundColor: c.cardLift, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
          {photo ? <Image source={{ uri: photo }} resizeMode="cover" accessibilityIgnoresInvertColors style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /> : null}
          <Row style={{ height: 44, borderRadius: round(44), paddingHorizontal: 18, gap: 8, backgroundColor: c.surface3 }}>
            <Camera size={18} color={c.ink} />
            <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.base }}>{photo ? 'Retake' : 'Take photo'}</Txt>
          </Row>
        </Pressy>

        <Section title="About the food" hint="What it is and how much one serving is">
        <View><Label>Food name</Label><Field style={NM} value={name} onChangeText={setName} placeholder="Enter food name" accessibilityLabel="Food name" /></View>

        <View>
          <Label>Serving quantity</Label>
          <Row style={{ gap: 12 }}>
            <View style={{ flex: 1 }}><Field style={NM} value={qty} onChangeText={(v) => setQty(decimal(v))} keyboardType="decimal-pad" placeholder="1" accessibilityLabel="Serving quantity" /></View>
            <UnitPick label="Serving unit" value={unit} options={FOOD_UNITS} onChange={setUnit} />
          </Row>
        </View>

        <View>
          <Label>Dietary type</Label>
          <View accessibilityLabel="Dietary type" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {DIETS.map((d) => (
              <Option key={d.k} selected={diet === d.k} look="fill" offLine={c.line} offFill={c.surface} radius={round(44)} height={44} padX={18} accessibilityLabel={d.label} onPress={() => { haptic.tick(); setDiet(d.k); }}>
                <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.md, lineHeight: 20, color: diet === d.k ? c.bg : c.ink }}>{d.label}</Txt>
              </Option>
            ))}
          </View>
        </View>
        </Section>

        <Section title="Nutrition" hint="For one serving">
            <View style={{ gap: 6 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.md, color: c.muted }}>Calories</Txt>
                {netG > 0 ? <Txt v="caption">{`Net wt: ${netG.toFixed(1)} g`}</Txt> : null}
              </Row>
              <Field style={NM} value={kcal} onChangeText={(v) => setKcal(v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="0" accessibilityLabel="Calories" trailing={<Txt style={{ fontFamily: font.medium, fontSize: fontSizes.sm, color: c.muted }}>Cal</Txt>} />
            </View>
            <Row style={{ gap: 12, alignItems: 'flex-start' }}>
              <MacroRow label="Protein" value={protein} onChange={setProtein} unit="g" />
              <MacroRow label="Carbs" value={carbs} onChange={setCarbs} unit="g" />
            </Row>
            <Row style={{ gap: 12, alignItems: 'flex-start' }}>
              <MacroRow label="Fat" value={fat} onChange={setFat} unit="g" />
              <MacroRow label="Fiber" value={fiber} onChange={setFiber} unit="g" />
            </Row>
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
            {!ings.length ? <Txt muted style={{ paddingVertical: 8 }}>No ingredients yet. Add what the food is made of.</Txt> : null}
            <Pressy accessibilityRole="button" accessibilityLabel="Add an ingredient" onPress={() => editIng({ id: '', name: '', qty: '', unit: 'Grams', kcal: 0 })} scaleTo={0.98}
              style={{ marginTop: 8, height: 48, borderRadius: round(48), borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Plus size={18} color={c.accentText} />
              <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.base, color: c.accentText }}>Add ingredient</Txt>
            </Pressy>
        </Section>
      </ScrollView>

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 16) + 6 }}>
        <Row style={{ gap: 12 }}>
          <View style={{ flex: 1 }}><Button kind="secondary" label="Cancel" onPress={close} /></View>
          <View style={{ flex: 1.5 }}><Button kind="glassAccent" label="Save" disabled={!ok} onPress={save} /></View>
        </Row>
      </View>
    </KeyboardAvoidingView>
  );
}
