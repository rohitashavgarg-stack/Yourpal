import React from 'react';
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/theme/ThemeProvider';
import { radii } from '@/design-system/tokens';
import { FacilityIcon } from '@/features/facilities/FacilityIcon';
import { illustrationFor } from '@/features/facilities/photos';
import type { Facility } from '@/features/facilities/data';

/** A small rounded square with the facility's illustration on its colour wash: the same look as the cards. */
export function FacilityTile({ f, size = 56 }: { f: Facility; size?: number }) {
  const { c } = useTheme();
  const tint = f.id === 'tabletennis' ? c.cAct : f.id === 'badminton' ? c.cNutri : c.cWater;
  const art = illustrationFor(f.id);
  return (
    <View style={{ width: size, height: size, borderRadius: radii.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2 }}>
      <LinearGradient pointerEvents="none" colors={[`${tint}55`, `${tint}14`, `${tint}00`]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      {art ? <Image source={art} resizeMode="contain" accessibilityIgnoresInvertColors style={{ width: size * 0.9, height: size * 0.7 }} /> : <FacilityIcon f={f} size={size * 0.45} color={c.accentText} />}
    </View>
  );
}
