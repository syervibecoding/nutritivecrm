import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useUserRole() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["user-role", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles" as any)
        .select("role")
        .eq("user_id", user!.id);
      if (error) throw error;
      const roles = (data as any[]) || [];
      return {
        isMaster: roles.some((r: any) => r.role === "admin"),
        roles: roles.map((r: any) => r.role as string),
      };
    },
  });
}

export function useAllProfiles() {
  const { data: roleData } = useUserRole();

  return useQuery({
    queryKey: ["all-profiles"],
    enabled: !!roleData?.isMaster,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_all_profiles" as any);
      if (error) throw error;
      return data as any[];
    },
  });
}
