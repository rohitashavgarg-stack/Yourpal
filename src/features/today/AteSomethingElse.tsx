import React, { useEffect, useRef, useState } from 'react';
import { Image, Platform, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Camera, Images, Library, X } from '@/lib/icons';
import { Button, Row, Txt } from '@/components/ui';
import { IconButton } from '@/design-system/primitives/Button';
import { ScanBracket } from '@/design-system/primitives/ScanBracket';
import { SheetFooter } from '@/design-system/primitives/Sheet';
import { FadeIn } from '@/design-system/primitives/FadeIn';
import { FoodCard } from '@/design-system/patterns/FoodCard';
import { useOverlay } from '@/components/Overlay';
import { MealId, SCAN_RESULT } from '@/lib/data';
import { mealLog, useDomain } from '@/lib/domain';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { haptic } from '@/lib/haptics';
import { fixed, fontSizes, radii, round } from '@/design-system/tokens';
import { mealById, mealKcal } from './meals';

/**
 * "Ate something else", one sheet and no chat: a heading with what was planned, the plate viewfinder with its four corners and a small round shutter inside it, then two
 * full-width round buttons: choose from the gallery and the food library (which opens its own page with the foods the member eats often and the ones suggested for this meal).
 * A photo, taken or chosen, stays in this sheet: the viewfinder shows it while the plate is read, then the foods found are listed as dotted cards, each with a tick that can be
 * taken off, and one button adds them to the meal.
 */
export function AteSomethingElse({ mealId, replaceIdx, backTo, fromLibrary, start }: { mealId: MealId; /** Open the camera or the gallery straight away, with no buttons first. */ start?: 'camera' | 'gallery'; /** Swapping this planned item: what is found replaces it instead of being added. */ replaceIdx?: number; backTo?: () => void; /** Opened from the food library page: no button back to the library. */ fromLibrary?: boolean }) {
  const { c } = useTheme();
  const { d, set } = useDomain();
  const { closeSheet, toast } = useOverlay();
  const meal = mealById(mealId);
  const repl = replaceIdx != null ? meal.items[replaceIdx] : null;
  const [shot, setShot] = useState<string | null>(null); // the photo just taken or chosen
  const [scan, setScan] = useState<'idle' | 'busy' | 'done' | 'fail'>('idle');
  const [off, setOff] = useState<number[]>([]); // foods found that the member took the tick off
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // a photo is in: read the plate here, in the sheet
  const read = (uri: string | null) => {
    clearTimeout(timer.current);
    setShot(uri); setOff([]); setScan('busy'); haptic.light();
    timer.current = setTimeout(() => { setScan(d.scanFails ? 'fail' : 'done'); if (d.scanFails) haptic.error(); else haptic.success(); }, 1600);
  };
  const again = () => { clearTimeout(timer.current); setShot(null); setScan('idle'); setOff([]); haptic.tick(); };

  const library = () => closeSheet(() => router.push({ pathname: '/food-library', params: { mealId, ...(replaceIdx != null ? { replaceIdx: String(replaceIdx) } : null) } }));
  const shoot = async (): Promise<boolean> => {
    try {
      if (Platform.OS !== 'web') { const p = await ImagePicker.requestCameraPermissionsAsync(); if (!p.granted) { haptic.error(); toast('Allow the camera in your settings to take a photo'); return false; } }
      const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 });
      if (!r.canceled && r.assets?.[0]?.uri) { read(r.assets[0].uri); return true; }
    } catch { toast('Could not open the camera'); }
    return false;
  };
  const choose = async (): Promise<boolean> => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
      if (!r.canceled && r.assets?.[0]?.uri) { read(r.assets[0].uri); return true; }
    } catch { toast('Could not open your photos'); }
    return false;
  };
  // started from the popup menu: the picker opens at once, and the sheet closes if nothing was taken
  useEffect(() => {
    if (!start) return;
    const t = setTimeout(() => { (start === 'camera' ? shoot() : choose()).then((ok) => { if (!ok) closeSheet(); }); }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const items = SCAN_RESULT.filter((_, i) => !off.includes(i));
  const total = items.reduce((a, x) => a + x.k, 0);
  const prot = items.reduce((a, x) => a + x.p, 0);
  const add = () => {
    if (!items.length) return;
    const label = items.map((x) => x.n).join(' + ');
    const prev = d.meals;
    const cur = mealLog(d, mealId);
    const at = cur.at ?? d.min;
    closeSheet(() => {
      if (replaceIdx != null && repl) {
        const eaten = cur.eaten.includes(replaceIdx) ? cur.eaten : [...cur.eaten, replaceIdx];
        set({ meals: { ...d.meals, [mealId]: { ...cur, repl: { ...cur.repl, [replaceIdx]: { n: label, k: total, p: prot, est: true, type: 'veg' } }, eaten, at, skip: false } }, openMeal: mealId });
        toast(`Swapped ${repl.n.toLowerCase()} for ${label}`, { undo: () => set({ meals: prev }) });
        backTo?.();
      } else {
        set({ meals: { ...d.meals, [mealId]: { ...cur, extra: [...cur.extra, ...items.map((x) => ({ n: x.n, k: x.k, p: x.p, est: true, type: 'veg' as const }))], at, skip: false } }, openMeal: mealId });
        toast(`Added to ${meal.n.toLowerCase()}. Coach sees what changed`, { undo: () => set({ meals: prev }) });
        backTo?.();
      }
      haptic.success();
    });
  };

  const title = repl ? `Swap ${repl.n.toLowerCase()}` : `Add to ${meal.n.toLowerCase()}`;
  const planned = repl ? `Planned: ${repl.n}, ${repl.k} kcal` : `Planned: ${meal.items.map((it) => it.n).join(', ')}, ${mealKcal(meal)} kcal`;
  const reading = scan !== 'idle'; // a photo is being read, or has been

  return (
    <View style={{ gap: 12 }}>
      <Row style={{ alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1, gap: 2, paddingTop: 2 }}>
          <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.xl, lineHeight: 30 }}>{title}</Txt>
          <Txt muted numberOfLines={2} style={{ fontSize: fontSizes.md }}>{planned}</Txt>
        </View>
        <IconButton label="Close" onPress={() => closeSheet()} glass size={44} radius={round(44)}><X size={20} color={c.ink} /></IconButton>
      </Row>

      {/* the photo while the plate is read, with four white corners */}
      {reading ? (
        <View accessibilityLiveRegion="polite" accessibilityLabel={scan === 'busy' ? 'Looking at your plate' : undefined} style={{ height: 200, borderRadius: radii.card, overflow: 'hidden', backgroundColor: fixed.dark, alignItems: 'center', justifyContent: 'center' }}>
          {shot ? <Image accessible={false} source={{ uri: shot }} accessibilityIgnoresInvertColors resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /> : null}
          <ScanBracket pos="tl" /><ScanBracket pos="tr" /><ScanBracket pos="bl" /><ScanBracket pos="br" />
          {scan === 'busy' ? <Txt style={{ position: 'absolute', bottom: 14, color: fixed.white, fontSize: fontSizes.md, lineHeight: 20, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 }}>Looking at your plate…</Txt> : null}
        </View>
      ) : null}

      {!reading ? (
        <>
          <Button kind="secondary" label="Take photo" icon={<Camera size={18} color={c.ink} />} onPress={shoot} accessibilityLabel="Take a photo of your plate" />
          <Button kind="secondary" label="Choose from gallery" icon={<Images size={18} color={c.ink} />} onPress={choose} accessibilityLabel="Choose a photo from your phone" />
          {!fromLibrary ? <Button kind="secondary" label="Food library" icon={<Library size={18} color={c.ink} />} onPress={library} accessibilityLabel="Open the food library: foods you often eat and foods suggested for this meal" /> : null}
        </>
      ) : null}

      {scan === 'fail' ? (
        <FadeIn style={{ gap: 12 }}>
          <View style={{ paddingVertical: 12, paddingHorizontal: 14, borderRadius: radii.md, backgroundColor: c.warnSoft }}>
            <Txt style={{ fontSize: fontSizes.md, color: c.warn }}><Txt style={{ fontFamily: font.semibold, color: c.warn }}>Couldn&apos;t read that.</Txt> Too dark or too close. Try the whole plate in good light, or pick it from the food library.</Txt>
          </View>
          <Button kind="secondary" label="Scan again" icon={<Camera size={18} color={c.ink} />} onPress={again} />
          {!fromLibrary ? <Button kind="secondary" label="Food library" icon={<Library size={18} color={c.ink} />} onPress={library} /> : null}
        </FadeIn>
      ) : null}

      {scan === 'done' ? (
        <FadeIn style={{ gap: 8 }}>
          <Txt v="label" style={{ paddingHorizontal: 4 }}>OUR BEST GUESS</Txt>
          {SCAN_RESULT.map((x, i) => {
            const on = !off.includes(i);
            const tog = () => { haptic.light(); setOff((o) => (on ? [...o, i] : o.filter((k) => k !== i))); };
            return <FoodCard key={x.n} state="todo" checked={on} name={x.n} kcal={`about ${x.k} kcal`} macros={`P ${x.p} g`} onPress={tog} onCheck={tog} checkLabel={`${on ? 'Remove' : 'Keep'} ${x.n}`} label={`${x.n}, about ${x.k} kcal. ${on ? 'Included' : 'Left out'}. Tap to ${on ? 'leave it out' : 'include it'}`} />;
          })}
          <Button kind="ghost" small label="Scan again" onPress={again} />
        </FadeIn>
      ) : null}

      {scan === 'done' ? (
        <SheetFooter>
          <Button kind="glassPrimary" label={items.length ? repl ? `Swap for ${total} kcal` : `Add ${total} kcal to ${meal.n.toLowerCase()}` : 'Pick at least one food'} disabled={!items.length} onPress={add} />
        </SheetFooter>
      ) : null}
    </View>
  );
}
