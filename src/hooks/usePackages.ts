import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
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

export function useAllPackages() {
  return useQuery({
    queryKey: ["packages-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("packages").select("*").order("num_consultations");
      if (error) throw error;
      return data;
    },
  });
}

export function usePackages() {
  const effectiveUserId = useEffectiveUserId();

  return useQuery({
    queryKey: ["packages", effectiveUserId],
    queryFn: async () => {
      let query = supabase.from("packages").select("*").order("num_consultations");
      if (effectiveUserId) {
        query = query.eq("user_id", effectiveUserId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function useCreatePackage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (pkg: { name: string; num_consultations: number; description?: string; price?: number }) => {
      const { data, error } = await supabase.from("packages").insert({ ...pkg, user_id: user?.id } as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["packages"] }),
  });
}

export function useUpdatePackage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; name?: string; num_consultations?: number; description?: string; price?: number }) => {
      const { data, error } = await supabase.from("packages").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["packages"] }),
  });
}

export function useDeletePackage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("packages").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["packages"] }),
  });
}
