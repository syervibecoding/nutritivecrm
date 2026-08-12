import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DEFAULT_THEME, THEME_STORAGE_KEY, isThemeId, type ThemeId } from "@/lib/themes";

interface ThemeContextType {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  saving: boolean;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: DEFAULT_THEME,
  setTheme: () => {},
  saving: false,
});

export const useTheme = () => useContext(ThemeContext);

function readStoredTheme(): ThemeId {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeId(stored)) return stored;
  } catch {
    /* localStorage indisponível */
  }
  return DEFAULT_THEME;
}

function applyTheme(theme: ThemeId) {
  document.documentElement.setAttribute("data-theme", theme);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [theme, setThemeState] = useState<ThemeId>(readStoredTheme);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // Carrega a preferência salva do usuário logado
  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    supabase
      .from("profiles")
      .select("theme")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        const remote = (data as { theme?: string } | null)?.theme;
        if (isThemeId(remote)) {
          setThemeState(remote);
          try {
            localStorage.setItem(THEME_STORAGE_KEY, remote);
          } catch {
            /* noop */
          }
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const setTheme = useCallback(
    (next: ThemeId) => {
      setThemeState(next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        /* noop */
      }
      if (!user) return;
      setSaving(true);
      supabase
        .from("profiles")
        .update({ theme: next } as never)
        .eq("id", user.id)
        .then(() => setSaving(false));
    },
    [user],
  );

  return <ThemeContext.Provider value={{ theme, setTheme, saving }}>{children}</ThemeContext.Provider>;
}
