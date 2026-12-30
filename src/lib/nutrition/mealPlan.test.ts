import { describe, expect, it } from "vitest";
import { loadTaco, normalizeText, per100FromPortion, searchFoods, type Food } from "./foods";
import { adequacy, adultMicroReferences, dayTotals, itemNutrients, macroDistribution, shoppingList, targetGrams, type Meal } from "./mealPlan";

const rice = { name: "Arroz", per100: { kcal: 128, ptn: 2.5, cho: 28.1, lip: 0.2 } };

describe("banco de alimentos", () => {
  it("carrega a TACO com 597 alimentos e valores conferidos", async () => {
    const taco = await loadTaco();
    expect(taco).toHaveLength(597);
    const beans = taco.find((f) => f.name === "Feijão, carioca, cozido")!;
    expect(beans.nutrients).toMatchObject({ kcal: 76, ptn: 4.8, cho: 13.6, lip: 0.5, fib: 8.5 });
  });

  it("busca sem acento, por início e por todas as palavras", async () => {
    const taco = await loadTaco();
    expect(normalizeText("Feijão, carioca")).toBe("feijao carioca");
    const r = searchFoods(taco, "feijao cozido");
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((f) => normalizeText(f.name).includes("feijao") && normalizeText(f.name).includes("cozido"))).toBe(true);
    expect(searchFoods(taco, "b")).toEqual([]);
  });

  it("coloca os alimentos próprios antes", () => {
    const foods: Food[] = [
      { key: "taco:1", name: "Pão francês", category: "", source: "TACO", unit: "g", nutrients: {} },
      { key: "custom:1", name: "Pão de fermentação natural", category: "", source: "Meus alimentos", unit: "g", nutrients: {} },
    ];
    expect(searchFoods(foods, "pao")[0].key).toBe("custom:1");
  });

  it("converte a porção para 100 g", () => {
    expect(per100FromPortion({ kcal: 90, ptn: 3 }, 30)).toEqual({ kcal: 300, ptn: 10 });
  });
});

describe("cálculos do plano", () => {
  const meals: Meal[] = [
    { id: "1", name: "Almoço", items: [
      { id: "a", foodKey: "taco:3", name: "Arroz", unit: "g", measureName: "colher de servir", measureGrams: 45, quantity: 2, per100: rice.per100 },
      { id: "b", foodKey: "taco:561", name: "Feijão", unit: "g", measureName: "concha", measureGrams: 86, quantity: 1, per100: { kcal: 76, ptn: 4.8, cho: 13.6, lip: 0.5, fib: 8.5 } },
    ] },
    { id: "2", name: "Jantar", items: [
      { id: "c", foodKey: "taco:3", name: "Arroz", unit: "g", measureName: "g", measureGrams: 1, quantity: 100, per100: rice.per100 },
    ] },
  ];

  it("calcula nutrientes pelo peso da medida × quantidade", () => {
    expect(itemNutrients(meals[0].items[0]).kcal).toBeCloseTo(115.2, 1);
  });

  it("soma o dia e distribui os macronutrientes", () => {
    const t = dayTotals(meals);
    expect(t.kcal).toBeCloseTo(115.2 + 65.36 + 128, 1);
    const d = macroDistribution(t);
    expect(d.proteinPct + d.carbPct + d.fatPct).toBeCloseTo(100, 0);
  });

  it("transforma a meta em gramas, inclusive proteína por kg", () => {
    expect(targetGrams({ kcal: 2000, proteinPct: 20, carbPct: 50, fatPct: 30 })).toEqual({ protein: 100, carb: 250, fat: 2000 * 0.3 / 9 });
    expect(targetGrams({ kcal: 2000, proteinGPerKg: 1.6, carbPct: 50 }, 70)?.protein).toBeCloseTo(112, 5);
  });

  it("classifica a adequação", () => {
    expect(adequacy(2000, 2000).level).toBe("ok");
    expect(adequacy(1820, 2000).level).toBe("near");
    expect(adequacy(1500, 2000).level).toBe("off");
  });

  it("traz DRIs de adulto por sexo e idade", () => {
    expect(adultMicroReferences("feminino", 30)?.find((r) => r.key === "fe")?.value).toBe(18);
    expect(adultMicroReferences("feminino", 55)?.find((r) => r.key === "fe")?.value).toBe(8);
    expect(adultMicroReferences("masculino", 17)).toBeNull();
  });

  it("monta a lista de compras da semana somando o mesmo alimento", () => {
    const list = shoppingList(meals, 7);
    expect(list.find((i) => i.name === "Arroz")?.grams).toBe((90 + 100) * 7);
  });
});
