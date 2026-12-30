// Planejamento alimentar: estrutura do plano, totais, distribuição de macronutrientes e adequação.

import type { Sex } from "./anthropometry";
import type { NutrientKey, Nutrients } from "./foods";

export interface PlanItem {
  id: string;
  foodKey: string;
  name: string;
  unit: "g" | "ml";
  measureName: string; // ex.: "colher de sopa", ou "g"
  measureGrams: number; // gramas (ou ml) de 1 unidade da medida
  quantity: number; // quantas medidas
  per100: Nutrients; // cópia dos nutrientes no momento da prescrição
  note?: string;
  substitutes?: Omit<PlanItem, "substitutes">[];
}

export interface Meal {
  id: string;
  name: string;
  time?: string;
  items: PlanItem[];
  text?: string; // método qualitativo
  note?: string;
}

export interface PlanTargets {
  kcal?: number;
  proteinPct?: number;
  carbPct?: number;
  fatPct?: number;
  proteinGPerKg?: number;
}

export const DEFAULT_MEALS: { name: string; time: string }[] = [
  { name: "Café da manhã", time: "07:00" },
  { name: "Lanche da manhã", time: "10:00" },
  { name: "Almoço", time: "12:30" },
  { name: "Lanche da tarde", time: "16:00" },
  { name: "Jantar", time: "19:30" },
  { name: "Ceia", time: "22:00" },
];

export const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2));

export function itemGrams(item: Pick<PlanItem, "measureGrams" | "quantity">): number {
  return item.measureGrams * item.quantity;
}

export function itemNutrients(item: Pick<PlanItem, "measureGrams" | "quantity" | "per100">): Nutrients {
  const g = itemGrams(item);
  const out: Nutrients = {};
  for (const [k, v] of Object.entries(item.per100)) {
    if (typeof v === "number") out[k as NutrientKey] = (v * g) / 100;
  }
  return out;
}

export function sumNutrients(list: Nutrients[]): Nutrients {
  const out: Nutrients = {};
  for (const n of list) {
    for (const [k, v] of Object.entries(n)) {
      if (typeof v === "number") out[k as NutrientKey] = (out[k as NutrientKey] ?? 0) + v;
    }
  }
  return out;
}

export const mealTotals = (meal: Meal) => sumNutrients(meal.items.map(itemNutrients));
export const dayTotals = (meals: Meal[]) => sumNutrients(meals.map(mealTotals));

/** Distribuição calórica: proteína e carboidrato 4 kcal/g, lipídio 9 kcal/g. */
export function macroDistribution(t: Nutrients) {
  const p = (t.ptn ?? 0) * 4, c = (t.cho ?? 0) * 4, f = (t.lip ?? 0) * 9;
  const total = p + c + f;
  const pct = (v: number) => (total > 0 ? Math.round((v / total) * 1000) / 10 : 0);
  return { proteinPct: pct(p), carbPct: pct(c), fatPct: pct(f), kcalFromMacros: total };
}

/** Gramas de macronutriente que a meta pede. */
export function targetGrams(t: PlanTargets, weightKg?: number) {
  if (!t.kcal) return null;
  const protein = t.proteinGPerKg && weightKg ? t.proteinGPerKg * weightKg : t.proteinPct ? (t.kcal * t.proteinPct) / 100 / 4 : undefined;
  return {
    protein,
    carb: t.carbPct ? (t.kcal * t.carbPct) / 100 / 4 : undefined,
    fat: t.fatPct ? (t.kcal * t.fatPct) / 100 / 9 : undefined,
  };
}

/** Adequação ao alvo: verde entre 95% e 105%, amarelo entre 90% e 110%, vermelho fora. */
export function adequacy(value: number, target: number): { percent: number; level: "ok" | "near" | "off" } {
  const percent = target > 0 ? Math.round((value / target) * 100) : 0;
  const level = percent >= 95 && percent <= 105 ? "ok" : percent >= 90 && percent <= 110 ? "near" : "off";
  return { percent, level };
}

// ---------- Referências de micronutrientes (DRI, adultos) ----------

export interface MicroReference { key: NutrientKey; value: number; kind: "RDA" | "AI" | "Limite" }

/**
 * DRIs do Institute of Medicine / NASEM para adultos (19 anos ou mais), não gestantes.
 * Sódio é o limite para redução de risco de doença crônica (CDRR, 2019); potássio é AI (2019).
 */
export function adultMicroReferences(sex: Sex, age: number): MicroReference[] | null {
  if (age < 19) return null;
  const m = sex === "masculino";
  const older = age >= 51;
  return [
    { key: "fib", value: m ? (older ? 30 : 38) : older ? 21 : 25, kind: "AI" },
    { key: "ca", value: m ? (age >= 71 ? 1200 : 1000) : older ? 1200 : 1000, kind: "RDA" },
    { key: "mg", value: m ? (age >= 31 ? 420 : 400) : age >= 31 ? 320 : 310, kind: "RDA" },
    { key: "p", value: 700, kind: "RDA" },
    { key: "fe", value: m ? 8 : older ? 8 : 18, kind: "RDA" },
    { key: "zn", value: m ? 11 : 8, kind: "RDA" },
    { key: "cu", value: 0.9, kind: "RDA" },
    { key: "mn", value: m ? 2.3 : 1.8, kind: "AI" },
    { key: "k", value: m ? 3400 : 2600, kind: "AI" },
    { key: "na", value: 2300, kind: "Limite" },
    { key: "rae", value: m ? 900 : 700, kind: "RDA" },
    { key: "b1", value: m ? 1.2 : 1.1, kind: "RDA" },
    { key: "b2", value: m ? 1.3 : 1.1, kind: "RDA" },
    { key: "b3", value: m ? 16 : 14, kind: "RDA" },
    { key: "b6", value: older ? (m ? 1.7 : 1.5) : 1.3, kind: "RDA" },
    { key: "vc", value: m ? 90 : 75, kind: "RDA" },
  ];
}

/** Lista de compras: soma as gramas de cada alimento no plano (refeições de 1 dia × dias). */
export function shoppingList(meals: Meal[], days = 7): { name: string; grams: number; unit: "g" | "ml" }[] {
  const map = new Map<string, { name: string; grams: number; unit: "g" | "ml" }>();
  for (const meal of meals) {
    for (const it of meal.items) {
      const cur = map.get(it.foodKey) ?? { name: it.name, grams: 0, unit: it.unit };
      cur.grams += itemGrams(it) * days;
      map.set(it.foodKey, cur);
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}
