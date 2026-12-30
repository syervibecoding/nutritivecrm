import { differenceInCalendarDays, parseISO } from "date-fns";

export interface GoalLike {
  start_date: string;
  end_date: string;
  frequency: number;
  weekdays: number[];
}

export const WEEKDAYS = [
  { value: 1, short: "Seg" }, { value: 2, short: "Ter" }, { value: 3, short: "Qua" }, { value: 4, short: "Qui" },
  { value: 5, short: "Sex" }, { value: 6, short: "Sáb" }, { value: 0, short: "Dom" },
];

/** Se dias foram marcados, precisam ser ao menos tantos quanto a frequência semanal. */
export function validateGoal(g: GoalLike): string | null {
  if (differenceInCalendarDays(parseISO(g.end_date), parseISO(g.start_date)) < 0) return "O término precisa ser depois do início.";
  if (g.frequency < 1 || g.frequency > 7) return "A frequência vai de 1 a 7 vezes por semana.";
  if (g.weekdays.length > 0 && g.weekdays.length < g.frequency) return `Você escolheu ${g.frequency}x por semana: marque pelo menos ${g.frequency} dias.`;
  return null;
}

const daysBetween = (a: string | Date, b: string | Date) =>
  differenceInCalendarDays(typeof b === "string" ? parseISO(b) : b, typeof a === "string" ? parseISO(a) : a) + 1;

/** Check-ins esperados no período inteiro: dias ÷ 7 × frequência. */
export function expectedTotal(g: GoalLike) {
  return Math.max(1, Math.round((daysBetween(g.start_date, g.end_date) / 7) * g.frequency));
}

/** Check-ins esperados do início até hoje (ou até o término, se já passou). */
export function expectedToDate(g: GoalLike, today: Date) {
  const end = parseISO(g.end_date);
  const until = today > end ? end : today;
  const days = daysBetween(g.start_date, until);
  if (days <= 0) return 0;
  return Math.min(expectedTotal(g), Math.max(1, Math.round((days / 7) * g.frequency)));
}

export type ProgressLevel = "low" | "mid" | "high" | "none";

export function goalProgress(g: GoalLike, done: number, today: Date) {
  const expected = expectedToDate(g, today);
  const total = expectedTotal(g);
  const percent = expected ? Math.round((done / expected) * 100) : 0;
  const level: ProgressLevel = expected === 0 ? "none" : percent <= 30 ? "low" : percent <= 70 ? "mid" : "high";
  const elapsedPct = Math.min(100, Math.round((expected / total) * 100));
  const donePct = Math.min(100, Math.round((done / total) * 100));
  const finished = differenceInCalendarDays(today, parseISO(g.end_date)) > 0;
  return { expected, total, percent, level, elapsedPct, donePct, finished };
}

/** A meta aparece neste dia? */
export function isDueOn(g: GoalLike, date: Date) {
  const d = differenceInCalendarDays(date, parseISO(g.start_date));
  const e = differenceInCalendarDays(parseISO(g.end_date), date);
  return d >= 0 && e >= 0 && (g.weekdays.length === 0 || g.weekdays.includes(date.getDay()));
}
