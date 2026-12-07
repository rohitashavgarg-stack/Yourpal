// Quantity helpers: "2", "1 katori", "100 g" -> a number and a unit, and back to friendly text.
export type Qty = { n: number; unit: string };

export function parseQty(q: string | undefined): Qty | null {
  if (!q) return null;
  const m = q.trim().match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  if (!m) return null;
  return { n: parseFloat(m[1]), unit: m[2].trim().toLowerCase() };
}

// 1.5 -> "1½", 0.5 -> "½", 2 -> "2"
export function fmtNum(n: number): string {
  const whole = Math.floor(n + 1e-6);
  const frac = n - whole;
  const half = Math.abs(frac - 0.5) < 0.01;
  if (half) return whole ? `${whole}½` : '½';
  return String(Math.round(n * 100) / 100);
}

export const unitLabel = (unit: string) => unit || 'pcs';
export const fmtQty = (n: number, unit: string) => `${fmtNum(n)} ${unitLabel(unit)}`;

// Sensible step per unit: grams and ml in 25s, katori/cup/bowl/plate in halves, pieces one at a time.
export function stepFor(unit: string): number {
  if (unit === 'g' || unit === 'ml') return 25;
  if (unit) return 0.5;
  return 1;
}
export const minFor = (unit: string) => stepFor(unit);

// Split a row into the food and how much of it. Swapped foods keep "Name, amount" in one string.
export function splitFood(it: { kind: string; swapped: boolean; n: string; baseN: string; q?: string }): { name: string; qty: Qty | null } {
  if (it.kind === 'plan' && !it.swapped) return { name: it.baseN, qty: parseQty(it.q) };
  const i = it.n.lastIndexOf(', ');
  if (i > 0) return { name: it.n.slice(0, i), qty: parseQty(it.n.slice(i + 2)) };
  return { name: it.n, qty: null };
}

// About how many grams one of a unit weighs, to show beside "1 bowl". An estimate: the real weight depends on the food.
const UNIT_G: Record<string, number> = { g: 1, ml: 1, katori: 150, bowl: 250, cup: 240, plate: 250, glass: 250, tbsp: 15, tsp: 5, roti: 40, slice: 30 };
// About how much one piece of a food weighs, for amounts counted in pieces ("5 pcs" of almonds).
const PIECE_G: [RegExp, number][] = [[/almond/i, 1.2], [/cashew/i, 1.5], [/walnut/i, 4], [/egg/i, 50], [/banana/i, 120], [/apple/i, 180], [/idli/i, 40], [/dosa/i, 80], [/roti|chapati|phulka/i, 40], [/paratha/i, 80], [/biscuit|cookie/i, 10], [/date/i, 8]];
export function gramsText(n: number, unit: string, food?: string): string {
  let per = UNIT_G[unit] ?? 0;
  if (!per && (unit === '' || unit === 'pcs' || unit === 'pc' || unit === 'piece') && food) per = PIECE_G.find(([re]) => re.test(food))?.[1] ?? 0;
  if (!per || unit === 'g' || unit === 'ml') return '';
  const g = n * per;
  return `≈ ${g < 20 ? Math.round(g) : Math.round(g / 5) * 5} g`;
}

// "Banana, 1" -> "1 banana"; "Masala chai, 1 cup" -> "1 cup masala chai": a food with how much of it
export function foodWithAmount(n: string): string {
  const i = n.lastIndexOf(', ');
  if (i < 0) return n.trim().toLowerCase();
  const q = parseQty(n.slice(i + 2));
  const name = n.slice(0, i).trim().toLowerCase();
  if (!q) return name;
  return `${fmtNum(q.n)} ${q.unit && q.unit !== 'pcs' ? q.unit + ' ' : ''}${name}`;
}
