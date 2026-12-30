import { addDays, differenceInCalendarDays, parseISO } from "date-fns";

export type PreBmiClass = "baixo_peso" | "adequado" | "sobrepeso" | "obesidade";
export const PRE_BMI_LABEL: Record<PreBmiClass, string> = { baixo_peso: "Baixo peso", adequado: "Adequado", sobrepeso: "Sobrepeso", obesidade: "Obesidade" };

const toDate = (d: string | Date) => (typeof d === "string" ? parseISO(d) : d);

/** Semanas e dias completos desde a DUM. */
export function gestationalAge(lmp: string | Date, on: string | Date = new Date()) {
  const days = differenceInCalendarDays(toDate(on), toDate(lmp));
  if (days < 0) return null;
  return { weeks: Math.floor(days / 7), days: days % 7, totalDays: days };
}

/** DUM a partir da idade gestacional informada hoje (o caminho inverso). */
export const lmpFromWeeks = (weeks: number, on: Date = new Date()) => addDays(on, -Math.round(weeks * 7));

/** Data provável do parto pela regra de Naegele: DUM + 280 dias. */
export const dueDate = (lmp: string | Date) => addDays(toDate(lmp), 280);

export const trimester = (weeks: number) => (weeks < 14 ? 1 : weeks < 28 ? 2 : 3);

/** Classificação do IMC pré-gestacional (OMS, adotada pelo IOM 2009). */
export function preBmiClass(bmi: number): PreBmiClass {
  if (bmi < 18.5) return "baixo_peso";
  if (bmi < 25) return "adequado";
  if (bmi < 30) return "sobrepeso";
  return "obesidade";
}

/**
 * Curva de Atalah et al. (1997), adotada pelo Ministério da Saúde/SISVAN: limites inferiores
 * de "adequado", "sobrepeso" e "obesidade" por semana gestacional (6 a 42).
 */
const ATALAH: Record<number, [number, number, number]> = {
  6: [19.9, 24.9, 30.0], 7: [19.9, 24.9, 30.0], 8: [20.1, 25.0, 30.1], 9: [20.1, 25.0, 30.1], 10: [20.2, 25.2, 30.2],
  11: [20.3, 25.3, 30.3], 12: [20.4, 25.4, 30.3], 13: [20.6, 25.6, 30.4], 14: [20.7, 25.7, 30.5], 15: [20.8, 25.8, 30.6],
  16: [21.0, 25.9, 30.7], 17: [21.1, 26.0, 30.8], 18: [21.2, 26.1, 30.9], 19: [21.4, 26.2, 30.9], 20: [21.5, 26.3, 31.0],
  21: [21.7, 26.4, 31.1], 22: [21.8, 26.6, 31.2], 23: [22.0, 26.8, 31.3], 24: [22.2, 26.9, 31.5], 25: [22.4, 27.0, 31.6],
  26: [22.6, 27.2, 31.7], 27: [22.7, 27.3, 31.8], 28: [22.9, 27.5, 31.9], 29: [23.1, 27.6, 32.0], 30: [23.3, 27.8, 32.1],
  31: [23.4, 27.9, 32.2], 32: [23.6, 28.0, 32.3], 33: [23.8, 28.1, 32.4], 34: [23.9, 28.3, 32.5], 35: [24.1, 28.4, 32.6],
  36: [24.2, 28.5, 32.7], 37: [24.4, 28.7, 32.8], 38: [24.5, 28.8, 32.9], 39: [24.7, 28.9, 33.0], 40: [24.9, 29.1, 33.1],
  41: [25.0, 29.2, 33.2], 42: [25.0, 29.2, 33.2],
};

export function atalahLimits(week: number): [number, number, number] {
  const w = Math.min(42, Math.max(6, Math.round(week)));
  return ATALAH[w];
}

/** Estado nutricional da gestante pela curva de Atalah. Antes da 6ª semana usa os pontos de corte de adultos. */
export function atalahClass(bmi: number, week: number): PreBmiClass {
  if (week < 6) return preBmiClass(bmi);
  const [ade, sob, obe] = atalahLimits(week);
  if (bmi < ade) return "baixo_peso";
  if (bmi < sob) return "adequado";
  if (bmi < obe) return "sobrepeso";
  return "obesidade";
}

/**
 * Ganho de peso recomendado (IOM 2009, gestação única): 0,5 a 2 kg no 1º trimestre (até a 13ª semana)
 * e, depois, a velocidade semanal da categoria do IMC pré-gestacional.
 */
export const IOM_2009: Record<PreBmiClass, { firstTrimester: [number, number]; weekly: [number, number, number]; total: [number, number] }> = {
  baixo_peso: { firstTrimester: [0.5, 2], weekly: [0.44, 0.51, 0.58], total: [12.5, 18] },
  adequado: { firstTrimester: [0.5, 2], weekly: [0.35, 0.42, 0.5], total: [11.5, 16] },
  sobrepeso: { firstTrimester: [0.5, 2], weekly: [0.23, 0.28, 0.33], total: [7, 11.5] },
  obesidade: { firstTrimester: [0.5, 2], weekly: [0.17, 0.22, 0.27], total: [5, 9] },
};

/** Faixas de ganho total da curva brasileira (Kac et al., 2021), usada na Caderneta da Gestante 2022. */
export const KAC_2021_TOTAL: Record<PreBmiClass, [number, number]> = {
  baixo_peso: [9.7, 12.2], adequado: [8, 12], sobrepeso: [7, 9], obesidade: [5, 7.2],
};

/** Ganho acumulado recomendado até a semana (mínimo, meio e máximo da faixa). */
export function recommendedGain(cls: PreBmiClass, week: number): [number, number, number] {
  const r = IOM_2009[cls];
  const ft: [number, number, number] = [r.firstTrimester[0], (r.firstTrimester[0] + r.firstTrimester[1]) / 2, r.firstTrimester[1]];
  if (week <= 13) return ft.map((v) => (v * Math.max(0, week)) / 13) as [number, number, number];
  return ft.map((v, i) => v + r.weekly[i] * (week - 13)) as [number, number, number];
}

/**
 * Aporte para alcançar o peso-meta de uma semana futura: mesma conta do VENTA (7.700 kcal por kg).
 * Positivo quando a gestante está abaixo da meta; zero quando já alcançou.
 */
export function energyToReachTarget(currentKg: number, targetKg: number, fromWeek: number, toWeek: number) {
  const days = (toWeek - fromWeek) * 7;
  if (days <= 0 || targetKg <= currentKg) return 0;
  return Math.round(((targetKg - currentKg) * 7700) / days);
}

/** Circunferência muscular do braço: CB (cm) − 0,314 × DCT (mm). */
export const armMuscleCirc = (armCm: number, tricepsMm: number) => Math.round((armCm - 0.314 * tricepsMm) * 10) / 10;
