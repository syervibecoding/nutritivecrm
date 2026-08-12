import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { getStripeEnvironment } from "@/lib/stripe";

export interface SubscriptionRow {
  id: string;
  status: string;
  price_id: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean | null;
  environment: string;
}

const ACTIVE_STATUSES = ["active", "trialing", "past_due"];

export function useSubscription() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  let environment: string | null = null;
  try {
    environment = getStripeEnvironment();
  } catch {
    environment = null;
  }

  const query = useQuery({
    queryKey: ["subscription", user?.id, environment],
    enabled: !!user?.id && !!environment,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subscriptions" as any)
        .select("*")
        .eq("user_id", user!.id)
        .eq("environment", environment!)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data as any as SubscriptionRow) ?? null;
    },
  });

  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel(`subscriptions-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "subscriptions", filter: `user_id=eq.${user.id}` },
        () => queryClient.invalidateQueries({ queryKey: ["subscription", user.id, environment] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, environment, queryClient]);

  const sub = query.data;
  const periodEnd = sub?.current_period_end ? new Date(sub.current_period_end) : null;
  const inPeriod = !periodEnd || periodEnd.getTime() > Date.now();
  const isActive = !!sub && inPeriod && (ACTIVE_STATUSES.includes(sub.status) || sub.status === "canceled");

  return {
    subscription: sub ?? null,
    isActive,
    isPastDue: sub?.status === "past_due",
    isLoading: query.isLoading,
    periodEnd,
  };
}
