import React, { useState } from 'react';
import { CardEdge } from '@/design-system/primitives/CardEdge';
import { TopGlow } from '@/design-system/primitives/TopGlow';
import { View } from 'react-native';
import { ChevronLeft, ChevronRight, FingerprintPattern, MapPin, Smartphone } from '@/lib/icons';
import { Row, Txt } from '@/components/ui';
import { Clock, LogIn, LogOut } from '@/lib/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { cardShadow, Hint, SubPage } from '@/features/progress/parts';
import { VISITS } from '@/features/gym/data';
import { clock, DOW_NAMES, dayName, pastMonth, visitInfo } from '@/features/gym/attendanceMonths';
import { Pressy } from '@/components/ui';
import { useGymScenarios } from '@/features/gym/state';
import { radii, fontSizes, fixed } from '@/design-system/tokens';
import { Card } from '@/design-system/primitives/Card';
import { IconBadge } from '@/design-system/primitives/IconBadge';
import { StatusDot } from '@/design-system/primitives/StatusDot';
import { FadeIn } from '@/design-system/primitives/FadeIn';

// A visit. tag says how it was checked in: Location is the phone, Front desk is the biometric device.
type Att = { d: number; key: string };

export default function Attendance() {
  const { c, isDark } = useTheme();
  useGymScenarios('Gym · Attendance');

  const [back, setBack] = useState(0); // months before September (0 is the current month)
  const [sel, setSel] = useState<number | null>(null); // the day picked in the calendar; none shows the whole month
  const past = back > 0 ? pastMonth(back) : null;

  // Calendar cells (September, Monday first, 30 days + padding to 35).
  const septCells = Array.from({ length: 35 }, (_, k) => {
    const inMonth = k <= 29, dN = k + 1;
    const v: string | null = VISITS[dN] === 'c' || VISITS[dN] === 'x' ? 'c' : null;
    let bg = 'transparent', fg = inMonth ? c.ink : c.surface3, fw = font.regular;
    const ring: string | null = null;
    if (inMonth && v === 'c') { bg = c.accent; fg = fixed.white; fw = font.semibold; }
    const aria = inMonth ? `${dN} September${v === 'c' ? ', checked in' : ''}${dN === 24 ? ', today' : ''}` : '';
    return { n: inMonth ? String(dN) : '', bg, fg, fw, ring, today: dN === 24, aria };
  });

  // An earlier month: its cells (the 1st lands on its own weekday) and one row for each visit, newest first.
  const pastCells = past ? Array.from({ length: Math.ceil((past.lead + past.days) / 7) * 7 }, (_, k) => {
    const dN = k - past.lead + 1, inMonth = dN >= 1 && dN <= past.days;
    const v: string | null = inMonth ? past.visits[dN] ?? null : null;
    let bg = 'transparent', fg = inMonth ? c.ink : c.surface3, fw = font.regular;
    if (v === 'c') { bg = c.accent; fg = fixed.white; fw = font.semibold; }
    return { n: inMonth ? String(dN) : '', bg, fg, fw, ring: null as string | null, today: false, aria: inMonth ? `${dN} ${past.name}${v === 'c' ? ', checked in' : ''}` : '' };
  }) : null;
  const cells = pastCells ?? septCells;
  // The visits of the month, newest first, each with when the member checked in and out. A day picked in the calendar narrows it to that day.
  const monthName = past ? past.name : 'September';
  const visitDays = past ? Object.keys(past.visits).map(Number) : Object.keys(VISITS).map(Number);
  const nameOfDay = (d: number) => (past ? dayName(past, d) : `${DOW_NAMES[(d - 1) % 7]} ${d}`);
  const rows: Att[] = visitDays.sort((x, y) => y - x).map((d) => ({ key: String(d), d }));
  const shown = sel != null ? rows.filter((r) => r.d === sel) : rows;

  return (
    <SubPage title="Attendance" fallback="/gym" backdrop={<TopGlow color={c.accent} />}>
      <View style={[{ backgroundColor: c.cardLift, borderRadius: radii.xl, padding: 16 }, cardShadow(isDark)]}>
<CardEdge radius={radii.xl} />
        <Row style={{ justifyContent: 'space-between', marginBottom: 10, gap: 8 }}>
          <Pressy accessibilityRole="button" accessibilityLabel="Earlier month" onPress={() => { setSel(null); setBack((n) => Math.min(6, n + 1)); }} disabled={back >= 6} scaleTo={0.92} style={{ width: 40, height: 40, borderRadius: radii.md, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', opacity: back >= 6 ? 0.4 : 1 }}><ChevronLeft size={20} color={c.ink} /></Pressy>
          <View style={{ alignItems: 'center' }}>
            <Txt style={{ fontFamily: font.semibold }}>{past ? past.name : 'September'}</Txt>
            <Txt v="label">{`${past ? past.count : 18} visits`}</Txt>
          </View>
          <Pressy accessibilityRole="button" accessibilityLabel="Later month" onPress={() => { setSel(null); setBack((n) => Math.max(0, n - 1)); }} disabled={back === 0} scaleTo={0.92} style={{ width: 40, height: 40, borderRadius: radii.md, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', opacity: back === 0 ? 0.4 : 1 }}><ChevronRight size={20} color={c.ink} /></Pressy>
        </Row>
        <View style={{ flexDirection: 'row', marginBottom: 4 }}>
          {'MTWTFSS'.split('').map((l, i) => <Txt key={i} style={{ flex: 1, textAlign: 'center', fontSize: fontSizes.xs2, color: c.muted }}>{l}</Txt>)}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 4 }}>
          {cells.map((x, i) => {
            const day = x.n ? Number(x.n) : 0;
            const picked = day > 0 && sel === day;
            const inner = (
              <IconBadge size={38} bg={x.bg !== 'transparent' ? x.bg : picked ? c.surface2 : 'transparent'} borderWidth={picked || x.today ? 2 : 0} borderColor={picked ? c.ink : x.today ? c.chipLine : 'transparent'}>
                <Txt style={{ fontSize: fontSizes.sm, fontFamily: x.fw, color: x.fg }}>{x.n}</Txt>
              </IconBadge>
            );
            return (
              <View key={i} style={{ width: `${100 / 7}%`, alignItems: 'center' }}>
                {day > 0 ? (
                  <Pressy accessibilityRole="button" accessibilityState={{ selected: picked }} accessibilityLabel={`${x.aria}. ${picked ? 'Showing this day. Tap to show the whole month' : 'Tap to see this day'}`} onPress={() => setSel(picked ? null : day)} scaleTo={0.92} hitSlop={3}>{inner}</Pressy>
                ) : inner}
              </View>
            );
          })}
        </View>
        <Row style={{ gap: 14, flexWrap: 'wrap', marginTop: 12 }}>
          {[{ l: 'Check-in', col: c.accent }].map((x) => (
            <Row key={x.l} style={{ gap: 6 }}><StatusDot size={10} color={x.col} /><Txt v="caption">{x.l}</Txt></Row>
          ))}
        </Row>
      </View>
      <Txt v="label" accessibilityRole="header" style={{ paddingHorizontal: 6 }}>{(sel != null ? `${nameOfDay(sel)} ${monthName}` : `${monthName} history`).toUpperCase()}</Txt>
      {shown.length === 0 ? (
        <Card padding={{ top: 16, bottom: 16, horizontal: 16 }}><Txt muted>{`No visit on ${nameOfDay(sel as number)} ${monthName}.`}</Txt></Card>
      ) : (
      <Card padding={{ top: 4, bottom: 4, horizontal: 16 }}>
        {shown.map((r, i) => {
          const v = visitInfo(back, r.d);
          return (
            <FadeIn key={r.key + monthName} style={{ gap: 10, paddingVertical: 14, paddingHorizontal: 4, borderBottomWidth: i < shown.length - 1 ? 1 : 0, borderBottomColor: c.line }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.base }}>{nameOfDay(r.d)}</Txt>
                {/* how this visit was checked in: with the phone, or with the biometric device */}
                <View accessible accessibilityLabel={v.tag === 'Location' ? 'Checked in with the phone' : 'Checked in with biometric'} style={{ width: 32, height: 32, borderRadius: radii.md, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                  {v.tag === 'Location' ? <Smartphone size={16} color={c.ink} /> : <FingerprintPattern size={16} color={c.ink} />}
                </View>
              </Row>
              <Row style={{ gap: 8 }}>
                <View accessible accessibilityLabel={`Checked in ${clock(v.inAt)}`} style={{ flex: 1, gap: 2, borderRadius: radii.md, backgroundColor: c.surface2, paddingVertical: 10, paddingHorizontal: 12 }}>
                  <Row style={{ gap: 6 }}><LogIn size={13} color={c.muted} /><Txt v="caption">Check in</Txt></Row>
                  <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, lineHeight: 24 }}>{clock(v.inAt)}</Txt>
                </View>
                <View accessible accessibilityLabel={v.auto ? `Auto checked out ${clock(v.outAt)}` : `Checked out ${clock(v.outAt)}`} style={{ flex: 1, gap: 2, borderRadius: radii.md, backgroundColor: v.auto ? c.accentSoft : c.surface2, paddingVertical: 10, paddingHorizontal: 12 }}>
                  <Row style={{ gap: 6 }}>{v.auto ? <Clock size={13} color={c.accentText} /> : <LogOut size={13} color={c.muted} />}<Txt v="caption" style={v.auto ? { color: c.accentText } : undefined}>{v.auto ? 'Auto check out' : 'Check out'}</Txt></Row>
                  <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, lineHeight: 24, color: v.auto ? c.accentText : c.ink }}>{clock(v.outAt)}</Txt>
                </View>
              </Row>
            </FadeIn>
          );
        })}
      </Card>
      )}
      <Hint style={{ fontSize: fontSizes.xs }}>Check in from the app when you are at the gym (within 20 m). The front desk can also mark a visit.</Hint>
    </SubPage>
  );
}
