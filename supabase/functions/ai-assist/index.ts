// Assistente de IA do nutricionista. Usa a chave própria da OpenAI (OPENAI_API_KEY).
// Confere o usuário pelo token de login e lê os dados com as permissões dele (RLS).
// Nome e CPF do paciente não são enviados: são trocados por [PACIENTE] e [CPF] antes de ir para a OpenAI
// (e devolvidos no texto reescrito). Do paciente, só idade e sexo, quando ajudam.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";

const MONTHLY_LIMIT = Number(Deno.env.get("AI_MONTHLY_LIMIT") ?? "300");
const MODEL = Deno.env.get("OPENAI_MODEL") ?? "gpt-4o-mini";
const text = z.string().trim().min(10).max(20000);

const bodySchema = z.discriminatedUnion("task", [
  z.object({ task: z.literal("interpret_anamnesis"), document_id: z.string().uuid() }).strict(),
  z.object({
    task: z.literal("drug_nutrient"), patient_id: z.string().uuid(), notes: z.string().max(2000).default(""),
    drugs: z.array(z.object({ name: z.string().trim().min(2).max(120), dose: z.string().trim().max(120).default(""), schedule: z.string().trim().max(120).default(""), until: z.string().trim().max(40).default("") })).min(1).max(20),
  }).strict(),
  z.object({ task: z.literal("interpret_labs"), lab_result_id: z.string().uuid() }).strict(),
  z.object({ task: z.literal("generate_guidance"), patient_id: z.string().uuid().optional(), request: z.string().trim().min(5).max(2000) }).strict(),
  z.object({ task: z.literal("generate_goal"), patient_id: z.string().uuid().optional(), request: z.string().trim().min(3).max(1000) }).strict(),
  z.object({ task: z.literal("rewrite"), text, tone: z.enum(["simples", "formal", "ludico"]), patient_id: z.string().uuid().optional() }).strict(),
]);

const respond = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const FORMAT = "Responda em português do Brasil, em HTML simples, usando apenas <h3>, <p>, <ul>, <li>, <strong> e <em>. Não use Markdown, não use blocos de código e não termine com perguntas ou convites para continuar a conversa.";
const SAFETY = "Você apoia um nutricionista habilitado, que revisa tudo antes de usar. Não invente dados que não foram informados, sinalize incertezas e indique encaminhamento médico quando houver sinal de alerta. Não prescreva nem altere medicamentos.";

function age(birth: string | null) {
  if (!birth) return null;
  const b = new Date(birth), n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a;
}
const CPF_RE = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Troca nome (completo e partes com 3+ letras) e documento do paciente por marcadores. */
function redact(text: string, who?: { name?: string | null; document_number?: string | null }) {
  let out = text;
  const name = who?.name?.trim();
  if (name) {
    out = out.replace(new RegExp(escapeRe(name), "gi"), "[PACIENTE]");
    for (const part of name.split(/\s+/).filter((p) => p.length >= 3 && !/^(da|de|do|das|dos)$/i.test(p)))
      out = out.replace(new RegExp(`\\b${escapeRe(part)}\\b`, "gi"), "[PACIENTE]");
    out = out.replace(/(\[PACIENTE\]\s*)+/g, "[PACIENTE] ").replace(/\[PACIENTE\] (?=[.,;:!?<)])/g, "[PACIENTE]");
  }
  const doc = who?.document_number?.replace(/\D/g, "");
  if (doc && doc.length >= 6) out = out.replace(new RegExp(doc.split("").join("[.\\-/\\s]?"), "g"), "[CPF]");
  return out.replace(CPF_RE, "[CPF]");
}
const htmlToText = (h: string) => h.replace(/<\/(p|li|h\d|tr)>/gi, "\n").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\n{3,}/g, "\n\n").trim();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "Método não permitido." }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const openai = Deno.env.get("OPENAI_API_KEY");
    if (!url || !anon) return respond({ error: "Serviço indisponível." }, 503);
    if (!openai) return respond({ error: "A IA ainda não foi configurada: cadastre a OPENAI_API_KEY nos segredos do projeto." }, 503);

    const auth = req.headers.get("Authorization") ?? "";
    const db = createClient(url, anon, { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user } } = await db.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
    if (!user) return respond({ error: "Faça login novamente." }, 401);

    const raw = await req.text();
    if (raw.length > 30000) return respond({ error: "Texto grande demais." }, 413);
    const parsed = bodySchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return respond({ error: "Confira os dados enviados." }, 400);
    const body = parsed.data;

    const monthStart = new Date(); monthStart.setUTCDate(1); monthStart.setUTCHours(0, 0, 0, 0);
    const { count } = await db.from("ai_usage_log").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", monthStart.toISOString());
    if ((count ?? 0) >= MONTHLY_LIMIT) return respond({ error: `Limite de ${MONTHLY_LIMIT} usos de IA neste mês atingido.` }, 429);

    // Sempre filtra pelo próprio usuário: um admin não usa a IA sobre pacientes de outro nutricionista
    const patientIdentity = async (id?: string) => {
      if (!id) return undefined;
      const { data } = await db.from("patients").select("name, document_number").eq("id", id).eq("user_id", user.id).maybeSingle();
      return data ?? undefined;
    };
    const patientInfo = async (id?: string) => {
      if (!id) return "";
      const { data } = await db.from("patients").select("sex, birth_date").eq("id", id).eq("user_id", user.id).maybeSingle();
      if (!data) throw new Error("patient");
      const a = age(data.birth_date);
      return `Paciente: ${data.sex ?? "sexo não informado"}${a !== null ? `, ${a} anos` : ""}.`;
    };

    let system = "", user_msg = "", patientId: string | undefined;
    let rewriteWho: { name?: string | null; document_number?: string | null } | undefined;
    switch (body.task) {
      case "interpret_anamnesis": {
        const { data: doc } = await db.from("clinical_documents").select("patient_id, content").eq("id", body.document_id).eq("user_id", user.id).maybeSingle();
        if (!doc) return respond({ error: "Documento não encontrado." }, 404);
        patientId = doc.patient_id;
        const content = redact(htmlToText(doc.content), await patientIdentity(doc.patient_id));
        if (content.length < 30) return respond({ error: "A anamnese ainda tem pouco texto para interpretar." }, 400);
        system = `Você é um nutricionista clínico experiente. ${SAFETY} Leia a anamnese e escreva um relatório para o profissional com: resumo do caso, pontos de atenção, hipóteses de diagnóstico nutricional e sugestões de conduta e de exames a considerar. ${FORMAT}`;
        user_msg = `${await patientInfo(doc.patient_id)}\n\nAnamnese:\n${content.slice(0, 15000)}`;
        break;
      }
      case "drug_nutrient": {
        patientId = body.patient_id;
        system = `Você é um nutricionista clínico com formação em farmacoterapia. ${SAFETY} Para cada medicamento, na ordem informada, escreva um <h3> com o nome, um parágrafo curto "Sobre o medicamento" e uma lista "Conduta nutricional sugerida" com interações com nutrientes e alimentos, horário em relação às refeições, nutrientes que podem precisar de monitoramento e efeitos que afetam a alimentação. Sem data de término, não presuma uso contínuo nem uso pontual. ${FORMAT}`;
        user_msg = `${await patientInfo(body.patient_id)}\n\nMedicamentos:\n${body.drugs.map((d, i) => `${i + 1}. ${d.name}${d.dose ? `, ${d.dose}` : ""}${d.schedule ? `, ${d.schedule}` : ""}${d.until ? `, até ${d.until}` : ""}`).join("\n")}${body.notes ? `\n\nObservações do nutricionista: ${redact(body.notes, await patientIdentity(body.patient_id))}` : ""}`;
        break;
      }
      case "interpret_labs": {
        const { data: lab } = await db.from("lab_results").select("patient_id, collected_at, results, notes").eq("id", body.lab_result_id).eq("user_id", user.id).maybeSingle();
        if (!lab) return respond({ error: "Exame não encontrado." }, 404);
        patientId = lab.patient_id;
        const rows = (lab.results as { analyte: string; value?: number; unit: string; refMin?: number; refMax?: number }[])
          .filter((r) => r.value !== undefined)
          .map((r) => `- ${r.analyte}: ${r.value} ${r.unit}${r.refMin !== undefined || r.refMax !== undefined ? ` (referência ${r.refMin ?? "—"} a ${r.refMax ?? "—"})` : ""}`);
        if (rows.length === 0) return respond({ error: "Este registro não tem valores." }, 400);
        system = `Você é um nutricionista clínico. ${SAFETY} Interprete os exames laboratoriais do ponto de vista nutricional: o que está adequado, o que merece atenção (e por quê), relações entre os resultados e sugestões de conduta nutricional e de acompanhamento. Considere que as referências podem variar entre laboratórios. ${FORMAT}`;
        user_msg = `${await patientInfo(lab.patient_id)}\nColeta em ${lab.collected_at}.\n\nResultados:\n${rows.join("\n")}${lab.notes ? `\n\nAnotações: ${redact(lab.notes, await patientIdentity(lab.patient_id))}` : ""}`;
        break;
      }
      case "generate_guidance": {
        patientId = body.patient_id;
        system = `Você escreve orientações nutricionais para pacientes, em linguagem clara e acolhedora, com dicas práticas e alinhadas ao Guia Alimentar para a População Brasileira. ${SAFETY} ${FORMAT}`;
        user_msg = `${await patientInfo(body.patient_id)}\n\nO nutricionista pediu: ${redact(body.request, await patientIdentity(body.patient_id))}`;
        break;
      }
      case "generate_goal": {
        patientId = body.patient_id;
        system = `Você escreve a descrição de uma meta comportamental para o paciente ler no aplicativo: 2 a 4 frases curtas, motivadoras, com o que fazer, como fazer e por que ajuda. Responda só com texto simples, sem HTML e sem Markdown. ${SAFETY}`;
        user_msg = `${await patientInfo(body.patient_id)}\n\nMeta e objetivo: ${redact(body.request, await patientIdentity(body.patient_id))}`;
        break;
      }
      case "rewrite": {
        const tone = { simples: "linguagem simples, para leigos, sem termos técnicos", formal: "linguagem formal e técnica", ludico: "linguagem leve e lúdica, com metáforas do dia a dia" }[body.tone];
        patientId = body.patient_id;
        rewriteWho = await patientIdentity(body.patient_id);
        system = `Reescreva o texto em ${tone}, mantendo todas as informações e a estrutura (títulos e listas). Mantenha exatamente iguais as marcações entre chaves duplas, como {{NOME_PACIENTE}}, e os marcadores [PACIENTE] e [CPF]. ${FORMAT}`;
        user_msg = redact(body.text, rewriteWho);
        break;
      }
    }

    const ai = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${openai}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, temperature: 0.4, max_tokens: 2000, messages: [{ role: "system", content: system }, { role: "user", content: user_msg }] }),
    });
    if (!ai.ok) {
      const status = ai.status;
      return respond({ error: status === 429 ? "A IA está com alta demanda. Tente de novo em instantes." : status === 401 ? "A chave da OpenAI foi recusada." : "A IA não respondeu. Tente de novo." }, 502);
    }
    const out = await ai.json();
    let result: string = (out.choices?.[0]?.message?.content ?? "").replace(/^```(html)?\s*|\s*```$/g, "").trim();
    // No texto reescrito, devolve nome e documento no lugar dos marcadores
    if (body.task === "rewrite" && rewriteWho) {
      if (rewriteWho.name) result = result.replace(/\[PACIENTE\]/g, rewriteWho.name);
      if (rewriteWho.document_number) result = result.replace(/\[CPF\]/g, rewriteWho.document_number);
    }
    await db.from("ai_usage_log").insert({ user_id: user.id, task: body.task, patient_id: patientId ?? null, model: MODEL, tokens_in: out.usage?.prompt_tokens ?? null, tokens_out: out.usage?.completion_tokens ?? null });
    return respond({ result, remaining: Math.max(0, MONTHLY_LIMIT - (count ?? 0) - 1) });
  } catch (e) {
    if (e instanceof Error && e.message === "patient") return respond({ error: "Paciente não encontrado." }, 404);
    return respond({ error: "Não foi possível processar o pedido." }, 400);
  }
});
