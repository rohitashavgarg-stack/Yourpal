import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ViewInstance } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii, fixed } from '@/design-system/tokens';
import { fade, fadeOut } from '@/design-system/tokens/motion';
import { haptic } from '@/lib/haptics';
import { CardEdge } from '@/design-system/primitives/CardEdge';
import { Pressy } from '@/design-system/primitives/Pressy';
import { Txt } from '@/design-system/primitives/Txt';

export type MenuAnchor = { x: number; y: number; w: number; h: number };
export type MenuItem = {
  label: string;
  /** The icon at the right end of the row, drawn in the row's colour. */
  icon?: (color: string) => React.ReactNode;
  /** The row is for something that cannot be undone or removes something: it takes the warning colour. */
  destructive?: boolean;
  onPress: () => void;
};

const MENU_W = 272;
const ROW_H = 52;
const GAP = 10;
const EDGE = 16;

/**
 * The menu that opens when you hold something, like the iPhone: the screen blurs and dims, the held item lifts a little where it was,
 * and a small menu opens beside it. Tap anywhere else to close. Open it with `useOverlay().openMenu(...)`; you do not render it yourself.
 */
export function ContextMenu({ anchor, preview, items, label, onClose, plain }: { anchor: MenuAnchor; preview: React.ReactNode; items: MenuItem[]; label?: string; onClose: () => void; /** An action popup beside the control: the page stays as it is, with no blur, no dim and no lifted copy. */ plain?: boolean }) {
  const { c, isDark } = useTheme();
  // The layer measures itself: the anchor is in window coordinates, and on the web the phone is a frame inside a wider window.
  const layer = useRef<ViewInstance>(null);
  // k: window pixels to layout pixels. It is 1 on a phone; on the web the phone frame can be scaled down to fit the window.
  const [box, setBox] = useState<{ ox: number; oy: number; w: number; h: number; k: number } | null>(null);
  const lift = useSharedValue(1);
  const liftStyle = useAnimatedStyle(() => ({ transform: [{ scale: lift.value }] }));
  const measure = (lw: number, lh: number) => layer.current?.measureInWindow((ox, oy, w) => {
    if (w > 0) { setBox({ ox, oy, w: lw, h: lh, k: lw / w }); lift.value = withTiming(plain ? 1 : 1.04, { duration: 180, easing: Easing.out(Easing.cubic) }); }
  });

  let content: React.ReactNode = null;
  if (box) {
    const k = box.k;
    const ax = (anchor.x - box.ox) * k;
    const ay = (anchor.y - box.oy) * k;
    const aw = anchor.w * k;
    const ah = anchor.h * k;
    const menuH = items.length * ROW_H;
    const below = ay + ah + GAP + menuH <= box.h - EDGE;
    const top = below ? ay + ah + GAP : Math.max(EDGE, ay - GAP - menuH);
    const mw = plain ? Math.min(Math.max(aw, 220), box.w - EDGE * 2) : MENU_W;
    const left = plain ? Math.min(Math.max(EDGE, ax + aw - mw), box.w - mw - EDGE) : Math.min(Math.max(EDGE, ax + aw / 2 - MENU_W / 2), box.w - MENU_W - EDGE);
    content = (
      <>
        {plain ? null : <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: ax, top: ay, width: aw, height: ah, shadowColor: fixed.shadow, shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } }, liftStyle]}>{preview}</Animated.View>}
        <Animated.View entering={fade(60)} accessibilityRole="menu" accessibilityLabel={label} style={{ position: 'absolute', top, left, width: mw, borderRadius: radii.md, backgroundColor: c.cardLift, overflow: 'hidden', ...(plain ? { shadowColor: fixed.shadow, shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12 } : null) }}>
          <CardEdge radius={radii.md} />
          {items.map((it, i) => {
            const color = it.destructive ? c.danger : c.ink;
            return (
              <Pressy key={it.label} accessibilityRole="menuitem" accessibilityLabel={it.label} haptics={false} scaleTo={0.99}
                onPress={() => { it.destructive ? haptic.medium() : haptic.tap(); onClose(); it.onPress(); }}
                style={{ height: ROW_H, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.line }}>
                <Txt numberOfLines={1} style={{ flex: 1, marginRight: 12, fontFamily: font.medium, fontSize: fontSizes.basePlus, lineHeight: 24, color }}>{it.label}</Txt>
                {it.icon ? it.icon(color) : null}
              </Pressy>
            );
          })}
        </Animated.View>
      </>
    );
  }

  return (
    <Animated.View ref={layer as any} onLayout={(e) => measure(e.nativeEvent.layout.width, e.nativeEvent.layout.height)} entering={fade()} exiting={fadeOut()} style={[StyleSheet.absoluteFill, { zIndex: 50 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={onClose} style={StyleSheet.absoluteFill}>
        {plain ? null : <BlurView intensity={28} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />}
        {plain ? null : <View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]} />}
      </Pressable>
      {content}
    </Animated.View>
  );
}
