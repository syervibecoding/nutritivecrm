// Portal do paciente: acesso por link secreto (sem conta). Valida o token a cada chamada
// e usa a chave de serviço só para os dados daquele paciente que o nutricionista liberou.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";

const BUCKET = "food-diary";
const MAX_BODY = 3_000_000; // a foto chega comprimida pelo navegador (JPEG ~1600 px)
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("get"), token: z.string().uuid() }).strict(),
  z.object({ action: z.literal("checkin"), token: z.string().uuid(), goal_id: z.string().uuid(), date: day, done: z.boolean() }).strict(),
  z.object({
    action: z.literal("diary_add"), token: z.string().uuid(),
    meal: z.string().trim().min(1).max(60), comment: z.string().trim().max(500).default(""),
    eaten_at: z.string().datetime({ offset: true }),
    photo: z.string().regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/).optional(),
  }).strict(),
  z.object({ action: z.literal("diary_delete"), token: z.string().uuid(), entry_id: z.string().uuid() }).strict(),
  z.object({ action: z.literal("diary_message"), token: z.string().uuid(), entry_id: z.string().uuid(), body: z.string().trim().min(1).max(200) }).strict(),
]);

const respond = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const stripTags = (s: string) => s.replace(/<[^>]*>/g, "");

function isDue(goal: { start_date: string; end_date: string; weekdays: number[] }, date: string) {
  if (date < goal.start_date || date > goal.end_date) return false;
  const wd = new Date(`${date}T12:00:00Z`).getUTCDay();
  return goal.weekdays.length === 0 || goal.weekdays.includes(wd);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "Método não permitido." }, 405);
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return respond({ error: "A foto é grande demais." }, 413);
    const parsed = bodySchema.safeParse(JSON.parse(text));
    if (!parsed.success) return respond({ error: "Dados inválidos." }, 400);
    const body = parsed.data;

    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return respond({ error: "Serviço indisponível." }, 503);
    const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

    const { data: portal } = await admin.from("patient_portals")
      .select("id, user_id, patient_id, is_active, diary_enabled").eq("access_token", body.token).maybeSingle();
    if (!portal || !portal.is_active) return respond({ error: "Este link não está ativo. Peça um novo ao seu nutricionista." }, 404);
    const patientId = portal.patient_id;

    if (body.action === "get") {
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const [patient, prof, plans, docs, goals, diary, pregnancy] = await Promise.all([
        admin.from("patients").select("name").eq("id", patientId).single(),
        admin.from("profiles").select("full_name, professional_council, clinic_phone").eq("id", portal.user_id).maybeSingle(),
        admin.from("meal_plans").select("id, name, method, planned_at, meals, guidance").eq("patient_id", patientId).eq("released_to_patient", true).order("planned_at", { ascending: false }).limit(5),
        admin.from("clinical_documents").select("id, kind, title, document_date, content").eq("patient_id", patientId).eq("released_to_patient", true).order("document_date", { ascending: false }).limit(50),
        admin.from("patient_goals").select("id, name, description, start_date, end_date, frequency, weekdays").eq("patient_id", patientId).eq("released_to_patient", true).order("start_date", { ascending: false }),
        portal.diary_enabled
          ? admin.from("food_diary_entries").select("id, eaten_at, meal, comment, photo_path, reaction, diary_messages(id, author, body, created_at)").eq("patient_id", patientId).gte("eaten_at", since).order("eaten_at", { ascending: false })
          : Promise.resolve({ data: [] }),
        admin.from("pregnancies").select("lmp, pregnancy_type, pre_weight_kg, height_cm, pregnancy_weeks(week, weight_kg)").eq("patient_id", patientId).eq("released_to_patient", true).is("finished_at", null).order("lmp", { ascending: false }).limit(1).maybeSingle(),
      ]);
      const goalIds = (goals.data ?? []).map((g) => g.id);
      const checkins = goalIds.length ? (await admin.from("goal_checkins").select("goal_id, checkin_date").in("goal_id", goalIds)).data ?? [] : [];
      const entries = (diary.data ?? []) as { photo_path: string | null }[];
      const paths = entries.map((e) => e.photo_path).filter(Boolean) as string[];
      const signed = paths.length ? (await admin.storage.from(BUCKET).createSignedUrls(paths, 3600)).data ?? [] : [];
      const urlOf = new Map(signed.map((s) => [s.path, s.signedUrl]));
      // Plano: só o que o paciente precisa ver (sem a tabela nutricional de cada alimento)
      const cleanPlans = (plans.data ?? []).map((p) => ({
        ...p,
        meals: ((p.meals ?? []) as { id: string; name: string; time?: string; note?: string; text?: string; items?: { id: string; foodKey?: string; name: string; quantity: number; measureName: string; measureGrams: number; unit: string }[] }[])
          .map((m) => ({ id: m.id, name: m.name, time: m.time, note: m.note, text: m.text, items: (m.items ?? []).map((i) => ({ id: i.id, name: i.name, quantity: i.quantity, measureName: i.measureName, grams: Math.round(i.quantity * i.measureGrams), unit: i.unit, recipeId: i.foodKey?.startsWith("recipe:") ? i.foodKey.slice(7) : undefined })) })),
      }));
      // Receitas usadas nos planos liberados: o paciente vê o modo de preparo (só receitas deste nutricionista)
      const recipeIds = [...new Set(cleanPlans.flatMap((p) => p.meals.flatMap((m) => m.items.map((i) => i.recipeId))).filter((x): x is string => !!x && /^[0-9a-f-]{36}$/.test(x)))];
      const recipes = recipeIds.length
        ? (await admin.from("recipes").select("id, name, servings, instructions").in("id", recipeIds).eq("user_id", portal.user_id)).data ?? []
        : [];
      await admin.from("patient_portals").update({ last_access_at: new Date().toISOString() }).eq("id", portal.id);
      return respond({
        patient: { firstName: (patient.data?.name ?? "").split(" ")[0] },
        professional: { name: prof.data?.full_name ?? null, council: prof.data?.professional_council ?? null, phone: prof.data?.clinic_phone ?? null },
        diaryEnabled: portal.diary_enabled,
        plans: cleanPlans,
        recipes,
        documents: docs.data ?? [],
        goals: (goals.data ?? []).map((g) => ({ ...g, checkins: checkins.filter((c) => c.goal_id === g.id).map((c) => c.checkin_date) })),
        pregnancy: pregnancy.data ?? null,
        diary: entries.map((e) => ({ ...e, photo_url: e.photo_path ? urlOf.get(e.photo_path) ?? null : null, photo_path: undefined })),
      });
    }

    if (body.action === "checkin") {
      const { data: goal } = await admin.from("patient_goals").select("id, start_date, end_date, weekdays").eq("id", body.goal_id).eq("patient_id", patientId).eq("released_to_patient", true).maybeSingle();
      if (!goal) return respond({ error: "Meta não encontrada." }, 404);
      const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
      if (body.date > tomorrow || !isDue(goal, body.date)) return respond({ error: "Esta meta não vale para este dia." }, 400);
      const { error } = body.done
        ? await admin.from("goal_checkins").upsert({ goal_id: goal.id, checkin_date: body.date, user_id: portal.user_id }, { onConflict: "goal_id,checkin_date", ignoreDuplicates: true })
        : await admin.from("goal_checkins").delete().eq("goal_id", goal.id).eq("checkin_date", body.date);
      if (error) return respond({ error: "Não foi possível salvar." }, 500);
      return respond({ ok: true });
    }

    if (!portal.diary_enabled) return respond({ error: "O diário alimentar não está ativo." }, 403);

    if (body.action === "diary_add") {
      let photo_path: string | null = null;
      if (body.photo) {
        const [meta, b64] = body.photo.split(",");
        const type = meta.slice(5, meta.indexOf(";"));
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        if (bytes.length > 5_242_880) return respond({ error: "A foto é grande demais." }, 413);
        photo_path = `${patientId}/${crypto.randomUUID()}.${type.split("/")[1]}`;
        const { error: upErr } = await admin.storage.from(BUCKET).upload(photo_path, bytes, { contentType: type });
        if (upErr) return respond({ error: "Não foi possível enviar a foto." }, 500);
      }
      const { error } = await admin.from("food_diary_entries").insert({
        user_id: portal.user_id, patient_id: patientId, meal: stripTags(body.meal), comment: stripTags(body.comment) || null,
        eaten_at: body.eaten_at, photo_path,
      });
      if (error) return respond({ error: "Não foi possível salvar o registro." }, 500);
      return respond({ ok: true });
    }

    const { data: entry } = await admin.from("food_diary_entries").select("id, photo_path").eq("id", body.entry_id).eq("patient_id", patientId).maybeSingle();
    if (!entry) return respond({ error: "Registro não encontrado." }, 404);

    if (body.action === "diary_delete") {
      if (entry.photo_path) await admin.storage.from(BUCKET).remove([entry.photo_path]);
      await admin.from("food_diary_entries").delete().eq("id", entry.id);
      return respond({ ok: true });
    }

    const { error } = await admin.from("diary_messages").insert({ entry_id: entry.id, user_id: portal.user_id, author: "patient", body: stripTags(body.body) });
    if (error) return respond({ error: "Não foi possível enviar a mensagem." }, 500);
    return respond({ ok: true });
  } catch {
    return respond({ error: "Não foi possível processar o pedido." }, 400);
  }
});
