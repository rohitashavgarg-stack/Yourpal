import { useSyncExternalStore } from 'react';
import { CatalogItem, FoodType, MEALS } from '@/lib/data';

// Foods the member makes on the Create food page. They join the food library (on every shelf search and on All foods) and come back picked.
export type DietKind = 'veg' | 'egg' | 'non' | 'vegan';
export type Micro = { id: string; name: string; amount: string; unit: string };
export type Ingredient = { id: string; name: string; qty: string; unit: string; kcal: number };
export type CustomFood = {
  id: string; name: string; qty: string; unit: string; diet: DietKind;
  kcal: number; protein: number; fat: number; carbs: number; fiber: number;
  micros: Micro[]; ingredients: Ingredient[]; photo?: string;
  /** The weight of one serving in grams. */
  netG?: number;
};

export const FOOD_UNITS = ['Pieces', 'Grams', 'Cups', 'Bowls', 'Teaspoons', 'Tablespoons', 'Millilitres'];
const SHORT: Record<string, string> = { Grams: 'g', Millilitres: 'ml', Pieces: '', Cups: 'cup', Bowls: 'bowl', Teaspoons: 'tsp', Tablespoons: 'tbsp' };

type S = { list: CustomFood[]; justCreated: string | null };
let state: S = { list: [], justCreated: null };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useCustomFoods = () => useSyncExternalStore(subscribe, () => state);

export function createFood(v: Omit<CustomFood, 'id'>): CustomFood {
  const f: CustomFood = { ...v, id: Math.random().toString(36).slice(2, 9) };
  const item = toCatalog(f);
  state = { list: [f, ...state.list], justCreated: item.n };
  emit();
  return f;
}
export const clearJustCreated = () => { if (state.justCreated) { state = { ...state, justCreated: null }; emit(); } };

const typeOf = (d: DietKind): FoodType => (d === 'non' ? 'nv' : d === 'egg' ? 'egg' : 'veg');
// "Poha, 1 plate": the library and the diet read a food as a name, a comma and the amount.
export function toCatalog(f: CustomFood): CatalogItem {
  const unit = SHORT[f.unit] ?? f.unit.toLowerCase();
  const amount = `${f.qty}${unit ? ` ${unit}` : ''}`;
  return { n: `${f.name}, ${amount}`, k: f.kcal, p: Math.round(f.protein), c: Math.round(f.carbs), f: Math.round(f.fat), type: typeOf(f.diet), cat: 'Meals', meals: MEALS.map((m) => m.id) };
}
