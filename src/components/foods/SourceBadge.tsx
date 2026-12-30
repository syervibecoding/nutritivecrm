import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { FoodSource } from "@/lib/nutrition/foods";

const STYLE: Record<FoodSource, string> = {
  TACO: "bg-secondary text-secondary-foreground",
  IBGE: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  USDA: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200",
  "Meus alimentos": "bg-primary text-primary-foreground",
  Receita: "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200",
};

/** Selo da tabela de origem do alimento. */
export function SourceBadge({ source, className }: { source: FoodSource; className?: string }) {
  return <Badge variant="secondary" className={cn("shrink-0 rounded-full border-0 text-[10px]", STYLE[source], className)}>{source}</Badge>;
}
