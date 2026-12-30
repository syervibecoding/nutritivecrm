import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { todayIso } from "@/lib/dates";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { useAuth } from "@/contexts/AuthContext";

type ClinicalTable = "consultations" | "anthropometric_assessments" | "energy_calculations" | "meal_plans" | "clinical_documents" | "patient_goals" | "lab_results" | "questionnaire_responses" | "pregnancies";

// O cliente tipado não aceita nome de tabela genérico; a tipagem fica nos retornos.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const from = (table: ClinicalTable) => supabase.from(table) as any;

const ORDER: Record<ClinicalTable, string> = {
  consultations: "consulted_at",
  anthropometric_assessments: "assessed_at",
  energy_calculations: "calculated_at",
  meal_plans: "planned_at",
  clinical_documents: "document_date",
  patient_goals: "start_date",
  lab_results: "collected_at",
  questionnaire_responses: "applied_at",
  pregnancies: "lmp",
};

export type Consultation = Tables<"consultations">;
export type AnthropometricAssessment = Tables<"anthropometric_assessments">;
export type EnergyCalculation = Tables<"energy_calculations">;
export type MealPlanRecord = Tables<"meal_plans">;
export type ClinicalDocument = Tables<"clinical_documents">;
export type PatientGoal = Tables<"patient_goals">;
export type LabResult = Tables<"lab_results">;
export type QuestionnaireResponse = Tables<"questionnaire_responses">;
export type Pregnancy = Tables<"pregnancies">;

export function useClinicalList<T extends ClinicalTable>(table: T, patientId: string | undefined) {
  return useQuery({
    queryKey: [table, "patient", patientId],
    enabled: !!patientId,
    queryFn: async () => {
      const { data, error } = await from(table)
        .select("*")
        .eq("patient_id", patientId!)
        .order(ORDER[table], { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Tables<T>[];
    },
  });
}

export function useClinicalRecord<T extends ClinicalTable>(table: T, id: string | undefined) {
  return useQuery({
    queryKey: [table, id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await from(table).select("*").eq("id", id!).single();
      if (error) throw error;
      return data as Tables<T>;
    },
  });
}

export function useCreateClinical<T extends ClinicalTable>(table: T) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (values: Omit<TablesInsert<T>, "user_id">) => {
      // A data padrão do banco é a de UTC (vira amanhã depois das 21h no Brasil): manda a data local
      const dateField = ORDER[table];
      const withDate = dateField !== "lmp" && !(dateField in (values as object)) ? { ...values, [dateField]: todayIso() } : values;
      const { data, error } = await from(table)
        .insert({ ...withDate, user_id: user?.id })
        .select()
        .single();
      if (error) throw error;
      return data as Tables<T>;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [table] }),
  });
}

export function useUpdateClinical<T extends ClinicalTable>(table: T) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...values }: TablesUpdate<T> & { id: string }) => {
      const { data, error } = await from(table).update(values).eq("id", id).select().single();
      if (error) throw error;
      return data as Tables<T>;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [table] }),
  });
}

export function useDeleteClinical(table: ClinicalTable) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await from(table).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [table] }),
  });
}

/** Duplica um registro com a data de hoje e o sufixo "(cópia)" no nome, quando houver. */
export function useDuplicateClinical<T extends ClinicalTable>(table: T) {
  const create = useCreateClinical(table);
  return useMutation({
    mutationFn: async (record: Tables<T>) => {
      const { id: _id, user_id: _u, created_at: _c, updated_at: _up, ...rest } = record as Record<string, unknown>;
      const copy: Record<string, unknown> = { ...rest, [ORDER[table]]: todayIso() };
      // A cópia nunca nasce liberada para o paciente
      if ("released_to_patient" in copy) copy.released_to_patient = false;
      // Questionário "aplicado de novo" mantém o nome do instrumento
      if (typeof copy.name === "string" && table !== "questionnaire_responses") copy.name = `${copy.name} (cópia)`;
      if (typeof copy.title === "string") copy.title = `${copy.title} (cópia)`;
      return create.mutateAsync(copy as Omit<TablesInsert<T>, "user_id">);
    },
  });
}
