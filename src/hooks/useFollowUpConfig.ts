import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface FollowUpConfig {
  id: string;
  user_id: string;
  step_name: string;
  label: string;
  days_after: number;
  step_order: number;
  created_at: string;
}

export async function fetchFollowUpConfigs() {
  const { data, error } = await supabase
    .from("custom_follow_up_configs")
    .select("*")
    .order("days_after")
    .order("step_order");
  if (error) throw error;
  return data as FollowUpConfig[];
}

export function useFollowUpConfigs() {
  return useQuery({ queryKey: ["follow-up-configs"], queryFn: fetchFollowUpConfigs });
}

export function useCreateFollowUpConfig() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (config: { step_name: string; label: string; days_after: number; step_order: number }) => {
      const { data, error } = await supabase
        .from("custom_follow_up_configs")
        .insert({ ...config, user_id: user!.id } as any)
        .select()
        .single();
      if (error) throw error;

      // Also create a default message template for this step
      const { error: tplError } = await supabase.from("message_templates").insert({
        user_id: user!.id,
        step_name: config.step_name,
        template_text: `Olá {nome}! Esta é uma mensagem de acompanhamento (${config.label}). Como você está?`,
      } as any);
      if (tplError) throw tplError;

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["follow-up-configs"] });
      queryClient.invalidateQueries({ queryKey: ["message-templates"] });
    },
  });
}

export function useUpdateFollowUpConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; label?: string; days_after?: number; step_order?: number }) => {
      const { error } = await supabase
        .from("custom_follow_up_configs")
        .update(updates)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["follow-up-configs"] });
    },
  });
}

export function useDeleteFollowUpConfig() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ id, step_name }: { id: string; step_name: string }) => {
      const { error } = await supabase
        .from("custom_follow_up_configs")
        .delete()
        .eq("id", id);
      if (error) throw error;

      // Also delete the corresponding message template
      const { error: tplError } = await supabase
        .from("message_templates")
        .delete()
        .eq("step_name", step_name)
        .eq("user_id", user!.id);
      if (tplError) throw tplError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["follow-up-configs"] });
      queryClient.invalidateQueries({ queryKey: ["message-templates"] });
    },
  });
}
