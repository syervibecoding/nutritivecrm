import { supabase } from "@/integrations/supabase/client";

/** Chama a função do portal e devolve a mensagem de erro do servidor quando houver. */
export async function portalCall<T = unknown>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("patient-portal", { body });
  if (error) {
    let message = "Não foi possível conectar. Tente novamente.";
    if (error.context instanceof Response) {
      const response = await error.context.json().catch(() => null);
      message = response?.error || message;
    }
    throw new Error(message);
  }
  return data as T;
}

/** Reduz a foto para no máximo 1600 px e JPEG, para o envio ficar leve. */
export async function compressImage(file: File, maxSide = 1600, quality = 0.8): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Não foi possível ler a imagem."));
      i.src = url;
    });
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const DIARY_MEALS = ["Café da manhã", "Lanche da manhã", "Almoço", "Lanche da tarde", "Jantar", "Ceia", "Outro"];
export const REACTIONS = ["👏", "😋", "👍", "💪", "🤔", "⚠️"];

export interface PortalData {
  patient: { firstName: string };
  professional: { name: string | null; council: string | null; phone: string | null };
  diaryEnabled: boolean;
  plans: { id: string; name: string; method: string; planned_at: string; guidance: string | null; meals: { id: string; name: string; time?: string; note?: string; text?: string; items: { id: string; name: string; quantity: number; measureName: string; grams: number; unit: string; recipeId?: string }[] }[] }[];
  recipes?: { id: string; name: string; servings: number; instructions: string }[];
  documents: { id: string; kind: string; title: string; document_date: string; content: string }[];
  goals: { id: string; name: string; description: string | null; start_date: string; end_date: string; frequency: number; weekdays: number[]; checkins: string[] }[];
  pregnancy: { lmp: string; pregnancy_type: string; pre_weight_kg: number; height_cm: number; pregnancy_weeks: { week: number; weight_kg: number | null }[] } | null;
  diary: { id: string; eaten_at: string; meal: string; comment: string | null; photo_url: string | null; reaction: string | null; diary_messages: { id: string; author: "nutri" | "patient"; body: string; created_at: string }[] }[];
}
