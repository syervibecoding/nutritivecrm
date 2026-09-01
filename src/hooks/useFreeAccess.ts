import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/** Acesso gratuito concedido pelo master ao usuário logado */
export function useMyFreeAccess() {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ["free-access", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles" as any)
        .select("free_access_until")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return ((data as any)?.free_access_until as string | null) ?? null;
    },
  });

  const until = query.data ? new Date(query.data) : null;
  const hasFreeAccess = !!until && until.getTime() > Date.now();

  return { freeAccessUntil: until, hasFreeAccess, isLoading: query.isLoading };
}

/** Master concede (ou remove) dias de acesso gratuito para uma conta */
export function useGrantFreeAccess() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, days }: { userId: string; days: number }) => {
      const until =
        days > 0 ? new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString() : null;
      const { error } = await supabase
        .from("profiles" as any)
        .update({ free_access_until: until } as any)
        .eq("id", userId);
      if (error) throw error;
      return until;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["all-profiles"] });
      queryClient.invalidateQueries({ queryKey: ["free-access"] });
    },
  });
}
