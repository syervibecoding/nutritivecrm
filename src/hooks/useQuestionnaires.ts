import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { Json } from "@/integrations/supabase/types";
import type { Band, Question } from "@/lib/questionnaires/engine";

export function useQuestionnaireTemplates() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["questionnaire_templates", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("questionnaire_templates").select("*").eq("user_id", user!.id).order("name");
      if (error) throw error;
      return data.map((t) => ({ ...t, questions: t.questions as unknown as Question[], bands: t.bands as unknown as Band[] }));
    },
  });
}

export function useSaveQuestionnaireTemplate() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (t: { id?: string; name: string; description?: string | null; questions: Question[]; bands: Band[] }) => {
      const values = { name: t.name, description: t.description ?? null, questions: t.questions as unknown as Json, bands: t.bands as unknown as Json };
      const { error } = t.id
        ? await supabase.from("questionnaire_templates").update(values).eq("id", t.id)
        : await supabase.from("questionnaire_templates").insert({ ...values, user_id: user!.id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["questionnaire_templates"] }),
  });
}

export function useDeleteQuestionnaireTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("questionnaire_templates").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["questionnaire_templates"] }),
  });
}

export function usePregnancyWeeks(pregnancyId: string | undefined) {
  return useQuery({
    queryKey: ["pregnancy_weeks", pregnancyId],
    enabled: !!pregnancyId,
    queryFn: async () => {
      const { data, error } = await supabase.from("pregnancy_weeks").select("*").eq("pregnancy_id", pregnancyId!).order("week");
      if (error) throw error;
      return data;
    },
  });
}

export function useSavePregnancyWeek() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (w: { pregnancy_id: string; week: number; measured_at: string; weight_kg: number | null; triceps_mm: number | null; arm_cm: number | null }) => {
      const { error } = await supabase.from("pregnancy_weeks").upsert({ ...w, user_id: user!.id }, { onConflict: "pregnancy_id,week" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["pregnancy_weeks"] }),
  });
}

export function useDeletePregnancyWeek() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("pregnancy_weeks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["pregnancy_weeks"] }),
  });
}
