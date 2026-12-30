import { describe, expect, it } from "vitest";
import { estimateWeightChumlea, latestBody, computeBasic } from "@/lib/nutrition/anthropometry";
import { cycleLengthDays, daysUntilCycleEnd, generateFollowUpSteps } from "@/lib/follow-up";
import { goalProgress } from "@/lib/nutrition/goals";
import { computeEnergy } from "@/lib/nutrition/energy";

describe("Lote 1", () => {
  it("Chumlea 1988: equação masculina e feminina nos sexos certos", () => {
    const p = { armCm: 30, calfCm: 35, subscapularMm: 15, kneeHeightCm: 50 };
    // homem: 1,73·CB + 0,98·CP + 0,37·DCSE + 1,16·AJ − 81,69
    expect(estimateWeightChumlea(p, "masculino")).toBeCloseTo(1.73 * 30 + 0.98 * 35 + 0.37 * 15 + 1.16 * 50 - 81.69, 1);
    // mulher: 0,98·CB + 1,27·CP + 0,4·DCSE + 0,87·AJ − 62,35
    expect(estimateWeightChumlea(p, "feminino")).toBeCloseTo(0.98 * 30 + 1.27 * 35 + 0.4 * 15 + 0.87 * 50 - 62.35, 1);
  });

  it("peso mais recente pula avaliação sem peso", () => {
    const b = latestBody([
      { assessed_at: "2026-12-20", measures: { heightCm: 170 } },
      { assessed_at: "2026-11-01", measures: { weightKg: 72, heightCm: 169 } },
    ]);
    expect(b).toEqual({ weightKg: 72, weightDate: "2026-11-01", heightCm: 170 });
  });

  it("IMC sem sexo cadastrado", () => {
    expect(computeBasic({ weightKg: 70, heightCm: 175, circumferences: { waist: 88 } }, null)).toMatchObject({ bmi: 22.9, waistHeightRatio: 0.5 });
  });

  it("ciclo usa a última etapa configurada", () => {
    expect(cycleLengthDays([])).toBe(60);
    expect(cycleLengthDays([{ days_after: 0 }, { days_after: 90 }, { days_after: 30 }])).toBe(90);
    expect(daysUntilCycleEnd("2026-12-01", 30, new Date(2026, 11, 25, 22, 0))).toBe(6);
  });

  it("etapas com data local, sem voltar um dia", () => {
    const steps = generateFollowUpSteps("2026-12-30", [{ step_name: "a", label: "A", days_after: 0, step_order: 1 }, { step_name: "b", label: "B", days_after: 7, step_order: 2 }]);
    expect(steps.map((s) => s.due_date)).toEqual(["2026-12-30", "2027-01-06"]);
  });

  it("meta não aparece como concluída no último dia", () => {
    const g = { start_date: "2026-12-01", end_date: "2026-12-30", frequency: "diaria", days_of_week: null, times_per_week: null } as never;
    expect(goalProgress(g, 0, new Date(2026, 11, 30, 23, 0)).finished).toBe(false);
    expect(goalProgress(g, 0, new Date(2026, 11, 31, 8, 0)).finished).toBe(true);
  });

  it("lactante não soma o adicional gestacional de novo", () => {
    const ctx = { sex: "feminino", age: 30, weightKg: 60, heightCm: 165, postpartumMonths: 3 } as never;
    const inp = { formulaId: "eer2023_lactation", activity: 1, injury: 1, metActivities: [] };
    const withExtra = computeEnergy(ctx, { ...inp, pregnancyExtraKcal: 340 } as never);
    const without = computeEnergy(ctx, { ...inp, pregnancyExtraKcal: 0 } as never);
    expect(withExtra?.tee).toBe(without?.tee);
  });
});
