import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";

export interface FollowUpConfigItem {
  step_name: string;
  label: string;
  days_after: number;
  step_order: number;
}

// Legacy hardcoded steps (used as fallback only)
export const FOLLOW_UP_STEPS = [
  { name: "pos_consulta", label: "Pós-Consulta", days: 0, order: 1 },
  { name: "7_dias", label: "7 Dias", days: 7, order: 2 },
  { name: "15_dias", label: "15 Dias", days: 15, order: 3 },
  { name: "30_dias", label: "30 Dias + Ebook", days: 30, order: 4 },
  { name: "45_dias", label: "45 Dias", days: 45, order: 5 },
  { name: "60_dias", label: "60 Dias", days: 60, order: 6 },
] as const;

export function generateFollowUpSteps(consultationDate: Date | string, configs?: FollowUpConfigItem[]) {
  // Data "aaaa-mm-dd" é lida no fuso local (new Date() leria como UTC e voltaria um dia)
  const base = typeof consultationDate === "string" ? parseISO(consultationDate) : consultationDate;
  const iso = (days: number) => format(addDays(base, days), "yyyy-MM-dd");
  const steps = configs && configs.length > 0
    ? configs.map((c) => ({
        step_name: c.step_name,
        step_order: c.step_order,
        due_date: iso(c.days_after),
        status: "pendente" as const,
      }))
    : FOLLOW_UP_STEPS.map((step) => ({
        step_name: step.name,
        step_order: step.order,
        due_date: iso(step.days),
        status: "pendente" as const,
      }));
  return steps;
}

/** Duração do ciclo em dias: a última etapa configurada (60 se não houver configuração). */
export function cycleLengthDays(configs?: { days_after: number }[]) {
  const max = Math.max(0, ...(configs ?? []).map((c) => c.days_after));
  return max > 0 ? max : FOLLOW_UP_STEPS[FOLLOW_UP_STEPS.length - 1].days;
}

/** Dias até o fim do ciclo, a partir da data da consulta (aaaa-mm-dd). Negativo quando já passou. */
export function daysUntilCycleEnd(consultationDate: string, lengthDays: number, today = new Date()) {
  return differenceInCalendarDays(addDays(parseISO(consultationDate), lengthDays), today);
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleaned = phone.replace(/\D/g, "");
  const url = new URL("https://api.whatsapp.com/send");
  url.searchParams.set("phone", cleaned);
  url.searchParams.set("text", message);
  return url.toString();
}

export function fillTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? `{${key}}`);
}

export const STATUS_LABELS: Record<string, string> = { ativo: "Ativo", finalizado: "Finalizado", reagendado: "Reagendado" };
