import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { todayIso } from "@/lib/dates";
import { supabase } from "@/integrations/supabase/client";
import { generateFollowUpSteps } from "@/lib/follow-up";
import type { TablesInsert } from "@/integrations/supabase/types";
import { useAuth } from "@/contexts/AuthContext";
import { fetchFollowUpConfigs } from "@/hooks/useFollowUpConfig";
import { useMaster } from "@/contexts/MasterContext";

function useEffectiveUserId() {
  const { user } = useAuth();
  try {
    const { impersonatedUserId } = useMaster();
    return impersonatedUserId || user?.id || null;
  } catch {
    return user?.id || null;
  }
}

export function useAllPatients() {
  return useQuery({
    queryKey: ["patients-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function usePatients() {
  const effectiveUserId = useEffectiveUserId();

  return useQuery({
    queryKey: ["patients", effectiveUserId],
    queryFn: async () => {
      let query = supabase.from("patients").select("*").order("created_at", { ascending: false });
      if (effectiveUserId) {
        query = query.eq("user_id", effectiveUserId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function usePatient(id: string | undefined) {
  return useQuery({
    queryKey: ["patients", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select("*")
        .eq("id", id!)
        .single();
      if (error) throw error;
      return data;
    },
  });
}

export function useCreatePatient() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (patient: Omit<TablesInsert<"patients">, "user_id">) => {
      // Busca a configuração do ciclo na hora de salvar (a tela pode ter aberto antes de ela carregar)
      const followUpConfigs = await queryClient.fetchQuery({ queryKey: ["follow-up-configs"], queryFn: fetchFollowUpConfigs, staleTime: 30_000 });
      const { data, error } = await supabase
        .from("patients")
        .insert({ ...patient, user_id: user?.id } as any)
        .select()
        .single();
      if (error) throw error;

      const configs = followUpConfigs.map(c => ({
        step_name: c.step_name,
        label: c.label,
        days_after: c.days_after,
        step_order: c.step_order,
      }));
      const steps = generateFollowUpSteps(patient.first_consultation_date, configs);
      const stepsWithPatient = steps.map((s) => ({ ...s, patient_id: data.id }));
      const { error: stepsError } = await supabase
        .from("follow_up_steps")
        .insert(stepsWithPatient);
      if (stepsError) {
        // Sem as etapas o cadastro fica pela metade: desfaz para a nova tentativa não duplicar o paciente
        await supabase.from("patients").delete().eq("id", data.id);
        throw stepsError;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      queryClient.invalidateQueries({ queryKey: ["follow-up-steps"] });
      queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
    },
  });
}

export function useUpdatePatient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<TablesInsert<"patients">>) => {
      const { data, error } = await supabase
        .from("patients")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      queryClient.invalidateQueries({ queryKey: ["patients", data.id] });
      // Agenda e Dashboard trazem nome e telefone junto das etapas
      queryClient.invalidateQueries({ queryKey: ["follow-up-all"] });
      queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["follow-up-steps"] });
    },
  });
}

/** Ao corrigir a data da primeira consulta, as etapas ainda pendentes andam o mesmo número de dias. */
export async function shiftPendingSteps(patientId: string, oldDate: string, newDate: string) {
  const delta = differenceInCalendarDays(parseISO(newDate), parseISO(oldDate));
  if (!delta) return 0;
  const { data: steps, error } = await supabase
    .from("follow_up_steps").select("id, due_date").eq("patient_id", patientId).eq("status", "pendente");
  if (error) throw error;
  for (const s of steps ?? []) {
    const { error: e } = await supabase.from("follow_up_steps")
      .update({ due_date: format(addDays(parseISO(s.due_date), delta), "yyyy-MM-dd") }).eq("id", s.id);
    if (e) throw e;
  }
  return steps?.length ?? 0;
}

/**
 * Novo ciclo a partir de um retorno: as mensagens ainda pendentes do ciclo anterior saem,
 * as etapas configuradas são geradas a partir da nova data, e ela passa a ser o início do ciclo
 * (usada no fim do ciclo e em {data_consulta}). As já enviadas ficam no histórico.
 */
export async function startNewCycle(patientId: string, startDate: string) {
  const configs = await fetchFollowUpConfigs();
  const steps = generateFollowUpSteps(startDate, configs.map((c) => ({ step_name: c.step_name, label: c.label, days_after: c.days_after, step_order: c.step_order })));
  const { error: delError } = await supabase.from("follow_up_steps").delete().eq("patient_id", patientId).eq("status", "pendente");
  if (delError) throw delError;
  const { error: insError } = await supabase.from("follow_up_steps").insert(steps.map((st) => ({ ...st, patient_id: patientId })));
  if (insError) throw insError;
  const { error: upError } = await supabase.from("patients").update({ first_consultation_date: startDate, status: "ativo" }).eq("id", patientId);
  if (upError) throw upError;
  return steps.length;
}

/** Apaga pacientes. Os registros clínicos saem em cascata no banco; as fotos do diário ficam no storage e são removidas aqui. */
async function deletePatients(ids: string[]) {
  if (ids.length === 0) return;
  const { error: stepsError } = await supabase.from("follow_up_steps").delete().in("patient_id", ids);
  if (stepsError) throw stepsError;
  for (const id of ids) {
    const { data: files } = await supabase.storage.from("food-diary").list(id, { limit: 1000 });
    if (files?.length) await supabase.storage.from("food-diary").remove(files.map((f) => `${id}/${f.name}`));
  }
  const { error } = await supabase.from("patients").delete().in("id", ids);
  if (error) throw error;
}

function useInvalidateAfterDelete() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["patients"] });
    queryClient.invalidateQueries({ queryKey: ["follow-up-steps"] });
    queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
    queryClient.invalidateQueries({ queryKey: ["follow-up-all"] });
  };
}

export function useDeletePatient() {
  const onSuccess = useInvalidateAfterDelete();
  return useMutation({ mutationFn: (id: string) => deletePatients([id]), onSuccess });
}

export function useDeletePatients() {
  const onSuccess = useInvalidateAfterDelete();
  return useMutation({ mutationFn: (ids: string[]) => deletePatients(ids), onSuccess });
}

export function useFollowUpSteps(patientId: string | undefined) {
  return useQuery({
    queryKey: ["follow-up-steps", patientId],
    enabled: !!patientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("follow_up_steps")
        .select("*")
        .eq("patient_id", patientId!)
        .order("due_date").order("step_order");
      if (error) throw error;
      return data;
    },
  });
}

export function useMarkStepSent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (stepId: string) => {
      const { error } = await supabase
        .from("follow_up_steps")
        .update({ status: "enviado", sent_at: new Date().toISOString() })
        .eq("id", stepId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["follow-up-steps"] });
      queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["follow-up-all"] });
    },
  });
}

/** Desfaz o envio: a etapa volta a pendente (o atraso é calculado pela data). */
export function useUnmarkStepSent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (stepId: string) => {
      const { error } = await supabase
        .from("follow_up_steps")
        .update({ status: "pendente", sent_at: null })
        .eq("id", stepId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["follow-up-steps"] });
      queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["follow-up-all"] });
    },
  });
}

export function useFollowUpAll() {
  const effectiveUserId = useEffectiveUserId();

  return useQuery({
    queryKey: ["follow-up-all", effectiveUserId],
    queryFn: async () => {
      let query = supabase
        .from("follow_up_steps")
        .select("*, patients(*)")
        .order("due_date");
      if (effectiveUserId) {
        query = query.eq("patients.user_id", effectiveUserId);
      }
      const { data, error } = await query;
      if (error) throw error;
      // Filter out steps where patient didn't match the user filter
      return (data || []).filter((step: any) => step.patients !== null);
    },
  });
}

export function useTodayTasks() {
  const effectiveUserId = useEffectiveUserId();

  return useQuery({
    queryKey: ["today-tasks", effectiveUserId],
    queryFn: async () => {
      const today = todayIso();
      const { data, error } = await supabase
        .from("follow_up_steps")
        .select("*, patients(*)")
        .lte("due_date", today)
        .eq("status", "pendente")
        .order("due_date");
      if (error) throw error;
      // Filter by effective user if impersonating
      if (effectiveUserId) {
        return data.filter((d: any) => d.patients?.user_id === effectiveUserId);
      }
      return data;
    },
  });
}

export function useMessageTemplates() {
  return useQuery({
    queryKey: ["message-templates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("message_templates")
        .select("*")
        .order("step_name");
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, template_text }: { id: string; template_text: string }) => {
      const { error } = await supabase
        .from("message_templates")
        .update({ template_text })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["message-templates"] });
    },
  });
}
