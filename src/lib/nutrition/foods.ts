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

export type FoodSource = "TACO" | "IBGE" | "USDA" | "Meus alimentos" | "Receita";
/** Tabelas oficiais de composição carregadas no sistema. */
export const TABLE_SOURCES = ["TACO", "IBGE", "USDA"] as const;

export interface Food {
  key: string; // "taco:<id>", "ibge:<código>-<preparo>", "usda:<fdc_id>", "custom:<uuid>" ou "recipe:<uuid>"
  name: string;
  category: string;
  source: FoodSource;
  /** Medidas que já vêm com o alimento (ex.: a porção de uma receita). */
  measures?: { name: string; grams: number }[];
  unit: "g" | "ml";
  nutrients: Nutrients;
}

export const TACO_CITATION =
  "NEPA/UNICAMP. Tabela Brasileira de Composição de Alimentos (TACO), 4ª ed. revisada e ampliada. Campinas: NEPA-UNICAMP, 2011.";

export const IBGE_CITATION =
  "IBGE. Pesquisa de Orçamentos Familiares 2008-2009: Tabelas de Composição Nutricional dos Alimentos Consumidos no Brasil. Rio de Janeiro: IBGE, 2011.";
export const USDA_CITATION =
  "U.S. Department of Agriculture, Agricultural Research Service. FoodData Central: SR Legacy, 2018. fdc.nal.usda.gov (domínio público). Nomes em inglês.";
export const SOURCE_CITATIONS: Record<string, string> = { TACO: TACO_CITATION, IBGE: IBGE_CITATION, USDA: USDA_CITATION };

/** Citação das tabelas usadas por uma lista de alimentos (ex.: itens de um plano). */
export function citationsFor(sources: Iterable<string>): string {
  const used = new Set(sources);
  return TABLE_SOURCES.filter((s) => used.has(s)).map((s) => SOURCE_CITATIONS[s]).join(" ");
}

/** Origem de um alimento pela chave. */
export function sourceOfKey(key: string): FoodSource | null {
  const p = key.split(":")[0];
  return p === "taco" ? "TACO" : p === "ibge" ? "IBGE" : p === "usda" ? "USDA" : p === "custom" ? "Meus alimentos" : p === "recipe" ? "Receita" : null;
}

interface TacoRow extends Nutrients { id: number; n: string; c: string }
interface IbgeRow extends Nutrients { id: string; n: string }
interface UsdaRow extends Nutrients { id: number; n: string; c: string; m?: [string, number][] }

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

let ibgeCache: Food[] | null = null;
/** Tabela do IBGE (POF 2008-2009), sob demanda. Os nomes vêm sem acento no arquivo oficial. */
export async function loadIbge(): Promise<Food[]> {
  if (ibgeCache) return ibgeCache;
  const mod = await import("@/data/ibge.json");
  const rows = (mod.default ?? mod) as unknown as IbgeRow[];
  ibgeCache = rows.map(({ id, n, ...nutrients }) => ({ key: `ibge:${id}`, name: n, category: "IBGE (POF 2008-2009)", source: "IBGE" as const, unit: "g" as const, nutrients }));
  return ibgeCache;
}

let usdaCache: Food[] | null = null;
/** Tabela da USDA (SR Legacy), sob demanda, com as medidas caseiras dela. */
export async function loadUsda(): Promise<Food[]> {
  if (usdaCache) return usdaCache;
  const mod = await import("@/data/usda.json");
  const rows = (mod.default ?? mod) as unknown as UsdaRow[];
  usdaCache = rows.map(({ id, n, c, m, ...nutrients }) => ({
    key: `usda:${id}`, name: n, category: c, source: "USDA" as const, unit: "g" as const, nutrients,
    measures: m?.map(([name, grams]) => ({ name, grams })),
  }));
  return usdaCache;
}

export const normalizeText = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[,/-]+/g, " ").replace(/\s+/g, " ").trim();

/**
 * Busca: nomes que começam com o termo vêm primeiro; depois os que contêm todas as palavras.
 * Dentro de cada grupo, os alimentos próprios do nutricionista aparecem antes.
 */
/** Nome normalizado de cada alimento, calculado uma vez (a busca percorre ~10 mil itens a cada tecla). */
const normCache = new WeakMap<Food, string>();
const normName = (f: Food) => {
  let n = normCache.get(f);
  if (n === undefined) { n = normalizeText(f.name); normCache.set(f, n); }
  return n;
};

export function searchFoods(foods: Food[], term: string, limit = 30): Food[] {
  const q = normalizeText(term);
  if (q.length < 2) return [];
  const words = q.split(" ");
  const starts: Food[] = [];
  const contains: Food[] = [];
  for (const f of foods) {
    const n = normName(f);
    if (n.startsWith(q)) starts.push(f);
    else if (words.every((w) => n.includes(w))) contains.push(f);
  }
  const PRIORITY: Record<FoodSource, number> = { "Meus alimentos": 0, Receita: 1, TACO: 2, IBGE: 3, USDA: 4 };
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
