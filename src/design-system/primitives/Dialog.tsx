import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Txt } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { fixed, font, fontSizes, radii, round } from '@/design-system/tokens';
import { Button } from '@/design-system/primitives/Button';
import { TriangleAlert } from '@/lib/icons';

export type DialogProps = {
  title: string;
  body: string;
  /** The button that goes ahead. */
  confirmLabel: string;
  /** The button that leaves things as they are. */
  cancelLabel: string;
  /** A warning: the confirm button is red and the dialog shows an alert icon. */
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

/** A small centred pop-up that asks before something that cannot be undone. Open one with `useOverlay().openDialog(...)`. */
export function Dialog({ title, body, confirmLabel, cancelLabel, destructive, onConfirm, onClose }: DialogProps) {
  const { c, s } = useTheme();
  const o = useSharedValue(0);
  useEffect(() => { o.value = withTiming(1, { duration: 180 }); }, []);
  const back = useAnimatedStyle(() => ({ opacity: o.value }));
  const card = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: 0.94 + 0.06 * o.value }] }));
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 150, elevation: 150, alignItems: 'center', justifyContent: 'center', padding: 24 }]} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: `${fixed.black}99` }, back]}>
        <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View accessibilityRole="alert" style={[{ width: '100%', maxWidth: 340, borderRadius: radii.xl, backgroundColor: c.surface, borderWidth: 1, borderColor: c.chipLine, padding: 20, gap: 16 }, card]}>
        <View style={{ gap: 12, alignItems: 'center' }}>
          {destructive ? <View style={{ width: 48, height: 48, borderRadius: round(48), alignItems: 'center', justifyContent: 'center', backgroundColor: s.warning.bg }}><TriangleAlert size={24} color={s.warning.fg} /></View> : null}
          <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.xl, textAlign: 'center' }}>{title}</Txt>
          <Txt muted style={{ textAlign: 'center' }}>{body}</Txt>
        </View>
        <View style={{ gap: 10 }}>
          <Button kind={destructive ? 'warn' : 'glassPrimary'} size="medium" label={confirmLabel} onPress={onConfirm} />
          <Button kind="surface" size="medium" label={cancelLabel} onPress={onClose} />
        </View>
      </Animated.View>
    </View>
  );
}
