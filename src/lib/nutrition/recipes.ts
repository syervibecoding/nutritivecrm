import type { Food, Nutrients } from "./foods";
import { itemGrams, itemNutrients, sumNutrients, type PlanItem } from "./mealPlan";
import { escapeHtml } from "@/lib/documents/sanitize";

export type Ingredient = Omit<PlanItem, "substitutes" | "note">;
export interface Measure { name: string; grams: number }

export interface RecipeLike {
  id: string;
  name: string;
  kind: "calculada" | "comum";
  unit: "g" | "ml";
  servings: number;
  final_weight: number | null;
  ingredients: Ingredient[];
  measures: Measure[];
}

/** Soma dos ingredientes: peso cru e nutrientes da receita inteira. */
export function recipeTotals(ingredients: Ingredient[]) {
  return {
    rawWeight: Math.round(ingredients.reduce((s, i) => s + itemGrams(i), 0) * 10) / 10,
    nutrients: sumNutrients(ingredients.map(itemNutrients)),
  };
}

const scale = (n: Nutrients, factor: number): Nutrients =>
  Object.fromEntries(Object.entries(n).map(([k, v]) => [k, typeof v === "number" ? Math.round(v * factor * 100) / 100 : v])) as Nutrients;

/**
 * Nutrientes por 100 g da receita pronta. O peso final pode ser diferente da soma crua
 * (perda de água no forno, absorção no cozimento): se informado, ele manda.
 */
export function recipePer100(r: Pick<RecipeLike, "ingredients" | "final_weight">): Nutrients {
  const { rawWeight, nutrients } = recipeTotals(r.ingredients);
  const weight = r.final_weight || rawWeight;
  return weight > 0 ? scale(nutrients, 100 / weight) : {};
}

export function recipePerServing(r: Pick<RecipeLike, "ingredients" | "servings">): Nutrients {
  const { nutrients } = recipeTotals(r.ingredients);
  return r.servings > 0 ? scale(nutrients, 1 / r.servings) : {};
}

/** Medida "Porção" = peso final ÷ rendimento. */
export function portionMeasure(r: Pick<RecipeLike, "ingredients" | "final_weight" | "servings">): Measure | null {
  const weight = r.final_weight || recipeTotals(r.ingredients).rawWeight;
  return weight > 0 && r.servings > 0 ? { name: "Porção", grams: Math.round((weight / r.servings) * 10) / 10 } : null;
}

const fmt = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

/** Texto inicial da descrição: lista de ingredientes e espaço para o preparo. */
export function ingredientsHtml(ingredients: Ingredient[]) {
  const li = ingredients.map((i) => {
    const g = itemGrams(i);
    const qty = i.measureName === i.unit ? `${fmt(g)} ${i.unit}` : `${fmt(i.quantity)} ${i.measureName} (${fmt(g)} ${i.unit})`;
    return `<li>${escapeHtml(i.name)} — ${escapeHtml(qty)}</li>`;
  }).join("");
  return `<h3>Ingredientes</h3><ul>${li}</ul><h3>Modo de preparo</h3><ol><li></li></ol>`;
}

/** Receita calculada como alimento, para entrar na busca do plano alimentar. */
export function recipeToFood(r: RecipeLike): Food | null {
  if (r.kind !== "calculada" || r.ingredients.length === 0) return null;
  const portion = portionMeasure(r);
  return {
    key: `recipe:${r.id}`, name: r.name, category: "Receitas", source: "Receita", unit: r.unit,
    nutrients: recipePer100(r), measures: [...(r.measures ?? []), ...(portion && !r.measures?.some((m) => m.name === portion.name) ? [portion] : [])],
  };
}
