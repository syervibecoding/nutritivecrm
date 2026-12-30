import { describe, expect, it } from "vitest";
import { currencyToWords, integerToWords } from "./extenso";
import { htmlToText, sanitizeHtml } from "./sanitize";
import { resolveTags } from "./templates";
import { expectedToDate, expectedTotal, goalProgress, isDueOn, validateGoal } from "../nutrition/goals";
import { homaIR, labFlag, newLabValue } from "../nutrition/labs";

describe("valor por extenso", () => {
  it.each([
    [1, "um real"], [2.5, "dois reais e cinquenta centavos"], [100, "cem reais"], [101, "cento e um reais"],
    [350, "trezentos e cinquenta reais"], [1200, "mil e duzentos reais"], [0.01, "um centavo"],
    [1234.56, "mil duzentos e trinta e quatro reais e cinquenta e seis centavos"],
    [2_000_000, "dois milhões de reais"], [1_000_250, "um milhão duzentos e cinquenta reais"], [0, "zero reais"],
  ])("%s", (v, txt) => expect(currencyToWords(v)).toBe(txt));
  it("inteiros", () => {
    expect(integerToWords(21)).toBe("vinte e um");
    expect(integerToWords(16)).toBe("dezesseis");
    expect(integerToWords(2023)).toBe("dois mil e vinte e três");
  });
});

describe("sanitização", () => {
  it("remove script, eventos e javascript:", () => {
    const out = sanitizeHtml('<p onclick="x()">Oi<script>alert(1)</script> <a href="javascript:alert(1)">l</a> <b style="color:red">n</b></p><img src=x onerror=alert(1)>');
    expect(out).toBe("<p>Oi <a>l</a> <b>n</b></p>");
  });
  it("mantém links http com rel seguro", () => {
    expect(sanitizeHtml('<a href="https://a.com">a</a>')).toBe('<a href="https://a.com" target="_blank" rel="noopener noreferrer">a</a>');
  });
  it("texto puro para prévia", () => expect(htmlToText("<h3>A</h3><p>b <b>c</b></p>")).toBe("A b c"));
});

describe("tags", () => {
  it("resolve e escapa", () => {
    const out = resolveTags("{{NOME_PACIENTE}} {{CPF_PACIENTE}} {{VALOR}} ({{VALOR_EXTENSO}})", {
      patientName: "Ana <b>", documentDate: new Date(2026, 11, 30), amount: 250,
    });
    expect(out).toBe("Ana &lt;b&gt; ________________ R$\u00a0250,00 (duzentos e cinquenta reais)");
  });
});

describe("metas", () => {
  const g = { start_date: "2026-12-01", end_date: "2026-12-28", frequency: 7, weekdays: [] as number[] };
  it("esperado total e até hoje", () => {
    expect(expectedTotal(g)).toBe(28);
    expect(expectedToDate(g, new Date(2026, 11, 7))).toBe(7);
    expect(expectedToDate({ ...g, frequency: 3 }, new Date(2026, 11, 14))).toBe(6);
  });
  it("progresso e cores", () => {
    expect(goalProgress(g, 2, new Date(2026, 11, 7)).level).toBe("low");
    expect(goalProgress(g, 5, new Date(2026, 11, 7)).level).toBe("high");
  });
  it("valida dias x frequência", () => {
    expect(validateGoal({ ...g, frequency: 3, weekdays: [1, 3] })).toMatch(/pelo menos 3/);
    expect(validateGoal({ ...g, frequency: 3, weekdays: [1, 3, 5] })).toBeNull();
  });
  it("dia da semana", () => {
    expect(isDueOn({ ...g, weekdays: [1] }, new Date(2026, 11, 7))).toBe(true); // segunda
    expect(isDueOn({ ...g, weekdays: [1] }, new Date(2026, 11, 8))).toBe(false);
  });
});

describe("exames", () => {
  it("referência por sexo e flag", () => {
    const hb = { ...newLabValue("Hemoglobina", "feminino"), value: 11.2 };
    expect(hb.refMin).toBe(12);
    expect(labFlag(hb)).toBe("low");
    expect(labFlag({ ...newLabValue("TSH", "feminino"), value: 9 })).toBe("unknown");
  });
  it("HOMA-IR", () => {
    expect(homaIR([{ analyte: "Glicemia de jejum", unit: "mg/dL", value: 90 }, { analyte: "Insulina de jejum", unit: "", value: 10 }])).toBe(2.22);
  });
});

import { htmlToLines } from "./sanitize";
import { keepsTags } from "../ai/client";
describe("texto puro com linhas e tags da IA", () => {
  it("mantém quebras e marcadores", () => expect(htmlToLines("<h3>Ferro</h3><ul><li>Baixo</li><li>Repor</li></ul><p>Fim &amp; ok</p>")).toBe("Ferro\n• Baixo\n• Repor\nFim & ok"));
  it("confere tags", () => {
    expect(keepsTags("Olá {{NOME_PACIENTE}}", "<p>Oi, {{NOME_PACIENTE}}!</p>")).toBe(true);
    expect(keepsTags("Olá {{NOME_PACIENTE}}", "<p>Oi, Ana!</p>")).toBe(false);
  });
});

import { BUILTIN_TEMPLATES, customizesBuiltin, visibleBuiltins } from "./templates";
describe("modelos prontos editáveis", () => {
  it("a versão do nutricionista substitui o modelo pronto de mesmo tipo e nome", () => {
    const all = visibleBuiltins([], "recibo");
    expect(all.map((t) => t.name)).toContain("Recibo padrão");
    const mine = [{ kind: "recibo", name: " recibo PADRÃO " }];
    expect(visibleBuiltins(mine, "recibo").some((t) => t.name === "Recibo padrão")).toBe(false);
    expect(customizesBuiltin(mine[0])).toBe(true);
    expect(customizesBuiltin({ kind: "atestado", name: "Recibo padrão" })).toBe(false);
  });
  it("todo tipo de documento tem pelo menos um modelo pronto", () => {
    for (const k of ["anamnese", "prontuario", "orientacao", "manipulado", "pedido_exame", "atestado", "recibo"])
      expect(BUILTIN_TEMPLATES.some((t) => t.kind === k)).toBe(true);
  });
});
