import { format, parseISO } from "date-fns";
import { itemGrams, itemNutrients, mealTotals, type Meal, type PlanItem } from "@/lib/nutrition/mealPlan";
import type { Nutrients } from "@/lib/nutrition/foods";

const n0 = (v?: number) => (v === undefined || Number.isNaN(v) ? "—" : Math.round(v).toLocaleString("pt-BR"));
const n1 = (v?: number) => (v === undefined || Number.isNaN(v) ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }));

/** Plural da medida até o "de": "colher de sopa" → "colheres de sopa", "concha média" → "conchas médias". */
export function pluralMeasure(name: string, quantity: number) {
  if (quantity <= 1) return name;
  const words = name.split(" ");
  let stop = false;
  return words.map((w) => {
    if (stop || /^(de|do|da|dos|das|com|sem)$/i.test(w) || w.startsWith("(")) { stop = true; return w; }
    if (/s$/i.test(w) || !/[a-zà-ú]$/i.test(w)) return w;
    if (/[aeiouáéíóúâêô]$/i.test(w)) return `${w}s`;
    if (/[rz]$/i.test(w)) return `${w}es`;
    if (/m$/i.test(w)) return `${w.slice(0, -1)}ns`;
    if (/l$/i.test(w)) return `${w.slice(0, -1)}is`;
    return w;
  }).join(" ");
}

/** "2 colheres de sopa (40 g)" ou "150 g". */
export function portionText(it: Pick<PlanItem, "measureName" | "measureGrams" | "quantity" | "unit">) {
  const grams = itemGrams(it);
  if (it.measureName === it.unit) return `${n0(grams)} ${it.unit}`;
  return `${n1(it.quantity)} ${pluralMeasure(it.measureName, it.quantity)} (${n0(grams)} ${it.unit})`;
}

function Macros({ t }: { t: Nutrients }) {
  return (
    <span className="text-[11px] text-neutral-600">
      {n0(t.kcal)} kcal · Proteína {n1(t.ptn)} g · Carboidrato {n1(t.cho)} g · Lipídio {n1(t.lip)} g
    </span>
  );
}

/**
 * Versão do plano para impressão/PDF: só aparece ao imprimir. Sem campos de formulário,
 * com cabeçalho do profissional, totais por refeição e do dia, substituições e orientações.
 */
export function PlanPrint({
  name, date, patientName, professional, meals, guidance, qualitative, totals, targetKcal, citation,
}: {
  name: string;
  date: string;
  patientName?: string;
  professional?: { full_name?: string | null; professional_council?: string | null; professional_document?: string | null; clinic_phone?: string | null; clinic_address?: string | null } | null;
  meals: Meal[];
  guidance: string;
  qualitative: boolean;
  totals: Nutrients;
  targetKcal?: number;
  citation?: string;
}) {
  const council = [professional?.professional_council, professional?.professional_document].filter(Boolean).join(" ");
  return (
    <div className="hidden text-[12px] leading-snug text-black print:block">
      <header className="mb-4 flex items-end justify-between border-b border-neutral-400 pb-2">
        <div>
          <p className="text-[18px] font-semibold">{name || "Plano alimentar"}</p>
          <p>{patientName}{date ? ` · ${format(parseISO(date), "dd/MM/yyyy")}` : ""}</p>
        </div>
        {professional?.full_name && (
          <div className="text-right">
            <p className="font-semibold">{professional.full_name}</p>
            {council && <p>Nutricionista · {council}</p>}
            {professional.clinic_phone && <p>{professional.clinic_phone}</p>}
          </div>
        )}
      </header>

      {meals.map((meal) => {
        const mt = mealTotals(meal);
        return (
          <section key={meal.id} className="mb-3 break-inside-avoid">
            <div className="flex items-baseline justify-between border-b border-neutral-200 pb-0.5">
              <p className="text-[14px] font-semibold">{meal.time ? `${meal.time} · ` : ""}{meal.name}</p>
              {!qualitative && meal.items.length > 0 && <Macros t={mt} />}
            </div>
            {qualitative ? (
              <p className="mt-1 whitespace-pre-wrap">{meal.text}</p>
            ) : (
              <ul className="mt-1 space-y-0.5">
                {meal.items.map((it) => (
                  <li key={it.id}>
                    <span>{portionText(it)} de <strong className="font-semibold">{it.name}</strong></span>
                    {it.note && <span className="text-neutral-600"> · {it.note}</span>}
                    {(it.substitutes ?? []).length > 0 && (
                      <ul className="ml-4 text-neutral-700">
                        {it.substitutes!.map((s) => (
                          <li key={s.id}>ou {portionText(s)} de {s.name} <span className="text-[11px] text-neutral-500">({n0(itemNutrients(s).kcal)} kcal)</span></li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {meal.note && <p className="mt-1 italic text-neutral-700">{meal.note}</p>}
          </section>
        );
      })}

      {!qualitative && (
        <div className="mt-3 break-inside-avoid border-t border-neutral-400 pt-2">
          <p className="font-semibold">Total do dia: <Macros t={totals} /></p>
          {targetKcal ? <p className="text-[11px] text-neutral-600">Meta: {n0(targetKcal)} kcal</p> : null}
        </div>
      )}

      {guidance && (
        <div className="mt-3 break-inside-avoid">
          <p className="font-semibold">Orientações</p>
          <p className="whitespace-pre-wrap">{guidance}</p>
        </div>
      )}

      {citation && <p className="mt-4 text-[10px] text-neutral-500">Composição dos alimentos: {citation}</p>}
      {professional?.full_name && (
        <div className="mt-10 w-64 border-t border-neutral-500 pt-1 text-center text-[11px]">
          {professional.full_name}{council ? ` · ${council}` : ""}
        </div>
      )}
    </div>
  );
}
