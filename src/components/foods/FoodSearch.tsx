import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { MacroChip } from "./MacroChip";
import { SourceBadge } from "./SourceBadge";

// Nutriente não analisado aparece como "—" (igual à tela de Alimentos), não como 0
const fmt = (v?: number | null) => (v === undefined || v === null || Number.isNaN(v) ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }));
import { hasEnergyData, searchFoods, type Food } from "@/lib/nutrition/foods";

/** Campo de busca de alimentos com lista de resultados navegável pelo teclado. */
export function FoodSearch({ foods, onSelect, placeholder = "Buscar alimento (mín. 2 letras)", autoFocus, onCreate }: {
  foods: Food[];
  onSelect: (food: Food) => void;
  placeholder?: string;
  autoFocus?: boolean;
  onCreate?: (term: string) => void;
}) {
  const [term, setTerm] = useState("");
  const [debounced, setDebounced] = useState("");
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const close = () => { setTerm(""); setDebounced(""); };

  // Clicar fora da busca fecha a lista e limpa o que foi digitado
  useEffect(() => {
    if (!term) return;
    const onDown = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) close(); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [term]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(term), 200);
    return () => clearTimeout(t);
  }, [term]);

  const results = useMemo(() => searchFoods(foods, debounced), [foods, debounced]);
  useEffect(() => setActive(0), [debounced]);

  const pick = (f: Food) => {
    onSelect(f);
    setTerm("");
    setDebounced("");
    ref.current?.focus();
  };

  return (
    <div className="relative" ref={box}>
      <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
      <Input
        ref={ref}
        autoFocus={autoFocus}
        className="h-9 rounded-xl pl-9"
        placeholder={placeholder}
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          if (e.key === "Enter" && results[active]) { e.preventDefault(); pick(results[active]); }
          if (e.key === "Escape") close();
        }}
      />
      {debounced.length >= 2 && (
        <div className="absolute z-50 mt-1 max-h-80 w-full overflow-y-auto rounded-xl border bg-popover p-1 shadow-lg">
          {results.length === 0 ? (
            <div className="p-3 text-sm text-muted-foreground">
              Nenhum alimento encontrado.
              {onCreate && <button type="button" className="ml-1 font-medium text-primary underline" onClick={() => onCreate(debounced)}>Cadastrar "{debounced}"</button>}
            </div>
          ) : results.map((f, i) => (
            <button
              key={f.key}
              type="button"
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(f)}
              className={cn("flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm", i === active && "bg-accent")}
            >
              <span className="min-w-0">
                <span className="block truncate">{f.name}</span>
                {hasEnergyData(f) ? (
                  <span className="mt-1 flex flex-wrap items-center gap-1">
                    <MacroChip kind="kcal">{f.nutrients.kcal == null ? "—" : Math.round(f.nutrients.kcal)} kcal</MacroChip>
                    <MacroChip kind="ptn">P {fmt(f.nutrients.ptn)}</MacroChip>
                    <MacroChip kind="cho">C {fmt(f.nutrients.cho)}</MacroChip>
                    <MacroChip kind="lip">L {fmt(f.nutrients.lip)}</MacroChip>
                    <span className="text-[11px] text-muted-foreground">por 100 {f.unit}</span>
                  </span>
                ) : <span className="text-xs text-muted-foreground">sem dados de energia</span>}
              </span>
              <SourceBadge source={f.source} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
