import { describe, expect, it } from "vitest";
import { citationsFor, loadIbge, loadTaco, loadUsda, searchFoods, sourceOfKey } from "./foods";

describe("tabelas IBGE e USDA", () => {
  it("carregam com nutrientes e chaves próprias", async () => {
    const [ibge, usda] = await Promise.all([loadIbge(), loadUsda()]);
    expect(ibge.length).toBe(1971);
    expect(usda.length).toBe(7793);
    const ovo = ibge.find((f) => f.name === "Ovo de galinha, cozido")!;
    expect(ovo.source).toBe("IBGE");
    expect(ovo.nutrients.kcal).toBeGreaterThan(100);
    const egg = usda.find((f) => f.name === "Egg, whole, raw, fresh")!;
    expect(egg.key).toMatch(/^usda:\d+$/);
    expect(egg.measures?.[0]).toEqual({ name: "unidade grande", grams: 50 });
  });
  it("na busca a TACO vem antes do IBGE, que vem antes da USDA", async () => {
    const all = [...(await loadUsda()), ...(await loadIbge()), ...(await loadTaco())];
    const r = searchFoods(all, "ovo de galinha", 60);
    const order = r.map((f) => f.source);
    expect(order[0]).toBe("TACO");
    expect(order.indexOf("IBGE")).toBeGreaterThan(order.lastIndexOf("TACO"));
    expect(searchFoods(all, "egg whole raw").some((f) => f.source === "USDA")).toBe(true);
  });
  it("cita só as tabelas usadas", () => {
    expect(sourceOfKey("ibge:6300101-99")).toBe("IBGE");
    const c = citationsFor(["IBGE", "Meus alimentos"]);
    expect(c).toContain("IBGE");
    expect(c).not.toContain("TACO");
  });
});
