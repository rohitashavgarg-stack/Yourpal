import React from 'react';
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Txt } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes, radii, fixed } from '@/design-system/tokens';
import { Button } from '@/design-system/primitives/Button';
import { GlassBackdrop, ProgressiveBlur } from '@/design-system/primitives/Glass';
import { Pressy } from '@/design-system/primitives/Pressy';
import { Hint, SubPage } from '@/features/progress/parts';
import { useOverlay } from '@/components/Overlay';
import { Armchair, CalendarCheck, CalendarClock, CalendarDays, CalendarX, ChevronRight, Clock, Coffee, Droplet, Hourglass, Lightbulb, Lock, MapPin, Navigation, Repeat, Shirt, Snowflake, Square, Trophy, Users, Wind } from '@/lib/icons';
import { CLUB, openDirections } from '@/features/facilities/location';
import { facilityById, minutesLabel, unitsLine, useFacilityAccess, type FacilityId } from '@/features/facilities/data';
import { ABOUT, AMENITY_LABEL, type Amenity } from '@/features/facilities/about';
import { FacilityIcon } from '@/features/facilities/FacilityIcon';
import { PoolDimensions } from '@/features/facilities/PoolDimensions';
import { heroFor, heroFrame, photoFor, photosOf } from '@/features/facilities/photos';
import { slotsFor, unitName } from '@/features/facilities/slots';

const AMENITY_ICON: Record<Amenity, typeof Droplet> = { water: Droplet, locker: Lock, dryer: Wind, changing: Shirt, cafe: Coffee, lights: Lightbulb, seating: Armchair, ac: Snowflake, equipment: Trophy, towel: Square };
const HERO = 420; // the photo at the top; it scrolls away with the page

// One facility, before booking: the photo, where it is, what the plan allows, what comes with it, the gallery and the policies. "Book slots" goes on to the slot picker.
export default function FacilityScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { toast, openSheet } = useOverlay();
  const policy = (title: string, body: string) => openSheet(<><Txt v="title" accessibilityRole="header">{title}</Txt><Txt muted>{body}</Txt></>, { label: title });
  const { id, unit: unitP } = useLocalSearchParams<{ id?: string; unit?: string }>();
  const f = facilityById(id);
  const a = useFacilityAccess((f?.id ?? 'pool') as FacilityId);
  if (!f) return <SubPage title="Facility" fallback="/gym/facilities"><Txt muted>This facility is not here any more.</Txt></SubPage>;
  const unit = unitP ? Number(unitP) : 0;
  const caps = a.caps;
  const about = ABOUT[f.id];
  const photo = heroFor(f.id) ?? photoFor(f.id, unit || 1);
  const gallery = photosOf(f.id);
  const headH = insets.top + 12 + 44 + 8 + 4; // where the page content starts under the floating back button
  const book = () => router.push({ pathname: '/gym/facility-slots', params: { id: f.id, ...(unit ? { unit: String(unit) } : null) } });
  // Today's slots: for a Private facility whole slots that are free or taken; for a Shared one the places in them.
  const sharedType = caps?.bookingType === 'Shared';
  const today = caps ? slotsFor(f, caps, 0) : [];
  const tally = (list: typeof today) => {
    const total = list.reduce((n, x) => n + (sharedType ? x.capacity : 1), 0);
    const booked = list.reduce((n, x) => n + (sharedType ? x.capacity - x.left : x.left === 0 ? 1 : 0), 0);
    return { total, booked, free: total - booked };
  };
  const dot = (col: string) => <View style={{ width: 8, height: 8, borderRadius: radii.pill, backgroundColor: col }} />;
  const heading = (t: string) => <Txt v="label" style={{ paddingHorizontal: 6, paddingTop: 24 }}>{t}</Txt>;

  const hero = (
    <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: -16, right: -16, height: HERO, backgroundColor: photo ? undefined : c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
      {photo ? <Image source={photo} pointerEvents="none" accessibilityIgnoresInvertColors resizeMode="cover" style={{ position: 'absolute', top: 0, height: HERO, left: heroFrame(f.id)?.left ?? 0, width: heroFrame(f.id)?.width ?? '100%' }} /> : <FacilityIcon f={f} size={72} color={c.accentText} />}
      <LinearGradient pointerEvents="none" colors={[`${fixed.black}66`, `${fixed.black}00`]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 110 }} />
      {/* like the cards: the photo is sharp at the top and melts into a soft, deeply blurred area under the title */}
      <ProgressiveBlur height={250} edge="bottom" strength={2.6} wash="00" hold={0.35} />
      <LinearGradient pointerEvents="none" colors={[`${c.bg}00`, `${c.bg}12`, `${c.bg}3D`, `${c.bg}85`, `${c.bg}C2`, `${c.bg}F0`, c.bg]} locations={[0, 0.15, 0.35, 0.55, 0.75, 0.92, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: -2, height: 252 }} />
    </View>
  );

  // A small pill under the details: frosted when it sits over the photo, solid otherwise. With `onPress` it is a button.
  const chip = (label: string, opts?: { icon?: React.ReactNode; onPress?: () => void }) => {
    const st = { height: 32, paddingHorizontal: 12, borderRadius: radii.lg, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: undefined } as const;
    const inner = (
      <>
        <GlassBackdrop radius={radii.lg} frost={70} tint={`${c.ink}33`} />
        {opts?.icon ? <View style={{ zIndex: 2 }}>{opts.icon}</View> : null}
        <Txt v="caption" style={{ zIndex: 2, fontFamily: font.semibold, color: c.ink }}>{label}</Txt>
      </>
    );
    return opts?.onPress
      ? <Pressy key={label} accessibilityRole="link" accessibilityLabel={label} onPress={opts.onPress} style={st}>{inner}</Pressy>
      : <View key={label} style={st}>{inner}</View>;
  };
  const detail = (icon: React.ReactNode, text: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{icon}<Txt v="caption" style={{ color: c.muted, flex: 1 }}>{text}</Txt></View>
  );

  const bar = (
    <View style={{ borderRadius: radii.card, overflow: 'hidden', borderWidth: 1, borderColor: `${c.ink}26`, paddingLeft: 20, paddingRight: 8, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <GlassBackdrop radius={radii.card} frost={40} tint={`${c.surface}D9`} />
      <View style={{ flex: 1, zIndex: 2 }}>
        <Txt numberOfLines={1} style={{ fontFamily: font.semibold }}>{unit ? unitName(f, unit) : f.name}</Txt>
        <Txt v="caption" muted numberOfLines={1}>{caps ? `${caps.bookingType} · ${minutesLabel(caps.slotMinutes)} slots` : 'Not in your plan'}</Txt>
      </View>
      <View style={{ width: 168, zIndex: 2 }}>
        <Button kind="glassPrimary" label="Book slots" disabled={!a.included} onPress={book} />
      </View>
    </View>
  );

  return (
    <SubPage title="" fallback="/gym/facilities" floatingFooter footer={bar} backdrop={hero}>
      {/* the title block sits on the blurred bottom of the photo */}
      <View style={{ height: Math.max(0, HERO - headH - 190) }} />

      <View style={{ gap: 6, paddingHorizontal: 2, paddingTop: 0 }}>
        <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.xl }}>{unit ? unitName(f, unit) : f.name}</Txt>
        <Txt style={{ color: c.muted }}>{unit ? `${f.name} · ${CLUB.name}` : `${f.blurb} · ${unitsLine(f)}`}</Txt>
        <View style={{ gap: 4, paddingTop: 4 }}>
          {detail(<MapPin size={14} color={c.muted} />, `${CLUB.name} · ${about.floor}`)}
          {detail(<Clock size={14} color={c.muted} />, about.hours)}
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {chip('Directions', { icon: <Navigation size={14} color={c.ink} />, onPress: () => openDirections(() => toast('Could not open maps')) })}
        {caps ? chip(`${caps.bookingType} · ${minutesLabel(caps.slotMinutes)} slots`) : null}
        {caps ? (() => { const t = tally(today.filter((x) => !unit || x.unit === unit)); const w = sharedType ? 'places' : 'slots'; return [chip(`${t.free} ${w} free`, { icon: dot(c.cNutri) }), chip(`${t.booked} booked`, { icon: dot(c.accent) })]; })() : null}
      </View>

      {heading(`${f.units} ${f.unit.toUpperCase()}${f.units === 1 ? '' : 'S'} AVAILABLE`)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {Array.from({ length: f.units }, (_, i) => i + 1).slice(0, 8).map((u) => (
          <View key={u} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 14, borderRadius: radii.md, backgroundColor: c.surface2 }}>
            <FacilityIcon f={f} size={18} color={c.ink} />
            <Txt style={{ fontFamily: font.medium }}>{unitName(f, u)}</Txt>
            {caps ? <Txt v="caption" muted>{`${tally(today.filter((x) => x.unit === u)).free} free`}</Txt> : null}
          </View>
        ))}
      </View>

      {f.id === 'pool' ? (
        <>
          {heading('POOL DIMENSIONS')}
          <View style={{ gap: 12 }}>
            {Array.from({ length: f.units }, (_, i) => i + 1).map((u) => <PoolDimensions key={u} f={f} unit={u} />)}
          </View>
        </>
      ) : null}

      {!a.included ? <Hint>Add a Club membership at the front desk to use this facility.</Hint> : null}

      {heading('AMENITIES AVAILABLE')}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, paddingHorizontal: 6, paddingVertical: 4 }}>
        {about.amenities.map((m) => {
          const I = AMENITY_ICON[m];
          return (
            <View key={m} style={{ width: '50%', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <I size={20} color={c.ink} />
              <Txt numberOfLines={1} style={{ flex: 1, fontFamily: font.medium, fontSize: fontSizes.sm }}>{AMENITY_LABEL[m]}</Txt>
            </View>
          );
        })}
      </View>

      {gallery.length > 0 ? (
        <>
          {heading('GALLERY')}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {gallery.map((g, i) => (
              <View key={i} style={{ width: '48%', flexGrow: 1, aspectRatio: 1, borderRadius: radii.lg, overflow: 'hidden', backgroundColor: c.surface2 }}>
                <Image source={g} accessibilityIgnoresInvertColors resizeMode="cover" style={{ width: '100%', height: '100%' }} />
              </View>
            ))}
          </View>
        </>
      ) : null}

      {caps ? (
        <>
          {heading("YOUR PLAN'S RULES")}
          <RowCard>
            <InfoRow icon={Users} title="Booking type" value={caps.bookingType} />
            <InfoRow icon={CalendarDays} title="Book up to" value={`${caps.advanceDays} days ahead`} />
            <InfoRow icon={CalendarCheck} title="Bookings per day" value={String(caps.dailyCap)} />
            <InfoRow icon={Repeat} title="Bookings per week" value={String(caps.weeklyCap)} />
            <InfoRow icon={Hourglass} title="Last-minute limit" value={caps.lastMinuteMinutes === 0 ? 'None' : `${minutesLabel(caps.lastMinuteMinutes)} before`} />
            <InfoRow icon={CalendarX} title="Free cancellation" value={caps.freeCancelMinutes === 0 ? 'Any time' : `${minutesLabel(caps.freeCancelMinutes)} before`} last />
          </RowCard>

          {heading('MORE')}
          <RowCard>
            <InfoRow icon={CalendarX} title="Cancellation policy" onPress={() => policy('Cancellation policy', caps.freeCancelMinutes === 0 ? 'You can cancel any time, free of charge.' : `Cancel free until ${minutesLabel(caps.freeCancelMinutes)} before the slot. After that you can still cancel, but the booking counts toward your daily and weekly limits.`)} />
            <InfoRow icon={CalendarClock} title="Change a booking" onPress={() => policy('Change a booking', 'Open Your bookings on the Facilities page and tap Change time. Pick a new slot; the old one is released when you confirm.')} last />
          </RowCard>
        </>
      ) : null}
    </SubPage>
  );
}

// A bordered list, like the policies list in the reference: a plain icon, a bold title, and a chevron or a value on the right.
function RowCard({ children }: { children: React.ReactNode }) {
  const { c } = useTheme();
  return <View style={{ borderRadius: radii.card, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 16 }}>{children}</View>;
}
function InfoRow({ icon: I, title, value, onPress, last }: { icon: typeof Users; title: string; value?: string; onPress?: () => void; last?: boolean }) {
  const { c } = useTheme();
  const body = (
    <>
      <I size={20} color={c.ink} />
      <Txt style={{ flex: 1, fontFamily: font.semibold }}>{title}</Txt>
      {value ? <Txt style={{ fontFamily: font.semibold, color: c.muted }}>{value}</Txt> : <ChevronRight size={18} color={c.muted} />}
    </>
  );
  const st = { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line } as const;
  return onPress ? <Pressy accessibilityRole="button" onPress={onPress} scaleTo={1} style={st}>{body}</Pressy> : <View style={st}>{body}</View>;
}
