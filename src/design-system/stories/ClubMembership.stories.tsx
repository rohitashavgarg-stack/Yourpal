import React from 'react';
import { View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { Txt } from '@/components/ui';
import { font } from '@/theme/tokens';
import { radii } from '@/design-system/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { IconBadge } from '@/design-system/primitives/IconBadge';
import { Clock, Users, CalendarDays, CalendarCheck, Repeat, Hourglass, CalendarX } from '@/lib/icons';
import { LineRow, ListCard } from '@/features/shell/parts';
import { IncludedFacilities } from '@/features/facilities/IncludedFacilities';
import { FACILITIES, minutesLabel } from '@/features/facilities/data';
import type { ClubMembership } from '@/features/gym/memberships';

/** The Club membership plan type: the INCLUDED FACILITIES section on the plan page (only the facilities the plan includes, with how many pools, tables or courts the club has), and the rules of one facility in three titled lists (slots, booking limits, timing). Built from ListCard rows and IconBadge, no new component. */
const meta = { title: 'Patterns/Club membership' } satisfies Meta;
export default meta;
type S = StoryObj<typeof meta>;

const caps = { slotMinutes: 60, bookingType: 'Shared', advanceDays: 7, dailyCap: 1, weeklyCap: 4, lastMinuteMinutes: 30, freeCancelMinutes: 120 } as const;
const plan = { facilities: ['pool', 'tabletennis', 'badminton'], perFacility: { pool: caps, tabletennis: caps, badminton: caps } } as unknown as ClubMembership;

export const IncludedFacilitiesSection: S = { render: () => <View style={{ gap: 8 }}><IncludedFacilities plan={plan} /></View> };

function Rules() {
  const { c } = useTheme();
  const ic = (I: typeof Clock) => <IconBadge size={36} radius={radii.md} bg={c.accentSoft}><I size={18} color={c.accentText} /></IconBadge>;
  const value = (t: string) => <Txt style={{ fontFamily: font.semibold }}>{t}</Txt>;
  return (
    <View style={{ gap: 8 }}>
      <Txt v="label" style={{ paddingHorizontal: 6 }}>{`${FACILITIES[0].name.toUpperCase()}: SLOTS`}</Txt>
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
        <LineRow icon={ic(Hourglass)} title="Last-minute limit" right={value(`${minutesLabel(caps.lastMinuteMinutes)} before`)} />
        <LineRow icon={ic(CalendarX)} title="Free cancellation" right={value(`${minutesLabel(caps.freeCancelMinutes)} before`)} last />
      </ListCard>
    </View>
  );
}
export const FacilityRules: S = { render: () => <Rules /> };
