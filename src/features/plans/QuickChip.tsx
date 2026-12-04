import React from 'react';
import { Plus } from '@/lib/icons';
import { Pressy, Row, Txt } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { radii, fontSizes } from '@/design-system/tokens';
import type { CatalogItem } from '@/lib/data';

// An often-eaten food as a chip. Tap it to add the food at its usual amount; the chip then turns green and shows the amount with a minus and a plus (the minus at the smallest amount takes it out again).
export function QuickChip({ food, onAdd }: { food: CatalogItem; onAdd: () => void }) {
  const { c } = useTheme();
  const cut = food.n.lastIndexOf(', ');
  // the amount comes first, as the plate or cup it is: "1 cup Masala chai", "2 Idli" (pieces are left out)
  const base = cut > 0 ? food.n.slice(0, cut) : food.n;
  const amount = cut > 0 ? food.n.slice(cut + 2).replace(/s*pieces?$/i, '') : '';
  const name = amount ? `${amount} ${base}` : base;
  return (
    <Pressy accessibilityRole="button" accessibilityLabel={`Add ${food.n}, ${food.k} kcal`} onPress={onAdd} scaleTo={0.96}
      style={{ height: 36, paddingHorizontal: 12, borderRadius: radii.pill, borderWidth: 1, borderColor: c.chipLine, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Plus size={14} color={c.ink} />
      <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.sm, lineHeight: 18 }}>{name}</Txt>
    </Pressy>
  );
}
