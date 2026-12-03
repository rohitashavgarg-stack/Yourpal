import React from 'react';
import { Coffee, Trophy, Waves } from '@/lib/icons';
import type { Facility } from '@/features/facilities/data';

export function FacilityIcon({ f, size = 22, color }: { f: Facility; size?: number; color: string }) {
  if (f.icon === 'pool') return <Waves size={size} color={color} />;
  if (f.icon === 'cafe') return <Coffee size={size} color={color} />;
  return <Trophy size={size} color={color} />;
}
