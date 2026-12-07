/* eslint-disable react-hooks/refs -- the cards read a ref only when they are tapped (to remember where they are for the grow animation) */
import React from 'react';
import { useGrowOpen } from '@/lib/cardGrow';
import Svg, { Line } from 'react-native-svg';
import { CardEdge } from '@/design-system/primitives/CardEdge';
import { Image, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, ClipboardCheck, CreditCard, Dumbbell, MessageCircle } from '@/lib/icons';
import { fadeOut } from '@/theme/motion';
import { TabScreen } from '@/components/TabScreen';
import { BookingBar } from '@/features/today/CheckInBar';
import { GymHeader } from '@/components/GymHeader';
import { PersonAvatar } from '@/components/Brand';
import { Button, Pressy, Row, Txt } from '@/components/ui';
import { useDomain } from '@/lib/domain';
import { useStore } from '@/lib/store';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { CardTitle, cardShadow, GrowBar, PCard } from '@/features/progress/parts';
import { PT_TOTAL, VISITS } from '@/features/gym/data';
import { ptKind, useClubMemberships, useMemberships, usePtPackages } from '@/features/gym/memberships';
import { FACILITIES, accessFor, type Facility } from '@/features/facilities/data';
import { clock, slotsFor } from '@/features/facilities/slots';
import { FacilityTile } from '@/features/facilities/FacilityTile';
import { illustrationFor } from '@/features/facilities/photos';
import { DeclinePtSheet, PtInviteFacts, useAcceptPtInvite } from '@/features/gym/PtInviteSheet';
import { useOverlay } from '@/components/Overlay';
import { PT_INVITE } from '@/features/gym/ptInvite';
import { NumKey, compare, fmtAt, useAssessments } from '@/features/gym/assessmentData';
import { TimeBar } from '@/app/gym/membership';
import { dateLabel, gymStore, useGymScenarios } from '@/features/gym/state';
import { radii, fontSizes, fixed, onDark } from '@/design-system/tokens';
import { FadeIn } from '@/design-system/primitives/FadeIn';
import { IconBadge } from '@/design-system/primitives/IconBadge';
import { Chip } from '@/design-system/primitives/Chip';
import { StatusDot } from '@/design-system/primitives/StatusDot';

// One card for all memberships. The header has a sub line (when the next one ends) and chips (how many are active, ending soon, paused).
// Under it each active membership is a small card: its name, the time left in big numbers and a thin bar. It opens the Memberships page.
function GymMembership() {
  const { c } = useTheme();
  const { d } = useDomain();
  const ms = useMemberships();
  const active = ms.filter((m) => m.status === 'Active').sort((x, y) => y.pct - x.pct); // the one ending first on top
  const soon = active.some((m) => m.warn);
  const upcoming = ms.find((m) => m.status === 'Upcoming');
  const paused = ms.find((m) => m.status === 'Paused');
  const shown = active.slice(0, 2);
  const more = active.length - shown.length;
  // One line under the title says it all: how many are active and what needs a look. It turns amber when something does.
  const attention = d.onBreak || soon || active.length === 0;
  const line = d.onBreak ? 'Paused for now' : active.length === 0 ? 'Nothing active right now' : soon ? `${active.length} active, one ends soon` : paused?.paused ? `${active.length} active, 1 paused until ${paused.paused.until}` : upcoming ? `${active.length} active, next plan starts ${upcoming.start}` : `${active.length} active, next ends on ${active[0].end}`;
  const grow = useGrowOpen();
  return (
    <View ref={grow.ref} collapsable={false}>
    <Pressy accessibilityRole="button" accessibilityLabel={`Memberships. ${active.length} active${soon ? ', one ending soon' : ''}. See all`} onPressIn={grow.prime} onPress={() => router.push('/gym/membership')} scaleTo={0.985}
      style={{ borderRadius: radii.lg, backgroundColor: c.cardLift, padding: 16, gap: 14 }}>
<CardEdge radius={radii.lg} />
      <CardEdge radius={radii.lg} />
      <Row style={{ gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: radii.md, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}><CreditCard size={22} color={c.accentText} /></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, lineHeight: 24 }}>Memberships</Txt>
          <Txt style={{ fontSize: fontSizes.sm, lineHeight: 19, color: attention ? c.warn : c.muted }}>{line}</Txt>
        </View>
        <ChevronRight size={18} color={c.muted} />
      </Row>
      {shown.length > 0 ? (
        <Row style={{ gap: 10, alignItems: 'stretch' }}>
          {shown.map((m) => (
            <View key={m.id} style={{ flex: 1, borderRadius: radii.md, backgroundColor: c.surface2, padding: 12, gap: 8 }}>
              {/* a green dot before the name: this membership is active */}
              <Row style={{ gap: 8 }}>
                <StatusDot size={8} color={c.good} />
                <Txt style={{ fontFamily: font.medium, flexShrink: 1 }} numberOfLines={1}>{m.name}</Txt>
              </Row>
              <Row style={{ alignItems: 'baseline', gap: 5 }}>
                <Txt style={{ fontFamily: font.display, fontSize: fontSizes.xl3, lineHeight: 33, letterSpacing: -0.6, color: m.warn ? c.warn : c.ink }}>{m.left.n}</Txt>
                <Txt muted style={{ fontSize: fontSizes.sm }}>{m.left.unit}</Txt>
              </Row>
              <TimeBar pct={m.pct} warn={m.warn} />
            </View>
          ))}
          {more > 0 && (
            <View style={{ width: 56, borderRadius: radii.md, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
              <Txt style={{ fontFamily: font.semibold }}>{`+${more}`}</Txt>
            </View>
          )}
        </Row>
      ) : (
        <Txt muted style={{ fontSize: fontSizes.md }}>No active membership. Renew at the front desk to log again.</Txt>
      )}
    </Pressy>
    </View>
  );
}

function BreakCard() {
  const { c, isDark } = useTheme();
  const g = gymStore.use();
  return (
    <FadeIn exiting={fadeOut()}
      style={[{ backgroundColor: c.surface, borderRadius: radii.xl, paddingVertical: 16, paddingHorizontal: 18, gap: 2, borderWidth: 1.5, borderColor: c.accent }, cardShadow(isDark)]}>
      <Txt style={{ fontFamily: font.semibold }}>Membership paused until {dateLabel(g.breakUntil)}</Txt>
      <Txt v="caption" style={{ fontSize: fontSizes.sm }}>Set by the front desk · streak paused · reminders paused</Txt>
    </FadeIn>
  );
}

function AttendanceCard() {
  const { c } = useTheme();
  const cells = Array.from({ length: 30 }, (_, j) => VISITS[j + 1]);
  return (
    <PCard onPress={() => router.push('/gym/attendance')} label="Attendance, 18 visits this month" style={{ gap: 12 }}>
      <CardTitle title="Attendance" />
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <Row style={{ alignItems: 'baseline', gap: 8 }}>
          <Txt style={{ fontFamily: font.display, fontSize: 37, lineHeight: 44 }}>18</Txt>
          <Txt v="caption" style={{ fontSize: fontSizes.sm }}>visits this month</Txt>
        </Row>
        <View importantForAccessibility="no-hide-descendants" style={{ width: 10 * 8 + 9 * 3, flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>
          {cells.map((v, i) => <StatusDot key={i} size={8} color={v && v !== 'x' ? c.accent : c.surface2} />)}
        </View>
      </Row>
      <Txt v="caption" style={{ fontSize: fontSizes.sm }}>Last visit Wed 24, 6:42 pm</Txt>
    </PCard>
  );
}

// The Assessments card, in three levels of weight. First and biggest: how many assessments are completed, with a numbered circle for each.
// Then, quieter: the last assessment and its date. Quietest: the next assessment and its date. The trainer does the assessments at the gym, so there is nothing to start.
function AssessCard() {
  const { c } = useTheme();
  const { entries, nextAt, daysLeft } = useAssessments();
  const total = entries.length;
  const last = entries[0];
  const shown = Math.min(total, 4); // the trail shows the latest four, then the next one
  const rows = compare(last, entries[1]);
  const stats = (['weight', 'waist', 'pulse', 'bench', 'sleep'] as NumKey[]).map((k) => rows.find((r) => r.k === k)).filter((r) => !!r).slice(0, 3) as ReturnType<typeof compare>;
  return (
    <PCard onPress={() => router.push('/gym/assessments')} label={`Assessments. ${total} completed. Last: Assessment ${total}, ${fmtAt(last.at)}`} style={{ gap: 14 }}>
      <CardTitle title="Assessments" right={<Txt style={{ fontSize: fontSizes.sm, fontFamily: font.semibold, color: c.accentText }}>View ›</Txt>} />
      <Row style={{ alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
        <View>
          <Txt style={{ fontFamily: font.displayBold, fontSize: 56, lineHeight: 62, letterSpacing: -1.5 }}>{String(total)}</Txt>
          <Txt style={{ fontFamily: font.medium, fontSize: fontSizes.md }}>completed</Txt>
        </View>
        {/* the trail: each completed assessment is a filled circle, and the next one is a dashed circle at the end of the line */}
        <View importantForAccessibility="no-hide-descendants" style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' }}>
          {Array.from({ length: shown + 1 }, (_, i) => {
            const n = total - shown + i + 1;
            const next = i === shown;
            const latest = n === total; // the latest completed one is solid, the earlier ones soft
            return (
              <React.Fragment key={n}>
                {i > 0 && <View style={{ width: 10, height: 2, backgroundColor: next ? c.accent + '55' : c.accent }} />}
                <View style={{ width: 36, height: 36, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: next ? 'transparent' : latest ? c.accent : c.accentSoft, borderWidth: next ? 2 : 0, borderColor: c.accent + '80', borderStyle: 'dashed' }}>
                  <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.md, color: next || !latest ? c.accentText : c.accentInk }}>{String(n)}</Txt>
                </View>
              </React.Fragment>
            );
          })}
        </View>
      </Row>
      {/* the last assessment as a small card of its own: its name and date, and a few of its numbers with the change since the one before */}
      <View style={{ gap: 12, padding: 12, borderRadius: radii.lg, backgroundColor: c.surface2 }}>
        <Row style={{ gap: 12 }}>
          <IconBadge size={40} radius={radii.md} bg={c.tNutri}><ClipboardCheck size={20} strokeWidth={1.9} color={c.cNutri} /></IconBadge>
          <View style={{ flex: 1, gap: 1 }}>
            <Txt v="caption" style={{ fontSize: fontSizes.sm }}>Last assessment</Txt>
            <Txt style={{ fontFamily: font.semibold }}>{`Assessment ${total}`}</Txt>
          </View>
          <Chip label={fmtAt(last.at)} />
        </Row>
        {stats.length > 0 && (
          <Row style={{ gap: 8 }}>
            {stats.map((r) => (
              <View key={r.k} style={{ flex: 1, borderRadius: radii.md, backgroundColor: c.surface, paddingVertical: 8, paddingHorizontal: 10, gap: 1 }}>
                <Txt v="caption" style={{ fontSize: fontSizes.sm }}>{r.n.label}</Txt>
                <Txt style={{ fontFamily: font.semibold }}>{`${r.now} ${r.n.unit}`}</Txt>
                {r.prev != null && <Txt style={{ fontSize: fontSizes.sm, color: r.good ? c.good : c.muted }}>{r.diff === 0 ? 'Same' : `${r.diff > 0 ? '+' : '−'}${Math.abs(r.diff)}`}</Txt>}
              </View>
            ))}
          </Row>
        )}
      </View>
      <Svg width="100%" height={2} style={{ marginTop: 10 }}><Line x1="0" y1="1" x2="100%" y2="1" stroke={c.muted} strokeOpacity={0.4} strokeWidth={1} strokeDasharray="3 3" /></Svg>
      {/* the upcoming assessment, plain (no container): its name on the left, its date and how soon on the right */}
      <Row style={{ gap: 12, alignItems: 'center', paddingTop: 6, paddingBottom: 8 }}>
        <View style={{ flex: 1, gap: 1 }}>
          <Txt v="caption" style={{ fontSize: fontSizes.sm }}>Upcoming assessment</Txt>
          <Txt style={{ fontFamily: font.semibold }}>{`Assessment ${total + 1}`}</Txt>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 1 }}>
          <Txt style={{ fontFamily: font.semibold }}>{`${new Date(nextAt).getDate()} ${new Date(nextAt).toLocaleString('en-US', { month: 'short' })}`}</Txt>
          <Txt v="caption" style={{ fontSize: fontSizes.sm }}>{daysLeft <= 0 ? 'Today' : daysLeft === 1 ? 'Tomorrow' : `In ${daysLeft} days`}</Txt>
        </View>
      </Row>
    </PCard>
  );
}

// Chat with the coach is the main thing in the Gym tab: it is the first card, dark like the main cards on Today, with one clear button. The photo and name open the coach's profile; the button opens the chat.
function ChatCard() {
  const { d } = useDomain();
  const last = [...d.chat].reverse().find((m) => !m.me);
  return (
    <View style={{ backgroundColor: onDark.card, borderRadius: radii.xl, padding: 18, gap: 14 }}>
      <CardEdge radius={radii.xl} />
      <Row style={{ gap: 14 }}>
        {/* Photo and name open the coach's profile. */}
        <Pressy accessibilityRole="button" accessibilityLabel="Coach Vikram. View profile" onPress={() => router.push('/coach')} scaleTo={0.97} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <PersonAvatar who="coach" size={60} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.xl, lineHeight: 26, letterSpacing: -0.4, color: onDark.text }}>Coach Vikram</Txt>
            <Txt v="caption" color={onDark.muted}>Your trainer</Txt>
          </View>
        </Pressy>
      </Row>
      {/* The last message sits in a soft container on the dark card, with its time under it. */}
      {d.chat.length && last ? (
        <View accessible accessibilityLabel={`Last message: ${last.t}. ${last.meta}`} style={{ gap: 6, padding: 14, borderRadius: radii.lg, backgroundColor: 'rgba(255,255,255,0.08)' }}>
          <Txt numberOfLines={3} color={onDark.text}>{last.t}</Txt>
          <Txt v="caption" color={onDark.muted}>{last.meta}</Txt>
        </View>
      ) : (
        <Txt color={onDark.soft}>{d.chat.length ? 'You sent a message. Coach Vikram replies here.' : 'Send your first message. Coach Vikram replies here.'}</Txt>
      )}
      <Button kind="white" label="Message Coach Vikram" icon={<MessageCircle size={18} color={fixed.dark} />} onPress={() => router.push('/gym/chat')} />
    </View>
  );
}

// Personal training: one bold dark card, like the coach chat card above it, for PT members and regular members.
// Little text: an icon, a title, one short line, and one button. The detail lives on the Personal training page.
function PTCard({ isPT }: { isPT: boolean }) {
  const { c } = useTheme();
  const { d } = useDomain();
  const every = usePtPackages();
  const packs = every.filter((x) => ptKind(x) === 'active');
  const invited = every.some((x) => ptKind(x) === 'invited'); // the trainer invited the member to another package
  const { openSheet } = useOverlay();
  const acceptInvite = useAcceptPtInvite();
  const grow = useGrowOpen();
  const head = (title: string, sub: string, right?: React.ReactNode) => (
    <Row style={{ gap: 14 }}>
      <IconBadge size={48} radius={radii.md} bg={c.accentSoft}><Dumbbell size={24} strokeWidth={1.9} color={c.accentText} /></IconBadge>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, lineHeight: 24, color: onDark.text }}>{title}</Txt>
        <Txt v="caption" color={onDark.muted}>{sub}</Txt>
      </View>
      {right}
    </Row>
  );
  if (!isPT) {
    return (
      <View ref={grow.ref} collapsable={false} onTouchStart={grow.prime} onPointerDown={grow.prime} style={{ backgroundColor: onDark.card, borderRadius: radii.xl, padding: 18, gap: 16 }}>
      <CardEdge radius={radii.xl} />
        {head('Personal training', 'Workout and diet from a coach')}
        <Button kind="white" label="See how it works" onPress={() => router.push('/gym/pt')} />
      </View>
    );
  }
  // An invitation and nothing active: the card is the invitation, with its details and Reject and Accept (no View packages).
  if (invited && packs.length === 0) {
    return (
      <View ref={grow.ref} collapsable={false} onTouchStart={grow.prime} onPointerDown={grow.prime} style={{ backgroundColor: onDark.card, borderRadius: radii.xl, padding: 18, gap: 16 }}>
        <CardEdge radius={radii.xl} />
        {head('PT package invitation', `Invited by ${PT_INVITE.trainer}`)}
        <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, lineHeight: 24, color: onDark.text }}>{PT_INVITE.name}</Txt>
        <PtInviteFacts onDark />
        <Row style={{ gap: 10 }}>
          <View style={{ flex: 1 }}><Button kind="glassClear" label="Reject" onPress={() => openSheet(<DeclinePtSheet />, { label: 'Decline invitation' })} /></View>
          <View style={{ flex: 1 }}><Button kind="white" label="Accept" onPress={acceptInvite} /></View>
        </Row>
      </View>
    );
  }
  // Several packs: the sessions left across every active pack, with one progress bar.
  if (packs.length > 1) {
    const left = packs.reduce((n, x) => n + x.left, 0);
    const total = packs.reduce((n, x) => n + x.total, 0);
    return (
      <View ref={grow.ref} collapsable={false} onTouchStart={grow.prime} onPointerDown={grow.prime} style={{ backgroundColor: onDark.card, borderRadius: radii.xl, padding: 18, gap: 16 }}>
        <CardEdge radius={radii.xl} />
        {head('PT sessions', `${packs.length} active PT packages`)}
        <View style={{ gap: 10 }}>
          <Txt accessibilityLabel={`${left} of ${total} sessions left`} style={{ fontFamily: font.display, fontSize: fontSizes.xl4, lineHeight: 39, color: onDark.text }}>{left}<Txt style={{ fontFamily: font.display, fontSize: fontSizes.lg, color: onDark.muted }}> of {total} sessions left</Txt></Txt>
          <GrowBar pct={Math.round((left / total) * 100)} color={c.accent} track="rgba(255,255,255,0.14)" />
        </View>
        <Button kind="white" label="View packages" onPress={() => router.push('/gym/pt-packs')} />
      </View>
    );
  }
  return (
    <View ref={grow.ref} collapsable={false} onTouchStart={grow.prime} onPointerDown={grow.prime} style={{ backgroundColor: onDark.card, borderRadius: radii.xl, padding: 18, gap: 16 }}>
      <CardEdge radius={radii.xl} />
      {head('Your PT package', 'With Coach Vikram', <Chip label="Renews 30 Oct" onDark />)}
      <View style={{ gap: 10 }}>
        <Txt accessibilityLabel={`${d.ptLeft} of ${PT_TOTAL} sessions left`} style={{ fontFamily: font.display, fontSize: fontSizes.xl4, lineHeight: 39, color: onDark.text }}>{d.ptLeft}<Txt style={{ fontFamily: font.display, fontSize: fontSizes.lg, color: onDark.muted }}> of {PT_TOTAL} sessions left</Txt></Txt>
        <GrowBar pct={Math.round((d.ptLeft / PT_TOTAL) * 100)} color={c.accent} track="rgba(255,255,255,0.14)" />
      </View>
      {invited ? (
        <Pressy accessibilityRole="button" accessibilityLabel={`You are invited to ${PT_INVITE.name}, ${PT_INVITE.sessions} sessions. See it`} onPress={() => router.push('/gym/pt-packs')} scaleTo={0.98}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: radii.lg, padding: 14 }}>
          <PersonAvatar who="coach" size={36} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.md, lineHeight: 20, color: onDark.text }}>{`You are invited to ${PT_INVITE.name}`}</Txt>
            <Txt v="caption" color={onDark.muted}>{`${PT_INVITE.sessions} sessions from ${PT_INVITE.trainer}`}</Txt>
          </View>
        </Pressy>
      ) : null}
      <Button kind="white" label="View packages" onPress={() => router.push('/gym/pt-packs')} />
    </View>
  );
}

// Facilities the Club plan includes, as a quiet list: the photo, the name, what it is and how many slots are open today, and the next free time as a button that goes
// straight to that slot. The next booking is not repeated here: it floats above the tab bar on this page. One accent colour; no chevrons, no second "Book" button.
// The rows are not inside one big button: the row opens the facility, the time opens the slot, and a button cannot hold a button.
const SHOWN = 2; // the rest sit behind the card header, which opens the full list
function FacilitiesCard() {
  const { c } = useTheme();
  const plans = useClubMemberships();
  const rows = FACILITIES.filter((f) => accessFor(f.id, plans).included);
  if (rows.length === 0) return null;
  const shown = rows.slice(0, SHOWN);
  const info = (f: Facility) => {
    const caps = accessFor(f.id, plans).caps;
    const all = caps ? slotsFor(f, caps, 0) : [];
    const open = all.filter((x) => x.left > 0);
    return { caps, count: open.length, total: all.length, first: open[0] };
  };
  const openToday = rows.reduce((n, f) => n + info(f).count, 0);
  return (
    <View style={{ borderRadius: radii.lg, backgroundColor: c.cardLift, padding: 14, gap: 12 }}>
      <CardEdge radius={radii.lg} />
      <Pressy accessibilityRole="button" accessibilityLabel={`Facilities. ${rows.length} in your Club plan. See all`} onPress={() => router.push('/gym/facilities')} scaleTo={0.985} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: radii.md, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Dumbbell size={22} color={c.accentText} /></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt accessibilityRole="header" style={{ fontFamily: font.semibold, fontSize: fontSizes.lg, lineHeight: 24 }}>Facilities</Txt>
          <Txt style={{ fontSize: fontSizes.sm, lineHeight: 19, color: c.muted }}>{`${rows.length} in your plan, ${openToday} slots open today`}</Txt>
        </View>
        <ChevronRight size={18} color={c.muted} />
      </Pressy>
      <Row style={{ gap: 10, alignItems: 'stretch' }}>
        {shown.map((f) => {
          const { caps, count, total, first } = info(f);
          return (
            <Pressy key={f.id} accessibilityRole="button" accessibilityLabel={`${f.name}, ${count === 0 ? 'full today' : `${count} of ${total} slots open today`}. Details`} onPress={() => router.push({ pathname: '/gym/facility', params: { id: f.id } })} scaleTo={0.97}
              style={{ flex: 1, minWidth: 0, borderRadius: radii.md, backgroundColor: c.surface2, overflow: 'hidden' }}>
              <View style={{ height: 62, alignItems: 'center', justifyContent: 'flex-end', paddingTop: 6 }}>
                {illustrationFor(f.id)
                  ? <Image source={illustrationFor(f.id)} accessibilityIgnoresInvertColors resizeMode="contain" style={{ width: '100%', height: 56 }} />
                  : <FacilityTile f={f} unit={1} size={40} />}
              </View>
              <View style={{ paddingHorizontal: 12, paddingTop: 6, paddingBottom: 10, gap: 4 }}>
              <Txt numberOfLines={1} style={{ fontFamily: font.medium, fontSize: fontSizes.sm }}>{f.name}</Txt>
              <Row style={{ alignItems: 'baseline', gap: 5 }}>
                <Txt style={{ fontFamily: font.display, fontSize: fontSizes.xl2, lineHeight: 28, letterSpacing: -0.6, color: count === 0 ? c.muted : c.ink }}>{count}</Txt>
                <Txt muted style={{ fontSize: fontSizes.sm }}>open</Txt>
              </Row>
              <TimeBar pct={total > 0 ? Math.round((count / total) * 100) : 0} warn={false} />
              <Txt v="caption" muted numberOfLines={1}>{first ? `Next ${clock(first.start)}` : caps ? 'Full today' : 'Not in plan'}</Txt>
              </View>
            </Pressy>
          );
        })}
      </Row>
    </View>
  );
}

export default function Gym() {
  const { d } = useDomain();
  const { state } = useStore();
  const isPT = state.sc.member === 'PT member';
  useGymScenarios('Gym');
  return (
    <View style={{ flex: 1 }}>
    <TabScreen title="Gym" header={<GymHeader />} compactTitle={false}>
      <FadeIn i={0}><ChatCard /></FadeIn>
      <FadeIn i={1}><PTCard isPT={isPT} /></FadeIn>
      <FadeIn i={2}><GymMembership /></FadeIn>
      <FadeIn i={2}><FacilitiesCard /></FadeIn>
      {d.onBreak && <BreakCard />}
      <FadeIn i={3}><AttendanceCard /></FadeIn>
      <FadeIn i={4}><AssessCard /></FadeIn>
    </TabScreen>
    {!d.loading && <BookingBar />}
    </View>
  );
}
