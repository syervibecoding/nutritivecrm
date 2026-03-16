import { addDays } from "date-fns";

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

export function generateFollowUpSteps(consultationDate: Date, configs?: FollowUpConfigItem[]) {
  const steps = configs && configs.length > 0
    ? configs.map((c) => ({
        step_name: c.step_name,
        step_order: c.step_order,
        due_date: addDays(consultationDate, c.days_after).toISOString().split("T")[0],
        status: "pendente" as const,
      }))
    : FOLLOW_UP_STEPS.map((step) => ({
        step_name: step.name,
        step_order: step.order,
        due_date: addDays(consultationDate, step.days).toISOString().split("T")[0],
        status: "pendente" as const,
      }));
  return steps;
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
