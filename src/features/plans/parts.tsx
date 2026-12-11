import React, { useEffect } from 'react';
import { ProgressiveBlur } from '@/components/Glass';
import { Image, StyleProp, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useReduce } from '@/lib/motionSafe';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { router } from 'expo-router';
import { ChevronLeft, ChevronRight, X } from '@/lib/icons';
import { Pressy, Row, Txt } from '@/components/ui';
import { RoundBtn } from '@/components/bits';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { haptic } from '@/lib/haptics';
import { iconFor } from './content';
import { artIdFor, ExerciseArt, hasPhoto } from '@/features/workout/ExerciseArt';
import { clipIdFor, THUMBS } from '@/features/workout/clips';
import { radii, fontSizes, fixed } from '@/design-system/tokens';
import { Callout } from '@/design-system/primitives/Callout';
import { Stepper as DSStepper, StepperProps } from '@/design-system/primitives/Stepper';

export const goBackToPlans = () => (router.canGoBack() ? router.back() : router.replace('/plans'));

// Header for pushed Plans pages: 44 px round close / back, centred title, optional right action.
/** The height of the header row under the top inset: 8 above, the 44 px buttons, 8 below. */
export const PAGE_HEADER_BODY = 60;
/** Where a page's first content starts under the header: past the blur, so nothing is soft at first look. */
export const PAGE_HEADER_CLEAR = 84;
export function PageHeader({ title, icon = 'back', onClose, right }: { title: string; icon?: 'back' | 'close'; onClose?: () => void; right?: React.ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    // The header floats over the page: no colour behind it, only the progressive blur (the same as the Today header), so the page scrolls under it. The page adds
    // `insets.top + PAGE_HEADER_BODY` to the top of its scrolling content.
    <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 }}>
    <ProgressiveBlur height={insets.top + PAGE_HEADER_BODY + 36} />
    <Row style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 8, gap: 8 }}>
      <RoundBtn label={icon === 'close' ? 'Close' : 'Back'} onPress={onClose ?? goBackToPlans} glass>
        {icon === 'close' ? <X size={20} color={c.ink} /> : <ChevronLeft size={22} color={c.ink} />}
      </RoundBtn>
      <Txt v="headline" numberOfLines={1} accessibilityRole="header" style={{ flex: 1, textAlign: 'center' }}>{title}</Txt>
      {right ?? <View style={{ width: 44 }} />}
    </Row>
    </View>
  );
}

// Sheet / page title in the big light style.
export function BigTitle({ children, style }: { children: React.ReactNode; style?: any }) {
  return <Txt accessibilityRole="header" style={[{ fontFamily: font.regular, fontSize: 28, letterSpacing: -1.1 }, style]}>{children}</Txt>;
}

// A list row: 64 px min, hairline between rows.
export function ListRow({ label, sub, right, onPress, last, tone, chevron = true, a11y }: { label: string; sub?: string; right?: React.ReactNode; onPress: () => void; last?: boolean; tone?: string; chevron?: boolean; a11y?: string }) {
  const { c } = useTheme();
  return (
    <Pressy accessibilityRole="button" accessibilityLabel={a11y ?? label} onPress={onPress} scaleTo={0.985}
      style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
      <View style={{ flex: 1, paddingVertical: 8 }}>
        <Txt style={{ fontFamily: font.medium, color: tone ?? c.ink }}>{label}</Txt>
        {sub ? <Txt v="caption">{sub}</Txt> : null}
      </View>
      {right}
      {chevron && <ChevronRight size={18} color={c.muted} />}
    </Pressy>
  );
}

export function InfoBox({ children, tone = 'accent', style }: { children: React.ReactNode; tone?: 'accent' | 'warn' | 'plain'; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const fg = tone === 'warn' ? c.warn : tone === 'plain' ? c.muted : c.accentText;
  return (
    <Callout tone={tone} size="md" style={style}>
      {typeof children === 'string' ? <Txt style={{ fontSize: fontSizes.md, color: fg }}>{children}</Txt> : children}
    </Callout>
  );
}

// Error line that shakes each time `n` changes (no bounce: a short timing wiggle).
export function ShakeText({ text, n }: { text: string; n: number }) {
  const { c } = useTheme();
  const x = useSharedValue(0);
  useEffect(() => {
    if (!text) return;
    haptic.error();
    x.value = withSequence(withTiming(-6, { duration: 60 }), withTiming(6, { duration: 80 }), withTiming(-6, { duration: 80 }), withTiming(6, { duration: 80 }), withTiming(0, { duration: 60 }));
  }, [n, text]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  if (!text) return null;
  return <Animated.View style={a} accessibilityLiveRegion="assertive"><Txt style={{ color: c.warn, fontSize: fontSizes.md, paddingHorizontal: 6 }}>{text}</Txt></Animated.View>;
}

// Exercise tile: soft blue square with a line drawing and the order number.
export function ExTile({ name, num, size = 56 }: { name: string; num?: string; size?: number }) {
  const { c } = useTheme();
  const clipId = clipIdFor(name);
  const thumb = clipId ? THUMBS[clipId] : undefined;
  const art = thumb ? undefined : artIdFor(name);
  const photo = !!thumb || (!!art && hasPhoto(art));
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, borderRadius: radii.md, backgroundColor: photo ? '#F4F6FA' : c.accentSoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {thumb ? <Image accessible={false} source={thumb} resizeMode="cover" style={{ position: 'absolute', width: size, height: size }} /> : null}
      {art ? <View style={{ width: size - 4, height: size - 4 }}><ExerciseArt id={art} fill /></View> : null}
      <Svg width={size} height={size} viewBox="0 0 56 56" style={{ position: 'absolute' }}><Circle cx={46} cy={6} r={26} fill={fixed.white} opacity={0.1} /></Svg>
      {!art && !thumb && <Svg width={size * 0.54} height={size * 0.54} viewBox="0 0 24 24"><Path d={iconFor(name)} fill="none" stroke={c.accentText} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" /></Svg>}
      {num ? (
        <View style={{ position: 'absolute', left: 4, top: 4, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 3, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }}>
          <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.xs2, lineHeight: 13, color: fixed.white }}>{num}</Txt>
        </View>
      ) : null}
    </View>
  );
}


// Row background that pulses the accent twice, used for "new from Coach" items.
export function Highlight({ on, delay = 0, style, children }: { on: boolean; delay?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const { c } = useTheme();
  const o = useSharedValue(0);
  const reduce = useReduce(); // Reduce Motion: the loop does not run
  useEffect(() => {
    if (!on) { o.value = 0; return; }
    // Reduce Motion: the highlight shows once, steady, then goes (it marks where to look, so it still shows)
    if (reduce) { o.value = withDelay(delay, withSequence(withTiming(1, { duration: 0 }), withDelay(1400, withTiming(0, { duration: 0 })))); return; }
    o.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 0 }), withDelay(770, withTiming(0, { duration: 630 }))), 2, false));
  }, [on]);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <View style={style}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 14, backgroundColor: c.accentSoft }, a]} />
      {children}
    </View>
  );
}

export function Moon({ size = 64 }: { size?: number }) {
  const { c } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityElementsHidden>
      <Circle cx={32} cy={32} r={30} fill={c.surface2} />
      <Path d="M40 20a14 14 0 1 0 6 20 11 11 0 0 1-6-20z" fill={c.accentText} />
    </Svg>
  );
}

// The stepper moved to src/design-system/primitives/Stepper.tsx. This is its "row" variant, kept under the old name for the plans screens.
export function Stepper(props: Omit<Extract<StepperProps, { variant: 'row' }>, 'variant'>) { return <DSStepper variant="row" {...props} />; }
