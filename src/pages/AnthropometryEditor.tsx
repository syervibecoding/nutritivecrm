import { useEffect, useMemo, useRef, useState } from "react";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { DateInput } from "@/components/ui/date-input";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Printer, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { NumberField } from "@/components/patient/NumberField";
import { usePatient } from "@/hooks/usePatients";
import { useClinicalRecord, useUpdateClinical } from "@/hooks/useClinical";
import {
  BIOIMPEDANCE_LABELS, CIRCUMFERENCE_LABELS, DIAMETER_LABELS, PROTOCOL_LABELS, SKINFOLD_LABELS,
  ageInYears, computeAdult, computeBasic, estimateHeightFromKnee, estimateWeightChumlea, requiredSkinfolds,
  type AdultMeasures, type BioimpedanceKey, type CircumferenceKey, type DensityEquation, type DiameterKey,
  type Sex, type SkinfoldKey, type SkinfoldProtocol,
} from "@/lib/nutrition/anthropometry";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";

const fmt = (v: number | undefined, d = 1, suffix = "") =>
  v === undefined || !Number.isFinite(v) ? "—" : `${v.toLocaleString("pt-BR", { maximumFractionDigits: d })}${suffix}`;

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b border-border/40 py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

export default function AnthropometryEditor() {
  const { id: patientId, assessmentId } = useParams();
  const navigate = useNavigate();
  const { data: patient } = usePatient(patientId);
  const { data: record, isLoading } = useClinicalRecord("anthropometric_assessments", assessmentId);
  const update = useUpdateClinical("anthropometric_assessments");

  const [m, setM] = useState<AdultMeasures>({});
  const [protocol, setProtocol] = useState<SkinfoldProtocol>("nenhum");
  const [eq, setEq] = useState<DensityEquation>("brozek");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");

  const loadedId = useRef<string | null>(null);
  const [baseline, setBaseline] = useState<string | null>(null);
  const snapshot = JSON.stringify([m, protocol, eq, date, notes]);
  useEffect(() => {
    if (!record || loadedId.current === record.id) return;
    loadedId.current = record.id;
    const loaded = {
      m: (record.measures as unknown as AdultMeasures) ?? {}, protocol: record.protocol as SkinfoldProtocol,
      eq: record.density_equation as DensityEquation, date: record.assessed_at, notes: record.notes ?? "",
    };
    setM(loaded.m); setProtocol(loaded.protocol); setEq(loaded.eq); setDate(loaded.date); setNotes(loaded.notes);
    // Guarda o estado salvo para saber se há alteração
    setBaseline(JSON.stringify([loaded.m, loaded.protocol, loaded.eq, loaded.date, loaded.notes]));
  }, [record]);
  const dirty = baseline !== null && snapshot !== baseline;

  const sex = (patient?.sex as Sex | null) ?? null;
  const age = patient?.birth_date && date ? ageInYears(patient.birth_date, date) : null;
  const complete = !!sex && age !== null;
  const results = useMemo(() => (sex && age !== null ? computeAdult(m, sex, age, protocol, eq) : computeBasic(m, age)), [m, sex, age, protocol, eq]);
  const required = sex ? requiredSkinfolds(protocol, sex) : [];

  const setGroup = <K extends "skinfolds" | "circumferences" | "diameters" | "bioimpedance">(group: K, key: string, v: number | undefined) =>
    setM((prev) => ({ ...prev, [group]: { ...(prev[group] ?? {}), [key]: v } }));

  const save = async (silent = false) => {
    if (!record) return;
    if (!date) return toast.error("Informe a data da avaliação para salvar.");
    const snap = snapshot;
    try {
      await update.mutateAsync({
        id: record.id,
        assessed_at: date,
        protocol,
        density_equation: eq,
        measures: m as unknown as Json,
        results: (results ?? {}) as unknown as Json,
        notes: notes || null,
      });
      setBaseline(snap);
      toast.success(silent ? "Avaliação salva ao sair" : "Avaliação salva");
    } catch {
      toast.error("Não foi possível salvar a avaliação. Tente de novo.");
    }
  };
  const saveRef = useRef(save);
  saveRef.current = save;
  useUnsavedGuard(dirty, () => { saveRef.current(true); });

  const estimateHeight = () => {
    if (!sex || age === null || !m.kneeHeightCm) return toast.error("Informe a altura do joelho, o sexo e a data de nascimento do paciente.");
    setM((p) => ({ ...p, heightCm: estimateHeightFromKnee(p.kneeHeightCm!, age, sex) }));
  };
  const estimateWeight = () => {
    const arm = m.circumferences?.relaxedArm, calf = m.circumferences?.calf, se = m.skinfolds?.subscapular;
    if (!sex || !arm || !calf || !se || !m.kneeHeightCm) return toast.error("Preencha braço relaxado, panturrilha, DC subescapular e altura do joelho.");
    setM((p) => ({ ...p, weightKg: estimateWeightChumlea({ armCm: arm, calfCm: calf, subscapularMm: se, kneeHeightCm: p.kneeHeightCm! }, sex) }));
  };

  if (isLoading || !record) return <p className="text-muted-foreground">Carregando...</p>;

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button variant="ghost" onClick={async () => { if (dirty) await save(); navigate(`/pacientes/${patientId}?aba=antropometria`); }} className="gap-2 rounded-xl"><ArrowLeft className="h-4 w-4" /> Voltar</Button>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-xl" onClick={() => window.print()}><Printer className="mr-1 h-4 w-4" /> Imprimir / PDF</Button>
          <Button className="rounded-xl" onClick={() => save()} disabled={update.isPending}>{update.isPending ? "Salvando..." : dirty ? "Salvar alterações" : "Salvo"}</Button>
        </div>
      </div>

      <div>
        <h1 className="type-page-title">Avaliação antropométrica</h1>
        <p className="text-sm text-muted-foreground">{patient?.name}{age !== null ? ` · ${age} anos` : ""}{sex ? ` · ${sex}` : ""}</p>
      </div>

      {(!sex || age === null) && (
        <Alert className="print:hidden"><AlertDescription>
          Para calcular os resultados, cadastre o sexo (aba Perfil clínico) e a data de nascimento do paciente.
        </AlertDescription></Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
            <h2 className="type-section-title">Dados básicos</h2>
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1"><Label className="text-xs">Data da avaliação</Label><DateInput className="h-9 rounded-xl" value={date} onChange={(e) => setDate(e.target.value)} /></div>
              <NumberField label="Peso" unit="kg" value={m.weightKg} onChange={(v) => setM((p) => ({ ...p, weightKg: v }))} />
              <NumberField label="Altura" unit="cm" value={m.heightCm} onChange={(v) => setM((p) => ({ ...p, heightCm: v }))} />
              <NumberField label="Altura do joelho" unit="cm" value={m.kneeHeightCm} onChange={(v) => setM((p) => ({ ...p, kneeHeightCm: v }))} />
            </div>
            <div className="flex flex-wrap gap-2 print:hidden">
              <Button size="sm" variant="outline" className="rounded-xl" onClick={estimateHeight}><Wand2 className="mr-1 h-3 w-3" /> Estimar altura (Chumlea)</Button>
              <Button size="sm" variant="outline" className="rounded-xl" onClick={estimateWeight}><Wand2 className="mr-1 h-3 w-3" /> Estimar peso de acamado (Chumlea)</Button>
            </div>
          </CardContent></Card>

          <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="type-section-title">Dobras cutâneas (mm)</h2>
              <div className="flex flex-wrap gap-2">
                <Select value={protocol} onValueChange={(v) => setProtocol(v as SkinfoldProtocol)}>
                  <SelectTrigger className="h-9 w-full rounded-xl sm:w-64"><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(PROTOCOL_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={eq} onValueChange={(v) => setEq(v as DensityEquation)}>
                  <SelectTrigger className="h-9 w-40 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="brozek">Brozek (1963)</SelectItem>
                    <SelectItem value="siri">Siri (1961)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-5">
              {(Object.keys(SKINFOLD_LABELS) as SkinfoldKey[]).map((k) => (
                <NumberField key={k} label={SKINFOLD_LABELS[k]} value={m.skinfolds?.[k]} highlight={required.includes(k)} onChange={(v) => setGroup("skinfolds", k, v)} />
              ))}
            </div>
          </CardContent></Card>

          <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
            <h2 className="type-section-title">Circunferências (cm)</h2>
            <div className="grid gap-3 sm:grid-cols-5">
              {(Object.keys(CIRCUMFERENCE_LABELS) as CircumferenceKey[]).map((k) => (
                <NumberField key={k} label={CIRCUMFERENCE_LABELS[k]} value={m.circumferences?.[k]} onChange={(v) => setGroup("circumferences", k, v)} />
              ))}
            </div>
          </CardContent></Card>

          <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
            <h2 className="type-section-title">Diâmetros ósseos (cm)</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {(Object.keys(DIAMETER_LABELS) as DiameterKey[]).map((k) => (
                <NumberField key={k} label={DIAMETER_LABELS[k]} value={m.diameters?.[k]} onChange={(v) => setGroup("diameters", k, v)} />
              ))}
            </div>
          </CardContent></Card>

          <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
            <h2 className="type-section-title">Bioimpedância</h2>
            <p className="text-xs text-muted-foreground">Digite os valores mostrados pela balança. Ao preencher o % de gordura, a massa de gordura e a massa livre de gordura são calculadas pelo peso.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {(Object.keys(BIOIMPEDANCE_LABELS) as BioimpedanceKey[]).map((k) => (
                <NumberField key={k} label={BIOIMPEDANCE_LABELS[k]} value={m.bioimpedance?.[k]} onChange={(v) => {
                  setM((prev) => {
                    const bio = { ...(prev.bioimpedance ?? {}), [k]: v };
                    if (k === "fatPercent" && v !== undefined && prev.weightKg) {
                      bio.fatMassKg = Math.round(prev.weightKg * v) / 100;
                      bio.leanMassKg = Math.round((prev.weightKg - prev.weightKg * v / 100) * 100) / 100;
                    }
                    return { ...prev, bioimpedance: bio };
                  });
                }} />
              ))}
            </div>
          </CardContent></Card>

          <Card className="card-soft"><CardContent className="space-y-2 p-4 sm:p-6">
            <Label>Observações</Label>
            <Textarea className="min-h-24 rounded-xl" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </CardContent></Card>
        </div>

        <div className="lg:sticky lg:top-6 lg:self-start">
          <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
            <h2 className="type-section-title">Resultados</h2>
            {!complete && <p className="mb-2 text-xs text-muted-foreground">Cadastre o sexo e a data de nascimento do paciente para calcular composição corporal, peso adequado e CMB.</p>}
            {!results ? null : (
              <>
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pesos e medidas</p>
                  <Row label="IMC" value={results.bmi ? `${fmt(results.bmi)} · ${results.bmiClass}` : "—"} />
                  <Row label="Peso adequado" value={results.idealWeight ? `${fmt(results.idealWeight[0])} a ${fmt(results.idealWeight[1])} kg` : "—"} />
                  <Row label="Relação cintura/quadril" value={results.waistHipRatio ? `${fmt(results.waistHipRatio, 2)} · risco ${results.waistHipRisk?.toLowerCase()}` : "—"} />
                  <Row label="Relação cintura/estatura" value={results.waistHeightRatio ? `${fmt(results.waistHeightRatio, 2)} · ${results.waistHeightRatio > 0.5 ? "acima de 0,5 (risco aumentado)" : "até 0,5 (adequada)"}` : "—"} />
                  <Row label="CMB" value={results.armMuscleCircumference ? `${fmt(results.armMuscleCircumference)} cm${results.armMuscleAdequacy ? ` · ${results.armMuscleAdequacy.percent}% ${results.armMuscleAdequacy.label.toLowerCase()}` : ""}` : "—"} />
                </div>
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Dobras cutâneas</p>
                  {results.missingSkinfolds && results.missingSkinfolds.length > 0 && (
                    <p className="mb-1 text-xs text-destructive">Faltam: {results.missingSkinfolds.map((k) => SKINFOLD_LABELS[k]).join(", ")}</p>
                  )}
                  <Row label="Somatório do protocolo" value={fmt(results.skinfoldSum, 1, " mm")} />
                  <Row label="Somatório de todas" value={fmt(results.totalSkinfoldSum, 1, " mm")} />
                  <Row label="Densidade corporal" value={fmt(results.density, 4, " g/mL")} />
                  <Row label="% de gordura" value={results.fatPercent !== undefined ? `${fmt(results.fatPercent)}%${results.fatClass ? ` · ${results.fatClass.label}` : ""}` : "—"} />
                  <Row label="Faixa adequada" value={results.fatClass ? `${results.fatClass.ideal[0]} a ${results.fatClass.ideal[1]}%` : "—"} />
                  <Row label="Massa de gordura" value={fmt(results.fatMassKg, 2, " kg")} />
                  <Row label="Massa livre de gordura" value={fmt(results.leanMassKg, 2, " kg")} />
                </div>
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Fracionamento (4 componentes)</p>
                  <Row label="Massa óssea" value={fmt(results.boneMassKg, 2, " kg")} />
                  <Row label="Massa residual" value={fmt(results.residualMassKg, 2, " kg")} />
                  <Row label="Massa muscular" value={fmt(results.muscleMassKg, 2, " kg")} />
                </div>
                {m.bioimpedance?.fatPercent !== undefined && (
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Bioimpedância</p>
                    <Row label="% de gordura" value={`${fmt(m.bioimpedance.fatPercent)}%${results.bioFatClass ? ` · ${results.bioFatClass.label}` : ""}`} />
                    <Row label="Massa livre de gordura" value={fmt(m.bioimpedance.leanMassKg, 2, " kg")} />
                  </div>
                )}
              </>
            )}
          </CardContent></Card>
        </div>
      </div>
    </div>
  );
}
