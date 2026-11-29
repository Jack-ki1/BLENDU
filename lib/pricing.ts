import { CATALOG, Fruit, Machine, Program, BottleSize, Booster } from './catalog';

export interface QuoteRequest {
  fruits: string[];
  machine: string;
  colourway: string;
  program: string;
  size: string;
  boosters?: string[];
  qty?: number;
  name?: string;
}

export interface QuoteResponse {
  fruits: string[];
  fruitDetails: Fruit[];
  machine: string;
  colourway: string;
  program: string;
  size: string;
  ml: number;
  boosters: string[];
  qty: number;
  unit: number;
  sub: number;
  delivery: number;
  total: number;
  currency: string;
  totalKcal: number;
  nutrition: {
    sweetness: number;
    tartness: number;
    thickness: number;
    topVitamins: string[];
  };
}

const byId = <T extends { id: string }>(list: T[], id: string): T | undefined => list.find(x => x.id === id);

export function calculateQuote(d: Partial<QuoteRequest> = {}): QuoteResponse | null {
  const fruitIds = [...new Set(Array.isArray(d.fruits) ? d.fruits : [])];
  const fruits = fruitIds.map(id => byId(CATALOG.fruits, id)).filter(Boolean) as Fruit[];
  const program = byId(CATALOG.programs, d.program || 'smooth') as Program;
  const size = byId(CATALOG.sizes, d.size || '500') as BottleSize;
  const machine = byId(CATALOG.machines, d.machine || 'vortex') as Machine;
  const colourway = byId(CATALOG.colourways, d.colourway || 'steel');
  const boosterIds = Array.isArray(d.boosters) ? d.boosters : [];
  const boosters = boosterIds.map(id => byId(CATALOG.boosters, id)).filter(Boolean) as Booster[];
  const qty = Math.min(CATALOG.maxQty, Math.max(1, Math.round(Number(d.qty) || 1)));

  if (fruits.length < 2 || fruits.length > 5 || !program || !size || !machine || !colourway) {
    return null;
  }

  const fruitsBasePrice = fruits.reduce((sum, f) => sum + f.price, 0);
  const boostersPrice = boosters.reduce((sum, b) => sum + b.price, 0);
  const basePreScale = fruitsBasePrice + CATALOG.baseFee + program.price + machine.price;
  const unit = Math.round(((basePreScale * size.mult) + boostersPrice) / 10) * 10;
  const sub = unit * qty;
  const delivery = sub >= CATALOG.freeOver ? 0 : CATALOG.deliveryFee;
  const total = sub + delivery;

  // Nutritional synthesis
  const avgKcalPer100ml = fruits.reduce((sum, f) => sum + f.kcal, 0) / fruits.length;
  const totalKcal = Math.round((avgKcalPer100ml * size.ml) / 100);
  const sweetness = Math.round((fruits.reduce((sum, f) => sum + f.sweetness, 0) / fruits.length) * 10) / 10;
  const tartness = Math.round((fruits.reduce((sum, f) => sum + f.tartness, 0) / fruits.length) * 10) / 10;
  const thickness = Math.round((fruits.reduce((sum, f) => sum + f.thickness, 0) / fruits.length) * 10) / 10;
  const allVitamins = [...new Set(fruits.flatMap(f => f.vitamins))].slice(0, 4);

  return {
    fruits: fruitIds,
    fruitDetails: fruits,
    machine: machine.id,
    colourway: colourway.id,
    program: program.id,
    size: size.id,
    ml: size.ml,
    boosters: boosterIds,
    qty,
    unit,
    sub,
    delivery,
    total,
    currency: CATALOG.currency,
    totalKcal,
    nutrition: {
      sweetness,
      tartness,
      thickness,
      topVitamins: allVitamins
    }
  };
}
