import { CATALOG, CatalogItem, MealId } from '@/lib/data';

// What this member does at each kind of meal: what they ate the last time, what they eat most often, and what would suit the meal. Used by the food library and by the quick-add row on a meal card.
// Sample behaviour until the real log is connected: the foods are real catalogue foods, the days and counts are made up.

export type Habit = { food: CatalogItem; /** The line under the name: when it was last eaten, how often, or why it is suggested. */ note: string };

const LAST: Record<MealId, [string, string][]> = {
  bf: [['Poha, 1 plate', 'Yesterday'], ['Masala chai, 1 cup', 'Yesterday'], ['Banana, 1', 'Mon']],
  lu: [['Dal tadka, 1 katori', 'Yesterday'], ['Roti, 1', 'Yesterday'], ['Rice, 1 katori', 'Yesterday'], ['Curd, 1 katori', 'Mon']],
  sn: [['Banana, 1', 'Yesterday'], ['Masala chai, 1 cup', 'Yesterday'], ['Milk, 1 cup', 'Mon']],
  dn: [['Roti, 1', 'Yesterday'], ['Mixed veg sabzi, 1 katori', 'Yesterday'], ['Dal tadka, 1 katori', 'Mon']],
};
const OFTEN: Record<MealId, [string, number][]> = {
  bf: [['Masala chai, 1 cup', 18], ['Poha, 1 plate', 12], ['Idli, 2 pieces', 8], ['Boiled eggs, 2', 6]],
  lu: [['Roti, 1', 20], ['Dal tadka, 1 katori', 16], ['Rice, 1 katori', 11], ['Curd, 1 katori', 9]],
  sn: [['Masala chai, 1 cup', 17], ['Banana, 1', 10], ['Milk, 1 cup', 7]],
  dn: [['Roti, 1', 19], ['Dal tadka, 1 katori', 13], ['Mixed veg sabzi, 1 katori', 12]],
};
const SUGGEST: Record<MealId, [string, string][]> = {
  bf: [['Besan chilla, 2', '10 g protein, fits your plan'], ['Oats, 1 bowl', 'Keeps you full till lunch'], ['Boiled eggs, 2', '12 g protein']],
  lu: [['Rajma chawal, 1 plate', '14 g protein'], ['Mixed veg sabzi, 1 katori', 'Adds vegetables'], ['Curd, 1 katori', '6 g protein']],
  sn: [['Curd, 1 katori', '6 g protein, light'], ['Boiled eggs, 2', '12 g protein'], ['Besan chilla, 2', '10 g protein']],
  dn: [['Mixed veg sabzi, 1 katori', 'Light for the evening'], ['Curd, 1 katori', '6 g protein'], ['Dal tadka, 1 katori', '9 g protein']],
};

const find = (name: string) => CATALOG.find((x) => x.n === name);
const build = <T extends string | number>(list: [string, T][], note: (v: T) => string): Habit[] =>
  list.flatMap(([n, v]) => { const food = find(n); return food ? [{ food, note: note(v) }] : []; });

export function habitsFor(mealId: MealId): { last: Habit[]; often: Habit[]; suggested: Habit[] } {
  return {
    last: build(LAST[mealId] ?? [], (v) => v),
    often: build(OFTEN[mealId] ?? [], (v) => `${v} times this month`),
    suggested: build(SUGGEST[mealId] ?? [], (v) => v),
  };
}
