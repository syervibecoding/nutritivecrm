import { getBuiltin } from "./builtin";
import { customToDef, type CustomQuestionnaire, type QContext, type QuestionnaireDef } from "./engine";
import { ageInYears, bmi, type AdultMeasures, type Sex } from "@/lib/nutrition/anthropometry";

/** Definição de uma aplicação: o questionário do sistema ou a cópia guardada do questionário próprio. */
export function resolveDefinition(key: string, snapshot: unknown): QuestionnaireDef | null {
  if (key.startsWith("custom:")) return snapshot ? customToDef(key.slice(7), snapshot as CustomQuestionnaire) : null;
  return getBuiltin(key) ?? null;
}

/** Contexto para pré-preencher: dados do paciente e da antropometria mais recente. */
export function buildContext(patient: { sex?: string | null; birth_date?: string | null; height_cm?: number | null } | null | undefined, latestMeasures: AdultMeasures | null | undefined, on: Date = new Date()): QContext {
  const m = latestMeasures ?? {};
  const height = m.heightCm ?? patient?.height_cm ?? undefined;
  return {
    sex: (patient?.sex as Sex | null) ?? null,
    age: patient?.birth_date ? ageInYears(patient.birth_date, on) : null,
    bmi: m.weightKg && height ? bmi(m.weightKg, height) : undefined,
    waistCm: m.circumferences?.waist,
    calfCm: m.circumferences?.calf,
  };
}

export const LEVEL_STYLE = {
  ok: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200",
  warn: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
  bad: "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200",
  info: "bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-200",
} as const;
