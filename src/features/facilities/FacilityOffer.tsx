import React, { useState } from 'react';
import { Image, Platform, ScrollView, Text, View, type ImageSourcePropType } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Building2, CalendarDays, Clock, Repeat, Users } from '@/lib/icons';
import { Txt } from '@/components/ui';
import { useOverlay } from '@/components/Overlay';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii, shadows } from '@/design-system/tokens';
import { Button } from '@/design-system/primitives/Button';
import { GlassBackdrop } from '@/design-system/primitives/Glass';
import { PhotoViewer } from '@/features/facilities/PhotoViewer';
import { CardEdge } from '@/design-system/primitives/CardEdge';
import { Pressy } from '@/design-system/primitives/Pressy';
import { SubPage } from '@/features/progress/parts';
import { FACILITIES, OFFER_CAPS, accessFor, minutesLabel, unitsLine, type Facility } from '@/features/facilities/data';
import { ABOUT } from '@/features/facilities/about';
import { heroFor, photoFor, photosOf } from '@/features/facilities/photos';
import { useRequestFor } from '@/features/facilities/requests';
import { RequestSheet } from '@/features/facilities/RequestSheet';
import { FacilityIcon } from '@/features/facilities/FacilityIcon';
import { useClubMemberships } from '@/features/gym/memberships';


// The page takes its colour from the photo: the photo, enlarged, very blurred and faint, fading into the page colour. It scrolls with the page.
function PhotoBackdrop({ source }: { source: ImageSourcePropType }) {
  const { c } = useTheme();
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 760, overflow: 'hidden' }}>
      <Image accessible={false} source={source} accessibilityIgnoresInvertColors blurRadius={Platform.OS === 'web' ? undefined : 60}
        style={[{ position: 'absolute', top: -80, left: -80, right: -80, width: '130%', height: 700, opacity: 0.5 }, Platform.OS === 'web' ? ({ filter: 'blur(60px)' } as object) : null]} />
      <LinearGradient colors={[`${c.bg}00`, `${c.bg}99`, c.bg]} locations={[0, 0.6, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 360 }} />
    </View>
  );
}

/**
 * The page for a facility the plan does not include. It follows an event page of a discovery app: the photo as a poster, a big centred title,
 * a short text with "more", and a card of details as a 2 by 2 grid of icon tiles.
 * A facility in the plan keeps the booking page with the rules and the slot picker.
 */
export function FacilityOffer({ f }: { f: Facility }) {
  const { c } = useTheme();
  const { openSheet } = useOverlay();
  const plans = useClubMemberships();
  const req = useRequestFor(f.id);
  const [more, setMore] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null); // the photo shown full screen, if any
  const about = ABOUT[f.id];
  const caps = OFFER_CAPS[f.id];
  const hero = heroFor(f.id) ?? photoFor(f.id, 1);
  const shots = photosOf(f.id);
  const others = FACILITIES.filter((x) => x.id !== f.id && !accessFor(x.id, plans).included);
  const label = req ? (req.status === 'approved' ? 'Access Granted' : 'Awaiting Approval') : 'Request Access';
  const text = `${f.blurb}. ${unitsLine(f)} on the ${about.floor.toLowerCase()}, ${about.hours.toLowerCase()}. Book up to ${caps.advanceDays} days ahead in slots of ${minutesLabel(caps.slotMinutes)}. Add it to your plan and it is yours to book whenever you like.`;
  // one detail: an icon in a soft square, a small label and the value in bold
  const tile = (icon: React.ReactNode, name: string, value: string, last?: boolean) => (
    <View key={name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.chipLine }}>
      <View style={{ width: 32, height: 32, borderRadius: radii.sm, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt v="caption" muted numberOfLines={1}>{name}</Txt>
        <Txt numberOfLines={2} style={{ fontFamily: font.semibold }}>{value}</Txt>
      </View>
    </View>
  );
  const heading = (t: string) => <Txt v="headline" accessibilityRole="header" style={{ paddingTop: 12 }}>{t}</Txt>;
  return (
    <View style={{ flex: 1 }}>
    <SubPage title={f.name} fallback="/gym/facilities" blurReach={24} blurStrength={1.8} floatingFooter
      backdrop={hero ? <PhotoBackdrop source={hero} /> : undefined}
      footer={(
        <View style={{ borderRadius: radii.card, overflow: 'hidden', borderWidth: 1, borderColor: `${c.ink}26`, paddingLeft: 20, paddingRight: 8, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <GlassBackdrop radius={radii.card} frost={40} tint={`${c.surface}D9`} />
          <View style={{ flex: 1, zIndex: 2 }}>
            <Txt numberOfLines={1} style={{ fontFamily: font.semibold }}>{f.name}</Txt>
            <Txt v="caption" muted numberOfLines={1}>{req ? label : 'Not Included in Your Plan'}</Txt>
          </View>
          <View style={{ width: 168, zIndex: 2 }}>
            <Button kind="glassPrimary" label={label} disabled={!!req} onPress={() => openSheet(<RequestSheet f={f} />, { label: `Request access to ${f.name}` })} />
          </View>
        </View>
      )}>
      {/* the photo as a poster: lifted with a shadow (the shadow sits on an outer view, since the clipped photo would cut it off), with a fine gradient edge */}
      <View style={[{ borderRadius: radii.card, backgroundColor: c.surface2 }, shadows.photo]}>
        <View style={{ height: 320, borderRadius: radii.card, overflow: 'hidden' }}>
          {hero ? <Image accessible={false} source={hero} accessibilityIgnoresInvertColors resizeMode="cover" pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} />
            : <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}><FacilityIcon f={f} size={72} color={c.ink} /></View>}
          <CardEdge radius={radii.card} />
        </View>
      </View>

      {/* the name in bold, what it is and where, centred under the photo */}
      <View style={{ alignItems: 'center', gap: 6, paddingTop: 6 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.xl5, lineHeight: 44, color: c.ink, textAlign: 'center' }}>{f.name}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: fontSizes.basePlus, lineHeight: 24, color: c.ink, textAlign: 'center' }}>{f.blurb}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16, rowGap: 6, paddingTop: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Building2 size={14} color={c.muted} /><Txt v="caption" muted>{`${unitsLine(f)}, ${about.floor.toLowerCase()}`}</Txt></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Clock size={14} color={c.muted} /><Txt v="caption" muted>{about.hours.replace('Open daily ', '')}</Txt></View>
        </View>
      </View>

      <>
          {heading('About')}
          <View style={{ gap: 4 }}>
            <Txt numberOfLines={more ? undefined : 3} style={{ color: c.muted }}>{text}</Txt>
            <Pressy accessibilityRole="button" accessibilityLabel={more ? 'Show less' : 'Show more'} onPress={() => setMore((m) => !m)} style={{ alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' }}>
              <Txt style={{ fontFamily: font.medium, color: c.accentText }}>{more ? 'less' : 'more'}</Txt>
            </Pressy>
          </View>
          <View>
            {tile(<CalendarDays size={16} color={c.ink} />, 'Book ahead', `${caps.advanceDays} days`)}
            {tile(<Clock size={16} color={c.ink} />, 'Slot', minutesLabel(caps.slotMinutes))}
            {tile(<Repeat size={16} color={c.ink} />, 'Per week', `${caps.weeklyCap} bookings`)}
            {tile(<Users size={16} color={c.ink} />, 'Booking', caps.bookingType, true)}
          </View>
      </>

      {shots.length > 1 ? (
        <>
          {heading('Take a look')}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
            {shots.map((s, i) => (
              <Pressy key={i} accessibilityRole="button" accessibilityLabel="Open photo full screen" onPress={() => setViewer(i)} scaleTo={0.98} style={{ width: 210, height: 150, borderRadius: radii.lg, overflow: 'hidden', backgroundColor: c.surface2 }}>
                <Image accessible={false} source={s} accessibilityIgnoresInvertColors resizeMode="cover" style={{ width: '100%', height: '100%' }} />
              </Pressy>
            ))}
          </ScrollView>
        </>
      ) : null}

      {others.length > 0 ? (
        <>
          {heading('Recommended for you')}
          {/* a photo with its text under it, not on it: a different look from the cards above */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}>
            {others.map((o) => {
              const p = heroFor(o.id) ?? photoFor(o.id, 1);
              return (
                <Pressy key={o.id} accessibilityRole="button" accessibilityLabel={o.name} onPress={() => router.push({ pathname: '/gym/facility', params: { id: o.id } })} scaleTo={0.97} style={{ width: 168, gap: 8 }}>
                  <View style={{ height: 124, borderRadius: radii.lg, overflow: 'hidden', backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                    {p ? <Image accessible={false} source={p} accessibilityIgnoresInvertColors resizeMode="cover" pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} /> : <FacilityIcon f={o} size={32} color={c.muted} />}
                  </View>
                  <View style={{ gap: 2 }}>
                    <Txt numberOfLines={1} style={{ fontFamily: font.semibold }}>{o.name}</Txt>
                    <Txt v="caption" muted numberOfLines={1}>{o.blurb}</Txt>
                  </View>
                </Pressy>
              );
            })}
          </ScrollView>
        </>
      ) : null}
    </SubPage>
    {viewer !== null ? <PhotoViewer shots={shots} start={viewer} title={f.name} onClose={() => setViewer(null)} /> : null}
    </View>
  );
}
