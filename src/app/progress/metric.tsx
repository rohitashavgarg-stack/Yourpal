import React, { useState } from 'react';
import { HEALTH_NAME } from '@/lib/health';
import { BicepsFlexed, Ruler, Shirt } from '@/lib/icons';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Pill, Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { StepsSheet } from '@/features/today/StepsCards';
import { WaterSheet } from '@/features/today/Trackers';
import { QuickLogSheet } from '@/features/today/QuickLogSheet';
import { nextMeal } from '@/features/today/meals';
import { LOG_SHEETS, ManualLogSheet } from '@/features/progress/LogSheets';
import { useDomain } from '@/lib/domain';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { haptic } from '@/lib/haptics';
import { METRIC_TITLES, MetricKey } from '@/features/progress/data';
import { cardShadow, CornerGlow, Hint, ListCard, SubPage } from '@/features/progress/parts';
import { useLook } from '@/features/progress/look';
import { progressStore } from '@/features/progress/store';
import { MEAS_PARTS, MeasPart, Range, rangesFor, shift, trend } from '@/features/progress/trends';
import { KCAL_TARGET } from '@/lib/data';
import { RangeBar, TrendChart } from '@/features/progress/TrendUI';
import { useProgressScenarios } from '@/features/progress/scenarios';
import { radii, fontSizes } from '@/design-system/tokens';
import { Card } from '@/design-system/primitives/Card';
import { Callout } from '@/design-system/primitives/Callout';
import { IconBadge } from '@/design-system/primitives/IconBadge';
import { FadeIn } from '@/design-system/primitives/FadeIn';
import { useMembershipState } from '@/features/gym/memberships';

const MEAS_ICON = { waist: Ruler, chest: Shirt, arm: BicepsFlexed } as const; // the icon on each measurement's pill
const TIP_UNIT: Record<MetricKey, string> = { weight: ' kg', meas: ' cm', steps: ' steps', water: ' L', hr: ' bpm', sleep: '', diet: ' kcal', cons: ' workouts' };

export default function MetricDetail() {
  const { c, isDark } = useTheme();
  const { d, set } = useDomain();
  const { openSheet } = useOverlay();
  const rawK = useLocalSearchParams<{ k?: string }>().k;
  const look = useLook(rawK && rawK in METRIC_TITLES ? (rawK as MetricKey) : 'weight');
  const ps = progressStore.use();
  const raw = useLocalSearchParams<{ k?: string }>().k;
  const k: MetricKey = raw && raw in METRIC_TITLES ? (raw as MetricKey) : 'weight';
  const paused = useMembershipState() === 'Expired';
  const anchor = new Date(ps.anchor);
  const allowed = rangesFor(k); // Day only where a day has an hourly chart
  const range: Range = allowed.some((r) => r.value === ps.range) ? ps.range : 'week';
  const t = trend(k, range, anchor, { weight: d.weight, water: d.water, part: ps.part });
  const [sel, setSel] = useState<number | null>(null); // the bar or point tapped on the chart: its value becomes the big number

  useProgressScenarios(`Progress · ${METRIC_TITLES[k]}`, [
    { label: 'Period', options: allowed.map((r) => r.label), value: (allowed.find((r) => r.value === range) ?? allowed[0]).label, onPick: (v) => progressStore.set({ range: allowed.find((r) => r.label === v)!.value as Range }) },
    ...(k === 'weight' ? [{ label: 'Membership (logging)', options: ['Active', 'Expired'], value: paused ? 'Expired' : 'Active', onPick: (v: string) => set({ membership: v as any }) }] : []),
  ], [], [ps.range, paused, k]);

  const swipe = (dir: 1 | -1) => {
    if ((dir > 0 && !t.win.canNext) || (dir < 0 && !t.win.canPrev)) { haptic.warn(); return; }
    haptic.tick();
    progressStore.set({ anchor: shift(range, anchor, dir).getTime() });
  };

  const bigUnit = k === 'steps' ? (range === 'day' ? ' steps' : ' steps / day') : k === 'water' ? (range === 'day' ? ' L' : ' L / day') : k === 'cons' && Number(t.big) === 1 ? ' workout' : t.unit;
  const extra = k === 'steps' ? [{ l: 'Source', v: HEALTH_NAME }, { l: 'Daily goal', v: '8,000' }]
    : k === 'water' ? [{ l: 'Daily target', v: '3 L' }]
    : k === 'diet' ? [{ l: 'Daily target', v: `${KCAL_TARGET.toLocaleString('en-IN')} kcal`, sub: 'Set by Coach Vikram' }]
    : k === 'hr' ? [{ l: 'Source', v: HEALTH_NAME }]
    : k === 'weight' ? [{ l: 'Started', v: '74.5 kg · 2 Sep' }] : [];
  const rows = [...t.stats, ...extra];
  const picked = sel != null && t.vals[sel] != null ? (t.vals[sel] as number) : null;
  const nums = t.vals.filter((v): v is number => v != null);
  const mean = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
  const gap = picked != null ? picked - mean : 0;
  const gapText = picked == null ? '' : Math.abs(gap) < 1e-9 ? 'same as your average' : `${t.fmt(Math.abs(gap))} ${gap > 0 ? 'above' : 'below'} your average`;
  const bigShown = picked != null ? t.fmt(picked) : t.big;
  const unitShown = picked != null ? (k === 'steps' ? ' steps' : k === 'water' ? ' L' : k === 'cons' && picked === 1 ? ' workout' : bigUnit.replace(' / day', '')) : bigUnit;

  // The main action sticks to the bottom of the page, so it is always in reach however far the chart and numbers scroll.
  const action = k === 'steps' ? <Button label="Add steps" onPress={() => openSheet(<StepsSheet />, { label: 'Add steps' })} />
    : k === 'water' ? <Button label="Log water" onPress={() => openSheet(<WaterSheet />, { label: 'Water' })} />
    : k === 'diet' ? <Button label="Log a meal" onPress={() => openSheet(<QuickLogSheet mealId={nextMeal(d) ?? 'sn'} mode="write" />, { label: 'Log a meal' })} />
    : (k === 'hr' || k === 'sleep' || k === 'meas') ? <Button label={LOG_SHEETS[k].button} onPress={() => openSheet(<ManualLogSheet {...LOG_SHEETS[k].props} />, { label: LOG_SHEETS[k].props.title })} />
    : k === 'weight' && !paused ? <Button label="Log weight" onPress={() => router.push('/log-weight')} />
    : null;

  return (
    <SubPage title={METRIC_TITLES[k]} fallback="/progress" footer={action ?? undefined} floatingFooter>
      <RangeBar ranges={allowed} />
      {k === 'meas' && (
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 8 }}>
          {MEAS_PARTS.map((m) => { const Ic = MEAS_ICON[m.value]; return <Pill key={m.value} label={m.label} on={ps.part === m.value} icon={(col) => <Ic size={16} color={col} />} onPress={() => progressStore.set({ part: m.value })} />; })}
        </View>
      )}
      <Card variant="roomy" clip gap={8}>
        <CornerGlow color={look.tint} size={320} />
        <IconBadge size={36} radius={radii.md} bg={look.tint + '26'} style={{ position: 'absolute', top: 16, right: 16 }}><look.Icon size={19} color={look.tint} /></IconBadge>
        <FadeIn key={t.key + 'h' + (sel ?? 'avg')}>
          <Txt accessibilityLiveRegion="polite" style={{ fontFamily: font.displayBold, fontSize: fontSizes.xl6, lineHeight: 52, letterSpacing: -1 }}>
            {bigShown}{unitShown && t.hasData ? <Txt style={{ fontFamily: font.display, fontSize: fontSizes.lg, color: c.muted }}>{unitShown}</Txt> : null}
          </Txt>
          {picked != null && sel != null ? (
            <>
              <Txt style={{ fontSize: fontSizes.md }}>{t.buckets[sel].sub}</Txt>
              <Txt muted style={{ fontSize: fontSizes.md }}>{`Average ${t.big}, ${gapText}`}</Txt>
            </>
          ) : (
            <>
              <Txt muted style={{ fontSize: fontSizes.md }}>{t.hasData ? t.sub : (t.empty ?? '')}</Txt>
              {t.hasData && <Txt muted style={{ fontSize: fontSizes.sm }}>{t.kind === 'bars' ? 'Tap a bar to see that day' : 'Tap the line to see that point'}</Txt>}
            </>
          )}
        </FadeIn>
        <TrendChart t={t} unit={TIP_UNIT[k]} height={190} onSwipe={swipe} color={look.tint} sel={sel} onSel={setSel} />
      </Card>
      {rows.length > 0 && <ListCard rows={rows} />}
      {k === 'weight' && (paused ? (
        <Callout size="lg" gap={4}>
          <Txt style={{ fontFamily: font.semibold }}>Logging paused</Txt>
          <Txt muted style={{ fontSize: fontSizes.md }}>Your membership has expired. History stays here; renew at the front desk to log again.</Txt>
        </Callout>
      ) : (
        <Hint>Weight is shared with the Today tracker.</Hint>
      ))}
    </SubPage>
  );
}
