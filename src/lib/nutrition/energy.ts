// Cálculo de gasto energético: TMB, GET e ajustes (atividade física, programação de peso, gestação).

import type { Sex } from "./anthropometry";

export interface EnergyContext {
  sex: Sex;
  age: number; // anos completos na data do cálculo
  weightKg: number;
  heightCm: number;
  leanMassKg?: number;
  gestationalWeeks?: number;
  postpartumMonths?: number;
  prePregnancyBmiClass?: "baixo_peso" | "adequado" | "sobrepeso" | "obesidade";
  manualKcal?: number; // TMB ou GET digitados
  pocket?: { proteinGPerKg: number; carbGPerKg: number; fatGPerKg: number };
}

export interface ActivityOption { value: number; label: string }

export type FormulaKind = "bmr" | "tee";

export interface Formula {
  id: string;
  label: string;
  group: "Adultos" | "Crianças e adolescentes" | "Gestação e lactação" | "Manual";
  kind: FormulaKind; // bmr: calcula TMB (GET = TMB × FA × FI); tee: calcula o GET direto
  needs?: ("leanMass" | "gestationalWeeks" | "postpartumMonths" | "manualKcal" | "pocket")[];
  activity: (ctx: Pick<EnergyContext, "sex" | "age">) => ActivityOption[];
  compute: (ctx: EnergyContext, activity: number) => number | null;
  reference: string;
}

// ---------- Fatores de atividade ----------

const STANDARD_ACTIVITY: ActivityOption[] = [
  { value: 1, label: "Não utilizar (1,0)" },
  { value: 1.2, label: "Sedentário (1,2)" },
  { value: 1.375, label: "Levemente ativo (1,375)" },
  { value: 1.55, label: "Moderadamente ativo (1,55)" },
  { value: 1.725, label: "Muito ativo (1,725)" },
  { value: 1.9, label: "Extremamente ativo (1,9)" },
];

const FAO_ACTIVITY: ActivityOption[] = [
  { value: 1, label: "Não utilizar (1,0)" },
  { value: 1.55, label: "Leve (1,55)" },
  { value: 1.85, label: "Moderada (1,85)" },
  { value: 2.2, label: "Intensa (2,2)" },
];

const NONE_ACTIVITY: ActivityOption[] = [{ value: 1, label: "Não se aplica" }];

/** Coeficientes de atividade física (PA) do IOM 2005. */
const eer2005Activity = (sex: Sex, child: boolean): ActivityOption[] => {
  const v = child
    ? sex === "masculino" ? [1, 1.13, 1.26, 1.42] : [1, 1.16, 1.31, 1.56]
    : sex === "masculino" ? [1, 1.11, 1.25, 1.48] : [1, 1.12, 1.27, 1.45];
  return ["Sedentário", "Pouco ativo", "Ativo", "Muito ativo"].map((l, i) => ({ value: v[i], label: `${l} (PA ${v[i].toFixed(2).replace(".", ",")})` }));
};

/** Níveis de atividade da EER 2023 (NASEM): o número é o nível, não um multiplicador. */
const EER2023_LEVELS: ActivityOption[] = [
  { value: 1, label: "Inativo (PAL 1,0–1,39)" },
  { value: 2, label: "Pouco ativo (PAL 1,4–1,59)" },
  { value: 3, label: "Ativo (PAL 1,6–1,89)" },
  { value: 4, label: "Muito ativo (PAL 1,9–2,5)" },
];

// ---------- EER 2023 (NASEM, Dietary Reference Intakes for Energy) ----------

function eer2023Adult(sex: Sex, age: number, h: number, w: number, level: number): number | null {
  const m: Record<number, number[]> = { 1: [753.07, 6.5, 14.1], 2: [581.47, 8.3, 14.94], 3: [1004.82, 6.52, 15.91], 4: [-517.88, 15.61, 19.11] };
  const f: Record<number, number[]> = { 1: [584.9, 5.72, 11.71], 2: [575.77, 6.6, 12.14], 3: [710.25, 6.54, 12.34], 4: [511.83, 9.07, 12.56] };
  const c = (sex === "masculino" ? m : f)[level];
  if (!c) return null;
  const ageCoef = sex === "masculino" ? 10.83 : 7.01;
  return c[0] - ageCoef * age + c[1] * h + c[2] * w;
}

/** 3 a 18 anos. Inclui o custo de crescimento (depósito de energia). */
function eer2023Child(sex: Sex, age: number, h: number, w: number, level: number): number | null {
  const i = level - 1;
  if (i < 0 || i > 3) return null;
  let base: number;
  if (sex === "masculino") {
    base = [-447.51, 19.12, -388.19, -671.75][i] + 3.68 * age + [13.01, 8.62, 12.66, 15.38][i] * h + [13.15, 20.28, 20.46, 23.25][i] * w;
  } else {
    base = [55.59, -297.54, -189.55, -709.59][i] - 22.25 * age + [8.43, 12.77, 11.74, 18.22][i] * h + [17.07, 14.73, 18.34, 14.25][i] * w;
  }
  const deposit = age >= 14 ? 20 : sex === "masculino" ? (age < 4 ? 20 : age < 9 ? 15 : 25) : (age < 4 ? 15 : age < 9 ? 15 : 30);
  return base + deposit;
}

// ---------- Tabelas por faixa etária ----------

/** FAO/WHO/UNU (1985). */
function faoWho(sex: Sex, age: number, w: number): number {
  const t = sex === "masculino"
    ? [[3, 60.9, -54], [10, 22.7, 495], [18, 17.5, 651], [30, 15.3, 679], [60, 11.6, 879], [200, 13.5, 487]]
    : [[3, 61, -51], [10, 22.5, 499], [18, 12.2, 746], [30, 14.7, 496], [60, 8.7, 829], [200, 10.5, 596]];
  const [, a, b] = t.find((r) => age < r[0])!;
  return a * w + b;
}

/** Henry (2005), Oxford, apenas peso. */
function henryOxford(sex: Sex, age: number, w: number): number {
  const t = sex === "masculino"
    ? [[3, 61, -33.7], [10, 23.3, 514], [18, 18.4, 581], [30, 16, 545], [60, 14.2, 593], [200, 13.5, 514]]
    : [[3, 58.9, -23.1], [10, 20.1, 507], [18, 11.1, 761], [30, 13.1, 558], [60, 9.74, 694], [200, 10.1, 569]];
  const [, a, b] = t.find((r) => age < r[0])!;
  return a * w + b;
}

/** Schofield (1985), peso e altura (m), até 18 anos. */
function schofieldWeightHeight(sex: Sex, age: number, w: number, hM: number): number | null {
  if (age >= 18) return null;
  if (sex === "masculino") {
    if (age < 3) return 0.167 * w + 1517.4 * hM - 617.6;
    if (age < 10) return 19.59 * w + 130.3 * hM + 414.9;
    return 16.25 * w + 137.2 * hM + 515.5;
  }
  if (age < 3) return 16.252 * w + 1023.2 * hM - 413.5;
  if (age < 10) return 16.969 * w + 161.8 * hM + 371.2;
  return 8.365 * w + 465 * hM + 200;
}

// ---------- Catálogo de fórmulas ----------

export const FORMULAS: Formula[] = [
  {
    id: "mifflin", label: "Mifflin-St Jeor (1990)", group: "Adultos", kind: "bmr",
    activity: () => STANDARD_ACTIVITY,
    compute: (c) => 10 * c.weightKg + 6.25 * c.heightCm - 5 * c.age + (c.sex === "masculino" ? 5 : -161),
    reference: "Mifflin MD et al. Am J Clin Nutr 1990;51:241-7.",
  },
  {
    id: "harris1919", label: "Harris-Benedict (1919)", group: "Adultos", kind: "bmr",
    activity: () => STANDARD_ACTIVITY,
    compute: (c) => c.sex === "masculino"
      ? 66.473 + 13.7516 * c.weightKg + 5.0033 * c.heightCm - 6.755 * c.age
      : 655.0955 + 9.5634 * c.weightKg + 1.8496 * c.heightCm - 4.6756 * c.age,
    reference: "Harris JA, Benedict FG. Carnegie Institution, 1919.",
  },
  {
    id: "harris1984", label: "Harris-Benedict revisada (Roza & Shizgal, 1984)", group: "Adultos", kind: "bmr",
    activity: () => STANDARD_ACTIVITY,
    compute: (c) => c.sex === "masculino"
      ? 88.362 + 13.397 * c.weightKg + 4.799 * c.heightCm - 5.677 * c.age
      : 447.593 + 9.247 * c.weightKg + 3.098 * c.heightCm - 4.33 * c.age,
    reference: "Roza AM, Shizgal HM. Am J Clin Nutr 1984;40:168-82.",
  },
  {
    id: "fao1985", label: "FAO/OMS/UNU (1985)", group: "Adultos", kind: "bmr",
    activity: () => FAO_ACTIVITY,
    compute: (c) => faoWho(c.sex, c.age, c.weightKg),
    reference: "FAO/WHO/UNU. Energy and protein requirements. Technical Report 724, 1985.",
  },
  {
    id: "henry2005", label: "Henry / Oxford (2005)", group: "Adultos", kind: "bmr",
    activity: () => STANDARD_ACTIVITY,
    compute: (c) => henryOxford(c.sex, c.age, c.weightKg),
    reference: "Henry CJK. Public Health Nutr 2005;8(7A):1133-52.",
  },
  {
    id: "cunningham", label: "Cunningham (1980), por massa magra", group: "Adultos", kind: "bmr", needs: ["leanMass"],
    activity: () => STANDARD_ACTIVITY,
    compute: (c) => (c.leanMassKg ? 500 + 22 * c.leanMassKg : null),
    reference: "Cunningham JJ. Am J Clin Nutr 1980;33:2372-4.",
  },
  {
    id: "katch", label: "Katch-McArdle, por massa magra", group: "Adultos", kind: "bmr", needs: ["leanMass"],
    activity: () => STANDARD_ACTIVITY,
    compute: (c) => (c.leanMassKg ? 370 + 21.6 * c.leanMassKg : null),
    reference: "McArdle WD, Katch FI, Katch VL. Exercise Physiology, 1996.",
  },
  {
    id: "tinsley_weight", label: "Tinsley (2018), por peso (atletas)", group: "Adultos", kind: "bmr",
    activity: () => STANDARD_ACTIVITY,
    compute: (c) => 24.8 * c.weightKg + 10,
    reference: "Tinsley GM et al. Int J Sport Nutr Exerc Metab 2019;29:397-405.",
  },
  {
    id: "tinsley_lean", label: "Tinsley (2018), por massa magra (atletas)", group: "Adultos", kind: "bmr", needs: ["leanMass"],
    activity: () => STANDARD_ACTIVITY,
    compute: (c) => (c.leanMassKg ? 25.9 * c.leanMassKg + 284 : null),
    reference: "Tinsley GM et al. Int J Sport Nutr Exerc Metab 2019;29:397-405.",
  },
  {
    id: "eer2005", label: "EER IOM (2005), adultos", group: "Adultos", kind: "tee",
    activity: (c) => eer2005Activity(c.sex, false),
    compute: (c, pa) => {
      const h = c.heightCm / 100;
      return c.sex === "masculino"
        ? 662 - 9.53 * c.age + pa * (15.91 * c.weightKg + 539.6 * h)
        : 354 - 6.91 * c.age + pa * (9.36 * c.weightKg + 726 * h);
    },
    reference: "Institute of Medicine. Dietary Reference Intakes for Energy, 2005.",
  },
  {
    id: "eer2023", label: "EER NASEM (2023), adultos", group: "Adultos", kind: "tee",
    activity: () => EER2023_LEVELS,
    compute: (c, level) => (c.age >= 19 ? eer2023Adult(c.sex, c.age, c.heightCm, c.weightKg, level) : null),
    reference: "National Academies. Dietary Reference Intakes for Energy, 2023.",
  },
  {
    id: "schofield", label: "Schofield (1985), peso e altura", group: "Crianças e adolescentes", kind: "bmr",
    activity: () => STANDARD_ACTIVITY,
    compute: (c) => schofieldWeightHeight(c.sex, c.age, c.weightKg, c.heightCm / 100),
    reference: "Schofield WN. Hum Nutr Clin Nutr 1985;39 Suppl 1:5-41.",
  },
  {
    id: "eer2005_child", label: "EER IOM (2005), 3 a 18 anos", group: "Crianças e adolescentes", kind: "tee",
    activity: (c) => eer2005Activity(c.sex, true),
    compute: (c, pa) => {
      if (c.age < 3 || c.age >= 19) return null;
      const h = c.heightCm / 100;
      const deposit = c.age < 9 ? 20 : 25;
      return c.sex === "masculino"
        ? 88.5 - 61.9 * c.age + pa * (26.7 * c.weightKg + 903 * h) + deposit
        : 135.3 - 30.8 * c.age + pa * (10 * c.weightKg + 934 * h) + deposit;
    },
    reference: "Institute of Medicine. Dietary Reference Intakes for Energy, 2005.",
  },
  {
    id: "eer2023_child", label: "EER NASEM (2023), 3 a 18 anos", group: "Crianças e adolescentes", kind: "tee",
    activity: () => EER2023_LEVELS,
    compute: (c, level) => (c.age >= 3 && c.age < 19 ? eer2023Child(c.sex, c.age, c.heightCm, c.weightKg, level) : null),
    reference: "National Academies. Dietary Reference Intakes for Energy, 2023.",
  },
  {
    id: "eer2023_pregnancy", label: "EER NASEM (2023), gestantes (2º e 3º trimestres)", group: "Gestação e lactação", kind: "tee", needs: ["gestationalWeeks"],
    activity: () => EER2023_LEVELS,
    compute: (c, level) => {
      const ga = c.gestationalWeeks;
      const i = level - 1;
      if (!ga || ga <= 13 || i < 0 || i > 3) return null;
      const deposition = { baixo_peso: 300, adequado: 200, sobrepeso: 150, obesidade: -50 }[c.prePregnancyBmiClass ?? "adequado"];
      return [1131.2, 693.35, -223.84, -779.72][i] - 2.04 * c.age + [0.34, 5.73, 13.23, 18.45][i] * c.heightCm + [12.15, 10.2, 8.15, 8.73][i] * c.weightKg + 9.16 * ga + deposition;
    },
    reference: "National Academies. Dietary Reference Intakes for Energy, 2023.",
  },
  {
    id: "eer2023_lactation", label: "EER NASEM (2023), lactantes", group: "Gestação e lactação", kind: "tee", needs: ["postpartumMonths"],
    activity: () => EER2023_LEVELS,
    compute: (c, level) => {
      const mo = c.postpartumMonths;
      if (mo === undefined || mo < 0 || mo > 12) return null;
      const base = c.age >= 19 ? eer2023Adult("feminino", c.age, c.heightCm, c.weightKg, level) : eer2023Child("feminino", c.age, c.heightCm, c.weightKg, level);
      if (base === null) return null;
      return base + (mo <= 6 ? 540 - 140 : 380);
    },
    reference: "National Academies. Dietary Reference Intakes for Energy, 2023.",
  },
  {
    id: "manual_bmr", label: "TMB informada manualmente", group: "Manual", kind: "bmr", needs: ["manualKcal"],
    activity: () => STANDARD_ACTIVITY,
    compute: (c) => c.manualKcal ?? null,
    reference: "Valor medido (ex.: calorimetria indireta) ou de outra fonte.",
  },
  {
    id: "manual_tee", label: "GET informado manualmente", group: "Manual", kind: "tee", needs: ["manualKcal"],
    activity: () => NONE_ACTIVITY,
    compute: (c) => c.manualKcal ?? null,
    reference: "Valor definido pelo profissional.",
  },
  {
    id: "pocket", label: "Fórmula de bolso (g/kg de macronutrientes)", group: "Manual", kind: "tee", needs: ["pocket"],
    activity: () => NONE_ACTIVITY,
    compute: (c) => (c.pocket ? c.weightKg * (c.pocket.proteinGPerKg * 4 + c.pocket.carbGPerKg * 4 + c.pocket.fatGPerKg * 9) : null),
    reference: "Proteína e carboidrato 4 kcal/g; lipídio 9 kcal/g.",
  },
];

export const getFormula = (id: string) => FORMULAS.find((f) => f.id === id);

// ---------- Fator injúria ----------

export const INJURY_FACTORS: { value: number; label: string }[] = [
  { value: 1, label: "Não utilizar / paciente não complicado (1,0)" },
  { value: 1.1, label: "Pós-operatório de câncer / cirurgia eletiva (1,1)" },
  { value: 1.2, label: "Fratura / pequena cirurgia (1,2)" },
  { value: 1.25, label: "Pós-operatório geral / queimadura até 20% (1,25)" },
  { value: 1.27, label: "Câncer / fraturas múltiplas (1,27)" },
  { value: 1.3, label: "Sepse / insuficiência renal aguda (1,3)" },
  { value: 1.32, label: "Infecção grave (1,32)" },
  { value: 1.35, label: "Pós-op. cirurgia cardíaca ou torácica / transplante de fígado (1,35)" },
  { value: 1.4, label: "Peritonite / insuficiência cardíaca (1,4)" },
  { value: 1.42, label: "Insuficiência hepática (1,42)" },
  { value: 1.5, label: "Desnutrição grave / multitrauma (1,5)" },
  { value: 1.55, label: "Pancreatite (1,55)" },
  { value: 1.6, label: "Multitrauma com sepse (1,6)" },
  { value: 1.7, label: "Queimadura 30–50% (1,7)" },
  { value: 1.8, label: "Queimadura 50–70% (1,8)" },
  { value: 2, label: "Queimadura 70–90% (2,0)" },
  { value: 2.1, label: "Queimadura acima de 90% (2,1)" },
  { value: 0.9, label: "Jejum / doença cardiopulmonar (0,9)" },
];

// ---------- Ajustes ----------

/** Atividades com MET do Compêndio de Atividades Físicas (Ainsworth et al., 2011/2024). */
export const COMMON_ACTIVITIES: { label: string; met: number }[] = [
  { label: "Caminhada leve (4 km/h)", met: 3.0 },
  { label: "Caminhada rápida (5,6 km/h)", met: 4.3 },
  { label: "Corrida (8 km/h)", met: 8.3 },
  { label: "Corrida (10 km/h)", met: 9.8 },
  { label: "Ciclismo lazer (< 16 km/h)", met: 4.0 },
  { label: "Ciclismo moderado (19–22 km/h)", met: 8.0 },
  { label: "Bicicleta ergométrica moderada", met: 6.8 },
  { label: "Musculação moderada", met: 3.5 },
  { label: "Musculação intensa", met: 6.0 },
  { label: "Treino funcional / circuito", met: 8.0 },
  { label: "Natação moderada", met: 5.8 },
  { label: "Hidroginástica", met: 5.3 },
  { label: "Pilates", met: 3.0 },
  { label: "Yoga (hatha)", met: 2.5 },
  { label: "Dança (aeróbica)", met: 7.3 },
  { label: "Futebol recreativo", met: 7.0 },
  { label: "Vôlei recreativo", met: 4.0 },
  { label: "Tênis (simples)", met: 8.0 },
  { label: "Lutas (jiu-jítsu, judô)", met: 10.3 },
  { label: "Crossfit / HIIT", met: 8.0 },
  { label: "Alongamento leve", met: 2.3 },
];

export interface MetActivity { label: string; met: number; minutesPerDay: number }

/**
 * Gasto adicional líquido por atividade física: (MET − 1) × kg × horas.
 * Desconta o MET de repouso, que já está na TMB.
 */
export function metExtraKcal(activities: MetActivity[], weightKg: number): number {
  return activities.reduce((sum, a) => sum + Math.max(0, a.met - 1) * weightKg * (a.minutesPerDay / 60), 0);
}

/** Programação de peso (VENTA): 7.700 kcal por kg de tecido adiposo. Positivo = ganho. */
export const KCAL_PER_KG_ADIPOSE = 7700;
export function weightProgramKcalPerDay(currentKg: number, targetKg: number, days: number): number {
  if (!days || days <= 0) return 0;
  const v = ((targetKg - currentKg) * KCAL_PER_KG_ADIPOSE) / days;
  return Number.isFinite(v) ? v : 0;
}

/** Adicional por trimestre (IOM 2005): 0 / +340 / +452 kcal. */
export function pregnancyExtraByTrimester(weeks: number): number {
  if (weeks <= 13) return 0;
  if (weeks <= 27) return 340;
  return 452;
}

// ---------- Resultado ----------

export interface EnergyInputs {
  formulaId: string;
  activity: number;
  injury: number;
  metActivities: MetActivity[];
  weightProgram?: { targetKg: number; days: number } | null;
  pregnancyExtraKcal?: number;
}

export interface EnergyResult {
  bmr: number | null; // null quando a fórmula calcula o GET direto
  baseTee: number | null; // antes dos adicionais
  metKcal: number;
  programKcal: number;
  pregnancyKcal: number;
  tee: number | null;
  teePerKg: number | null;
  error?: string;
}

export function computeEnergy(ctx: EnergyContext, inputs: EnergyInputs): EnergyResult {
  const formula = getFormula(inputs.formulaId);
  const metKcal = metExtraKcal(inputs.metActivities, ctx.weightKg);
  const programKcal = inputs.weightProgram ? weightProgramKcalPerDay(ctx.weightKg, inputs.weightProgram.targetKg, inputs.weightProgram.days) : 0;
  // As EER de gestante e de lactante já incluem o adicional: não somar de novo
  const pregnancyKcal = inputs.formulaId === "eer2023_pregnancy" || inputs.formulaId === "eer2023_lactation" ? 0 : inputs.pregnancyExtraKcal ?? 0;
  const empty = { bmr: null, baseTee: null, metKcal, programKcal, pregnancyKcal, tee: null, teePerKg: null };
  if (!formula) return { ...empty, error: "Fórmula desconhecida." };
  if (!(ctx.weightKg > 0) || !(ctx.heightCm > 0)) return { ...empty, error: "Informe peso e altura." };
  if (formula.needs?.includes("leanMass") && !ctx.leanMassKg) return { ...empty, error: "Esta fórmula precisa da massa livre de gordura." };

  const raw = formula.compute(ctx, inputs.activity);
  if (raw === null || !Number.isFinite(raw)) return { ...empty, error: "A fórmula não se aplica a este paciente ou faltam dados." };

  const injury = inputs.injury || 1;
  const bmr = formula.kind === "bmr" ? raw : null;
  const baseTee = formula.kind === "bmr" ? raw * (inputs.activity || 1) * injury : raw * injury;
  const tee = baseTee + metKcal + programKcal + pregnancyKcal;
  return {
    bmr: bmr === null ? null : Math.round(bmr),
    baseTee: Math.round(baseTee),
    metKcal: Math.round(metKcal),
    programKcal: Math.round(programKcal),
    pregnancyKcal: Math.round(pregnancyKcal),
    tee: Math.round(tee),
    teePerKg: Math.round((tee / ctx.weightKg) * 10) / 10,
  };
}
