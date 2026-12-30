import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { PlanPrint } from "@/components/mealplan/PlanPrint";
import { useProfessionalProfile } from "@/hooks/useDocuments";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { DateInput } from "@/components/ui/date-input";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowLeftRight, ArrowUp, Plus, Printer, Save, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NumberField } from "@/components/patient/NumberField";
import { TimeInput } from "@/components/ui/time-input";
import { QuickEnergy } from "@/components/energy/QuickEnergy";
import { MacroChip } from "@/components/foods/MacroChip";
import { FoodSearch } from "@/components/foods/FoodSearch";
import { CustomFoodDialog } from "@/components/foods/CustomFoodDialog";
import { cn } from "@/lib/utils";
import { usePatient } from "@/hooks/usePatients";
import { useClinicalList, useClinicalRecord, useUpdateClinical } from "@/hooks/useClinical";
import { useAllFoods, useCreateFoodMeasure, useFoodMeasures } from "@/hooks/useFoods";
import { useMealTemplates, useSaveMealTemplate } from "@/hooks/useRecipes";
import { ageInYears, latestBody, type Sex } from "@/lib/nutrition/anthropometry";
import { NUTRIENTS, citationsFor, sourceOfKey, type Food } from "@/lib/nutrition/foods";
import {
  adequacy, adultMicroReferences, dayTotals, itemGrams, itemNutrients, macroDistribution, mealTotals, newId, shoppingList, targetGrams,
  type Meal, type PlanItem, type PlanTargets,
} from "@/lib/nutrition/mealPlan";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";

const n0 = (v: number | undefined) => (v === undefined ? "—" : Math.round(v).toLocaleString("pt-BR"));
const n1 = (v: number | undefined) => (v === undefined ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }));
const LEVEL_CLASS = { ok: "text-emerald-600", near: "text-amber-600", off: "text-destructive" } as const;
const NEW_MEASURE = "__nova__";

export default function MealPlanEditor() {
  const { id: patientId, planId } = useParams();
  const navigate = useNavigate();
  const { data: patient } = usePatient(patientId);
  const { data: record, isLoading } = useClinicalRecord("meal_plans", planId);
  const { data: calcs = [] } = useClinicalList("energy_calculations", patientId);
  const { data: assessments = [] } = useClinicalList("anthropometric_assessments", patientId);
  const update = useUpdateClinical("meal_plans");
  const { foods } = useAllFoods();
  const { data: measures = [] } = useFoodMeasures();
  const createMeasure = useCreateFoodMeasure();
  const { data: mealTemplates = [] } = useMealTemplates("meal");
  const saveTemplate = useSaveMealTemplate();
  const { data: profile } = useProfessionalProfile();
  const asTemplate = async (kind: "plan" | "meal", payload: unknown, suggested: string) => {
    const tname = prompt(kind === "plan" ? "Nome do modelo de plano" : "Nome da refeição salva", suggested);
    if (!tname?.trim()) return;
    try {
      await saveTemplate.mutateAsync({ kind, name: tname.trim(), method: record?.method ?? null, payload });
      toast.success(kind === "plan" ? "Modelo de plano salvo" : "Refeição salva");
    } catch {
      toast.error("Não foi possível salvar");
    }
  };

  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [meals, setMeals] = useState<Meal[]>([]);
  const [targets, setTargets] = useState<PlanTargets>({});
  const [calcId, setCalcId] = useState<string | null>(null);
  const [guidance, setGuidance] = useState("");
  const [dirty, setDirty] = useState(false);
  const [newFood, setNewFood] = useState<{ mealId: string; term: string } | null>(null);
  const [measureFor, setMeasureFor] = useState<{ mealId: string; item: PlanItem } | null>(null);
  const [measureDraft, setMeasureDraft] = useState<{ name: string; grams?: number }>({ name: "" });
  const [shopping, setShopping] = useState(false);
  const [days, setDays] = useState(7);

  // Carrega uma vez por plano: o refetch depois de salvar não pode apagar o que foi digitado nesse meio-tempo
  const loadedId = useRef<string | null>(null);
  const edits = useRef(0);
  const touch = () => { edits.current++; setDirty(true); };
  useEffect(() => {
    if (!record || loadedId.current === record.id) return;
    loadedId.current = record.id;
    setName(record.name);
    setDate(record.planned_at);
    setMeals((record.meals as unknown as Meal[]) ?? []);
    setTargets((record.targets as PlanTargets) ?? {});
    setCalcId(record.energy_calculation_id);
    setGuidance(record.guidance ?? "");
    setDirty(false);
  }, [record]);


  const qualitative = record?.method === "qualitativo";
  const sex = (patient?.sex as Sex | null) ?? null;
  const age = patient?.birth_date ? ageInYears(patient.birth_date, date || new Date()) : null;
  const body = latestBody(assessments);
  const weightKg = body.weightKg;

  const totals = useMemo(() => dayTotals(meals), [meals]);
  const dist = macroDistribution(totals);
  const goal = targetGrams(targets, weightKg);
  const micros = sex && age !== null ? adultMicroReferences(sex, age) : null;

  const change = (fn: (m: Meal[]) => Meal[]) => { setMeals(fn); touch(); };
  const changeMeal = (id: string, patch: Partial<Meal>) => change((ms) => ms.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  const changeItem = (mealId: string, itemId: string, patch: Partial<PlanItem>) =>
    change((ms) => ms.map((m) => (m.id === mealId ? { ...m, items: m.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)) } : m)));

  // Substituições: alimento equivalente em energia ao principal (fica fora dos totais)
  const [subFor, setSubFor] = useState<{ mealId: string; itemId: string } | null>(null);
  const addSubstitute = (mealId: string, it: PlanItem, f: Food) => {
    const kcalMain = itemNutrients(it).kcal ?? 0;
    const kcal100 = f.nutrients.kcal ?? 0;
    const grams = kcalMain > 0 && kcal100 > 0 ? Math.max(5, Math.round((kcalMain / kcal100) * 100 / 5) * 5) : Math.round(itemGrams(it));
    const sub = { id: newId(), foodKey: f.key, name: f.name, unit: f.unit, measureName: f.unit, measureGrams: 1, quantity: grams, per100: f.nutrients };
    changeItem(mealId, it.id, { substitutes: [...(it.substitutes ?? []), sub] });
    setSubFor(null);
  };
  const changeSubstitute = (mealId: string, it: PlanItem, subId: string, patch: Partial<PlanItem> | null) =>
    changeItem(mealId, it.id, { substitutes: (it.substitutes ?? []).flatMap((x) => (x.id !== subId ? [x] : patch ? [{ ...x, ...patch }] : [])) });

  const addFood = (mealId: string, f: Food) => {
    const saved = measures.find((m) => m.food_key === f.key);
    const mine = saved ? { name: saved.name, grams: Number(saved.grams) } : f.measures?.[0];
    const item: PlanItem = {
      id: newId(), foodKey: f.key, name: f.name, unit: f.unit,
      measureName: mine?.name ?? f.unit, measureGrams: mine ? mine.grams : 1, quantity: mine ? 1 : 100,
      per100: f.nutrients,
    };
    change((ms) => ms.map((m) => (m.id === mealId ? { ...m, items: [...m.items, item] } : m)));
  };

  const moveMeal = (i: number, dir: -1 | 1) => change((ms) => {
    const j = i + dir;
    if (j < 0 || j >= ms.length) return ms;
    const copy = [...ms];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    return copy;
  });

  const applyCalc = (id: string) => {
    const c = calcs.find((x) => x.id === id);
    setCalcId(id);
    if (c?.tee_kcal) setTargets((t) => ({ proteinPct: 20, carbPct: 50, fatPct: 30, ...t, kcal: Math.round(Number(c.tee_kcal)) }));
    touch();
  };

  const save = async (silent = false) => {
    if (!record) return;
    if (!date) return toast.error("Informe a data do plano para salvar.");
    const mark = edits.current;
    try {
      await update.mutateAsync({
        id: record.id, name: name.trim() || "Plano alimentar", planned_at: date,
        meals: meals as unknown as Json, targets: targets as unknown as Json,
        energy_calculation_id: calcId, guidance: guidance || null,
      });
      // Se algo mudou enquanto salvava, continua marcado como não salvo
      if (edits.current === mark) setDirty(false);
      toast.success(silent ? "Alterações do plano salvas ao sair" : "Plano salvo");
    } catch {
      toast.error("Não foi possível salvar o plano. Tente de novo.");
    }
  };
  // Avisa ao fechar a aba e salva sozinho ao sair pelo menu
  const saveRef = useRef(save);
  saveRef.current = save;
  useUnsavedGuard(dirty, () => { saveRef.current(true); });

  const planCitation = citationsFor(meals.flatMap((m) => m.items.flatMap((i) => [i, ...(i.substitutes ?? [])].map((x) => sourceOfKey(x.foodKey) ?? ""))));

  if (isLoading || !record) return <p className="text-muted-foreground">Carregando...</p>;

  const pctSum = (targets.proteinPct ?? 0) + (targets.carbPct ?? 0) + (targets.fatPct ?? 0);

  return (
    <>
    <PlanPrint name={name} date={date} patientName={patient?.name} professional={profile} meals={meals} guidance={guidance}
      qualitative={!!qualitative} totals={totals} targetKcal={targets.kcal} citation={!qualitative ? planCitation : undefined} />
    <div className="space-y-6 page-enter print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" className="gap-2 rounded-xl" onClick={async () => {
          if (dirty) await save();
          navigate(`/pacientes/${patientId}?aba=plano`);
        }}><ArrowLeft className="h-4 w-4" /> Voltar</Button>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-xl" onClick={() => asTemplate("plan", { meals, guidance, targets }, name)}>Salvar como modelo</Button>
          {!qualitative && <Button variant="outline" className="rounded-xl" onClick={() => setShopping(true)}><ShoppingCart className="mr-1 h-4 w-4" /> Lista de compras</Button>}
          <Button variant="outline" className="rounded-xl" onClick={() => window.print()}><Printer className="mr-1 h-4 w-4" /> Imprimir / PDF</Button>
          <Button className="rounded-xl" onClick={() => save()} disabled={update.isPending}>{update.isPending ? "Salvando..." : dirty ? "Salvar alterações" : "Salvo"}</Button>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full space-y-1 sm:w-auto">
          <Label className="text-xs print:hidden">Nome do plano</Label>
          <Input className="h-10 w-full rounded-xl text-lg font-semibold sm:w-80" value={name} onChange={(e) => { setName(e.target.value); touch(); }} />
        </div>
        <div className="space-y-1 print:hidden">
          <Label className="text-xs">Data</Label>
          <DateInput className="h-10 rounded-xl" value={date} onChange={(e) => { setDate(e.target.value); touch(); }} />
        </div>
        <p className="pb-2 text-sm text-muted-foreground">{patient?.name}{age !== null ? ` · ${age} anos` : ""}{weightKg ? ` · ${n1(weightKg)} kg` : ""}</p>
      </div>

      {!qualitative && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-muted/50 px-3 py-2" aria-label="Total do dia">
          <span className="text-sm font-medium">Total do dia:</span>
          <MacroChip kind="kcal">{n0(totals.kcal)} kcal{targets.kcal ? ` / ${n0(targets.kcal)}` : ""}</MacroChip>
          <MacroChip kind="ptn">P {n1(totals.ptn)} g</MacroChip>
          <MacroChip kind="cho">C {n1(totals.cho)} g</MacroChip>
          <MacroChip kind="lip">L {n1(totals.lip)} g</MacroChip>
          <MacroChip kind="amount">Fibra {n1(totals.fib)} g</MacroChip>
        </div>
      )}

      <div className={cn("grid gap-6", !qualitative && "lg:grid-cols-[1fr_340px]")}>
        <div className="space-y-4">
          {meals.map((meal, mi) => {
            const mt = mealTotals(meal);
            return (
              <Card key={meal.id} className="card-soft break-inside-avoid">
                <CardContent className="space-y-3 p-3 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <TimeInput className="w-24 rounded-xl" aria-label={`Horário de ${meal.name}`} value={meal.time ?? ""} onChange={(v) => changeMeal(meal.id, { time: v })} />
                    <Input className="h-9 min-w-0 flex-1 rounded-xl font-medium" value={meal.name} onChange={(e) => changeMeal(meal.id, { name: e.target.value })} />

                    <div className="print:hidden">
                      <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Subir refeição" onClick={() => moveMeal(mi, -1)}><ArrowUp className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Descer refeição" onClick={() => moveMeal(mi, 1)}><ArrowDown className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Salvar refeição para reutilizar" title="Salvar refeição para reutilizar" onClick={() => asTemplate("meal", meal, meal.name)}><Save className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Excluir refeição" onClick={() => { if (confirm(`Excluir "${meal.name}"?`)) change((ms) => ms.filter((m) => m.id !== meal.id)); }}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>

                  {!qualitative && (
                    <div className="flex flex-wrap items-center gap-1.5" aria-label={`Total de ${meal.name}`}>
                      <span className="text-xs text-muted-foreground">Total da refeição:</span>
                      <MacroChip kind="kcal">{n0(mt.kcal)} kcal</MacroChip>
                      <MacroChip kind="ptn">P {n1(mt.ptn)} g</MacroChip>
                      <MacroChip kind="cho">C {n1(mt.cho)} g</MacroChip>
                      <MacroChip kind="lip">L {n1(mt.lip)} g</MacroChip>
                      <MacroChip kind="amount">Fibra {n1(mt.fib)} g</MacroChip>
                      {totals.kcal ? <span className="text-xs text-muted-foreground">{n0(((mt.kcal ?? 0) / totals.kcal) * 100)}% do dia</span> : null}
                    </div>
                  )}
                  {qualitative ? (
                    <Textarea className="min-h-28 rounded-xl" placeholder="Ex.: 1 fruta + 1 fonte de proteína (ovo, iogurte ou queijo branco) + 1 porção de cereal integral" value={meal.text ?? ""} onChange={(e) => changeMeal(meal.id, { text: e.target.value })} />
                  ) : (
                    <>
                      {meal.items.length > 0 && (
                        <div className="md:overflow-x-auto print:overflow-visible">
                          {/* No celular cada alimento vira um cartão; a partir de md volta a ser tabela */}
                          <table className="block w-full text-sm md:table print:table">
                            <thead className="hidden text-left text-xs text-muted-foreground md:table-header-group print:table-header-group">
                              <tr><th className="py-1">Alimento</th><th>Quantidade</th><th>Medida</th><th className="px-1 text-center">g/ml</th><th className="px-1 text-center">kcal</th><th className="px-1 text-center text-red-700">Proteína</th><th className="px-1 text-center text-amber-700">Carbo.</th><th className="px-1 text-center text-blue-700">Lipídio</th><th className="print:hidden" /></tr>
                            </thead>
                            <tbody className="block space-y-2 md:table-row-group md:space-y-0 print:table-row-group">
                              {meal.items.map((it) => {
                                const nut = itemNutrients(it);
                                const options = [
                                  ...measures.filter((m) => m.food_key === it.foodKey).map((m) => ({ id: m.id, name: m.name, grams: Number(m.grams) })),
                                  ...(foods.find((x) => x.key === it.foodKey)?.measures ?? []).map((m) => ({ id: `builtin-${m.name}`, name: m.name, grams: m.grams })),
                                ];
                                return (
                                  <Fragment key={it.id}>
                                  <tr className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border/60 p-2 md:table-row md:rounded-none md:border-0 md:border-t md:border-border/40 md:p-0 md:align-middle print:table-row">
                                    <td className="order-1 w-[calc(100%-2.75rem)] font-medium md:w-auto md:py-1.5 md:pr-2 md:font-normal">{it.name}</td>
                                    <td className="order-3 w-20 md:pr-2"><NumberField label="" value={it.quantity} onChange={(v) => changeItem(meal.id, it.id, { quantity: Math.max(0, v ?? 0) })} /></td>
                                    <td className="order-4 flex-1 basis-[calc(100%-6rem)] md:w-44 md:basis-auto md:pr-2">
                                      <Select value={it.measureName} onValueChange={(v) => {
                                        if (v === NEW_MEASURE) { setMeasureFor({ mealId: meal.id, item: it }); setMeasureDraft({ name: "" }); return; }
                                        if (v === it.unit) return changeItem(meal.id, it.id, { measureName: it.unit, measureGrams: 1, quantity: itemGrams(it) });
                                        const m = options.find((o) => o.name === v);
                                        if (m) changeItem(meal.id, it.id, { measureName: m.name, measureGrams: m.grams, quantity: 1 });
                                      }}>
                                        <SelectTrigger className="h-9 rounded-xl"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value={it.unit}>{it.unit === "g" ? "gramas" : "mililitros"}</SelectItem>
                                          {options.map((o) => <SelectItem key={o.id} value={o.name}>{o.name} ({n1(Number(o.grams))} {it.unit})</SelectItem>)}
                                          {!options.some((o) => o.name === it.measureName) && it.measureName !== it.unit && <SelectItem value={it.measureName}>{it.measureName} ({n1(it.measureGrams)} {it.unit})</SelectItem>}
                                          <SelectItem value={NEW_MEASURE}>+ Nova medida caseira</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </td>
                                    <td className="order-5 md:px-1 md:text-center"><MacroChip kind="amount">{n0(itemGrams(it))} {it.unit}</MacroChip></td>
                                    <td className="order-5 md:px-1 md:text-center"><MacroChip kind="kcal">{n0(nut.kcal)} kcal</MacroChip></td>
                                    <td className="order-5 md:px-1 md:text-center"><MacroChip kind="ptn"><span className="md:hidden">P </span>{n1(nut.ptn)} g</MacroChip></td>
                                    <td className="order-5 md:px-1 md:text-center"><MacroChip kind="cho"><span className="md:hidden">C </span>{n1(nut.cho)} g</MacroChip></td>
                                    <td className="order-5 md:px-1 md:text-center"><MacroChip kind="lip"><span className="md:hidden">L </span>{n1(nut.lip)} g</MacroChip></td>
                                    <td className="order-2 whitespace-nowrap text-right print:hidden">
                                      <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Adicionar substituição" title="Adicionar substituição" onClick={() => setSubFor(subFor?.itemId === it.id ? null : { mealId: meal.id, itemId: it.id })}><ArrowLeftRight className="h-4 w-4" /></Button>
                                      <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Remover alimento" onClick={() => change((ms) => ms.map((m) => (m.id === meal.id ? { ...m, items: m.items.filter((i) => i.id !== it.id) } : m)))}><Trash2 className="h-4 w-4" /></Button>
                                    </td>
                                  </tr>
                                  {((it.substitutes ?? []).length > 0 || subFor?.itemId === it.id) && (
                                    <tr className="block md:table-row">
                                      <td colSpan={9} className="block pb-2 pl-0 md:table-cell md:pl-4">
                                        <div className="space-y-1 rounded-xl bg-muted/40 p-2">
                                          {(it.substitutes ?? []).map((sb) => {
                                            const sn = itemNutrients(sb);
                                            return (
                                              <div key={sb.id} className="flex flex-wrap items-center gap-2 text-xs">
                                                <span className="text-muted-foreground">ou</span>
                                                <span className="min-w-0 flex-1 font-medium">{sb.name}</span>
                                                <div className="w-24"><NumberField label="" unit={sb.unit} value={sb.quantity} onChange={(v) => changeSubstitute(meal.id, it, sb.id, { quantity: Math.max(0, v ?? 0) })} /></div>
                                                <MacroChip kind="kcal">{n0(sn.kcal)} kcal</MacroChip>
                                                <MacroChip kind="ptn">P {n1(sn.ptn)}</MacroChip>
                                                <MacroChip kind="cho">C {n1(sn.cho)}</MacroChip>
                                                <MacroChip kind="lip">L {n1(sn.lip)}</MacroChip>
                                                <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={`Remover substituição ${sb.name}`} onClick={() => changeSubstitute(meal.id, it, sb.id, null)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                              </div>
                                            );
                                          })}
                                          {subFor?.itemId === it.id && (
                                            <div>
                                              <p className="mb-1 text-[11px] text-muted-foreground">Escolha o substituto: a quantidade é calculada para ter a mesma energia de {it.name}. Substituições não entram no total.</p>
                                              <FoodSearch foods={foods} onSelect={(f) => addSubstitute(meal.id, it, f)} />
                                            </div>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                  </Fragment>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                      <div className="print:hidden">
                        <FoodSearch foods={foods} onSelect={(f) => addFood(meal.id, f)} onCreate={(term) => setNewFood({ mealId: meal.id, term })} />
                      </div>
                    </>
                  )}
                  <Input className="h-9 rounded-xl text-sm" placeholder="Observação da refeição (substituições, preparo...)" value={meal.note ?? ""} onChange={(e) => changeMeal(meal.id, { note: e.target.value })} />
                </CardContent>
              </Card>
            );
          })}

          <Button variant="outline" className="rounded-xl print:hidden" onClick={() => change((ms) => [...ms, { id: newId(), name: "Nova refeição", time: "", items: [], text: "" }])}><Plus className="mr-1 h-4 w-4" /> Adicionar refeição</Button>
          {mealTemplates.filter((t) => (t.method ?? "alimentos") === record.method).length > 0 && (
            <Select value="" onValueChange={(id) => {
              const t = mealTemplates.find((x) => x.id === id);
              if (!t) return;
              const m = t.payload as unknown as Meal;
              change((ms) => [...ms, { ...m, id: newId(), items: (m.items ?? []).map((i) => ({ ...i, id: newId(), substitutes: i.substitutes?.map((x) => ({ ...x, id: newId() })) })) }]);
            }}>
              <SelectTrigger className="mt-2 inline-flex h-10 w-full rounded-xl sm:ml-2 sm:mt-0 sm:w-64 print:hidden"><SelectValue placeholder="Inserir refeição salva" /></SelectTrigger>
              <SelectContent>{mealTemplates.filter((t) => (t.method ?? "alimentos") === record.method).map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
            </Select>
          )}

          <Card className="card-soft"><CardContent className="space-y-2 p-4 sm:p-5">
            <Label>Orientações gerais</Label>
            <Textarea className="min-h-28 rounded-xl" placeholder="Hidratação, preparo, horários, substituições permitidas..." value={guidance} onChange={(e) => { setGuidance(e.target.value); touch(); }} />
          </CardContent></Card>
          {!qualitative && planCitation && <p className="text-xs text-muted-foreground">Composição dos alimentos: {planCitation}</p>}
        </div>

        {!qualitative && (
          <div className="space-y-4 lg:sticky lg:top-6 lg:self-start print:hidden">
            <Card className="card-soft"><CardContent className="space-y-3 p-4 sm:p-5">
              <h2 className="type-section-title">Meta</h2>
              {calcs.some((c) => c.tee_kcal) && (
                <Select value={calcId ?? ""} onValueChange={applyCalc}>
                  <SelectTrigger className="h-9 rounded-xl"><SelectValue placeholder="Usar um cálculo energético salvo" /></SelectTrigger>
                  <SelectContent>{calcs.filter((c) => c.tee_kcal).map((c) => <SelectItem key={c.id} value={c.id}>{c.name} · {n0(Number(c.tee_kcal))} kcal</SelectItem>)}</SelectContent>
                </Select>
              )}
              <QuickEnergy
                key={`${patient?.id}-${weightKg}-${assessments.length}-${patient?.height_cm}`}
                sex={(patient?.sex as Sex | null) ?? null} age={age} weightKg={weightKg}
                heightCm={body.heightCm ?? patient?.height_cm ?? undefined}
                onUse={(kcal) => { setCalcId(null); setTargets((t) => ({ proteinPct: 20, carbPct: 50, fatPct: 30, ...t, kcal })); touch(); toast.success(`Meta de ${kcal.toLocaleString("pt-BR")} kcal aplicada`); }}
              />
              <div className="grid grid-cols-2 gap-2">
                <NumberField label="Energia" unit="kcal" value={targets.kcal} onChange={(v) => { setTargets((t) => ({ ...t, kcal: v })); touch(); }} />
                <NumberField label="Proteína" unit="g/kg" value={targets.proteinGPerKg} onChange={(v) => { setTargets((t) => ({ ...t, proteinGPerKg: v })); touch(); }} />
                <NumberField label="Proteína" unit="%" value={targets.proteinPct} onChange={(v) => { setTargets((t) => ({ ...t, proteinPct: v })); touch(); }} />
                <NumberField label="Carboidrato" unit="%" value={targets.carbPct} onChange={(v) => { setTargets((t) => ({ ...t, carbPct: v })); touch(); }} />
                <NumberField label="Lipídio" unit="%" value={targets.fatPct} onChange={(v) => { setTargets((t) => ({ ...t, fatPct: v })); touch(); }} />
              </div>
              {pctSum > 0 && pctSum !== 100 && <p className="text-xs text-amber-600">Os percentuais somam {pctSum}%.</p>}
              {!!targets.proteinGPerKg && !weightKg && <p className="text-xs text-amber-600">Sem peso na antropometria: a proteína por kg não pode ser calculada.</p>}
            </CardContent></Card>

            <Card className="card-soft"><CardContent className="space-y-2 p-4 sm:p-5">
              <h2 className="type-section-title">Total do dia</h2>
              {[
                { label: "Energia", value: totals.kcal, target: targets.kcal, unit: "kcal", d: 0, dot: "bg-slate-500" },
                { label: "Proteína", value: totals.ptn, target: goal?.protein, unit: "g", d: 1, pct: dist.proteinPct, dot: "bg-red-500" },
                { label: "Carboidrato", value: totals.cho, target: goal?.carb, unit: "g", d: 1, pct: dist.carbPct, dot: "bg-amber-500" },
                { label: "Lipídio", value: totals.lip, target: goal?.fat, unit: "g", d: 1, pct: dist.fatPct, dot: "bg-blue-500" },
                { label: "Fibra", value: totals.fib, unit: "g", d: 1, dot: undefined as string | undefined },
              ].map((r) => {
                const a = r.target && r.value !== undefined ? adequacy(r.value, r.target) : null;
                return (
                  <div key={r.label} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1.5 text-muted-foreground">{r.dot && <span className={cn("h-2 w-2 rounded-full", r.dot)} aria-hidden />}{r.label}{r.pct !== undefined && totals.kcal ? ` · ${n1(r.pct)}%` : ""}</span>
                    <span className="text-right">
                      <span className="font-medium">{r.d ? n1(r.value) : n0(r.value)} {r.unit}</span>
                      {r.target ? <span className="text-xs text-muted-foreground"> / {r.d ? n1(r.target) : n0(r.target)}</span> : null}
                      {a && <span className={cn("ml-1 text-xs font-semibold", LEVEL_CLASS[a.level])}>{a.percent}%</span>}
                    </span>
                  </div>
                );
              })}
              {weightKg && totals.ptn ? <p className="text-xs text-muted-foreground">Proteína: {n1(totals.ptn / weightKg)} g/kg · Energia: {n1((totals.kcal ?? 0) / weightKg)} kcal/kg</p> : null}
              <p className="text-[11px] text-muted-foreground">Verde: 95–105% da meta · amarelo: 90–110%.</p>
            </CardContent></Card>

            <Card className="card-soft"><CardContent className="space-y-1 p-4 sm:p-5">
              <h2 className="type-section-title">Micronutrientes</h2>
              {!micros ? <p className="text-xs text-muted-foreground">Referências disponíveis para adultos (19 anos ou mais). Confira sexo e nascimento no perfil.</p> : micros.map((r) => {
                const meta = NUTRIENTS.find((n) => n.key === r.key)!;
                const v = totals[r.key] ?? 0;
                const pct = Math.round((v / r.value) * 100);
                const bad = r.kind === "Limite" ? pct > 100 : pct < 80;
                return (
                  <div key={r.key} className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{meta.label}</span>
                    <span>{n1(v)} / {n1(r.value)} {meta.unit} <span className={cn("font-semibold", bad ? "text-destructive" : "text-emerald-600")}>{pct}%</span>{r.kind !== "RDA" ? <span className="text-muted-foreground"> {r.kind}</span> : null}</span>
                  </div>
                );
              })}
              {micros && <p className="pt-1 text-[11px] text-muted-foreground">DRI (IOM/NASEM) para não gestantes. Alimentos sem análise na TACO contam como zero.</p>}
            </CardContent></Card>
          </div>
        )}
      </div>

      <CustomFoodDialog
        open={!!newFood}
        onOpenChange={(o) => !o && setNewFood(null)}
        initialName={newFood?.term}
        onSaved={(f) => newFood && addFood(newFood.mealId, f)}
      />

      <Dialog open={!!measureFor} onOpenChange={(o) => !o && setMeasureFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova medida caseira</DialogTitle>
            <DialogDescription>{measureFor?.item.name}. A medida fica salva para os próximos planos.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
            <div className="space-y-1"><Label className="text-xs">Nome</Label><Input className="h-9 rounded-xl" placeholder="Ex.: colher de sopa cheia" value={measureDraft.name} onChange={(e) => setMeasureDraft((p) => ({ ...p, name: e.target.value }))} autoFocus /></div>
            <NumberField label="Peso" unit={measureFor?.item.unit} value={measureDraft.grams} onChange={(v) => setMeasureDraft((p) => ({ ...p, grams: v }))} />
          </div>
          <Button className="rounded-xl" disabled={!measureDraft.name.trim() || !measureDraft.grams} onClick={async () => {
            if (!measureFor) return;
            try {
              await createMeasure.mutateAsync({ food_key: measureFor.item.foodKey, name: measureDraft.name.trim(), grams: measureDraft.grams! });
              changeItem(measureFor.mealId, measureFor.item.id, { measureName: measureDraft.name.trim(), measureGrams: measureDraft.grams!, quantity: 1 });
              setMeasureFor(null);
            } catch {
              toast.error("Não foi possível salvar a medida");
            }
          }}>Salvar e usar</Button>
        </DialogContent>
      </Dialog>

      <Dialog open={shopping} onOpenChange={setShopping}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Lista de compras</DialogTitle>
            <DialogDescription>Quantidades do plano multiplicadas pelos dias. Os alimentos aparecem como estão na prescrição (ex.: cozido).</DialogDescription>
          </DialogHeader>
          <div className="w-32"><NumberField label="Dias" value={days} onChange={(v) => setDays(Math.max(1, Math.round(v ?? 1)))} /></div>
          <ul className="space-y-1 text-sm">
            {shoppingList(meals, days).map((i) => (
              <li key={i.name} className="flex justify-between border-b border-border/40 py-1">
                <span>{i.name}</span>
                <span className="font-medium">{i.grams >= 1000 ? `${n1(i.grams / 1000)} ${i.unit === "g" ? "kg" : "L"}` : `${n0(i.grams)} ${i.unit}`}</span>
              </li>
            ))}
          </ul>
          <Button variant="outline" className="rounded-xl" onClick={() => {
            const text = shoppingList(meals, days).map((i) => `- ${i.name}: ${i.grams >= 1000 ? `${n1(i.grams / 1000)} ${i.unit === "g" ? "kg" : "L"}` : `${n0(i.grams)} ${i.unit}`}`).join("\n");
            navigator.clipboard.writeText(`Lista de compras (${days} dias)\n${text}`);
            toast.success("Lista copiada");
          }}>Copiar para enviar</Button>
        </DialogContent>
      </Dialog>
    </div>
    </>
  );
}
