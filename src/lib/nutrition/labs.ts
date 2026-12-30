import type { Sex } from "./anthropometry";

export interface LabValue {
  analyte: string;
  value?: number;
  unit: string;
  refMin?: number;
  refMax?: number;
}

export interface Analyte {
  name: string;
  unit: string;
  group: string;
  /** Pontos de corte gerais para adultos. O laudo do laboratório sempre prevalece. */
  ref?: { min?: number; max?: number } | Record<Sex, { min?: number; max?: number }>;
}

/**
 * Exames mais pedidos em nutrição. Só trazem referência os que têm ponto de corte clínico consolidado
 * (OMS para anemia e ferritina, ADA/SBD para glicemia e HbA1c, SBC 2017 para lipídios, SBPC/SBEM 2017 para vitamina D).
 * Os demais variam conforme o método do laboratório e ficam em branco para preencher pelo laudo.
 */
export const ANALYTES: Analyte[] = [
  { name: "Hemoglobina", unit: "g/dL", group: "Hemograma", ref: { feminino: { min: 12 }, masculino: { min: 13 } } },
  { name: "Hematócrito", unit: "%", group: "Hemograma" },
  { name: "VCM", unit: "fL", group: "Hemograma" },
  { name: "Leucócitos", unit: "/mm³", group: "Hemograma" },
  { name: "Plaquetas", unit: "/mm³", group: "Hemograma" },
  { name: "Ferritina", unit: "ng/mL", group: "Ferro", ref: { min: 15 } },
  { name: "Ferro sérico", unit: "µg/dL", group: "Ferro" },
  { name: "Saturação de transferrina", unit: "%", group: "Ferro" },
  { name: "Glicemia de jejum", unit: "mg/dL", group: "Glicemia", ref: { min: 70, max: 99 } },
  { name: "Hemoglobina glicada (HbA1c)", unit: "%", group: "Glicemia", ref: { max: 5.6 } },
  { name: "Insulina de jejum", unit: "µUI/mL", group: "Glicemia" },
  { name: "Colesterol total", unit: "mg/dL", group: "Lipídios", ref: { max: 189 } },
  { name: "HDL", unit: "mg/dL", group: "Lipídios", ref: { min: 40 } },
  { name: "LDL", unit: "mg/dL", group: "Lipídios" },
  { name: "Não-HDL", unit: "mg/dL", group: "Lipídios" },
  { name: "Triglicerídeos", unit: "mg/dL", group: "Lipídios", ref: { max: 149 } },
  { name: "TGO (AST)", unit: "U/L", group: "Fígado" },
  { name: "TGP (ALT)", unit: "U/L", group: "Fígado" },
  { name: "Gama GT", unit: "U/L", group: "Fígado" },
  { name: "Creatinina", unit: "mg/dL", group: "Rins" },
  { name: "Ureia", unit: "mg/dL", group: "Rins" },
  { name: "Ácido úrico", unit: "mg/dL", group: "Rins" },
  { name: "TSH", unit: "mUI/L", group: "Tireoide" },
  { name: "T4 livre", unit: "ng/dL", group: "Tireoide" },
  { name: "Vitamina D (25-OH)", unit: "ng/mL", group: "Vitaminas e minerais", ref: { min: 20 } },
  { name: "Vitamina B12", unit: "pg/mL", group: "Vitaminas e minerais" },
  { name: "Ácido fólico", unit: "ng/mL", group: "Vitaminas e minerais" },
  { name: "Zinco", unit: "µg/dL", group: "Vitaminas e minerais" },
  { name: "Magnésio", unit: "mg/dL", group: "Vitaminas e minerais" },
  { name: "PCR ultrassensível", unit: "mg/L", group: "Inflamação" },
];

export function defaultReference(a: Analyte, sex: Sex | null): { min?: number; max?: number } {
  if (!a.ref) return {};
  if ("feminino" in a.ref || "masculino" in a.ref) {
    const bySex = a.ref as Record<Sex, { min?: number; max?: number }>;
    return sex ? bySex[sex] : {};
  }
  return a.ref as { min?: number; max?: number };
}

export function newLabValue(name: string, sex: Sex | null): LabValue {
  const a = ANALYTES.find((x) => x.name === name);
  const ref = a ? defaultReference(a, sex) : {};
  return { analyte: name, unit: a?.unit ?? "", refMin: ref.min, refMax: ref.max };
}

export type LabFlag = "low" | "high" | "ok" | "unknown";

export function labFlag(v: LabValue): LabFlag {
  if (v.value === undefined || (v.refMin === undefined && v.refMax === undefined)) return "unknown";
  if (v.refMin !== undefined && v.value < v.refMin) return "low";
  if (v.refMax !== undefined && v.value > v.refMax) return "high";
  return "ok";
}

/** HOMA-IR = glicemia (mg/dL) × insulina (µUI/mL) ÷ 405 (Matthews et al., 1985). */
export function homaIR(values: LabValue[]) {
  const g = values.find((v) => v.analyte === "Glicemia de jejum")?.value;
  const i = values.find((v) => v.analyte === "Insulina de jejum")?.value;
  return g && i ? Math.round(((g * i) / 405) * 100) / 100 : undefined;
}
