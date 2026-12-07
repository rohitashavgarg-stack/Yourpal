/* eslint-disable react-hooks/immutability -- reanimated shared values are written from gesture and animation callbacks */
import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { springTo, useReduce } from '@/lib/motionSafe';
import { fadeOut } from '@/theme/motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Button, Pressy, Txt } from '@/components/ui';
import { Pause, Play } from '@/lib/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { useTimerEnd } from '@/lib/useTimerEnd';
import { mmss } from '@/lib/useNow';
import { radii, fontSizes, fixed } from '@/design-system/tokens';
import { FadeIn } from '@/design-system/primitives/FadeIn';

const ACircle = Animated.createAnimatedComponent(Circle);
const SIZE = 56;
const R = 24;
const C = 2 * Math.PI * R;

// Slim rest bar. It only counts down: +30 s and Skip are the only controls, so it can't be mistaken for a sheet to edit.
export function RestPanel({ rest, now, onAdd30, onSkip, onDone, docked, paused, onTogglePause }: { rest: { endAt: number; total: number }; now: number; onAdd30: () => void; onSkip: () => void; onDone: () => void; docked?: boolean; paused?: boolean; onTogglePause?: () => void }) {
  const { c, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const cue = useTimerEnd();
  const left = Math.max(0, (rest.endAt - now) / 1000);
  const finished = left <= 0 && !paused;
  const p = useSharedValue(1 - left / rest.total);
  const beat = useSharedValue(1);
  const doneT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Smooth ring: animate linearly to full over the time that's left.
  useEffect(() => {
    if (paused) { cancelAnimation(p); p.value = 1 - left / rest.total; return; } // paused: the ring stands still
    const l = Math.max(0, rest.endAt - Date.now());
    p.value = 1 - l / 1000 / rest.total;
    p.value = withTiming(1, { duration: l, easing: Easing.linear });
  }, [rest.endAt, rest.total, paused]);
  const last5 = left <= 5 && !finished && !paused;
  const reduce = useReduce(); // Reduce Motion: the loop does not run
  useEffect(() => {
    if (last5 && !reduce) beat.value = withRepeat(withSequence(withTiming(1.08, { duration: 500 }), withTiming(1, { duration: 500 })), -1, false);
    else if (!finished) { cancelAnimation(beat); beat.value = withTiming(1); }
  }, [last5]);
  useEffect(() => {
    if (!finished) return;
    cue(); // the two-beep buzzer and the vibration, unless the member turned them off
    beat.value = withSequence(withTiming(0.85, { duration: 1 }), springTo(1, { damping: 6, stiffness: 260 }, reduce));
    doneT.current = setTimeout(onDone, 1500);
    return () => clearTimeout(doneT.current);
  }, [finished]);

  const ring = useAnimatedProps(() => ({ strokeDashoffset: C * p.value }));
  const ringBox = useAnimatedStyle(() => ({ transform: [{ scale: beat.value }] }));

  return (
    <FadeIn exiting={fadeOut()} accessibilityLabel={finished ? 'Rest done' : `Rest timer, ${mmss(left)} left`} accessibilityLiveRegion="polite"
      style={{ ...(docked ? null : { position: 'absolute', left: 12, right: 12, bottom: Math.max(insets.bottom, 12) + 4 }), minHeight: 68, borderRadius: radii.xl, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line,
        flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14, paddingRight: 10, paddingVertical: 10,
        shadowColor: fixed.black, shadowOpacity: isDark ? 0.5 : 0.16, shadowRadius: 26, shadowOffset: { width: 0, height: 10 }, elevation: 14 }}>
      {/* the blue ring counts the rest down; the play or pause button sits in its middle */}
      <Animated.View style={[{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }, ringBox]}>
        <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} style={{ position: 'absolute' }}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={c.surface3} strokeWidth={5} />
          <ACircle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={c.accent} strokeWidth={5} strokeLinecap="round" strokeDasharray={`${C}`} animatedProps={ring} transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`} />
        </Svg>
        {onTogglePause && !finished ? (
          <Pressy accessibilityRole="button" accessibilityLabel={paused ? 'Resume workout' : 'Pause workout'} accessibilityState={{ selected: !!paused }} onPress={onTogglePause} scaleTo={0.9} hitSlop={6} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
            {paused ? <Play size={18} color={c.ink} fill={c.ink} /> : <Pause size={18} color={c.ink} fill={c.ink} />}
          </Pressy>
        ) : null}
      </Animated.View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt style={{ fontFamily: font.display, fontSize: fontSizes.xl3, lineHeight: 33 }}>{finished ? 'Go' : mmss(left)}</Txt>
        <Txt v="caption">{finished ? 'Rest done' : paused ? 'Rest paused' : 'Rest'}</Txt>
      </View>
      <Button kind="secondary" small label="+30 s" onPress={onAdd30} style={{ paddingHorizontal: 14 }} />
      <Button kind="secondary" small label="Skip" onPress={onSkip} style={{ paddingHorizontal: 14 }} />
    </FadeIn>
  );
}
