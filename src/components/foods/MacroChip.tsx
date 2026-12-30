import { cn } from "@/lib/utils";

/** Cores fixas dos macronutrientes, iguais em todo o sistema. */
const MACRO_STYLE = {
  amount: "bg-muted text-foreground",
  kcal: "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100",
  ptn: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  cho: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  lip: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
} as const;

export function MacroChip({ kind, children, className }: { kind: keyof typeof MACRO_STYLE; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-block min-w-[3.25rem] rounded-md px-1.5 py-0.5 text-center text-xs font-medium tabular-nums print:bg-transparent print:p-0", MACRO_STYLE[kind], className)}>
      {children}
    </span>
  );
}
