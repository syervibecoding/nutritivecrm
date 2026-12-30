import { useEffect, useRef } from "react";

/**
 * Proteção para editores com salvamento automático:
 * - avisa ao fechar/recarregar a aba enquanto há alteração não salva;
 * - salva o que estiver pendente quando a tela é desmontada (navegação pelo menu).
 */
export function useUnsavedGuard(pending: boolean, flush?: () => void) {
  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  const flushRef = useRef(flush);
  flushRef.current = flush;

  useEffect(() => {
    if (!pending) return;
    const onUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [pending]);

  useEffect(() => () => { if (pendingRef.current) flushRef.current?.(); }, []);
}
