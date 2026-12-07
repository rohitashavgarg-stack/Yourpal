import React from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { Txt } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii } from '@/design-system/tokens';
import { poolSize } from '@/features/facilities/about';
import { unitName } from '@/features/facilities/slots';
import type { Facility } from '@/features/facilities/data';

const feet = (s: string) => { const m = /(\d+)'(\d+)?/.exec(s); return m ? Number(m[1]) + Number(m[2] ?? 0) / 12 : 1; };

/** One pool's size: length, width and depth as three tiles, and a side view of the floor sloping from the shallow end to the deep end. */
export function PoolDimensions({ f, unit }: { f: Facility; unit: number }) {
  const { c } = useTheme();
  const p = poolSize(unit);
  const top = 6; const deep = 52; const shallow = top + (deep - top) * (feet(p.min) / feet(p.max));
  const tile = (k: string, v: string, hint?: string) => (
    <View key={k} style={{ flex: 1, gap: 2, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radii.md, borderWidth: 1, borderColor: c.chipLine }}>
      <Txt v="caption" muted>{k}</Txt>
      <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.md }}>{v}</Txt>
      {hint ? <Txt v="caption" muted>{hint}</Txt> : null}
    </View>
  );
  const end = (k: string, v: string, align: 'flex-start' | 'flex-end') => (
    <View style={{ alignItems: align }}>
      <Txt v="caption" muted>{k}</Txt>
      <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.sm }}>{v}</Txt>
    </View>
  );
  return (
    <View style={{ gap: 14, padding: 16, borderRadius: radii.lg, borderWidth: 1, borderColor: c.chipLine }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.md }}>{unitName(f, unit)}</Txt>
        <View style={{ paddingHorizontal: 10, height: 24, borderRadius: radii.sm, justifyContent: 'center', backgroundColor: c.accentSoft }}>
          <Txt v="caption" style={{ color: c.accentText, fontFamily: font.medium }}>{p.setting}</Txt>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {tile('Length', `${p.length} m`)}
        {tile('Width', `${p.width} m`)}
        {tile('Depth', `${p.min.replace(' ft', '')} - ${p.max}`)}
      </View>

      <View>
        <View style={{ height: 78, borderRadius: radii.md, overflow: 'hidden', borderWidth: 1, borderColor: c.chipLine }}>
          <Svg style={{ width: '100%', height: '100%' }} viewBox="0 0 100 58" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id={`w${unit}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={c.cWater} stopOpacity={0.55} />
                <Stop offset="1" stopColor={c.cWater} stopOpacity={0.95} />
              </LinearGradient>
            </Defs>
            <Path d={`M0 ${top} L100 ${top} L100 ${deep} L0 ${shallow} Z`} fill={`url(#w${unit})`} />
            <Path d={`M0 ${top} L100 ${top}`} stroke={c.cWater} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
          </Svg>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, paddingHorizontal: 2 }}>
          {end('Shallow end', p.min, 'flex-start')}
          {end('Deep end', p.max, 'flex-end')}
        </View>
      </View>
    </View>
  );
}
