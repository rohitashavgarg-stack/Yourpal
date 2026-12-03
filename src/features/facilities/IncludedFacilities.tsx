import React from 'react';
import { router } from 'expo-router';
import { Txt } from '@/components/ui';
import { ChevronRight } from '@/lib/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { Chip } from '@/design-system/primitives/Chip';
import { LineRow, ListCard } from '@/features/shell/parts';
import { FACILITIES, unitsLine } from '@/features/facilities/data';
import { FacilityIcon } from '@/features/facilities/FacilityIcon';
import type { ClubMembership } from '@/features/gym/memberships';

/** One row for each facility this plan includes (the ones it does not include are not listed), with how many pools, tables or courts the club has. Tapping opens the facility. */
export function IncludedFacilities({ plan }: { plan: ClubMembership }) {
  const { c } = useTheme();
  const rows = FACILITIES.filter((f) => plan.facilities.includes(f.id) && plan.perFacility[f.id]);
  if (rows.length === 0) return null;
  return (
    <>
      <Txt v="label" style={{ paddingHorizontal: 6 }}>INCLUDED FACILITIES</Txt>
      <ListCard>
        {rows.map((f, i) => (
          <LineRow key={f.id} title={f.name} sub={unitsLine(f)}
            icon={<FacilityIcon f={f} color={c.accentText} />} last={i === rows.length - 1}
            onPress={() => router.push({ pathname: '/gym/facility', params: { id: f.id } })}
            a11yHint="Opens the facility"
            right={<><Chip label="Included" tone="good" /><ChevronRight size={18} color={c.muted} /></>} />
        ))}
      </ListCard>
    </>
  );
}
