import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { Json } from "@/integrations/supabase/types";
import { loadIbge, loadTaco, loadUsda, type Food, type Nutrients } from "@/lib/nutrition/foods";
import { recipeToFood } from "@/lib/nutrition/recipes";
import { useRecipes } from "@/hooks/useRecipes";

export function useTaco() {
  return useQuery({ queryKey: ["taco"], queryFn: loadTaco, staleTime: Infinity, gcTime: Infinity });
}

export function useIbge() {
  return useQuery({ queryKey: ["ibge"], queryFn: loadIbge, staleTime: Infinity, gcTime: Infinity });
}

export function useUsda() {
  return useQuery({ queryKey: ["usda"], queryFn: loadUsda, staleTime: Infinity, gcTime: Infinity });
}

export function useCustomFoods() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["custom_foods", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("custom_foods").select("*").eq("user_id", user!.id).order("name");
      if (error) throw error;
      return data.map((r): Food & { id: string } => ({
        id: r.id,
        key: `custom:${r.id}`,
        name: r.name,
        category: r.category,
        source: "Meus alimentos",
        unit: r.unit as "g" | "ml",
        nutrients: (r.nutrients ?? {}) as Nutrients,
      }));
    },
  });
}

/** Alimentos próprios + receitas + TACO + IBGE + USDA, numa lista só. IBGE e USDA entram assim que terminam de carregar. */
export function useAllFoods() {
  const taco = useTaco();
  const ibge = useIbge();
  const usda = useUsda();
  const custom = useCustomFoods();
  const recipes = useRecipes();
  const foods = useMemo(() => [
    ...(custom.data ?? []),
    ...(recipes.data ?? []).map(recipeToFood).filter((f): f is Food => !!f),
    ...(taco.data ?? []),
    ...(ibge.data ?? []),
    ...(usda.data ?? []),
  ], [taco.data, ibge.data, usda.data, custom.data, recipes.data]);
  return { foods, isLoading: taco.isLoading || custom.isLoading };
}

export function useSaveCustomFood() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (f: { id?: string; name: string; category?: string; unit: "g" | "ml"; nutrients: Nutrients }) => {
      const values = { name: f.name, category: f.category || "Meus alimentos", unit: f.unit, nutrients: f.nutrients as unknown as Json };
      const q = f.id
        ? supabase.from("custom_foods").update(values).eq("id", f.id).select().single()
        : supabase.from("custom_foods").insert({ ...values, user_id: user!.id }).select().single();
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["custom_foods"] }),
  });
}

export function useDeleteCustomFood() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("custom_foods").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["custom_foods"] }),
  });
}

export function useFoodMeasures() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["food_measures", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("food_measures").select("*").eq("user_id", user!.id).order("name");
      if (error) throw error;
      return data;
    },
  });
}

export function useCreateFoodMeasure() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (m: { food_key: string; name: string; grams: number }) => {
      const { data, error } = await supabase.from("food_measures").insert({ ...m, user_id: user!.id }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["food_measures"] }),
  });
}

export function useDeleteFoodMeasure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("food_measures").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["food_measures"] }),
  });
}
