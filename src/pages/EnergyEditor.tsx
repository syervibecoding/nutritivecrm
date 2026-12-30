import { useEffect, useMemo, useRef, useState } from "react";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { DateInput } from "@/components/ui/date-input";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, Plus, Printer, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NumberField } from "@/components/patient/NumberField";
import { usePatient } from "@/hooks/usePatients";
import { useClinicalList, useClinicalRecord, useUpdateClinical } from "@/hooks/useClinical";
import { ageInYears, bmi, type AdultMeasures, type AdultResults, type Sex } from "@/lib/nutrition/anthropometry";
import { gestationalAge, preBmiClass } from "@/lib/nutrition/pregnancy";
import {
  COMMON_ACTIVITIES, FORMULAS, INJURY_FACTORS, computeEnergy, getFormula, pregnancyExtraByTrimester,
  type EnergyContext, type EnergyInputs, type MetActivity,
} from "@/lib/nutrition/energy";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";

type Stored = Partial<Omit<EnergyContext, "sex" | "age">> & Partial<EnergyInputs>;

const GROUPS = ["Adultos", "Crianças e adolescentes", "Gestação e lactação", "Manual"] as const;
const kcal = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${v.toLocaleString("pt-BR")} kcal`);

export default function EnergyEditor() {
  const { id: patientId, calculationId } = useParams();
  const navigate = useNavigate();
  const { data: patient } = usePatient(patientId);
  const { data: record, isLoading } = useClinicalRecord("energy_calculations", calculationId);
  const { data: assessments = [] } = useClinicalList("anthropometric_assessments", patientId);
  const { data: pregnancies = [] } = useClinicalList("pregnancies", patientId);
  const activePregnancy = pregnancies.find((g) => !g.finished_at);
  const update = useUpdateClinical("energy_calculations");

  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [s, setS] = useState<Stored>({ formulaId: "mifflin", activity: 1, injury: 1, metActivities: [] });

  const loadedId = useRef<string | null>(null);
  const [baseline, setBaseline] = useState<string | null>(null);
  const snapshot = JSON.stringify([name, date, s]);
  useEffect(() => {
    // Espera o paciente para preencher a altura; depois não recarrega mais (o refetch apagaria o que foi digitado)
    if (!record || !patient || loadedId.current === record.id) return;
    loadedId.current = record.id;
    setName(record.name);
    setDate(record.calculated_at);
    const stored = (record.inputs as Stored) ?? {};
    const loadedS: Stored = {
      formulaId: record.formula,
      activity: 1,
      injury: 1,
      metActivities: [],
      ...stored,
      weightKg: stored.weightKg ?? undefined,
      heightCm: stored.heightCm ?? (patient?.height_cm ? Number(patient.height_cm) : undefined),
    };
    // Aplica já aqui o ajuste do fator de atividade, para a tela não abrir marcada como alterada
    const f = getFormula(loadedS.formulaId ?? "mifflin");
    const sx = (patient.sex as Sex | null) ?? null;
    const ag = patient.birth_date && record.calculated_at ? ageInYears(patient.birth_date, record.calculated_at) : null;
    const opts = f && sx && ag !== null ? f.activity({ sex: sx, age: ag }) : [];
    if (opts.length && !opts.some((x) => x.value === loadedS.activity)) loadedS.activity = opts[0].value;
    setS(loadedS);
    // Guarda o estado salvo para saber se há alteração
    setBaseline(JSON.stringify([record.name, record.calculated_at, loadedS]));
  }, [record, patient]);

  const formula = getFormula(s.formulaId ?? "mifflin")!;
  const sex = (patient?.sex as Sex | null) ?? null;
  const age = patient?.birth_date && date ? ageInYears(patient.birth_date, date) : null;
  const activityOptions = sex && age !== null ? formula.activity({ sex, age }) : [];

  // Ao trocar de fórmula, mantém o fator de atividade só se ele existir na nova lista.
  useEffect(() => {
    if (activityOptions.length && !activityOptions.some((o) => o.value === s.activity)) {
      setS((p) => ({ ...p, activity: activityOptions[0].value }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.formulaId, sex, age]);

  const result = useMemo(() => {
    if (!sex || age === null) return null;
    const ctx: EnergyContext = {
      sex, age,
      weightKg: s.weightKg ?? 0, heightCm: s.heightCm ?? 0, leanMassKg: s.leanMassKg,
      gestationalWeeks: s.gestationalWeeks, postpartumMonths: s.postpartumMonths,
      prePregnancyBmiClass: s.prePregnancyBmiClass, manualKcal: s.manualKcal, pocket: s.pocket,
    };
    return computeEnergy(ctx, {
      formulaId: formula.id, activity: s.activity ?? 1, injury: s.injury ?? 1,
      metActivities: s.metActivities ?? [], weightProgram: s.weightProgram ?? null, pregnancyExtraKcal: s.pregnancyExtraKcal,
    });
  }, [s, sex, age, formula.id]);

  const importFromAnthropometry = () => {
    // A avaliação mais recente que tenha peso (uma "nova avaliação" pode ter só a altura)
    const last = assessments.find((a) => (a.measures as unknown as AdultMeasures)?.weightKg) ?? assessments[0];
    if (!last) return toast.error("Este paciente ainda não tem avaliação antropométrica.");
    const m = last.measures as unknown as AdultMeasures;
    const r = last.results as unknown as AdultResults;
    setS((p) => ({
      ...p,
      weightKg: m.weightKg ?? p.weightKg,
      heightCm: m.heightCm ?? p.heightCm,
      leanMassKg: r.leanMassKg ?? m.bioimpedance?.leanMassKg ?? p.leanMassKg,
    }));
    toast.success(`Dados da avaliação de ${last.assessed_at.split("-").reverse().join("/")} importados`);
  };

  const setMet = (i: number, patch: Partial<MetActivity>) =>
    setS((p) => ({ ...p, metActivities: (p.metActivities ?? []).map((a, j) => (j === i ? { ...a, ...patch } : a)) }));

  const dirty = baseline !== null && snapshot !== baseline;

  const save = async (silent = false) => {
    if (!record) return;
    if (!date) return toast.error("Informe a data do cálculo para salvar.");
    const snap = snapshot;
    try {
      await update.mutateAsync({
        id: record.id,
        name: name.trim() || "Sem nome",
        calculated_at: date,
        formula: formula.id,
        inputs: s as unknown as Json,
        bmr_kcal: result?.bmr ?? null,
        tee_kcal: result?.tee ?? null,
        results: (result ?? {}) as unknown as Json,
      });
      setBaseline(snap);
      toast.success(silent ? "Cálculo salvo ao sair" : "Cálculo salvo");
    } catch {
      toast.error("Não foi possível salvar o cálculo. Tente de novo.");
    }
  };
  const saveRef = useRef(save);
  saveRef.current = save;
  useUnsavedGuard(dirty, () => { saveRef.current(true); });

  if (isLoading || !record) return <p className="text-muted-foreground">Carregando...</p>;

  const needs = formula.needs ?? [];
  const programDelta = s.weightProgram && s.weightKg ? s.weightProgram.targetKg - s.weightKg : null;

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button variant="ghost" onClick={async () => { if (dirty) await save(); navigate(`/pacientes/${patientId}?aba=calculo`); }} className="gap-2 rounded-xl"><ArrowLeft className="h-4 w-4" /> Voltar</Button>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-xl" onClick={() => window.print()}><Printer className="mr-1 h-4 w-4" /> Imprimir / PDF</Button>
          <Button className="rounded-xl" onClick={() => save()} disabled={update.isPending}>{update.isPending ? "Salvando..." : dirty ? "Salvar alterações" : "Salvo"}</Button>
        </div>
      </div>

      <div>
        <h1 className="type-page-title">Cálculo energético</h1>
        <p className="text-sm text-muted-foreground">{patient?.name}{age !== null ? ` · ${age} anos` : ""}{sex ? ` · ${sex}` : ""}</p>
      </div>

      {(!sex || age === null) && (
        <Alert><AlertDescription>Cadastre o sexo (aba Perfil clínico) e a data de nascimento do paciente para calcular.</AlertDescription></Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="type-section-title">Dados</h2>
              <Button size="sm" variant="outline" className="rounded-xl print:hidden" onClick={importFromAnthropometry}><Download className="mr-1 h-3 w-3" /> Importar da última antropometria</Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-5">
              <div className="space-y-1 sm:col-span-2"><Label className="text-xs">Nome</Label><Input className="h-9 rounded-xl" value={name} onChange={(e) => setName(e.target.value)} /></div>
              <div className="space-y-1"><Label className="text-xs">Data</Label><DateInput className="h-9 rounded-xl" value={date} onChange={(e) => setDate(e.target.value)} /></div>
              <NumberField label="Peso" unit="kg" value={s.weightKg} onChange={(v) => setS((p) => ({ ...p, weightKg: v }))} />
              <NumberField label="Altura" unit="cm" value={s.heightCm} onChange={(v) => setS((p) => ({ ...p, heightCm: v }))} />
              <NumberField label="Massa livre de gordura" unit="kg" value={s.leanMassKg} highlight={needs.includes("leanMass")} onChange={(v) => setS((p) => ({ ...p, leanMassKg: v }))} />
            </div>
          </CardContent></Card>

          <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
            <h2 className="type-section-title">Fórmula</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1 sm:col-span-3">
                <Label className="text-xs">Fórmula</Label>
                <Select value={formula.id} onValueChange={(v) => setS((p) => ({ ...p, formulaId: v }))}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {GROUPS.map((g) => (
                      <SelectGroup key={g}>
                        <SelectLabel>{g}</SelectLabel>
                        {FORMULAS.filter((f) => f.group === g).map((f) => <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>)}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Referência: {formula.reference}</p>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{formula.id.startsWith("eer2023") ? "Nível de atividade" : "Fator de atividade"}</Label>
                <Select value={String(s.activity ?? 1)} onValueChange={(v) => setS((p) => ({ ...p, activity: Number(v) }))}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>{activityOptions.map((o) => <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs">Fator injúria</Label>
                <Select value={String(s.injury ?? 1)} onValueChange={(v) => setS((p) => ({ ...p, injury: Number(v) }))}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>{INJURY_FACTORS.map((o) => <SelectItem key={o.label} value={String(o.value)}>{o.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {needs.includes("gestationalWeeks") && (
                <>
                  <NumberField label="Idade gestacional" unit="semanas" value={s.gestationalWeeks} highlight onChange={(v) => setS((p) => ({ ...p, gestationalWeeks: v }))} />
                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-xs">IMC pré-gestacional</Label>
                    <Select value={s.prePregnancyBmiClass ?? "adequado"} onValueChange={(v) => setS((p) => ({ ...p, prePregnancyBmiClass: v as EnergyContext["prePregnancyBmiClass"] }))}>
                      <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="baixo_peso">Baixo peso</SelectItem>
                        <SelectItem value="adequado">Adequado</SelectItem>
                        <SelectItem value="sobrepeso">Sobrepeso</SelectItem>
                        <SelectItem value="obesidade">Obesidade</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
              {needs.includes("postpartumMonths") && (
                <NumberField label="Meses de amamentação" value={s.postpartumMonths} highlight onChange={(v) => setS((p) => ({ ...p, postpartumMonths: v }))} />
              )}
              {needs.includes("manualKcal") && (
                <NumberField label={formula.kind === "bmr" ? "TMB" : "GET"} unit="kcal/dia" value={s.manualKcal} highlight onChange={(v) => setS((p) => ({ ...p, manualKcal: v }))} />
              )}
              {needs.includes("pocket") && (
                <>
                  <NumberField label="Proteína" unit="g/kg" value={s.pocket?.proteinGPerKg} highlight onChange={(v) => setS((p) => ({ ...p, pocket: { proteinGPerKg: v ?? 0, carbGPerKg: p.pocket?.carbGPerKg ?? 0, fatGPerKg: p.pocket?.fatGPerKg ?? 0 } }))} />
                  <NumberField label="Carboidrato" unit="g/kg" value={s.pocket?.carbGPerKg} highlight onChange={(v) => setS((p) => ({ ...p, pocket: { proteinGPerKg: p.pocket?.proteinGPerKg ?? 0, carbGPerKg: v ?? 0, fatGPerKg: p.pocket?.fatGPerKg ?? 0 } }))} />
                  <NumberField label="Lipídio" unit="g/kg" value={s.pocket?.fatGPerKg} highlight onChange={(v) => setS((p) => ({ ...p, pocket: { proteinGPerKg: p.pocket?.proteinGPerKg ?? 0, carbGPerKg: p.pocket?.carbGPerKg ?? 0, fatGPerKg: v ?? 0 } }))} />
                </>
              )}
            </div>
          </CardContent></Card>

          <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="type-section-title">Atividade física (MET)</h2>
                <p className="text-xs text-muted-foreground">Gasto líquido: (MET − 1) × peso × horas por dia. Valores do Compêndio de Atividades Físicas.</p>
              </div>
              <Button size="sm" variant="outline" className="rounded-xl print:hidden" onClick={() => setS((p) => ({ ...p, metActivities: [...(p.metActivities ?? []), { ...COMMON_ACTIVITIES[0], minutesPerDay: 30 }] }))}><Plus className="mr-1 h-3 w-3" /> Atividade</Button>
            </div>
            {(s.metActivities ?? []).map((a, i) => (
              <div key={i} className="grid items-end gap-3 sm:grid-cols-[1fr_100px_120px_40px]">
                <div className="space-y-1">
                  <Label className="text-xs">Atividade</Label>
                  <Select value={a.label} onValueChange={(v) => { const found = COMMON_ACTIVITIES.find((c) => c.label === v); setMet(i, { label: v, met: found?.met ?? a.met }); }}>
                    <SelectTrigger className="h-9 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>{COMMON_ACTIVITIES.map((c) => <SelectItem key={c.label} value={c.label}>{c.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <NumberField label="MET" value={a.met} onChange={(v) => setMet(i, { met: v ?? 0 })} />
                <NumberField label="Minutos por dia" value={a.minutesPerDay} onChange={(v) => setMet(i, { minutesPerDay: v ?? 0 })} />
                <Button size="icon" variant="ghost" className="h-9 w-9" aria-label="Remover atividade" onClick={() => setS((p) => ({ ...p, metActivities: (p.metActivities ?? []).filter((_, j) => j !== i) }))}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
          </CardContent></Card>

          <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
            <div>
              <h2 className="type-section-title">Programação de peso (VENTA)</h2>
              <p className="text-xs text-muted-foreground">Usa 7.700 kcal por kg de tecido adiposo. Dica: programe a meta até a próxima consulta.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <NumberField label="Peso desejado" unit="kg" value={s.weightProgram?.targetKg} onChange={(v) => setS((p) => ({ ...p, weightProgram: v === undefined ? null : { targetKg: v, days: p.weightProgram?.days ?? 90 } }))} />
              <NumberField label="Prazo" unit="dias" value={s.weightProgram?.days} onChange={(v) => setS((p) => (p.weightProgram ? { ...p, weightProgram: { ...p.weightProgram, days: Math.min(v ?? 0, 365) } } : p))} />
              <div className="flex items-end text-sm text-muted-foreground">
                {programDelta !== null ? `${programDelta > 0 ? "Ganhar" : "Perder"} ${Math.abs(programDelta).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg` : ""}
              </div>
            </div>
          </CardContent></Card>

          {patient?.sex === "feminino" && formula.id !== "eer2023_pregnancy" && formula.id !== "eer2023_lactation" && (
            <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
              <h2 className="type-section-title">Adicional gestacional</h2>
              <div className="grid items-end gap-3 sm:grid-cols-3">
                <NumberField label="Adicional" unit="kcal/dia" value={s.pregnancyExtraKcal} onChange={(v) => setS((p) => ({ ...p, pregnancyExtraKcal: v }))} />
                <NumberField label="Semana gestacional" value={s.gestationalWeeks} onChange={(v) => setS((p) => ({ ...p, gestationalWeeks: v }))} />
                <Button size="sm" variant="outline" className="rounded-xl" disabled={!s.gestationalWeeks}
                  onClick={() => setS((p) => ({ ...p, pregnancyExtraKcal: pregnancyExtraByTrimester(p.gestationalWeeks ?? 0) }))}>
                  Usar valor do trimestre (IOM)
                </Button>
              </div>
              {activePregnancy && (
                <Button size="sm" variant="secondary" className="rounded-xl" onClick={() => {
                  const ga = gestationalAge(activePregnancy.lmp, date || new Date());
                  const weeks = ga ? Math.min(42, ga.weeks) : undefined;
                  const cls = preBmiClass(bmi(Number(activePregnancy.pre_weight_kg), Number(activePregnancy.height_cm)));
                  setS((p) => ({
                    ...p, gestationalWeeks: weeks, prePregnancyBmiClass: cls,
                    pregnancyExtraKcal: activePregnancy.energy_addition_kcal ? Number(activePregnancy.energy_addition_kcal) : pregnancyExtraByTrimester(weeks ?? 0),
                  }));
                }}>
                  Importar do acompanhamento gestacional{activePregnancy.energy_addition_kcal ? ` (aporte de ${Math.round(Number(activePregnancy.energy_addition_kcal))} kcal)` : ""}
                </Button>
              )}
              <p className="text-xs text-muted-foreground">1º trimestre: 0 kcal · 2º: +340 kcal · 3º: +452 kcal (IOM 2005).</p>
            </CardContent></Card>
          )}
        </div>

        <div className="lg:sticky lg:top-6 lg:self-start">
          <Card className="card-soft"><CardContent className="space-y-3 p-4 sm:p-6">
            <h2 className="type-section-title">Resultado</h2>
            {!result ? <p className="text-sm text-muted-foreground">Aguardando sexo e data de nascimento.</p> : result.error ? (
              <p className="text-sm text-destructive">{result.error}</p>
            ) : (
              <div className="space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">TMB</span><span className="font-medium">{result.bmr === null ? "Fórmula calcula o GET direto" : kcal(result.bmr)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">GET da fórmula</span><span className="font-medium">{kcal(result.baseTee)}</span></div>
                {result.metKcal !== 0 && <div className="flex justify-between"><span className="text-muted-foreground">+ Atividade física</span><span>{kcal(result.metKcal)}</span></div>}
                {result.programKcal !== 0 && <div className="flex justify-between"><span className="text-muted-foreground">{result.programKcal > 0 ? "+" : "−"} Programação de peso</span><span>{kcal(Math.abs(result.programKcal))}</span></div>}
                {result.pregnancyKcal !== 0 && <div className="flex justify-between"><span className="text-muted-foreground">+ Gestação</span><span>{kcal(result.pregnancyKcal)}</span></div>}
                <div className="mt-3 rounded-xl bg-primary/10 p-4 text-center">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Gasto energético total</p>
                  <p className="font-display text-3xl font-bold text-primary">{result.tee?.toLocaleString("pt-BR")}</p>
                  <p className="text-xs text-muted-foreground">kcal/dia · {result.teePerKg?.toLocaleString("pt-BR")} kcal/kg</p>
                </div>
              </div>
            )}
          </CardContent></Card>
        </div>
      </div>
    </div>
  );
}
