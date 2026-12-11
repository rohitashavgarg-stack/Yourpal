import React from 'react';
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii } from '@/design-system/tokens';
import { Button } from '@/design-system/primitives/Button';
import { Navigation } from '@/lib/icons';
import { Hint, SubPage } from '@/features/progress/parts';
import { facilityById, minutesLabel, useFacilityAccess, type FacilityId } from '@/features/facilities/data';
import { FacilityTile } from '@/features/facilities/FacilityTile';
import { dayLabel, useBookings, useSessions } from '@/features/facilities/bookings';
import { CLUB, openDirections } from '@/features/facilities/location';
import { clock, unitName, unitTitle } from '@/features/facilities/slots';

// What to bring, per facility. Sample text; the real one comes from the gym.
const BRING: Record<FacilityId, string> = {
  pool: 'Bring your swimsuit, a cap and a towel. Showers and lockers are by the pool.',
  tabletennis: 'Bats and balls are free at the desk. Wear non-marking indoor shoes.',
  badminton: 'Bring sports shoes and your racket, or borrow one at the desk.',
  cafe: 'Order at the counter. Your plan covers it.',
  steam: 'Bring a towel and water. Lockers are next to the rooms.',
  yoga: 'Bring your own mat, or borrow one at the desk.',
  squash: 'Bring sports shoes and your racket, or borrow one at the desk.',
  tennis: 'Bring sports shoes and your racket, or borrow one at the desk.',
  pickleball: 'Paddles and balls are free at the desk. Wear sports shoes.',
  basketball: 'Bring non-marking indoor shoes. Balls are free at the desk.',
  football: 'Bring turf or sports shoes. Balls are free at the desk.',
  cricket: 'Bring your own bat, or borrow one at the desk. Wear sports shoes.',
  snooker: 'Cues and balls are at the table. Keep drinks off the cloth.',
  sauna: 'Bring a towel and water. Lockers are next to the rooms.',
  jacuzzi: 'Bring your swimsuit and a towel. Lockers are next to the jacuzzi.',
  spa: 'Arrive 10 minutes early. Towels and lockers are in the spa.',
  kidspool: 'Bring swimwear and a towel for your child. Stay with them at the pool.',
  kidsplay: 'Stay with your child while they play. Socks are needed.',
  restaurant: 'Tell the host your slot. Your plan covers it.',
  library: 'Keep your voice low and phones on silent. Your plan covers it.',
  juicebar: 'Order at the counter. Your plan covers it.',
};

// The page after a booking is confirmed (or moved): what was booked and when, what to bring, and where to go next.
export default function BookingConfirmedScreen() {
  const { c } = useTheme();
  const { toast } = useOverlay();
  const { id, moved } = useLocalSearchParams<{ id?: string; moved?: string }>();
  const b = useBookings().find((x) => x.id === id);
  const f = b ? facilityById(b.facility) : undefined;
  const sess = useSessions((f?.id ?? 'pool') as FacilityId, useFacilityAccess((f?.id ?? 'pool') as FacilityId).caps);
  const toList = () => { router.dismissTo('/gym/facilities'); return true; };
  if (!b || !f) return <SubPage title="" fallback="/gym/facilities" onBack={toList}><Hint>This booking is not here any more.</Hint></SubPage>;
  const ref = `YP-${String((parseInt(b.id.slice(1), 10) || 0) % 100000).padStart(5, '0')}`;
  const row = (k: string, v: string) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Txt muted>{k}</Txt>
      <Txt style={{ fontFamily: font.medium, flexShrink: 1, textAlign: 'right' }}>{v}</Txt>
    </View>
  );
  const viewBooking = () => router.dismissTo({ pathname: '/gym/facilities', params: { bookings: 'open' } }); // opens the bookings panel on My Facilities
  // a soft green wash behind the picture that melts into the page
  const glow = <LinearGradient pointerEvents="none" colors={[`${c.cNutri}47`, `${c.cNutri}1F`, `${c.cNutri}00`]} style={{ position: 'absolute', top: 0, left: -16, right: -16, height: 380 }} />;
  const footer = (
    <View style={{ gap: 10 }}>
      <Button kind="glassPrimary" label="View booking" onPress={viewBooking} />
      <Button kind="surface" label="Get directions" icon={<Navigation size={18} color={c.ink} />} onPress={() => openDirections(() => toast('Could not open maps'))} />
    </View>
  );
  return (
    <SubPage title="" fallback="/gym/facilities" floatingFooter footer={footer} onBack={toList} backdrop={glow}>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 8 }}>
        <Image accessible={false} source={require('../../../assets/facilities/booking-confirmed.webp')} accessibilityIgnoresInvertColors resizeMode="contain" style={{ width: 330, height: 220, marginVertical: -26 }} />
        <Txt accessibilityRole="header" v="display" style={{ textAlign: 'center', includeFontPadding: false }}>{moved ? 'Booking moved!' : 'Booking confirmed!'}</Txt>
        <Txt muted style={{ textAlign: 'center' }}>{`Your ${f.name.toLowerCase()} slot is booked. Get ready to play!`}</Txt>
      </View>

      <View style={{ gap: 14, padding: 16, borderRadius: radii.lg, borderWidth: 1, borderColor: c.chipLine, marginTop: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <FacilityTile f={f} unit={b.unit} size={52} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt v="caption" muted>Your booking</Txt>
            <Txt numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: fontSizes.md }}>{unitTitle(f, b.unit)}</Txt>
          </View>
        </View>
        <View style={{ height: 1, backgroundColor: c.chipLine }} />
        {row('Place', CLUB.name)}
        {row('Date', dayLabel(b.dayOffset))}
        {row('Time', `${clock(b.start)} – ${clock(b.end)}`)}
        {row('Length', minutesLabel(b.end - b.start))}
        {row('Sessions left', sess.total == null ? 'Unlimited' : `${sess.left} of ${sess.total}`)}
        {row('Booking ID', ref)}
      </View>

      <View style={{ alignItems: 'center', gap: 2, paddingVertical: 8 }}>
        <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.lg }}>You are all set!</Txt>
        <Txt muted style={{ textAlign: 'center' }}>Arrive 10 minutes early and enjoy your game.</Txt>
      </View>

      <View style={{ gap: 4, padding: 14, borderRadius: radii.md, backgroundColor: c.surface2 }}>
        <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.sm }}>Before you go</Txt>
        <Txt v="caption" muted>{BRING[f.id]}</Txt>
      </View>

      {/* a little room under the last card so the buttons that float over the page do not touch it */}
      <View style={{ height: 30 }} />
    </SubPage>
  );
}
