import React from 'react';
import { Image, View } from 'react-native';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii } from '@/design-system/tokens';
import { Button } from '@/design-system/primitives/Button';
import { SheetFooter } from '@/design-system/primitives/Sheet';
import type { Facility } from '@/features/facilities/data';
import { FacilityIcon } from '@/features/facilities/FacilityIcon';
import { heroFor, photoFor } from '@/features/facilities/photos';
import { addRequest } from '@/features/facilities/requests';
import { CLUB } from '@/features/facilities/location';

// Asks the gym to add a facility the member's plan does not include. One question, one line of what happens, one button.
// Nothing is paid in the app: the gym gets in touch and settles it at the front desk.
export function RequestSheet({ f }: { f: Facility }) {
  const { c } = useTheme();
  const { closeSheet, toast } = useOverlay();
  const send = () => { addRequest({ facility: f.id, option: 'plan' }); closeSheet(); toast(`Request sent. ${CLUB.name} will be in touch`); };
  const photo = heroFor(f.id) ?? photoFor(f.id, 1);
  return (
    <>
      <View style={{ gap: 16 }}>
        {/* just the facility: a wide photo, nothing laid over it */}
        <View style={{ height: 132, borderRadius: radii.xl, overflow: 'hidden', backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
          {photo ? <Image source={photo} accessibilityIgnoresInvertColors resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : <FacilityIcon f={f} size={56} color={c.accentText} />}
        </View>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.xl2, lineHeight: 32, textAlign: 'center' }}>{`Add ${f.name} to your plan?`}</Txt>
          <Txt muted style={{ textAlign: 'center', paddingHorizontal: 12 }}>The gym will confirm the price and get in touch. You pay at the front desk.</Txt>
        </View>
      </View>
      <SheetFooter><Button kind="glassPrimary" label="Send request" onPress={send} /></SheetFooter>
    </>
  );
}
