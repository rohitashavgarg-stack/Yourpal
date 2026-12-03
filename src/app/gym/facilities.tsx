import React from 'react';
import { router } from 'expo-router';
import { ChevronRight } from '@/lib/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { Chip } from '@/design-system/primitives/Chip';
import { Hint, SubPage } from '@/features/progress/parts';
import { LineRow, ListCard } from '@/features/shell/parts';
import { FACILITIES, accessFor, unitsLine } from '@/features/facilities/data';
import { FacilityIcon } from '@/features/facilities/FacilityIcon';
import { useClubMemberships } from '@/features/gym/memberships';

// The facilities the member's Club plan includes. Ones it does not include are not listed.
export default function Facilities() {
  const { c } = useTheme();
  const plans = useClubMemberships();
  const rows = FACILITIES.filter((f) => accessFor(f.id, plans).included);
  return (
    <SubPage title="Facilities" fallback="/gym/membership">
      {rows.length > 0 ? (
        <ListCard>
          {rows.map((f, i) => (
            <LineRow key={f.id} title={f.name} sub={unitsLine(f)} icon={<FacilityIcon f={f} color={c.accentText} />} last={i === rows.length - 1}
              onPress={() => router.push({ pathname: '/gym/facility', params: { id: f.id } })}
              right={<><Chip label="Included" tone="good" /><ChevronRight size={18} color={c.muted} /></>} />
          ))}
        </ListCard>
      ) : <Hint>Facilities come with a Club membership. Ask at the front desk to add one.</Hint>}
    </SubPage>
  );
}
