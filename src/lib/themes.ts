export type ThemeId = "oliva" | "terracota" | "floresta" | "areia";

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  description: string;
  /** Swatches for preview: [background, surface, primary, accent] */
  swatches: [string, string, string, string];
}

export const THEMES: ThemeDefinition[] = [
  {
    id: "oliva",
    name: "Oliva & Sálvia",
    description: "A identidade original do Nutritive: verdes calmos e creme suave.",
    swatches: ["hsl(75 25% 95%)", "hsl(75 20% 98%)", "hsl(90 30% 38%)", "hsl(42 75% 42%)"],
  },
  {
    id: "terracota",
    name: "Terracota & Sage",
    description: "Argila quente com verde sereno. Acolhedor e artesanal.",
    swatches: ["hsl(28 40% 96%)", "hsl(30 45% 99%)", "hsl(14 48% 42%)", "hsl(95 22% 38%)"],
  },
  {
    id: "floresta",
    name: "Floresta & Musgo",
    description: "Verdes profundos com musgo. Sóbrio e clínico.",
    swatches: ["hsl(120 18% 95%)", "hsl(120 25% 99%)", "hsl(155 38% 24%)", "hsl(82 42% 34%)"],
  },
  {
    id: "areia",
    name: "Areia Quente",
    description: "Neutros aquecidos com cobre. Leve e minimalista.",
    swatches: ["hsl(40 38% 96%)", "hsl(42 45% 99%)", "hsl(32 32% 34%)", "hsl(24 58% 44%)"],
  },
];

export const DEFAULT_THEME: ThemeId = "oliva";
export const THEME_STORAGE_KEY = "nutritive-theme";

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && THEMES.some((t) => t.id === value);
}
