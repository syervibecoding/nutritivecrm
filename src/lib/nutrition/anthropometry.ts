// Antropometria de adultos e idosos.
// Fórmulas científicas publicadas; referências ao lado de cada função.

export type Sex = "feminino" | "masculino";

export type SkinfoldKey =
  | "triceps" | "biceps" | "subscapular" | "midaxillary" | "chest"
  | "suprailiac" | "abdominal" | "thigh" | "calf" | "supraspinale";

export type CircumferenceKey =
  | "neck" | "chest" | "shoulder" | "waist" | "abdomen" | "hip"
  | "relaxedArm" | "contractedArm" | "forearm" | "proximalThigh" | "medialThigh" | "distalThigh" | "calf";

export type DiameterKey = "humerus" | "wrist" | "femur";

export type BioimpedanceKey =
  | "fatPercent" | "fatMassKg" | "musclePercent" | "muscleMassKg" | "leanMassKg"
  | "boneMassKg" | "visceralFat" | "bodyWater" | "metabolicAge";

export interface AdultMeasures {
  weightKg?: number;
  heightCm?: number;
  sittingHeightCm?: number;
  kneeHeightCm?: number;
  skinfolds?: Partial<Record<SkinfoldKey, number>>; // mm
  circumferences?: Partial<Record<CircumferenceKey, number>>; // cm
  diameters?: Partial<Record<DiameterKey, number>>; // cm
  bioimpedance?: Partial<Record<BioimpedanceKey, number>>;
}

export type SkinfoldProtocol = "nenhum" | "pollock3" | "pollock7" | "guedes" | "petroski" | "durnin" | "faulkner";
export type DensityEquation = "siri" | "brozek";

export const SKINFOLD_LABELS: Record<SkinfoldKey, string> = {
  triceps: "Tricipital",
  biceps: "Bicipital",
  subscapular: "Subescapular",
  midaxillary: "Axilar média",
  chest: "Torácica (peitoral)",
  suprailiac: "Suprailíaca",
  abdominal: "Abdominal",
  thigh: "Coxa",
  calf: "Panturrilha medial",
  supraspinale: "Supraespinhal",
};

export const CIRCUMFERENCE_LABELS: Record<CircumferenceKey, string> = {
  neck: "Pescoço",
  chest: "Tórax",
  shoulder: "Ombro",
  waist: "Cintura",
  abdomen: "Abdômen",
  hip: "Quadril",
  relaxedArm: "Braço relaxado",
  contractedArm: "Braço contraído",
  forearm: "Antebraço",
  proximalThigh: "Coxa proximal",
  medialThigh: "Coxa medial",
  distalThigh: "Coxa distal",
  calf: "Panturrilha",
};

export const DIAMETER_LABELS: Record<DiameterKey, string> = {
  humerus: "Úmero (biepicondiliano)",
  wrist: "Punho (biestiloide)",
  femur: "Fêmur (biepicondiliano)",
};

export const BIOIMPEDANCE_LABELS: Record<BioimpedanceKey, string> = {
  fatPercent: "% de gordura",
  fatMassKg: "Massa de gordura (kg)",
  musclePercent: "% de massa muscular",
  muscleMassKg: "Massa muscular (kg)",
  leanMassKg: "Massa livre de gordura (kg)",
  boneMassKg: "Massa óssea (kg)",
  visceralFat: "Gordura visceral (índice)",
  bodyWater: "Água corporal",
  metabolicAge: "Idade metabólica (anos)",
};

export const PROTOCOL_LABELS: Record<SkinfoldProtocol, string> = {
  nenhum: "Nenhum (só somatório)",
  pollock3: "Jackson & Pollock, 3 dobras",
  pollock7: "Jackson & Pollock, 7 dobras",
  guedes: "Guedes (1994)",
  petroski: "Petroski (1995)",
  durnin: "Durnin & Womersley (1974)",
  faulkner: "Faulkner (1968)",
};

/** Dobras exigidas por protocolo e sexo. */
export function requiredSkinfolds(protocol: SkinfoldProtocol, sex: Sex): SkinfoldKey[] {
  const f = sex === "feminino";
  switch (protocol) {
    case "pollock7": return ["triceps", "subscapular", "thigh", "midaxillary", "suprailiac", "chest", "abdominal"];
    case "pollock3": return f ? ["triceps", "thigh", "suprailiac"] : ["chest", "abdominal", "thigh"];
    case "guedes": return f ? ["subscapular", "thigh", "suprailiac"] : ["triceps", "abdominal", "suprailiac"];
    case "petroski": return f ? ["midaxillary", "thigh", "suprailiac", "calf"] : ["triceps", "subscapular", "suprailiac", "calf"];
    case "durnin": return ["triceps", "subscapular", "biceps", "suprailiac"];
    case "faulkner": return ["triceps", "subscapular", "abdominal", "suprailiac"];
    default: return [];
  }
}

const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Datas "aaaa-mm-dd" são lidas no fuso local (new Date lê como UTC e voltaria um dia no Brasil). */
const toDate = (d: string | Date) => (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T12:00:00`) : new Date(d));

/** Idade em anos completos numa data de referência. */
export function ageInYears(birthDate: string | Date, at: string | Date = new Date()): number {
  const b = toDate(birthDate);
  const r = toDate(at);
  let age = r.getFullYear() - b.getFullYear();
  const m = r.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && r.getDate() < b.getDate())) age--;
  return age;
}

/** Idade em meses completos numa data de referência. */
export function ageInMonths(birthDate: string | Date, at: string | Date = new Date()): number {
  const b = toDate(birthDate);
  const r = toDate(at);
  let months = (r.getFullYear() - b.getFullYear()) * 12 + (r.getMonth() - b.getMonth());
  if (r.getDate() < b.getDate()) months--;
  return months;
}

// ---------- IMC ----------

export function bmi(weightKg: number, heightCm: number): number {
  const h = heightCm / 100;
  return round(weightKg / (h * h), 1);
}

/** OMS (< 60 anos) e Lipschitz (1994) para idosos. */
export function bmiClassification(value: number, age: number): string {
  if (age >= 60) {
    if (value < 22) return "Baixo peso";
    if (value < 27) return "Peso adequado";
    return "Sobrepeso";
  }
  if (value < 18.5) return "Baixo peso";
  if (value < 25) return "Eutrofia";
  if (value < 30) return "Sobrepeso";
  if (value < 35) return "Obesidade grau I";
  if (value < 40) return "Obesidade grau II";
  return "Obesidade grau III";
}

/** Faixa de peso correspondente ao IMC adequado para a idade. */
export function idealWeightRange(heightCm: number, age: number): [number, number] {
  const h2 = (heightCm / 100) ** 2;
  return age >= 60 ? [round(22 * h2), round(27 * h2)] : [round(18.5 * h2), round(24.9 * h2)];
}

// ---------- Estimativas para pacientes acamados (Chumlea) ----------

/** Chumlea, Roche & Steinbaugh (1985): estatura pela altura do joelho. */
export function estimateHeightFromKnee(kneeHeightCm: number, age: number, sex: Sex): number {
  return round(sex === "masculino" ? 64.19 - 0.04 * age + 2.02 * kneeHeightCm : 84.88 - 0.24 * age + 1.83 * kneeHeightCm);
}

/** Chumlea et al. (1988): peso por circunferência do braço, panturrilha, DC subescapular e altura do joelho. */
export function estimateWeightChumlea(p: { armCm: number; calfCm: number; subscapularMm: number; kneeHeightCm: number }, sex: Sex): number {
  return round(sex === "masculino"
    ? 1.73 * p.armCm + 0.98 * p.calfCm + 0.37 * p.subscapularMm + 1.16 * p.kneeHeightCm - 81.69
    : 0.98 * p.armCm + 1.27 * p.calfCm + 0.4 * p.subscapularMm + 0.87 * p.kneeHeightCm - 62.35);
}

// ---------- Dobras cutâneas ----------

export function skinfoldSum(folds: Partial<Record<SkinfoldKey, number>>, keys: SkinfoldKey[]): number | null {
  let sum = 0;
  for (const k of keys) {
    const v = folds[k];
    if (!isNum(v) || v <= 0) return null;
    sum += v;
  }
  return sum;
}

/** Durnin & Womersley (1974): constantes por faixa etária para o log do somatório de 4 dobras. */
function durninConstants(age: number, sex: Sex): [number, number] {
  if (sex === "masculino") {
    if (age < 17) return [1.1533, 0.0643];
    if (age < 20) return [1.162, 0.063];
    if (age < 30) return [1.1631, 0.0632];
    if (age < 40) return [1.1422, 0.0544];
    if (age < 50) return [1.162, 0.07];
    return [1.1715, 0.0779];
  }
  if (age < 17) return [1.1369, 0.0598];
  if (age < 20) return [1.1549, 0.0678];
  if (age < 30) return [1.1599, 0.0717];
  if (age < 40) return [1.1423, 0.0632];
  if (age < 50) return [1.1333, 0.0612];
  return [1.1339, 0.0645];
}

/** Densidade corporal (g/mL) pelo protocolo. Faulkner não usa densidade. */
export function bodyDensity(protocol: SkinfoldProtocol, sum: number, age: number, sex: Sex): number | null {
  const f = sex === "feminino";
  const log = Math.log10(sum);
  switch (protocol) {
    case "pollock7":
      return f
        ? 1.097 - 0.00046971 * sum + 0.00000056 * sum ** 2 - 0.00012828 * age
        : 1.112 - 0.00043499 * sum + 0.00000055 * sum ** 2 - 0.00028826 * age;
    case "pollock3":
      return f
        ? 1.0994921 - 0.0009929 * sum + 0.0000023 * sum ** 2 - 0.0001392 * age
        : 1.10938 - 0.0008267 * sum + 0.0000016 * sum ** 2 - 0.0002574 * age;
    case "guedes":
      return f ? 1.1665 - 0.07063 * log : 1.1714 - 0.0671 * log;
    case "petroski":
      return f
        ? 1.1954713 - 0.07513507 * log - 0.00041072 * age
        : 1.10726863 - 0.00081201 * sum + 0.00000212 * sum ** 2 - 0.00041761 * age;
    case "durnin": {
      const [c, m] = durninConstants(age, sex);
      return c - m * log;
    }
    default:
      return null;
  }
}

/** Siri (1961) ou Brozek et al. (1963). */
export function fatPercentFromDensity(density: number, eq: DensityEquation): number {
  return eq === "siri" ? (4.95 / density - 4.5) * 100 : (4.57 / density - 4.142) * 100;
}

// ---------- Classificações ----------

const FAT_BANDS: Record<Sex, { maxAge: number; limits: number[] }[]> = {
  feminino: [
    { maxAge: 25, limits: [13, 16, 19, 22, 25, 28, 31] },
    { maxAge: 35, limits: [14, 16, 20, 23, 25, 29, 33] },
    { maxAge: 45, limits: [16, 19, 23, 26, 29, 32, 36] },
    { maxAge: 55, limits: [17, 21, 25, 28, 31, 34, 38] },
    { maxAge: 200, limits: [18, 22, 26, 29, 32, 35, 38] },
  ],
  masculino: [
    { maxAge: 25, limits: [4, 6, 10, 13, 16, 20, 24] },
    { maxAge: 35, limits: [8, 11, 15, 18, 20, 22, 24] },
    { maxAge: 45, limits: [10, 14, 18, 21, 23, 25, 29] },
    { maxAge: 55, limits: [12, 16, 20, 23, 25, 27, 30] },
    { maxAge: 200, limits: [13, 18, 21, 23, 25, 27, 30] },
  ],
};
const FAT_LABELS = ["Muito baixa", "Excelente", "Adequada", "Levemente elevada", "Moderadamente alta", "Alta", "Muito alta", "Excessivamente alta"];

/** Pollock & Wilmore (1993), 16 anos ou mais. Acima de 65 usa a última faixa. */
export function fatPercentClassification(fatPercent: number, age: number, sex: Sex): { label: string; ideal: [number, number] } | null {
  if (age < 16) return null;
  const band = FAT_BANDS[sex].find((b) => age <= b.maxAge)!;
  const idx = band.limits.findIndex((l) => fatPercent <= l);
  const ideal: [number, number] = [band.limits[0], band.limits[2]];
  return { label: FAT_LABELS[idx === -1 ? 7 : idx], ideal };
}

/** P50 da circunferência muscular do braço (cm), Frisancho (1981). Chave = idade inicial da faixa. */
const CMB_P50: { age: number; f: number; m: number }[] = [
  { age: 1, f: 12.4, m: 12.7 }, { age: 2, f: 12.6, m: 13.0 }, { age: 3, f: 13.2, m: 13.7 },
  { age: 4, f: 13.6, m: 14.1 }, { age: 5, f: 14.2, m: 14.7 }, { age: 6, f: 14.5, m: 15.1 },
  { age: 7, f: 15.1, m: 16.0 }, { age: 8, f: 16.0, m: 16.2 }, { age: 9, f: 16.7, m: 17.0 },
  { age: 10, f: 17.0, m: 18.0 }, { age: 11, f: 18.1, m: 18.3 }, { age: 12, f: 19.1, m: 19.5 },
  { age: 13, f: 19.8, m: 21.1 }, { age: 14, f: 20.1, m: 22.1 }, { age: 15, f: 20.2, m: 23.7 },
  { age: 16, f: 20.2, m: 24.9 }, { age: 17, f: 20.5, m: 25.8 }, { age: 18, f: 20.2, m: 26.4 },
  { age: 19, f: 20.7, m: 27.3 }, { age: 26, f: 21.2, m: 27.9 }, { age: 36, f: 21.8, m: 28.6 },
  { age: 46, f: 22.0, m: 28.1 }, { age: 56, f: 22.5, m: 27.8 }, { age: 66, f: 22.5, m: 26.8 },
];

/** CMB = CB − π × DCT(cm). */
export function armMuscleCircumference(armCm: number, tricepsMm: number): number {
  return round(armCm - Math.PI * (tricepsMm / 10), 1);
}

export function armMuscleAdequacy(cmbCm: number, age: number, sex: Sex): { percent: number; label: string } | null {
  if (age < 1) return null;
  const row = [...CMB_P50].reverse().find((r) => age >= r.age)!;
  const percent = round((cmbCm / (sex === "feminino" ? row.f : row.m)) * 100, 0);
  const label = percent < 70 ? "Desnutrição grave" : percent < 80 ? "Desnutrição moderada" : percent < 90 ? "Desnutrição leve" : "Eutrofia";
  return { percent, label };
}

/** Bray & Gray (1988). A partir de 70 anos usa a faixa de 60–69. */
export function waistHipRisk(ratio: number, age: number, sex: Sex): string {
  const table = sex === "masculino"
    ? [[29, 0.83, 0.89, 0.94], [39, 0.84, 0.91, 0.96], [49, 0.88, 0.96, 1.0], [59, 0.9, 0.97, 1.02], [200, 0.91, 0.99, 1.03]]
    : [[29, 0.71, 0.78, 0.82], [39, 0.72, 0.79, 0.84], [49, 0.73, 0.8, 0.87], [59, 0.74, 0.82, 0.88], [200, 0.76, 0.84, 0.9]];
  const [, mod, high, veryHigh] = table.find((r) => age <= r[0])!;
  if (ratio >= veryHigh) return "Muito alto";
  if (ratio >= high) return "Alto";
  if (ratio >= mod) return "Moderado";
  return "Baixo";
}

// ---------- Fracionamento corporal ----------

/** Von Döbeln modificada por Rocha (1975). Diâmetros em cm. */
export function boneMass(heightCm: number, wristCm: number, femurCm: number): number {
  const h = heightCm / 100;
  return round(3.02 * (h * h * (wristCm / 100) * (femurCm / 100) * 400) ** 0.712, 2);
}

/** Würch (1974). */
export function residualMass(weightKg: number, sex: Sex): number {
  return round(weightKg * (sex === "masculino" ? 0.241 : 0.209), 2);
}

// ---------- Resultado consolidado ----------

export interface AdultResults {
  age: number;
  bmi?: number;
  bmiClass?: string;
  idealWeight?: [number, number];
  waistHipRatio?: number;
  waistHipRisk?: string;
  waistHeightRatio?: number;
  armMuscleCircumference?: number;
  armMuscleAdequacy?: { percent: number; label: string } | null;
  skinfoldSum?: number;
  totalSkinfoldSum?: number;
  density?: number;
  fatPercent?: number;
  fatClass?: { label: string; ideal: [number, number] } | null;
  fatMassKg?: number;
  leanMassKg?: number;
  boneMassKg?: number;
  residualMassKg?: number;
  muscleMassKg?: number;
  missingSkinfolds?: SkinfoldKey[];
  bioFatClass?: { label: string; ideal: [number, number] } | null;
}

export function computeAdult(m: AdultMeasures, sex: Sex, age: number, protocol: SkinfoldProtocol, eq: DensityEquation): AdultResults {
  const r: AdultResults = { age };
  const w = m.weightKg, h = m.heightCm;
  const folds = m.skinfolds ?? {};
  const circ = m.circumferences ?? {};
  const diam = m.diameters ?? {};

  if (isNum(w) && isNum(h) && w > 0 && h > 0) {
    r.bmi = bmi(w, h);
    r.bmiClass = bmiClassification(r.bmi, age);
    r.idealWeight = idealWeightRange(h, age);
  }
  if (isNum(circ.waist) && isNum(circ.hip) && circ.hip > 0) {
    r.waistHipRatio = round(circ.waist / circ.hip, 2);
    r.waistHipRisk = waistHipRisk(r.waistHipRatio, age, sex);
  }
  if (isNum(circ.waist) && isNum(h) && h > 0) r.waistHeightRatio = round(circ.waist / h, 2);
  if (isNum(circ.relaxedArm) && isNum(folds.triceps)) {
    r.armMuscleCircumference = armMuscleCircumference(circ.relaxedArm, folds.triceps);
    r.armMuscleAdequacy = armMuscleAdequacy(r.armMuscleCircumference, age, sex);
  }

  const all = Object.values(folds).filter((v): v is number => isNum(v) && v > 0);
  if (all.length) r.totalSkinfoldSum = round(all.reduce((a, b) => a + b, 0), 1);

  const required = requiredSkinfolds(protocol, sex);
  if (required.length) {
    r.missingSkinfolds = required.filter((k) => !isNum(folds[k]) || folds[k]! <= 0);
    const sum = skinfoldSum(folds, required);
    if (sum !== null) {
      r.skinfoldSum = round(sum, 1);
      let fat: number | null = null;
      if (protocol === "faulkner") {
        fat = sum * 0.153 + 5.783;
      } else {
        const d = bodyDensity(protocol, sum, age, sex);
        if (d) {
          r.density = round(d, 4);
          fat = fatPercentFromDensity(d, eq);
        }
      }
      if (fat !== null && Number.isFinite(fat)) {
        r.fatPercent = round(fat, 1);
        r.fatClass = fatPercentClassification(r.fatPercent, age, sex);
        if (isNum(w)) {
          r.fatMassKg = round((w * r.fatPercent) / 100, 2);
          r.leanMassKg = round(w - r.fatMassKg, 2);
        }
      }
    }
  }

  if (isNum(h) && isNum(diam.wrist) && isNum(diam.femur)) r.boneMassKg = boneMass(h, diam.wrist, diam.femur);
  if (isNum(w)) r.residualMassKg = residualMass(w, sex);
  if (isNum(w) && r.fatMassKg !== undefined && r.boneMassKg !== undefined && r.residualMassKg !== undefined) {
    r.muscleMassKg = round(w - r.fatMassKg - r.boneMassKg - r.residualMassKg, 2);
  }

  const bioFat = m.bioimpedance?.fatPercent;
  if (isNum(bioFat)) r.bioFatClass = fatPercentClassification(bioFat, age, sex);

  return r;
}

/** Peso e altura mais recentes entre as avaliações (ordenadas da mais nova para a mais antiga), pulando as que não têm o dado. */
export function latestBody(assessments: { assessed_at: string; measures: unknown }[]) {
  const ms = assessments.map((a) => ({ date: a.assessed_at, m: (a.measures ?? {}) as AdultMeasures }));
  const w = ms.find((x) => x.m.weightKg);
  const h = ms.find((x) => x.m.heightCm);
  return { weightKg: w?.m.weightKg, weightDate: w?.date, heightCm: h?.m.heightCm };
}

/** Sem sexo ou idade: só o que não depende deles (IMC de adulto e relação cintura/estatura). */
export function computeBasic(m: AdultMeasures, age: number | null): AdultResults {
  const r: AdultResults = { age: age ?? 0 };
  const w = m.weightKg, h = m.heightCm, waist = m.circumferences?.waist;
  if (isNum(w) && isNum(h) && w > 0 && h > 0) {
    r.bmi = bmi(w, h);
    r.bmiClass = bmiClassification(r.bmi, age ?? 30);
  }
  if (isNum(waist) && isNum(h) && h > 0) r.waistHeightRatio = round(waist / h, 2);
  return r;
}
