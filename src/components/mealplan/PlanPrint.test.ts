import { describe, expect, it } from "vitest";
import { pluralMeasure, portionText } from "./PlanPrint";

describe("impressão do plano", () => {
  it("plural das medidas caseiras", () => {
    expect(pluralMeasure("unidade", 2)).toBe("unidades");
    expect(pluralMeasure("colher de sopa", 3)).toBe("colheres de sopa");
    expect(pluralMeasure("concha média", 2)).toBe("conchas médias");
    expect(pluralMeasure("copo", 1)).toBe("copo");
  });
  it("porção em gramas ou em medida", () => {
    expect(portionText({ measureName: "g", measureGrams: 1, quantity: 120, unit: "g" })).toBe("120 g");
    expect(portionText({ measureName: "unidade", measureGrams: 50, quantity: 2, unit: "g" })).toBe("2 unidades (100 g)");
  });
});
