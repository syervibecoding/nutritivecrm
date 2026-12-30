import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function usePatientPortal(patientId: string | undefined) {
  return useQuery({
    queryKey: ["patient_portals", patientId],
    enabled: !!patientId,
    queryFn: async () => {
      const { data, error } = await supabase.from("patient_portals").select("*").eq("patient_id", patientId!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useSavePortal() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (v: { patientId: string; id?: string; is_active?: boolean; diary_enabled?: boolean; regenerate?: boolean }) => {
      if (!v.id) {
        const { error } = await supabase.from("patient_portals").insert({ patient_id: v.patientId, user_id: user!.id });
        if (error) throw error;
        return;
      }
      const values: { is_active?: boolean; diary_enabled?: boolean; access_token?: string } = {};
      if (v.is_active !== undefined) values.is_active = v.is_active;
      if (v.diary_enabled !== undefined) values.diary_enabled = v.diary_enabled;
      if (v.regenerate) values.access_token = crypto.randomUUID();
      const { error } = await supabase.from("patient_portals").update(values).eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patient_portals"] }),
  });
}

export interface DiaryEntryView {
  id: string;
  patient_id: string;
  patient_name: string;
  eaten_at: string;
  meal: string;
  comment: string | null;
  photo_url: string | null;
  photo_path: string | null;
  reaction: string | null;
  messages: { id: string; author: string; body: string; created_at: string }[];
}

/** Registros do diário (de um paciente ou de todos), com as fotos em links temporários. */
export function useDiaryFeed(opts: { patientId?: string; days: number; unreactedOnly?: boolean }) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["food_diary_entries", user?.id, opts],
    enabled: !!user,
    // Os links das fotos valem 1 h: renova antes de expirarem
    refetchInterval: 50 * 60 * 1000,
    queryFn: async (): Promise<DiaryEntryView[]> => {
      const since = new Date(Date.now() - opts.days * 864e5).toISOString();
      let q = supabase.from("food_diary_entries")
        .select("id, patient_id, eaten_at, meal, comment, photo_path, reaction, patients(name), diary_messages(id, author, body, created_at)")
        .eq("user_id", user!.id).gte("eaten_at", since).order("eaten_at", { ascending: false }).limit(200);
      if (opts.patientId) q = q.eq("patient_id", opts.patientId);
      if (opts.unreactedOnly) q = q.is("reaction", null);
      const { data, error } = await q;
      if (error) throw error;
      const paths = data.map((e) => e.photo_path).filter(Boolean) as string[];
      const signed = paths.length ? (await supabase.storage.from("food-diary").createSignedUrls(paths, 3600)).data ?? [] : [];
      const urlOf = new Map(signed.map((s) => [s.path, s.signedUrl]));
      return data.map((e) => ({
        id: e.id, patient_id: e.patient_id, eaten_at: e.eaten_at, meal: e.meal, comment: e.comment, reaction: e.reaction, photo_path: e.photo_path,
        patient_name: (e.patients as unknown as { name: string } | null)?.name ?? "",
        photo_url: e.photo_path ? urlOf.get(e.photo_path) ?? null : null,
        messages: ((e.diary_messages ?? []) as DiaryEntryView["messages"]).sort((a, b) => a.created_at.localeCompare(b.created_at)),
      }));
    },
  });
}

export function useReactToEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reaction }: { id: string; reaction: string | null }) => {
      const { error } = await supabase.from("food_diary_entries").update({ reaction, reacted_at: reaction ? new Date().toISOString() : null }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["food_diary_entries"] }),
  });
}

export function useDiaryMessage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (v: { entry_id: string; body?: string; deleteId?: string }) => {
      const { error } = v.deleteId
        ? await supabase.from("diary_messages").delete().eq("id", v.deleteId)
        : await supabase.from("diary_messages").insert({ entry_id: v.entry_id, body: v.body!, author: "nutri", user_id: user!.id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["food_diary_entries"] }),
  });
}
