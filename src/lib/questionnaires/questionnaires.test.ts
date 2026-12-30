import { describe, expect, it } from "vitest";
import { getBuiltin } from "./builtin";
import { customToDef } from "./engine";
import {
  atalahClass, dueDate, energyToReachTarget, gestationalAge, preBmiClass, recommendedGain, trimester,
} from "../nutrition/pregnancy";

const ctx = { sex: "feminino" as const, age: 58, bmi: 31, waistCm: 92 };

describe("FINDRISC", () => {
  const q = getBuiltin("findrisc")!;
  it("preenche idade, IMC e cintura", () => expect(q.prefill!(ctx)).toEqual({ age: 3, bmi: 3, waist: 4 }));
  it("pontua e classifica", () => {
    const r = q.compute({ ...q.prefill!(ctx), activity: 2, veg: 1, bp: 0, glucose: 0, family: 5 }, ctx)!;
    expect(r.score).toBe(18);
    expect(r.level).toBe("bad");
    expect(q.compute({ age: 0 }, ctx)).toBeNull();
  });
});

describe("FIB-4", () => {
  const q = getBuiltin("fib4")!;
  it("calcula e converte plaquetas", () => {
    // 50 × 40 / (200 × √30) = 1,83
    expect(q.compute({ age: 50, ast: 40, alt: 30, plt: 200000 }, ctx)!.score).toBe(1.83);
    expect(q.compute({ age: 50, ast: 40, alt: 30, plt: 200 }, ctx)!.level).toBe("warn");
    expect(q.compute({ age: 40, ast: 20, alt: 25, plt: 250 }, ctx)!.level).toBe("ok");
  });
});

describe("SARC-F / CalF", () => {
  const q = getBuiltin("sarcf")!;
  const base = { strength: 1, walk: 0, chair: 1, stairs: 0, falls: 0 };
  it("SARC-F < 4 sem risco, mas panturrilha baixa muda pelo CalF", () => {
    expect(q.compute(base, ctx)!.level).toBe("ok");
    expect(q.compute({ ...base, calf: 32 }, ctx)!.level).toBe("bad");
  });
});

describe("cronotipo, NRS e Bristol", () => {
  it("rMEQ", () => {
    const r = getBuiltin("rmeq")!.compute({ wake: 5, tired: 4, bed: 5, peak: 5, self: 6 }, ctx)!;
    expect(r.score).toBe(25);
    expect(r.label).toBe("Matutino extremo");
  });
  it("NRS-2002", () => {
    expect(getBuiltin("nrs2002")!.compute({ status: 2, severity: 1, age70: 0 }, ctx)!.level).toBe("bad");
    expect(getBuiltin("nrs2002")!.prefill!({ ...ctx, age: 72 })).toEqual({ age70: 1 });
  });
  it("Bristol", () => expect(getBuiltin("bristol")!.compute({ type: 4 }, ctx)!.level).toBe("ok"));
});

describe("frequência alimentar", () => {
  it("aponta marcadores", () => {
    const q = getBuiltin("qfa")!;
    const a = Object.fromEntries(q.questions.map((x) => [x.id, 7]));
    const r = q.compute({ ...a, feijao: 1, refri: 0, biscoito: 0, salgadinho: 0, embutidos: 0, prontos: 0 }, ctx)!;
    expect(r.details![0]).toMatch(/Feijão/);
    expect(r.score).toBe(1);
  });
});

describe("questionário próprio", () => {
  it("soma com faixas", () => {
    const d = customToDef("x", { name: "Teste", questions: [
      { id: "a", text: "A", type: "single", options: [{ label: "0", value: 0 }, { label: "2", value: 2 }] },
      { id: "b", text: "B", type: "single", options: [{ label: "0", value: 0 }, { label: "3", value: 3 }] },
    ], bands: [{ min: 0, max: 2, label: "Baixo", level: "ok" }, { min: 3, max: 5, label: "Alto", level: "bad" }] });
    expect(d.compute({ a: 2, b: 3 }, ctx)!.label).toBe("Alto");
    expect(d.compute({ a: 2 }, ctx)).toBeNull();
  });
});

describe("gestação", () => {
  it("idade gestacional, DPP e trimestre", () => {
    expect(gestationalAge("2026-10-01", "2026-12-30")).toEqual({ weeks: 12, days: 6, totalDays: 90 });
    expect(dueDate("2026-10-01").toISOString().slice(0, 10)).toBe("2027-07-08");
    expect(trimester(13)).toBe(1);
    expect(trimester(14)).toBe(2);
    expect(gestationalAge("2027-01-10", "2026-12-30")).toBeNull();
  });
  it("Atalah e IMC pré", () => {
    expect(preBmiClass(24.9)).toBe("adequado");
    expect(atalahClass(21.0, 10)).toBe("adequado");
    expect(atalahClass(20.0, 10)).toBe("baixo_peso");
    expect(atalahClass(31.0, 20)).toBe("obesidade");
  });
  it("ganho recomendado IOM 2009 e aporte", () => {
    const [min, mid, max] = recommendedGain("adequado", 13);
    expect([min, mid, max]).toEqual([0.5, 1.25, 2]);
    expect(recommendedGain("adequado", 23)[1]).toBeCloseTo(1.25 + 4.2, 5);
    expect(energyToReachTarget(60, 61, 20, 24)).toBe(275);
    expect(energyToReachTarget(62, 61, 20, 24)).toBe(0);
  });
});
