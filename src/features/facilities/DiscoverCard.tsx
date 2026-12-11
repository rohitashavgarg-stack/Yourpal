import React from 'react';
import { Image, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Building2, Clock, Star } from '@/lib/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii, onDark } from '@/design-system/tokens';
import { Pressy } from '@/design-system/primitives/Pressy';
import { type Facility, unitsLine } from '@/features/facilities/data';
import { ABOUT, AMENITY_LABEL } from '@/features/facilities/about';
import { FacilityIcon } from '@/features/facilities/FacilityIcon';
import { heroFor, illustrationFor, photoFor } from '@/features/facilities/photos';
import { useRequestFor } from '@/features/facilities/requests';

const tintOf = (id: string, c: ReturnType<typeof useTheme>['c']) => (id === 'tabletennis' || id === 'yoga' ? c.cAct : id === 'badminton' || id === 'squash' ? c.cNutri : id === 'steam' ? c.cHeart : c.cWater);

// One line of what a facility offers: an icon and a short text, no dots.
function Offer({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
      {icon}
      <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.medium, fontSize: fontSizes.xs, lineHeight: 18, color: onDark.soft }}>{label}</Text>
    </View>
  );
}

/**
 * A facility the plan does not include, as a photo card (like a place card in a discovery app): the photo fills the card, a ribbon top-left,
 * and over a soft dark fade the name in bold, what it offers, a thin line with a star and a line of what comes with it.
 * `full`: the card takes the whole width and the text is centred (the "More at the gym" screen). Tapping opens the facility, where access is requested.
 */
export function DiscoverCard({ f, full }: { f: Facility; full?: boolean }) {
  const { c } = useTheme();
  const req = useRequestFor(f.id);
  const photo = heroFor(f.id) ?? photoFor(f.id, 1);
  const art = illustrationFor(f.id);
  const tint = tintOf(f.id, c);
  const about = ABOUT[f.id];
  const perks = about.amenities.slice(0, 2).map((a) => AMENITY_LABEL[a].toLowerCase()).join(', ');
  const label = req ? (req.status === 'approved' ? 'Access Granted' : 'Awaiting Approval') : 'Add-on';
  const align = full ? 'center' : 'flex-start';
  return (
    <Pressy accessibilityRole="button" accessibilityLabel={`${f.name}, ${label}`} onPress={() => router.push({ pathname: '/gym/facility', params: { id: f.id } })} scaleTo={0.98}
      style={{ ...(full ? { alignSelf: 'stretch' } : { width: 288 }), height: full ? 360 : 290, borderRadius: radii.card, overflow: 'hidden', backgroundColor: c.surface2, borderWidth: 1, borderColor: c.chipLine, justifyContent: 'flex-end' }}>
      {photo ? <Image accessible={false} source={photo} accessibilityIgnoresInvertColors resizeMode="cover" pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} />
        : (
          <>
            <LinearGradient pointerEvents="none" colors={[`${tint}99`, `${tint}33`, `${tint}00`]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
            <View pointerEvents="none" style={{ position: 'absolute', top: 60, left: 0, right: 0, alignItems: 'center' }}>
              {art ? <Image accessible={false} source={art} resizeMode="contain" style={{ width: 150, height: 100 }} /> : <FacilityIcon f={f} size={72} color={c.ink} />}
            </View>
          </>
        )}
      <LinearGradient pointerEvents="none" colors={[`${onDark.card}00`, `${onDark.card}8C`, `${onDark.card}E6`, onDark.card]} locations={[0, 0.4, 0.75, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: full ? 270 : 230 }} />
      <View pointerEvents="none" style={{ height: 156, paddingHorizontal: 18, paddingBottom: 16, gap: 8, alignItems: align, justifyContent: 'flex-start' }}>
        <View style={{ gap: 2, alignItems: align }}>
          <Text numberOfLines={1} accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.xl3Plus, lineHeight: 37, color: onDark.text, textAlign: full ? 'center' : 'left' }}>{f.name}</Text>
          <Text numberOfLines={1} style={{ fontFamily: font.regular, fontSize: fontSizes.sm, lineHeight: 19, color: onDark.soft, textAlign: full ? 'center' : 'left' }}>{f.blurb}</Text>
        </View>
        <View style={{ flexDirection: 'row', columnGap: 14, justifyContent: full ? 'center' : 'flex-start', alignSelf: 'stretch' }}>
          <Offer icon={<Building2 size={13} color={onDark.muted} />} label={`${unitsLine(f)}, ${about.floor.toLowerCase()}`} />
          <Offer icon={<Clock size={13} color={onDark.muted} />} label={about.hours.replace('Open daily ', '')} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch' }}>
          <Star size={12} color={onDark.muted} />
          <View style={{ flex: 1, height: 1, backgroundColor: onDark.muted, opacity: 0.5 }} />
        </View>
        <Text numberOfLines={1} style={{ fontFamily: font.regular, fontSize: fontSizes.base, lineHeight: 23, color: onDark.soft, textAlign: full ? 'center' : 'left' }}>{`Comes with ${perks}`}</Text>
      </View>
    </Pressy>
  );
}
