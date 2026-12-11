import React from 'react';
import { Image, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radii } from '@/design-system/tokens';
import { FacilityIcon } from '@/features/facilities/FacilityIcon';
import { photoFor } from '@/features/facilities/photos';
import type { Facility } from '@/features/facilities/data';

/** A small rounded square with the photo of one pool, table or court (the facility's icon if there is no photo). */
export function FacilityTile({ f, unit = 1, size = 56 }: { f: Facility; unit?: number; size?: number }) {
  const { c } = useTheme();
  const photo = photoFor(f.id, unit);
  return (
    <View style={{ width: size, height: size, borderRadius: radii.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2 }}>
      {photo ? <Image accessible={false} source={photo} resizeMode="cover" accessibilityIgnoresInvertColors style={{ width: '100%', height: '100%' }} /> : <FacilityIcon f={f} size={size * 0.45} color={c.accentText} />}
    </View>
  );
}
