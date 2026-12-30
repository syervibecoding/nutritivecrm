import { describe, expect, it } from "vitest";
import {
  ageInYears, armMuscleAdequacy, armMuscleCircumference, bmi, bmiClassification, bodyDensity, boneMass,
  computeAdult, fatPercentClassification, fatPercentFromDensity, idealWeightRange, requiredSkinfolds, waistHipRisk,
} from "./anthropometry";
import { computeEnergy, FORMULAS, metExtraKcal, pregnancyExtraByTrimester, weightProgramKcalPerDay } from "./energy";

describe("antropometria", () => {
  it("calcula idade em anos completos", () => {
    expect(ageInYears("1990-05-15", "2026-05-14")).toBe(35);
    expect(ageInYears("1990-05-15", "2026-05-15")).toBe(36);
  });

  it("calcula IMC e classifica por idade", () => {
    expect(bmi(70, 175)).toBe(22.9);
    expect(bmiClassification(22.9, 30)).toBe("Eutrofia");
    expect(bmiClassification(31, 30)).toBe("Obesidade grau I");
    expect(bmiClassification(21, 70)).toBe("Baixo peso");
    expect(bmiClassification(25, 70)).toBe("Peso adequado");
  });

  it("calcula a faixa de peso adequado", () => {
    expect(idealWeightRange(170, 30)).toEqual([53.5, 72]);
    expect(idealWeightRange(170, 65)).toEqual([63.6, 78]);
  });

  it("exige as dobras certas por protocolo e sexo", () => {
    expect(requiredSkinfolds("pollock3", "masculino")).toEqual(["chest", "abdominal", "thigh"]);
    expect(requiredSkinfolds("pollock3", "feminino")).toEqual(["triceps", "thigh", "suprailiac"]);
    expect(requiredSkinfolds("pollock7", "feminino")).toHaveLength(7);
  });

  it("Jackson & Pollock 3 dobras, homem de 30 anos com somatório 60 mm", () => {
    const d = bodyDensity("pollock3", 60, 30, "masculino")!;
    expect(d).toBeCloseTo(1.0578, 4);
    expect(fatPercentFromDensity(d, "siri")).toBeCloseTo(17.9, 1);
  });

  it("Siri e Brozek dão valores próximos", () => {
    expect(fatPercentFromDensity(1.05, "siri")).toBeCloseTo(21.43, 2);
    expect(fatPercentFromDensity(1.05, "brozek")).toBeCloseTo(21.04, 2);
  });

  it("classifica % de gordura (Pollock & Wilmore)", () => {
    expect(fatPercentClassification(18, 30, "feminino")?.label).toBe("Adequada");
    expect(fatPercentClassification(30, 30, "masculino")?.label).toBe("Excessivamente alta");
    expect(fatPercentClassification(20, 14, "feminino")).toBeNull();
  });

  it("calcula CMB e adequação", () => {
    const cmb = armMuscleCircumference(30, 15);
    expect(cmb).toBe(25.3);
    expect(armMuscleAdequacy(cmb, 30, "masculino")).toEqual({ percent: 91, label: "Eutrofia" });
    expect(armMuscleAdequacy(22, 30, "masculino")?.label).toBe("Desnutrição moderada");
  });

  it("classifica risco pela RCQ, inclusive acima de 70 anos", () => {
    expect(waistHipRisk(0.8, 25, "masculino")).toBe("Baixo");
    expect(waistHipRisk(0.95, 25, "masculino")).toBe("Muito alto");
    expect(waistHipRisk(0.85, 75, "feminino")).toBe("Alto");
  });

  it("calcula massa óssea (Von Döbeln/Rocha)", () => {
    expect(boneMass(175, 5.8, 9.8)).toBeCloseTo(12.02, 2);
  });

  it("consolida os resultados e aponta dobras faltando", () => {
    const r = computeAdult(
      { weightKg: 80, heightCm: 180, skinfolds: { chest: 15, abdominal: 25 }, circumferences: { waist: 85, hip: 100 } },
      "masculino", 30, "pollock3", "siri",
    );
    expect(r.bmi).toBe(24.7);
    expect(r.waistHipRatio).toBe(0.85);
    expect(r.missingSkinfolds).toEqual(["thigh"]);
    expect(r.fatPercent).toBeUndefined();

    const full = computeAdult(
      { weightKg: 80, heightCm: 180, skinfolds: { chest: 15, abdominal: 25, thigh: 20 }, diameters: { wrist: 6, femur: 10 } },
      "masculino", 30, "pollock3", "siri",
    );
    expect(full.fatPercent).toBe(17.9);
    expect(full.fatMassKg! + full.leanMassKg!).toBeCloseTo(80, 5);
    expect(full.muscleMassKg).toBeGreaterThan(30);
  });
});

describe("gasto energético", () => {
  const adult = { sex: "masculino" as const, age: 30, weightKg: 80, heightCm: 180 };

  it("Mifflin-St Jeor com fator de atividade", () => {
    const r = computeEnergy(adult, { formulaId: "mifflin", activity: 1.55, injury: 1, metActivities: [] });
    expect(r.bmr).toBe(1780);
    expect(r.tee).toBe(2759);
  });

  it("Harris-Benedict 1919, mulher", () => {
    const r = computeEnergy({ sex: "feminino", age: 40, weightKg: 65, heightCm: 165 }, { formulaId: "harris1919", activity: 1, injury: 1, metActivities: [] });
    expect(r.bmr).toBe(1395);
  });

  it("fórmulas por massa magra pedem MLG", () => {
    expect(computeEnergy(adult, { formulaId: "cunningham", activity: 1, injury: 1, metActivities: [] }).error).toMatch(/massa livre/);
    expect(computeEnergy({ ...adult, leanMassKg: 65 }, { formulaId: "cunningham", activity: 1, injury: 1, metActivities: [] }).bmr).toBe(1930);
  });

  it("EER 2023 de adulto é calculada direto e respeita a idade mínima", () => {
    const r = computeEnergy(adult, { formulaId: "eer2023", activity: 2, injury: 1, metActivities: [] });
    expect(r.bmr).toBeNull();
    expect(r.tee).toBe(Math.round(581.47 - 10.83 * 30 + 8.3 * 180 + 14.94 * 80));
    expect(computeEnergy({ ...adult, age: 17 }, { formulaId: "eer2023", activity: 2, injury: 1, metActivities: [] }).error).toBeDefined();
  });

  it("EER 2023 de gestante não se aplica no 1º trimestre e aplica o fator injúria no total", () => {
    const ctx = { sex: "feminino" as const, age: 28, weightKg: 68, heightCm: 165, prePregnancyBmiClass: "adequado" as const };
    expect(computeEnergy({ ...ctx, gestationalWeeks: 10 }, { formulaId: "eer2023_pregnancy", activity: 1, injury: 1, metActivities: [] }).error).toBeDefined();
    const base = computeEnergy({ ...ctx, gestationalWeeks: 20 }, { formulaId: "eer2023_pregnancy", activity: 1, injury: 1, metActivities: [] }).tee!;
    const injured = computeEnergy({ ...ctx, gestationalWeeks: 20 }, { formulaId: "eer2023_pregnancy", activity: 1, injury: 1.1, metActivities: [] }).tee!;
    expect(injured).toBeCloseTo(base * 1.1, -1);
  });

  it("soma adicionais de atividade física, programação de peso e gestação", () => {
    expect(metExtraKcal([{ label: "Corrida", met: 9.8, minutesPerDay: 30 }], 80)).toBeCloseTo(352, 0);
    expect(weightProgramKcalPerDay(80, 75, 90)).toBeCloseTo(-427.8, 1);
    expect(weightProgramKcalPerDay(80, 75, 0)).toBe(0);
    expect(pregnancyExtraByTrimester(20)).toBe(340);

    const r = computeEnergy(adult, {
      formulaId: "mifflin", activity: 1.2, injury: 1,
      metActivities: [{ label: "Corrida", met: 9.8, minutesPerDay: 30 }],
      weightProgram: { targetKg: 75, days: 90 },
    });
    expect(r.tee).toBe(Math.round(1780 * 1.2 + 352 - 427.8));
  });

  it("todas as fórmulas têm opções de atividade", () => {
    for (const f of FORMULAS) expect(f.activity({ sex: "feminino", age: 30 }).length).toBeGreaterThan(0);
  });
});

import { ageInYears as ageY } from "./anthropometry";
describe("idade com datas aaaa-mm-dd", () => {
  it("faz aniversário no próprio dia, sem voltar um dia pelo fuso", () => {
    expect(ageY("1990-12-30", "2026-12-30")).toBe(36);
    expect(ageY("1990-12-31", "2026-12-30")).toBe(35);
  });
});
