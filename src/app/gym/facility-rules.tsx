import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Txt } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { radii } from '@/design-system/tokens';
import { IconBadge } from '@/design-system/primitives/IconBadge';
import { Chip } from '@/design-system/primitives/Chip';
import { Hint, SubPage } from '@/features/progress/parts';
import { LineRow, ListCard } from '@/features/shell/parts';
import { CalendarCheck, CalendarDays, CalendarX, Clock, Hourglass, Repeat, Users } from '@/lib/icons';
import { facilityById, minutesLabel, unitsLine, useFacilityAccess, type FacilityId } from '@/features/facilities/data';
import { FacilityIcon } from '@/features/facilities/FacilityIcon';

// One facility: what the club has, and the rules the member's Club plan sets for it. (Booking itself is not part of this change.)
export default function FacilityRulesScreen() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const f = facilityById(id);
  const a = useFacilityAccess((f?.id ?? 'pool') as FacilityId);
  if (!f) return <SubPage title="Facility" fallback="/gym/membership"><Txt muted>This facility is not here any more.</Txt></SubPage>;
  const ic = (I: typeof Clock) => <IconBadge size={36} radius={radii.md} bg={c.accentSoft}><I size={18} color={c.accentText} /></IconBadge>;
  const value = (t: string) => <Txt style={{ fontFamily: font.semibold }}>{t}</Txt>;
  const caps = a.caps;
  return (
    <SubPage title="Facility" fallback="/gym/membership">
      <View style={{ gap: 12, paddingTop: 4 }}>
        <IconBadge size={64} radius={radii.lg} bg={c.surface} borderWidth={1} borderColor={c.line}><FacilityIcon f={f} size={32} color={c.accentText} /></IconBadge>
        <Txt accessibilityRole="header" v="display" style={{ includeFontPadding: false }}>{f.name}</Txt>
        <Txt muted>{`${f.blurb} · ${unitsLine(f)}`}</Txt>
        <View style={{ alignSelf: 'flex-start' }}><Chip label={a.line} tone={a.included ? 'good' : 'default'} /></View>
      </View>
      {a.included && caps ? (
        <>
          <Txt v="label" style={{ paddingHorizontal: 6 }}>SLOTS</Txt>
          <ListCard>
            <LineRow icon={ic(Clock)} title="Slot length" right={value(minutesLabel(caps.slotMinutes))} />
            <LineRow icon={ic(Users)} title="Booking type" right={value(caps.bookingType)} last />
          </ListCard>
          <Txt v="label" style={{ paddingHorizontal: 6 }}>BOOKING LIMITS</Txt>
          <ListCard>
            <LineRow icon={ic(CalendarDays)} title="Book up to" right={value(`${caps.advanceDays} days ahead`)} />
            <LineRow icon={ic(CalendarCheck)} title="Bookings per day" right={value(String(caps.dailyCap))} />
            <LineRow icon={ic(Repeat)} title="Bookings per week" right={value(String(caps.weeklyCap))} last />
          </ListCard>
          <Txt v="label" style={{ paddingHorizontal: 6 }}>TIMING</Txt>
          <ListCard>
            <LineRow icon={ic(Hourglass)} title="Last-minute limit" right={value(caps.lastMinuteMinutes === 0 ? 'None' : `${minutesLabel(caps.lastMinuteMinutes)} before`)} />
            <LineRow icon={ic(CalendarX)} title="Free cancellation" right={value(caps.freeCancelMinutes === 0 ? 'Any time' : `${minutesLabel(caps.freeCancelMinutes)} before`)} last />
          </ListCard>
        </>
      ) : <Hint>Add a Club membership at the front desk to use this facility.</Hint>}
    </SubPage>
  );
}
