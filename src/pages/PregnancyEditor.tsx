import { useEffect, useMemo, useRef, useState } from "react";
import { DateInput } from "@/components/ui/date-input";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Printer, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NumberField } from "@/components/patient/NumberField";
import { cn } from "@/lib/utils";
import { usePatient } from "@/hooks/usePatients";
import { useClinicalRecord, useUpdateClinical } from "@/hooks/useClinical";
import { useDeletePregnancyWeek, usePregnancyWeeks, useSavePregnancyWeek } from "@/hooks/useQuestionnaires";
import { bmi } from "@/lib/nutrition/anthropometry";
import {
  IOM_2009, KAC_2021_TOTAL, PRE_BMI_LABEL, armMuscleCirc, atalahClass, atalahLimits, dueDate, energyToReachTarget,
  gestationalAge, preBmiClass, recommendedGain, trimester, type PreBmiClass,
} from "@/lib/nutrition/pregnancy";
import { toast } from "sonner";

const n1 = (v: number | undefined | null) => (v === undefined || v === null ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }));
const CLASS_STYLE: Record<PreBmiClass, string> = { baixo_peso: "text-amber-600", adequado: "text-emerald-600", sobrepeso: "text-amber-600", obesidade: "text-destructive" };

export default function PregnancyEditor() {
  const { id: patientId, pregnancyId } = useParams();
  const navigate = useNavigate();
  const { data: patient } = usePatient(patientId);
  const { data: p, isLoading } = useClinicalRecord("pregnancies", pregnancyId);
  const { data: weeks = [], isLoading: weeksLoading } = usePregnancyWeeks(pregnancyId);
  const update = useUpdateClinical("pregnancies");
  const saveWeek = useSavePregnancyWeek();
  const deleteWeek = useDeletePregnancyWeek();
  const [showAll, setShowAll] = useState(false);
  const [editing, setEditing] = useState(false);
  const [base, setBase] = useState<{ pre?: number; height?: number; lmp: string }>({ lmp: "" });

  const ga = p ? gestationalAge(p.lmp) : null;
  const currentWeek = ga ? Math.min(42, Math.max(1, ga.weeks)) : 1;
  const [entry, setEntry] = useState<{ week: number; date: string; weight?: number; triceps?: number; arm?: number }>({ week: 1, date: format(new Date(), "yyyy-MM-dd") });

  // Preenche os formulários uma vez só (o refetch ao voltar para a aba apagava o que estava sendo digitado)
  const baseLoaded = useRef<string | null>(null);
  useEffect(() => {
    if (!p || baseLoaded.current === p.id) return;
    baseLoaded.current = p.id;
    setBase({ pre: Number(p.pre_weight_kg), height: Number(p.height_cm), lmp: p.lmp });
  }, [p]);
  const entryLoaded = useRef<string | null>(null);
  useEffect(() => {
    if (!p || weeksLoading) return;
    const key = `${p.id}:${currentWeek}`;
    if (entryLoaded.current === key) return;
    entryLoaded.current = key;
    const existing = weeks.find((w) => w.week === currentWeek);
    setEntry({ week: currentWeek, date: existing?.measured_at ?? format(new Date(), "yyyy-MM-dd"), weight: existing?.weight_kg ?? undefined, triceps: existing?.triceps_mm ?? undefined, arm: existing?.arm_cm ?? undefined });
  }, [p, currentWeek, weeks, weeksLoading]);

  const pre = Number(p?.pre_weight_kg ?? 0);
  const height = Number(p?.height_cm ?? 0);
  const preBmi = pre && height ? bmi(pre, height) : 0;
  const cls = preBmiClass(preBmi || 22);

  const lastWithWeight = [...weeks].reverse().find((w) => w.weight_kg);
  const currentWeight = lastWithWeight?.weight_kg ?? pre;
  // O aporte conta a partir de hoje (semana atual), não da semana da última pesagem
  const fromWeek = Math.max(lastWithWeight?.week ?? currentWeek, currentWeek);

  const chart = useMemo(() => Array.from({ length: 42 }, (_, i) => {
    const w = i + 1;
    const rec = w >= 1 ? recommendedGain(cls, w) : [0, 0, 0];
    const [ade, sob, obe] = atalahLimits(w);
    const rec_w = weeks.find((x) => x.week === w && x.weight_kg);
    return {
      week: w,
      minW: Math.round((pre + rec[0]) * 10) / 10, midW: Math.round((pre + rec[1]) * 10) / 10, maxW: Math.round((pre + rec[2]) * 10) / 10,
      weight: rec_w?.weight_kg ?? undefined,
      bmi: rec_w?.weight_kg && height ? Math.round(bmi(Number(rec_w.weight_kg), height) * 10) / 10 : undefined,
      ade: w >= 6 ? ade : undefined, sob: w >= 6 ? sob : undefined, obe: w >= 6 ? obe : undefined,
    };
  }), [cls, pre, height, weeks]);

  if (isLoading || !p) return <p className="text-muted-foreground">Carregando...</p>;

  const entryBmi = entry.weight && height ? bmi(entry.weight, height) : undefined;
  const entryClass = entryBmi ? atalahClass(entryBmi, entry.week) : undefined;
  const cmb = entry.arm && entry.triceps ? armMuscleCirc(entry.arm, entry.triceps) : undefined;
  const targetRows = Array.from({ length: 42 }, (_, i) => i + 1).filter((w) => (showAll ? true : w >= Math.max(1, fromWeek - 2)));
  const twin = p.pregnancy_type === "gemelar";

  const submitWeek = async () => {
    try {
      await saveWeek.mutateAsync({ pregnancy_id: p.id, week: entry.week, measured_at: entry.date, weight_kg: entry.weight ?? null, triceps_mm: entry.triceps ?? null, arm_cm: entry.arm ?? null });
      toast.success(`Semana ${entry.week} salva`);
    } catch {
      toast.error("Não foi possível salvar a semana");
    }
  };

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button variant="ghost" className="gap-2 rounded-xl" onClick={() => navigate(`/pacientes/${patientId}?aba=gestacao`)}><ArrowLeft className="h-4 w-4" /> Voltar</Button>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm"><Switch checked={p.released_to_patient} onCheckedChange={(v) => update.mutate({ id: p.id, released_to_patient: v })} /> Disponível para a paciente</label>
          <Button variant="outline" className="rounded-xl" onClick={() => {
            if (!p.finished_at && !confirm("Finalizar o acompanhamento desta gestação? Dá para reabrir depois.")) return;
            update.mutate({ id: p.id, finished_at: p.finished_at ? null : format(new Date(), "yyyy-MM-dd") }, {
              onSuccess: () => toast.success(p.finished_at ? "Acompanhamento reaberto" : "Acompanhamento finalizado"),
              onError: () => toast.error("Não foi possível salvar. Tente de novo."),
            });
          }}>{p.finished_at ? "Reabrir" : "Finalizar acompanhamento"}</Button>
          <Button variant="outline" className="rounded-xl" onClick={() => window.print()}><Printer className="mr-1 h-4 w-4" /> Imprimir / PDF</Button>
        </div>
      </div>

      <div>
        <h1 className="type-page-title">Acompanhamento gestacional</h1>
        <p className="text-sm text-muted-foreground">{patient?.name}{p.finished_at ? ` · finalizado em ${format(parseISO(p.finished_at), "dd/MM/yyyy")}` : ""}</p>
      </div>

      <Card className="card-soft"><CardContent className="p-4 sm:p-6">
        {editing ? (
          <div className="grid items-end gap-3 sm:grid-cols-4">
            <NumberField label="Peso pré-gestacional" unit="kg" value={base.pre} onChange={(v) => setBase((b) => ({ ...b, pre: v }))} />
            <NumberField label="Altura" unit="cm" value={base.height} onChange={(v) => setBase((b) => ({ ...b, height: v }))} />
            <div className="space-y-1"><Label className="text-xs">DUM</Label><DateInput className="rounded-xl" value={base.lmp} onChange={(e) => setBase((b) => ({ ...b, lmp: e.target.value }))} /></div>
            <div className="flex flex-wrap gap-2">
              <Button className="rounded-xl" onClick={async () => {
                if (!base.pre || !base.height || !base.lmp || !gestationalAge(base.lmp)) return toast.error("Confira peso, altura e DUM.");
                await update.mutateAsync({ id: p.id, pre_weight_kg: base.pre, height_cm: base.height, lmp: base.lmp });
                setEditing(false);
              }}>Salvar</Button>
              <Button variant="ghost" className="rounded-xl" onClick={() => setEditing(false)}>Cancelar</Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
            <div><p className="text-xs text-muted-foreground">Peso pré-gestacional</p><p className="font-medium">{n1(pre)} kg</p></div>
            <div><p className="text-xs text-muted-foreground">Altura</p><p className="font-medium">{n1(height)} cm</p></div>
            <div><p className="text-xs text-muted-foreground">IMC pré-gestacional</p><p className="font-medium">{n1(preBmi)} · <span className={CLASS_STYLE[cls]}>{PRE_BMI_LABEL[cls]}</span></p></div>
            <div><p className="text-xs text-muted-foreground">DUM · DPP</p><p className="font-medium">{format(parseISO(p.lmp), "dd/MM/yy")} · {format(dueDate(p.lmp), "dd/MM/yy")}</p></div>
            <div><p className="text-xs text-muted-foreground">Idade gestacional hoje</p><p className="font-medium">{ga ? `${Math.min(ga.weeks, 42)}s ${ga.days}d · ${trimester(ga.weeks)}º tri` : "—"}</p></div>
            <div className="print:hidden"><Button size="sm" variant="outline" className="rounded-xl" onClick={() => setEditing(true)}>Editar dados</Button></div>
          </div>
        )}
      </CardContent></Card>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <Card className="card-soft print:hidden"><CardContent className="space-y-3 p-4 sm:p-5">
          <h2 className="type-section-title">Registrar semana</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Semana</Label>
              <Select value={String(entry.week)} onValueChange={(v) => {
                const w = Number(v); const ex = weeks.find((x) => x.week === w);
                setEntry({ week: w, date: ex?.measured_at ?? format(new Date(), "yyyy-MM-dd"), weight: ex?.weight_kg ?? undefined, triceps: ex?.triceps_mm ?? undefined, arm: ex?.arm_cm ?? undefined });
              }}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>{Array.from({ length: 42 }, (_, i) => i + 1).map((w) => <SelectItem key={w} value={String(w)}>{w}ª{weeks.some((x) => x.week === w) ? " ✓" : ""}{w === currentWeek ? " (atual)" : ""}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label className="text-xs">Data</Label><DateInput className="rounded-xl" value={entry.date} onChange={(e) => setEntry((x) => ({ ...x, date: e.target.value }))} /></div>
            <NumberField label="Peso" unit="kg" value={entry.weight} onChange={(v) => setEntry((x) => ({ ...x, weight: v }))} />
            <NumberField label="Dobra tricipital" unit="mm" value={entry.triceps} onChange={(v) => setEntry((x) => ({ ...x, triceps: v }))} />
            <NumberField label="Circ. do braço" unit="cm" value={entry.arm} onChange={(v) => setEntry((x) => ({ ...x, arm: v }))} />
          </div>
          {entryBmi && entryClass && (
            <div className="space-y-1 rounded-xl bg-muted/50 p-3 text-sm">
              <p>IMC gestacional: <span className="font-medium">{n1(entryBmi)}</span> · <span className={cn("font-medium", CLASS_STYLE[entryClass])}>{PRE_BMI_LABEL[entryClass]}</span></p>
              <p className="text-xs text-muted-foreground">Curva de Atalah{entry.week < 6 ? " (antes da 6ª semana: pontos de corte de adultos)" : ""}. Ganho desde o pré-gestacional: {n1(entry.weight! - pre)} kg.</p>
              {cmb !== undefined && <p className="text-xs">CMB: {n1(cmb)} cm</p>}
            </div>
          )}
          <Button className="w-full rounded-xl" onClick={submitWeek} disabled={saveWeek.isPending || (!entry.weight && !entry.triceps && !entry.arm)}>Salvar semana {entry.week}</Button>

          {weeks.length > 0 && (
            <div className="space-y-1 border-t pt-3">
              {weeks.map((w) => (
                <div key={w.id} className="flex items-center justify-between text-xs">
                  <span>{w.week}ª · {format(parseISO(w.measured_at), "dd/MM")}</span>
                  <span>{n1(w.weight_kg)} kg{w.weight_kg && height ? ` · IMC ${n1(bmi(Number(w.weight_kg), height))}` : ""}</span>
                  <Button size="icon" variant="ghost" className="h-6 w-6" aria-label="Excluir semana" onClick={() => {
                    if (!confirm(`Excluir o registro da ${w.week}ª semana?`)) return;
                    deleteWeek.mutate(w.id, { onError: () => toast.error("Não foi possível excluir a semana. Tente de novo.") });
                  }}><Trash2 className="h-3 w-3" /></Button>
                </div>
              ))}
            </div>
          )}
        </CardContent></Card>

        <div className="space-y-6">
          <Card className="card-soft break-inside-avoid"><CardContent className="space-y-2 p-4 sm:p-5">
            <h2 className="type-section-title">IMC gestacional por semana (Atalah)</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chart} margin={{ left: -10, right: 10, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} domain={[16, 36]} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line dataKey="ade" name="Início de adequado" stroke="#f59e0b" strokeDasharray="4 4" dot={false} />
                  <Line dataKey="sob" name="Início de sobrepeso" stroke="#fb923c" strokeDasharray="4 4" dot={false} />
                  <Line dataKey="obe" name="Início de obesidade" stroke="#ef4444" strokeDasharray="4 4" dot={false} />
                  <Line dataKey="bmi" name="Paciente" stroke="hsl(var(--primary))" strokeWidth={2} connectNulls dot={{ r: 3 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </CardContent></Card>

          <Card className="card-soft break-inside-avoid"><CardContent className="space-y-2 p-4 sm:p-5">
            <h2 className="type-section-title">Peso × ganho recomendado (IOM 2009)</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chart} margin={{ left: -10, right: 10, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} domain={["auto", "auto"]} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line dataKey="minW" name="Mínimo" stroke="#94a3b8" strokeDasharray="4 4" dot={false} />
                  <Line dataKey="midW" name="Meta" stroke="#10b981" dot={false} />
                  <Line dataKey="maxW" name="Máximo" stroke="#94a3b8" strokeDasharray="4 4" dot={false} />
                  <Line dataKey="weight" name="Paciente" stroke="hsl(var(--primary))" strokeWidth={2} connectNulls dot={{ r: 3 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-muted-foreground">
              Ganho total recomendado para {PRE_BMI_LABEL[cls].toLowerCase()}: {n1(IOM_2009[cls].total[0])} a {n1(IOM_2009[cls].total[1])} kg (IOM 2009) ·
              curva brasileira: {n1(KAC_2021_TOTAL[cls][0])} a {n1(KAC_2021_TOTAL[cls][1])} kg (Kac et al., 2021; Caderneta da Gestante 2022).
              {twin && " Gestação gemelar: o IOM 2009 sugere ganho total provisório de 17–25 kg (adequado), 14–23 kg (sobrepeso) e 11–19 kg (obesidade); as metas por semana acima valem para gestação única."}
            </p>
          </CardContent></Card>

          <Card className="card-soft break-inside-avoid"><CardContent className="space-y-3 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="type-section-title">Metas por semana</h2>
              <Button size="sm" variant="ghost" className="rounded-xl print:hidden" onClick={() => setShowAll((s) => !s)}>{showAll ? "Mostrar a partir de agora" : "Mostrar todas"}</Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Comparado ao último peso registrado ({n1(currentWeight)} kg, {lastWithWeight?.week ?? currentWeek}ª semana), a partir da semana atual. Quando o peso está abaixo da meta, o aporte é a energia diária para alcançá-la (7.700 kcal por kg).
              No 1º trimestre normalmente não há necessidade de aporte, exceto com baixo peso pré-gestacional.
              {p.energy_addition_kcal ? <> Aporte escolhido: <strong>{Math.round(Number(p.energy_addition_kcal))} kcal/dia</strong> (usado no cálculo energético).</> : null}
            </p>
            <div className="max-h-80 overflow-y-auto">
              <div className="-mx-1 overflow-x-auto px-1">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground"><tr><th className="py-1">Semana</th><th className="text-right">Meta</th><th className="text-right">Faixa</th><th className="text-right">Diferença</th><th className="text-right">Aporte</th><th className="print:hidden" /></tr></thead>
                <tbody>
                  {targetRows.map((w) => {
                    const [mn, md, mx] = recommendedGain(cls, w);
                    const target = pre + md;
                    const diff = currentWeight - target;
                    const kcal = w > fromWeek ? energyToReachTarget(Number(currentWeight), target, fromWeek, w) : 0;
                    return (
                      <tr key={w} className={cn("border-t border-border/40", w === currentWeek && "bg-primary/5")}>
                        <td className="py-1">{w}ª{w === currentWeek ? " (atual)" : ""}</td>
                        <td className="text-right">{n1(target)} kg</td>
                        <td className="text-right text-xs text-muted-foreground">{n1(pre + mn)}–{n1(pre + mx)}</td>
                        <td className={cn("text-right text-xs", Math.abs(diff) < 0.5 ? "text-emerald-600" : "text-amber-600")}>{diff >= 0 ? "Acima" : "Abaixo"} {n1(Math.abs(diff))} kg</td>
                        <td className="text-right">{kcal ? `+${kcal} kcal` : "—"}</td>
                        <td className="text-right print:hidden">{kcal ? <Button size="sm" variant="ghost" className="h-7 rounded-xl text-xs" onClick={async () => { await update.mutateAsync({ id: p.id, energy_addition_kcal: kcal }); toast.success(`Aporte de ${kcal} kcal/dia salvo`); }}>Usar aporte</Button> : null}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </div>
          </CardContent></Card>
        </div>
      </div>
    </div>
  );
}
