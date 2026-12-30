import { describe, expect, it } from "vitest";
import { ingredientsHtml, portionMeasure, recipePer100, recipePerServing, recipeToFood, recipeTotals, type Ingredient } from "./recipes";

const arroz: Ingredient = { id: "1", foodKey: "taco:1", name: "Arroz", unit: "g", measureName: "g", measureGrams: 1, quantity: 200, per100: { kcal: 360, ptn: 7 } };
const ovo: Ingredient = { id: "2", foodKey: "taco:2", name: "Ovo", unit: "g", measureName: "unidade", measureGrams: 50, quantity: 2, per100: { kcal: 140, ptn: 13 } };
const r = { id: "r1", name: "Arroz com ovo", kind: "calculada" as const, unit: "g" as const, servings: 4, final_weight: null, ingredients: [arroz, ovo], measures: [] };

describe("receitas", () => {
  it("soma ingredientes", () => {
    const t = recipeTotals(r.ingredients);
    expect(t.rawWeight).toBe(300);
    expect(t.nutrients.kcal).toBe(720 + 140);
  });
  it("por 100 g usa o peso final quando informado", () => {
    expect(recipePer100(r).kcal).toBeCloseTo(286.67, 2);
    expect(recipePer100({ ...r, final_weight: 600 }).kcal).toBeCloseTo(143.33, 2);
  });
  it("porção e por porção", () => {
    expect(portionMeasure(r)).toEqual({ name: "Porção", grams: 75 });
    expect(recipePerServing(r).kcal).toBe(215);
  });
  it("vira alimento com a porção", () => {
    const f = recipeToFood(r)!;
    expect(f.key).toBe("recipe:r1");
    expect(f.measures).toEqual([{ name: "Porção", grams: 75 }]);
    expect(recipeToFood({ ...r, kind: "comum" })).toBeNull();
  });
  it("texto de ingredientes", () => expect(ingredientsHtml([ovo])).toContain("<li>Ovo — 2 unidade (100 g)</li>"));
});
