import React from 'react';
import { View } from 'react-native';
import { Card, Row, Txt } from '@/components/ui';
import { MACRO_TARGET, MEALS } from '@/lib/data';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';
import { fontSizes, radii } from '@/design-system/tokens';
import { FadeIn } from '@/design-system/primitives/FadeIn';
import { FoodCard } from '@/design-system/patterns/FoodCard';
import { DAYL, dateOf, monthOf } from './store';
import { fmtClock } from './TimeSheet';
import { KcalRing, MacroBar } from './DietPlan';

// A day that has gone by, as it was logged: the totals, then each meal with what was eaten and when. Nothing here can be changed.
// The log of earlier days comes from the phone's history; until that is connected these are sample days made from the day, so every past day on the strip has something to read.

type PastItem = { n: string; q: string; k: number; p: number; c: number; f: number; type?: 'veg' | 'egg' | 'nv'; eaten: boolean; yours?: boolean };
type PastMeal = { id: string; name: string; status: 'eaten' | 'partly' | 'skipped' | 'none'; at: number | null; items: PastItem[] };

export function dietDay(week: number, day: number): PastMeal[] {
  const s = week * 7 + day + 30; // days from a fixed start, kept positive
  return MEALS.map((m, mi) => {
    const r = (s * 3 + mi * 5) % 9;
    const status: PastMeal['status'] = r === 0 ? 'skipped' : r === 1 ? 'none' : r === 2 ? 'partly' : 'eaten';
    const at = status === 'skipped' || status === 'none' ? null : m.t + ((s * 11 + mi * 7) % 40) - 10;
    const planned: PastItem[] = m.items.map((it, k) => ({ ...it, eaten: status === 'eaten' || (status === 'partly' && k === 0) }));
    // some days an extra food was added on top
    const extra: PastItem[] = status !== 'skipped' && status !== 'none' && (s + mi) % 5 === 0 ? [{ n: 'Banana', q: '1', k: 105, p: 1, c: 27, f: 0, type: 'veg', eaten: true, yours: true }] : [];
    return { id: m.id, name: m.n, status, at, items: [...planned, ...extra] };
  });
}

export function PastDiet({ week, day }: { week: number; day: number }) {
  const { c } = useTheme();
  const meals = dietDay(week, day);
  const t = { k: 0, p: 0, c: 0, f: 0 };
  meals.forEach((m) => m.items.forEach((i) => { if (i.eaten) { t.k += i.k; t.p += i.p; t.c += i.c; t.f += i.f; } }));
  const name = `${DAYL[day]} ${dateOf(day, week)} ${monthOf(day, week)}`;
  return (
    <>
      <FadeIn i={0}>
        <Card style={{ paddingVertical: 16, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <KcalRing k={t.k} />
          <View style={{ flex: 1, gap: 10, minWidth: 0 }}>
            <MacroBar l="Protein" v={t.p} target={MACRO_TARGET.p} col={c.accent} />
            <MacroBar l="Carbs" v={t.c} target={MACRO_TARGET.c} col={c.cNutri} />
            <MacroBar l="Fat" v={t.f} target={MACRO_TARGET.f} col={c.cFat} />
          </View>
        </Card>
      </FadeIn>
      <Txt v="label" accessibilityRole="header" style={{ paddingHorizontal: 6 }}>{`${name}, WHAT YOU LOGGED`.toUpperCase()}</Txt>
      {meals.map((m, i) => {
        const eatenN = m.items.filter((x) => x.eaten).length;
        const kcal = m.items.reduce((a, x) => a + (x.eaten ? x.k : 0), 0);
        const sub = m.status === 'skipped' ? 'Skipped' : m.status === 'none' ? 'Not logged' : `${eatenN} of ${m.items.length} eaten, ${kcal} kcal`;
        return (
          <FadeIn key={m.id} i={1 + i}>
            <Card style={{ padding: 6, borderRadius: radii.card }}>
              <Row style={{ gap: 6, minHeight: 56, paddingHorizontal: 10 }}>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontFamily: font.semibold, fontSize: fontSizes.lg }}>{m.name}</Txt>
                  <Txt muted style={{ fontSize: fontSizes.sm }}>{sub}</Txt>
                </View>
                {m.at != null ? <Txt muted style={{ fontFamily: font.medium, fontSize: fontSizes.sm }}>{fmtClock(m.at)}</Txt> : null}
              </Row>
              {m.status !== 'skipped' ? (
                <View style={{ gap: 6, paddingHorizontal: 4, paddingTop: 4, paddingBottom: 6 }}>
                  {m.items.map((it) => (
                    <FoodCard key={it.n} state={it.eaten ? 'eaten' : 'skipped'} name={it.n} type={it.type} amountText={it.q} kcal={`${it.k} kcal`} macros={it.eaten ? `P ${it.p} · C ${it.c} · F ${it.f} g` : undefined}
                      tag={it.yours ? 'Yours' : undefined} note={it.eaten ? undefined : m.status === 'none' ? 'Not logged' : 'Not eaten'} label={`${it.n}, ${it.q}, ${it.eaten ? `eaten, ${it.k} kcal` : 'not eaten'}`} />
                  ))}
                </View>
              ) : null}
            </Card>
          </FadeIn>
        );
      })}
    </>
  );
}
