import { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Baby, CalendarCheck, ClipboardList, Calculator, FileSignature, FlaskConical,
  HeartPulse, ListChecks, MessagesSquare, NotebookPen, Pill, Ruler, Salad, Smartphone, Target,
} from "lucide-react";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface Item { value: string; label: string; icon: LucideIcon; femaleOnly?: boolean }
const GROUPS: { title: string; items: Item[] }[] = [
  { title: "Acompanhamento", items: [
    { value: "acompanhamento", label: "Acompanhamento", icon: CalendarCheck },
    { value: "consultas", label: "Consultas", icon: MessagesSquare },
    { value: "portal", label: "Portal e diário", icon: Smartphone },
  ] },
  { title: "Avaliação", items: [
    { value: "perfil", label: "Perfil clínico", icon: HeartPulse },
    { value: "anamnese", label: "Anamnese", icon: NotebookPen },
    { value: "antropometria", label: "Antropometria", icon: Ruler },
    { value: "exames", label: "Exames", icon: FlaskConical },
    { value: "questionarios", label: "Questionários", icon: ListChecks },
    { value: "gestacao", label: "Gestação", icon: Baby, femaleOnly: true },
  ] },
  { title: "Conduta", items: [
    { value: "calculo", label: "Cálculo energético", icon: Calculator },
    { value: "plano", label: "Plano alimentar", icon: Salad },
    { value: "metas", label: "Metas", icon: Target },
    { value: "prescricoes", label: "Orientações e fórmulas", icon: Pill },
  ] },
  { title: "Documentos", items: [
    { value: "prontuario", label: "Prontuário", icon: ClipboardList },
    { value: "documentos", label: "Atestados e recibos", icon: FileSignature },
  ] },
];

const trigger = cn(
  "group w-full justify-start gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-colors",
  "hover:bg-muted hover:text-foreground",
  "data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm",
);

/** Menu da ficha do paciente: lateral e agrupado no computador; faixa de botões com ícones que rola para o lado no celular. */
export function PatientMenu({ showPregnancy, active }: { showPregnancy: boolean; active: string }) {
  const listRef = useRef<HTMLDivElement>(null);
  // No celular a faixa rola para mostrar a aba aberta
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>('[data-state="active"]');
    if (el && window.matchMedia("(max-width: 1023px)").matches) el.scrollIntoView({ block: "nearest", inline: "center" });
  }, [active]);
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !i.femaleOnly || showPregnancy) }));
  return (
    <TabsList ref={listRef} className="card-soft flex h-auto w-full flex-col items-stretch justify-start gap-0 rounded-2xl bg-card p-2 max-lg:-mx-1 max-lg:flex-row max-lg:overflow-x-auto max-lg:bg-transparent max-lg:p-1 max-lg:shadow-none lg:sticky lg:top-6">
      {groups.map((g, gi) => (
        <div key={g.title} className={cn("flex shrink-0 lg:flex-col", gi > 0 && "lg:mt-3 lg:border-t lg:pt-3")}>
          <p className="hidden px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 lg:block">{g.title}</p>
          <div className="flex gap-1 lg:flex-col">
            {g.items.map((it) => (
              <TabsTrigger key={it.value} value={it.value} className={cn(trigger, "max-lg:w-auto max-lg:shrink-0 max-lg:border max-lg:bg-card")}>
                <it.icon className="h-4 w-4 shrink-0 opacity-80 group-data-[state=active]:opacity-100" />
                <span className="whitespace-nowrap">{it.label}</span>
              </TabsTrigger>
            ))}
            {gi < groups.length - 1 && <span className="mx-1 w-px self-stretch bg-border lg:hidden" aria-hidden />}
          </div>
        </div>
      ))}
    </TabsList>
  );
}

