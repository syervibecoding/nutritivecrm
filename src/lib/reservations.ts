import { z } from "zod";

export const attendanceLabels = { online: "On-line", presencial: "Presencial", sem_preferencia: "Sem preferência" };
export const availabilityLabels = { manha: "Manhã", tarde: "Tarde", noite: "Noite", sem_preferencia: "Sem preferência" };
export const statusLabels = { novo: "Novo", em_contato: "Em contato", consulta_combinada: "Consulta combinada", sem_interesse: "Sem interesse" };
export const consentText = "Autorizo o armazenamento destas informações e o contato desta nutricionista sobre minha futura consulta. Posso solicitar a exclusão dos meus dados à nutricionista.";
export const phoneSchema = z.string().max(30).transform(v => v.replace(/\D/g, "")).pipe(z.string().regex(/^[1-9][0-9]{9,14}$/, "Informe um WhatsApp válido com DDD e código do país."));
export const reservationSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(100),
  phone: phoneSchema,
  objective: z.string().trim().max(500).default(""),
  attendance_preference: z.enum(["online", "presencial", "sem_preferencia"]),
  city: z.string().trim().max(100).default(""),
  contact_availability: z.enum(["manha", "tarde", "noite", "sem_preferencia"]),
  consent: z.literal(true, { errorMap: () => ({ message: "Autorize o armazenamento e o contato para continuar." }) }),
}).strict().superRefine((v, ctx) => {
  if (v.attendance_preference === "presencial" && v.city.length < 2) ctx.addIssue({ code: "custom", path: ["city"], message: "Informe sua cidade para atendimento presencial." });
});
export const formSettingsSchema = z.object({ display_name: z.string().trim().min(2, "Informe o nome de apresentação.").max(100), invitation: z.string().trim().min(1, "Informe o convite.").max(500), is_active: z.boolean() }).strict();
export const requestUpdateSchema = z.object({ status: z.enum(["novo", "em_contato", "consulta_combinada", "sem_interesse"]), notes: z.string().max(1000) }).strict();
export function reservationWhatsApp(phone: string, message: string) {
  const validPhone = phoneSchema.parse(phone);
  const validMessage = z.string().trim().min(1).max(1500).parse(message);
  return `https://api.whatsapp.com/send?${new URLSearchParams({ phone: validPhone, text: validMessage })}`;
}
export function entryDestination(isMaster: boolean, isActive: boolean, hasFreeAccess: boolean) {
  return isMaster ? "/master" : isActive || hasFreeAccess ? "/dashboard" : "/reservas";
}
