import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";

const payloadSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().max(30).transform(v => v.replace(/\D/g, "")).pipe(z.string().regex(/^[1-9][0-9]{9,14}$/)),
  objective: z.string().trim().max(500).default(""),
  attendance_preference: z.enum(["online", "presencial", "sem_preferencia"]),
  city: z.string().trim().max(100).default(""),
  contact_availability: z.enum(["manha", "tarde", "noite", "sem_preferencia"]),
  consent: z.literal(true),
}).strict().superRefine((v,ctx) => {
  if(v.attendance_preference === "presencial" && v.city.length < 2) ctx.addIssue({code:"custom",path:["city"],message:"Informe sua cidade."});
});
const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("get"), token: z.string().uuid() }).strict(),
  z.object({ action: z.literal("submit"), token: z.string().uuid(), submission_id: z.string().uuid(), website: z.string().max(200).default(""), payload: payloadSchema }).strict(),
]);
const respond = (body: unknown, status=200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
Deno.serve(async (req) => {
  if(req.method === "OPTIONS") return new Response("ok",{headers:corsHeaders});
  if(req.method !== "POST") return respond({error:"Método não permitido."},405);
  try {
    const text = await req.text();
    if(text.length > 8000) return respond({error:"Envio muito grande."},413);
    const parsed = bodySchema.safeParse(JSON.parse(text));
    if(!parsed.success) return respond({error:"Confira os campos e autorize o contato.",fields:parsed.error.flatten().fieldErrors},400);
    const body = parsed.data;
    if(body.action === "submit" && body.website) return respond({error:"Não foi possível enviar."},400);
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if(!url || !key) return respond({error:"Serviço indisponível."},503);
    const admin = createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
    if(body.action === "get") {
      const {data,error} = await admin.from("reservation_forms").select("display_name,invitation").eq("public_token",body.token).eq("is_active",true).maybeSingle();
      if(error) return respond({error:"Não foi possível carregar o formulário."},500);
      if(!data) return respond({error:"Este formulário está pausado ou não está disponível."},404);
      return respond({form:data});
    }
    const {error} = await admin.rpc("submit_reservation",{p_token:body.token,p_submission_id:body.submission_id,p_payload:body.payload});
    if(error) return respond({error:error.message.includes("Formulário indisponível") ? "Este formulário está pausado ou não está disponível." : "Não foi possível salvar. Tente novamente."},error.message.includes("Formulário indisponível")?404:500);
    return respond({ok:true});
  } catch { return respond({error:"Não foi possível processar este envio."},400); }
});
