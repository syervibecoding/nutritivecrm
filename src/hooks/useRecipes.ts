import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { Json, Tables } from "@/integrations/supabase/types";
import type { Ingredient, Measure, RecipeLike } from "@/lib/nutrition/recipes";

export type RecipeRow = Omit<Tables<"recipes">, "ingredients" | "measures" | "kind" | "unit"> & RecipeLike;
const toRecipe = (r: Tables<"recipes">): RecipeRow => ({
  ...r, kind: r.kind as RecipeLike["kind"], unit: r.unit as RecipeLike["unit"],
  ingredients: (r.ingredients ?? []) as unknown as Ingredient[], measures: (r.measures ?? []) as unknown as Measure[],
});

export function useRecipes() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["recipes", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("recipes").select("*").eq("user_id", user!.id).order("name");
      if (error) throw error;
      return data.map(toRecipe);
    },
  });
}

export function useRecipe(id: string | undefined) {
  return useQuery({
    queryKey: ["recipes", "one", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("recipes").select("*").eq("id", id!).single();
      if (error) throw error;
      return toRecipe(data);
    },
  });
}

export function useSaveRecipe() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (r: Partial<RecipeRow> & { name: string }) => {
      const values = {
        name: r.name, kind: r.kind, unit: r.unit, servings: r.servings, final_weight: r.final_weight ?? null,
        ingredients: r.ingredients as unknown as Json, measures: r.measures as unknown as Json,
        instructions: r.instructions, category: r.category ?? null,
      };
      const q = r.id
        ? supabase.from("recipes").update(values).eq("id", r.id).select().single()
        : supabase.from("recipes").insert({ ...values, user_id: user!.id }).select().single();
      const { data, error } = await q;
      if (error) throw error;
      return toRecipe(data);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recipes"] }),
  });
}

export function useDeleteRecipe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("recipes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recipes"] }),
  });
}

export function useImportRecipe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await supabase.rpc("import_recipe_by_code", { p_code: code });
      if (error) throw new Error(error.message.includes("não encontrado") ? "Código não encontrado." : "Não foi possível importar.");
      return data as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recipes"] }),
  });
}

export function useMealTemplates(kind: "plan" | "meal") {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["meal_templates", user?.id, kind],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("meal_templates").select("*").eq("user_id", user!.id).eq("kind", kind).order("name");
      if (error) throw error;
      return data;
    },
  });
}

export function useSaveMealTemplate() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (t: { kind: "plan" | "meal"; name: string; method?: string | null; payload: unknown }) => {
      const { error } = await supabase.from("meal_templates").insert({ ...t, payload: t.payload as Json, user_id: user!.id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["meal_templates"] }),
  });
}

export function useDeleteMealTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("meal_templates").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["meal_templates"] }),
  });
}
