import { tacoMeasures } from "./householdMeasures";
// Banco de alimentos: TACO (4ª edição, NEPA/UNICAMP, 2011) + alimentos próprios do nutricionista.
// Valores por 100 g (ou 100 ml).

export const NUTRIENTS = [
  { key: "kcal", label: "Energia", unit: "kcal", macro: true },
  { key: "ptn", label: "Proteína", unit: "g", macro: true },
  { key: "cho", label: "Carboidrato", unit: "g", macro: true },
  { key: "lip", label: "Lipídio", unit: "g", macro: true },
  { key: "fib", label: "Fibra alimentar", unit: "g", macro: true },
  { key: "sat", label: "Gordura saturada", unit: "g" },
  { key: "mono", label: "Gordura monoinsaturada", unit: "g" },
  { key: "poli", label: "Gordura poli-insaturada", unit: "g" },
  { key: "trans", label: "Gordura trans", unit: "g" },
  { key: "col", label: "Colesterol", unit: "mg" },
  { key: "ca", label: "Cálcio", unit: "mg" },
  { key: "mg", label: "Magnésio", unit: "mg" },
  { key: "mn", label: "Manganês", unit: "mg" },
  { key: "p", label: "Fósforo", unit: "mg" },
  { key: "fe", label: "Ferro", unit: "mg" },
  { key: "na", label: "Sódio", unit: "mg" },
  { key: "k", label: "Potássio", unit: "mg" },
  { key: "cu", label: "Cobre", unit: "mg" },
  { key: "zn", label: "Zinco", unit: "mg" },
  { key: "ret", label: "Retinol", unit: "mcg" },
  { key: "re", label: "Vitamina A (RE)", unit: "mcg" },
  { key: "rae", label: "Vitamina A (RAE)", unit: "mcg" },
  { key: "b1", label: "Tiamina (B1)", unit: "mg" },
  { key: "b2", label: "Riboflavina (B2)", unit: "mg" },
  { key: "b3", label: "Niacina (B3)", unit: "mg" },
  { key: "b6", label: "Piridoxina (B6)", unit: "mg" },
  { key: "vc", label: "Vitamina C", unit: "mg" },
] as const;

export type NutrientKey = (typeof NUTRIENTS)[number]["key"];
export type Nutrients = Partial<Record<NutrientKey, number>>;

export interface Food {
  key: string; // "taco:<id>" ou "custom:<uuid>"
  name: string;
  category: string;
  source: "TACO" | "Meus alimentos" | "Receita";
  /** Medidas que já vêm com o alimento (ex.: a porção de uma receita). */
  measures?: { name: string; grams: number }[];
  unit: "g" | "ml";
  nutrients: Nutrients;
}

export const TACO_CITATION =
  "NEPA/UNICAMP. Tabela Brasileira de Composição de Alimentos (TACO), 4ª ed. revisada e ampliada. Campinas: NEPA-UNICAMP, 2011.";

interface TacoRow extends Nutrients { id: number; n: string; c: string }

let tacoCache: Food[] | null = null;

/** Carrega a TACO sob demanda (o arquivo só entra no bundle das telas que usam alimentos). */
export async function loadTaco(): Promise<Food[]> {
  if (tacoCache) return tacoCache;
  const mod = await import("@/data/taco.json");
  const rows = (mod.default ?? mod) as unknown as TacoRow[];
  tacoCache = rows.map(({ id, n, c, ...nutrients }) => ({
    key: `taco:${id}`,
    name: n,
    category: c,
    source: "TACO" as const,
    unit: "g" as const,
    nutrients,
    measures: tacoMeasures(id),
  }));
  return tacoCache;
}

export const normalizeText = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[,/-]+/g, " ").replace(/\s+/g, " ").trim();

/**
 * Busca: nomes que começam com o termo vêm primeiro; depois os que contêm todas as palavras.
 * Dentro de cada grupo, os alimentos próprios do nutricionista aparecem antes.
 */
export function searchFoods(foods: Food[], term: string, limit = 30): Food[] {
  const q = normalizeText(term);
  if (q.length < 2) return [];
  const words = q.split(" ");
  const starts: Food[] = [];
  const contains: Food[] = [];
  for (const f of foods) {
    const n = normalizeText(f.name);
    if (n.startsWith(q)) starts.push(f);
    else if (words.every((w) => n.includes(w))) contains.push(f);
  }
  const PRIORITY = { "Meus alimentos": 0, Receita: 1, TACO: 2 } as const;
  const rank = (a: Food, b: Food) => (a.source === b.source ? a.name.length - b.name.length : PRIORITY[a.source] - PRIORITY[b.source]);
  return [...starts.sort(rank), ...contains.sort(rank)].slice(0, limit);
}

/** Converte valores informados para uma porção em valores por 100 g. */
export function per100FromPortion(values: Nutrients, portionGrams: number): Nutrients {
  const out: Nutrients = {};
  for (const [k, v] of Object.entries(values)) {
    if (typeof v === "number" && Number.isFinite(v)) out[k as NutrientKey] = Math.round((v * 100 / portionGrams) * 100) / 100;
  }
  return out;
}

export const hasEnergyData = (f: Pick<Food, "nutrients">) => typeof f.nutrients.kcal === "number";
