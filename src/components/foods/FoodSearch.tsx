import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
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
    <div className="relative">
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
          if (e.key === "Escape") { setTerm(""); setDebounced(""); }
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
                <span className="text-xs text-muted-foreground">
                  {hasEnergyData(f) ? `${Math.round(f.nutrients.kcal!)} kcal · P ${f.nutrients.ptn ?? 0} · C ${f.nutrients.cho ?? 0} · G ${f.nutrients.lip ?? 0} por 100 ${f.unit}` : "sem dados de energia"}
                </span>
              </span>
              <Badge variant={f.source === "TACO" ? "secondary" : "default"} className="shrink-0 rounded-full text-[10px]">{f.source}</Badge>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
