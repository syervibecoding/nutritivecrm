import type { Sex } from "@/lib/nutrition/anthropometry";

export interface QuestionOption { label: string; value: number }
export interface Question {
  id: string;
  text: string;
  help?: string;
  type: "single" | "number";
  options?: QuestionOption[];
  unit?: string;
  section?: string;
}
export type Level = "ok" | "warn" | "bad" | "info";
export interface QResult {
  score?: number;
  scoreText?: string;
  label: string;
  level: Level;
  details?: string[];
  guidance?: string;
}
export type Answers = Record<string, number | undefined>;
export interface QContext { sex: Sex | null; age: number | null; bmi?: number; waistCm?: number; calfCm?: number }

export interface QuestionnaireDef {
  key: string;
  name: string;
  description: string;
  reference?: string;
  questions: Question[];
  /** Devolve null enquanto faltar resposta obrigatória. */
  compute: (a: Answers, ctx: QContext) => QResult | null;
  prefill?: (ctx: QContext) => Answers;
  /** O resultado tem um número que vale acompanhar em gráfico. */
  trackScore?: boolean;
}

export interface Band { min: number; max: number; label: string; level: Level }

/** Soma simples com faixas: base dos questionários criados pelo nutricionista. */
export function sumWithBands(questions: Question[], bands: Band[]) {
  return (a: Answers): QResult | null => {
    if (questions.some((q) => a[q.id] === undefined)) return null;
    const score = questions.reduce((s, q) => s + (a[q.id] ?? 0), 0);
    const band = bands.find((b) => score >= b.min && score <= b.max);
    return { score, label: band?.label ?? "Sem faixa definida para esta pontuação", level: band?.level ?? "info" };
  };
}

export const allAnswered = (qs: Question[], a: Answers) => qs.every((q) => a[q.id] !== undefined);

export interface CustomQuestionnaire { name: string; description?: string | null; questions: Question[]; bands: Band[] }

export function customToDef(id: string, c: CustomQuestionnaire): QuestionnaireDef {
  return {
    key: `custom:${id}`, name: c.name, description: c.description ?? "Questionário próprio",
    questions: c.questions, compute: sumWithBands(c.questions, c.bands), trackScore: true,
  };
}
