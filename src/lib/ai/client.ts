import { supabase } from "@/integrations/supabase/client";
import { sanitizeHtml } from "@/lib/documents/sanitize";

export type AiTask =
  | { task: "interpret_anamnesis"; document_id: string }
  | { task: "drug_nutrient"; patient_id: string; drugs: { name: string; dose?: string; schedule?: string; until?: string }[]; notes?: string }
  | { task: "interpret_labs"; lab_result_id: string }
  | { task: "generate_guidance"; patient_id?: string; request: string }
  | { task: "generate_goal"; patient_id?: string; request: string }
  | { task: "rewrite"; text: string; tone: "simples" | "formal" | "ludico"; patient_id?: string };

/** Chama o assistente de IA. O resultado em HTML já volta sanitizado (menos em generate_goal, que é texto). */
export async function askAi(body: AiTask): Promise<{ result: string; remaining: number }> {
  const { data, error } = await supabase.functions.invoke("ai-assist", { body });
  if (error) {
    let message = "Não foi possível falar com a IA. Tente de novo.";
    if (error.context instanceof Response) {
      const r = await error.context.json().catch(() => null);
      message = r?.error || message;
    }
    throw new Error(message);
  }
  const result = body.task === "generate_goal" ? String(data.result ?? "") : sanitizeHtml(String(data.result ?? ""));
  return { result, remaining: data.remaining };
}

/** As tags {{...}} do texto original precisam continuar todas no texto reescrito. */
export function keepsTags(original: string, rewritten: string) {
  const tags = (s: string) => (s.match(/\{\{[A-Z_]+\}\}/g) ?? []).sort().join("|");
  return tags(original) === tags(rewritten);
}

export const AI_NOTICE = "Gerado por IA a partir dos dados do prontuário. Nome e CPF do paciente são trocados por marcadores antes do envio. Revise antes de usar.";
