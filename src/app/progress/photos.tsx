import React, { useEffect, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import type { ViewInstance } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { ChevronsLeftRight, Eye, Lock, Plus, Trash2 } from '@/lib/icons';
import { fade } from '@/theme/motion';
import { Button, Pressy, Row, Txt } from '@/components/ui';
import { Tag } from '@/components/bits';
import { useOverlay } from '@/components/Overlay';
import type { MenuAnchor } from '@/design-system/primitives/ContextMenu';
import { useTheme } from '@/theme/ThemeProvider';
import { haptic } from '@/lib/haptics';
import { Hint, SubPage } from '@/features/progress/parts';
import { TopGlow } from '@/design-system/primitives/TopGlow';
import { useLook } from '@/features/progress/look';
import { progressStore } from '@/features/progress/store';
import { AFTER_PHOTO, BEFORE_PHOTO, photoOf } from '@/features/progress/photoAssets';
import { useProgressScenarios } from '@/features/progress/scenarios';
import { font, radii, fontSizes, fixed } from '@/design-system/tokens';
import { IconBadge } from '@/design-system/primitives/IconBadge';
import { FadeIn } from '@/design-system/primitives/FadeIn';

const SCRIM = 'rgba(0,0,0,0.55)';

function PhotoTile({ d, shared, zoomed, onDouble, onHold }: { d: string; shared: boolean; zoomed: boolean; onDouble: () => void; onHold: (a: MenuAnchor) => void }) {
  const { c } = useTheme();
  const s = useSharedValue(1);
  const last = useRef(0);
  const box = useRef<ViewInstance>(null);
  useEffect(() => { s.value = withTiming(zoomed ? 1.8 : 1, { duration: 350, easing: Easing.bezier(0.22, 1, 0.36, 1) }); }, [zoomed]);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  // Holding lifts the photo where it is: its place on the window goes to the menu layer.
  const hold = () => box.current?.measureInWindow((x, y, w, h) => { haptic.medium(); onHold({ x, y, w, h }); });
  const tap = () => { const now = Date.now(); if (now - last.current < 320) { last.current = 0; onDouble(); } else last.current = now; };
  return (
    <View ref={box} collapsable={false}>
    <Pressy accessibilityRole="imagebutton" accessibilityLabel={`Progress photo ${d}, ${shared ? 'shared with Coach Vikram' : 'private'}${zoomed ? ', zoomed' : ''}. Double tap to zoom`} accessibilityHint="Double tap to zoom. Hold for more actions" accessibilityActions={[{ name: 'longpress', label: 'Photo actions' }]} onAccessibilityAction={(e) => { if (e.nativeEvent.actionName === 'longpress') hold(); }} onPress={tap} onLongPress={hold} delayLongPress={380} haptics={false}
      style={{ height: 210, borderRadius: radii.lg, backgroundColor: c.surface, overflow: 'hidden' }}>
      <Animated.View style={[{ flex: 1 }, a]}><Image accessible={false} source={photoOf(d)} resizeMode="cover" accessibilityIgnoresInvertColors style={{ width: '100%', height: '100%' }} /></Animated.View>
      <Tag label={d} bg={SCRIM} fg={fixed.white} style={{ position: 'absolute', left: 10, bottom: 10 }} />
      <View pointerEvents="none" style={{ position: 'absolute', right: 10, top: 10, flexDirection: 'row', alignItems: 'center', gap: 4, height: 24, paddingHorizontal: 8, borderRadius: radii.pill, backgroundColor: shared ? fixed.white : SCRIM }}>
        {shared ? <Eye size={12} color={fixed.dark} /> : <Lock size={12} color={fixed.white} />}
        <Txt style={{ fontSize: fontSizes.xs, lineHeight: 16, color: shared ? fixed.dark : fixed.white }}>{shared ? 'Shared' : 'Private'}</Txt>
      </View>
    </Pressy>
    </View>
  );
}

function Compare({ latest }: { latest: string }) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const [pos, setPos] = useState(50);
  const setFromX = (x: number) => { if (w > 0) setPos(Math.max(0, Math.min(100, Math.round((x / w) * 100)))); };
  // Horizontal drag moves the divider; a vertical drag still scrolls the page. Touch-down jumps the divider.
  const pan = Gesture.Pan().activeOffsetX([-6, 6]).failOffsetY([-14, 14]).runOnJS(true)
    .onBegin((e) => setFromX(e.x))
    .onUpdate((e) => setFromX(e.x))
    .onEnd(() => haptic.light());
  return (
    <FadeIn>
      <GestureDetector gesture={pan}>
        <View collapsable={false} onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityRole="adjustable" accessibilityLabel="Compare photos, drag to reveal"
          accessibilityValue={{ min: 0, max: 100, now: pos, text: `${pos}% of Sep 2 shown` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => setPos((p) => (e.nativeEvent.actionName === 'increment' ? Math.min(100, p + 5) : Math.max(0, p - 5)))}
          style={{ height: 440, borderRadius: radii.xl, overflow: 'hidden', backgroundColor: c.surface, cursor: 'ew-resize' as any }}>
          <Image accessible={false} source={AFTER_PHOTO} resizeMode="cover" accessibilityIgnoresInvertColors style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} />
          <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pos}%`, overflow: 'hidden' }}>
            <Image accessible={false} source={BEFORE_PHOTO} resizeMode="cover" accessibilityIgnoresInvertColors style={{ width: w || 358, height: 440 }} />
          </View>
          <Tag label="Sep 2" bg={SCRIM} fg={fixed.white} style={{ position: 'absolute', left: 12, top: 12 }} />
          <Tag label={latest} bg={SCRIM} fg={fixed.white} style={{ position: 'absolute', right: 12, top: 12 }} />
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: `${pos}%`, width: 2, marginLeft: -1, backgroundColor: fixed.white, alignItems: 'center', justifyContent: 'center' }}>
            <IconBadge size={44} radius={radii.lg} bg={fixed.white}>
              <ChevronsLeftRight size={18} color={fixed.dark} />
            </IconBadge>
          </View>
        </View>
      </GestureDetector>
    </FadeIn>
  );
}

export default function Photos() {
  const { c } = useTheme();
  const { toast, openMenu, openSheet, closeSheet } = useOverlay();
  const ps = progressStore.use();
  const [zoom, setZoom] = useState<number | null>(null);
  const [comparing, setComparing] = useState(false);
  useProgressScenarios('Progress · Photos', [
    { label: 'Mode', options: ['Grid', 'Compare'], value: comparing ? 'Compare' : 'Grid', onPick: (v) => setComparing(v === 'Compare' && ps.photos.length >= 2) },
    { label: 'Photos', options: ['Two', 'One only'], value: ps.photos.length < 2 ? 'One only' : 'Two', onPick: (v) => { progressStore.set({ photos: v === 'Two' ? [{ d: 'Sep 2' }, { d: 'Sep 30' }] : [{ d: 'Sep 2' }] }); setComparing(false); } },
  ], [], [comparing, ps.photos.length]);

  // before a photo is added the member chooses who sees it: only them, or Coach Vikram too
  const save = (shared: boolean) => { progressStore.set({ photos: [...ps.photos, { d: 'Today', fresh: true, shared }] }); haptic.success(); toast(shared ? 'Photo saved and shared with Coach Vikram' : 'Photo saved privately on this phone'); };
  const add = () => openSheet(
    <View style={{ gap: 16 }}>
      <View style={{ gap: 4 }}>
        <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, lineHeight: 24 }}>Who can see this photo?</Txt>
        <Txt v="caption">You can change this later by holding the photo.</Txt>
      </View>
      <View style={{ gap: 10 }}>
        <Pressy accessibilityRole="button" accessibilityLabel="Keep private. Only you can see it" onPress={() => closeSheet(() => save(false))} scaleTo={0.98}
          style={{ minHeight: 72, borderRadius: radii.md, backgroundColor: c.surface2, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <IconBadge size={40} bg={c.surface3}><Lock size={18} color={c.ink} /></IconBadge>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.base, lineHeight: 22 }}>Keep private</Txt>
            <Txt v="caption">Only you can see it</Txt>
          </View>
        </Pressy>
        <Pressy accessibilityRole="button" accessibilityLabel="Share with Coach Vikram" onPress={() => closeSheet(() => save(true))} scaleTo={0.98}
          style={{ minHeight: 72, borderRadius: radii.md, backgroundColor: c.surface2, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <IconBadge size={40} bg={c.surface3}><Eye size={18} color={c.ink} /></IconBadge>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.base, lineHeight: 22 }}>Share with Coach Vikram</Txt>
            <Txt v="caption">Your coach can see it</Txt>
          </View>
        </Pressy>
      </View>
    </View>, { label: 'Add photo' });
  // Each photo is private until you share it. Sharing shows that one photo to Coach Vikram; the rest stay private.
  const setShared = (i: number, shared: boolean) => {
    const before = ps.photos;
    progressStore.set({ photos: before.map((p, k) => (k === i ? { ...p, shared } : p)) });
    haptic.success();
    toast(shared ? 'Shared with Coach Vikram' : 'Photo is private again', { undo: () => progressStore.set({ photos: before }) });
  };
  const nShared = ps.photos.filter((p) => p.shared).length;
  // Deleting keeps the photo for a moment: Undo puts it back where it was.
  const remove = (i: number) => {
    const before = ps.photos;
    progressStore.set({ photos: before.filter((_, k) => k !== i) });
    setZoom(null);
    toast('Photo deleted', { undo: () => progressStore.set({ photos: before }) });
  };
  const latest = ps.photos[ps.photos.length - 1]?.d ?? 'Sep 30';
  const rows: { d: string; i: number; shared: boolean }[][] = [];
  ps.photos.forEach((p, i) => { if (i % 2 === 0) rows.push([]); rows[rows.length - 1].push({ d: p.d, i, shared: !!p.shared }); });

  const look = useLook('photos'); // the purple of the Photos card
  return (
    <SubPage title="Photos" fallback="/progress" backdrop={<TopGlow color={look.tint} />} onBack={() => { if (comparing) { setComparing(false); return true; } return false; }}>
      <Row style={{ gap: 6, paddingHorizontal: 6 }}><Lock size={14} color={c.muted} /><Txt muted style={{ fontSize: fontSizes.md, flex: 1 }}>{nShared ? `Coach Vikram sees ${nShared} of ${ps.photos.length} photos. The rest are private.` : 'Every photo is private until you share it with Coach Vikram.'}</Txt></Row>
      {!comparing ? (
        <>
          {rows.map((r, ri) => (
            <Row key={ri} style={{ gap: 10 }}>
              {r.map((p) => (
                <Animated.View key={p.i} entering={ps.photos[p.i].fresh ? fade() : undefined} style={{ flex: 1 }}>
                  <PhotoTile d={p.d} shared={p.shared} zoomed={zoom === p.i} onDouble={() => setZoom((z) => (z === p.i ? null : p.i))} onHold={(a) => openMenu({ anchor: a, label: 'Photo actions', items: [{ label: p.shared ? 'Make private' : 'Share with Coach Vikram', icon: (col) => (p.shared ? <Lock size={20} color={col} /> : <Eye size={20} color={col} />), onPress: () => setShared(p.i, !p.shared) }, { label: 'Delete', destructive: true, icon: (col) => <Trash2 size={20} color={col} />, onPress: () => remove(p.i) }],
                    preview: <View style={{ width: '100%', height: '100%', borderRadius: radii.lg, overflow: 'hidden', backgroundColor: c.surface }}><Image accessible={false} source={photoOf(p.d)} resizeMode="cover" accessibilityIgnoresInvertColors style={{ width: '100%', height: '100%' }} /><Tag label={p.d} bg={SCRIM} fg={fixed.white} style={{ position: 'absolute', left: 10, bottom: 10 }} /></View> })} />
                </Animated.View>
              ))}
              {r.length === 1 && <View style={{ flex: 1 }} />}
            </Row>
          ))}
          <Hint style={{ fontSize: fontSizes.xs }}>Hold a photo to share it or delete it</Hint>
          <Button kind="secondary" label="Add photo" icon={<Plus size={18} color={c.ink} />} onPress={add} />
          <Button label="Compare" disabled={ps.photos.length < 2} onPress={() => setComparing(true)} />
          {ps.photos.length < 2 && <Hint>Add one more photo to compare.</Hint>}
        </>
      ) : (
        <>
          <Compare latest={latest} />
          <Button kind="secondary" label="Done comparing" onPress={() => setComparing(false)} />
        </>
      )}
    </SubPage>
  );
}
