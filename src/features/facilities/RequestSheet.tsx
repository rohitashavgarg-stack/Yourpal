import React from 'react';
import { View } from 'react-native';
import { CircleCheck, Clock } from '@/lib/icons';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes } from '@/design-system/tokens';
import { Button } from '@/design-system/primitives/Button';
import { SheetFooter } from '@/design-system/primitives/Sheet';
import { type Facility } from '@/features/facilities/data';
import { addRequest } from '@/features/facilities/requests';

// A plain confirmation before asking the gym to add a facility the plan does not include: a title, what happens next, one button.
// Nothing is paid in the app: the gym admin reviews every request.
export function RequestSheet({ f }: { f: Facility }) {
  const { c } = useTheme();
  const { closeSheet, toast } = useOverlay();
  const send = () => { addRequest({ facility: f.id, option: 'plan', status: 'pending' }); closeSheet(); toast('Request Sent'); };
  return (
    <>
      <View style={{ gap: 16 }}>
        <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.xl, lineHeight: 30 }}>{`Request access to ${f.name}`}</Txt>
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Clock size={18} color={c.ink} /><Txt style={{ flex: 1 }}>Your gym admin reviews every request</Txt></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><CircleCheck size={18} color={c.ink} /><Txt style={{ flex: 1 }}>Book slots as soon as it is approved</Txt></View>
        </View>
      </View>
      <SheetFooter><Button kind="glassPrimary" label="Request Access" onPress={send} /></SheetFooter>
    </>
  );
}
