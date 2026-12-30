import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { DocumentKind } from "@/lib/documents/templates";

export function useProfessionalProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["professional-profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, professional_council, professional_document, clinic_address, clinic_phone")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateProfessionalProfile() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (values: { full_name?: string | null; professional_council?: string | null; professional_document?: string | null; clinic_address?: string | null; clinic_phone?: string | null }) => {
      const { error } = await supabase.from("profiles").update(values).eq("id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["professional-profile"] }),
  });
}

export function useDocumentTemplates(kind?: DocumentKind) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["document_templates", user?.id, kind ?? "all"],
    enabled: !!user,
    queryFn: async () => {
      let q = supabase.from("document_templates").select("*").eq("user_id", user!.id).order("name");
      if (kind) q = q.eq("kind", kind);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });
}

export function useSaveDocumentTemplate() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (t: { id?: string; kind: DocumentKind; name: string; content: string }) => {
      const { error } = t.id
        ? await supabase.from("document_templates").update({ name: t.name, content: t.content }).eq("id", t.id)
        : await supabase.from("document_templates").insert({ kind: t.kind, name: t.name, content: t.content, user_id: user!.id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["document_templates"] }),
  });
}

export function useDeleteDocumentTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("document_templates").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["document_templates"] }),
  });
}

export function useGoalCheckins(goalIds: string[]) {
  return useQuery({
    queryKey: ["goal_checkins", goalIds],
    enabled: goalIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("goal_checkins").select("*").in("goal_id", goalIds).order("checkin_date");
      if (error) throw error;
      return data;
    },
  });
}

export function useToggleCheckin() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ goalId, date, existingId }: { goalId: string; date: string; existingId?: string }) => {
      const { error } = existingId
        ? await supabase.from("goal_checkins").delete().eq("id", existingId)
        : await supabase.from("goal_checkins").insert({ goal_id: goalId, checkin_date: date, user_id: user!.id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goal_checkins"] }),
  });
}
