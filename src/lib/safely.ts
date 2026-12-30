import { toast } from "sonner";

/** Roda uma ação de botão e mostra um aviso claro se ela falhar (em vez de falhar em silêncio). */
export async function safely(fn: () => Promise<unknown>, errorMessage = "Não foi possível concluir. Tente de novo.") {
  try {
    await fn();
  } catch {
    toast.error(errorMessage);
  }
}
