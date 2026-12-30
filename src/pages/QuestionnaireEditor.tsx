import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { DateInput } from "@/components/ui/date-input";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NumberField } from "@/components/patient/NumberField";
import { cn } from "@/lib/utils";
import { usePatient } from "@/hooks/usePatients";
import { useClinicalList, useClinicalRecord, useUpdateClinical } from "@/hooks/useClinical";
import { buildContext, LEVEL_STYLE, resolveDefinition } from "@/lib/questionnaires/resolve";
import type { Answers } from "@/lib/questionnaires/engine";
import type { AdultMeasures } from "@/lib/nutrition/anthropometry";
import type { Json } from "@/integrations/supabase/types";

export default function QuestionnaireEditor() {
  const { id: patientId, responseId } = useParams();
  const navigate = useNavigate();
  const { data: patient } = usePatient(patientId);
  const { data: record, isLoading } = useClinicalRecord("questionnaire_responses", responseId);
  const { data: assessments = [], isFetched: assessmentsReady } = useClinicalList("anthropometric_assessments", patientId);
  const update = useUpdateClinical("questionnaire_responses");

  const [answers, setAnswers] = useState<Answers>({});
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<"idle" | "dirty" | "saving" | "saved" | "error">("idle");
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const loaded = useRef(false);

  const def = useMemo(() => (record ? resolveDefinition(record.questionnaire_key, record.definition) : null), [record]);
  const ctx = useMemo(() => buildContext(patient, assessments[0]?.measures as unknown as AdultMeasures | undefined, date ? new Date(`${date}T12:00:00`) : new Date()), [patient, assessments, date]);
  const result = def ? def.compute(answers, ctx) : null;

  useEffect(() => {
    if (!record || !def || loaded.current || !patient || !assessmentsReady) return;
    loaded.current = true;
    const saved = (record.answers as Answers) ?? {};
    const empty = Object.keys(saved).length === 0;
    setAnswers(empty && def.prefill ? def.prefill(ctx) : saved);
    setDate(record.applied_at);
    setNotes(record.notes ?? "");
    if (empty && def.prefill && Object.keys(def.prefill(ctx)).length) setStatus("dirty");
  }, [record, def, ctx, patient, assessmentsReady]);

  const saveRef = useRef<() => Promise<void>>();
  const latest = useRef("");
  latest.current = JSON.stringify([answers, date, notes]);
  const inFlight = useRef(false);
  saveRef.current = async () => {
    if (!record || !def || inFlight.current) return;
    if (!date) { setStatus("error"); toast.error("Informe a data de aplicação para salvar."); return; }
    const snap = latest.current;
    inFlight.current = true;
    setStatus("saving");
    try {
      await update.mutateAsync({
        id: record.id, answers: answers as unknown as Json, applied_at: date, notes: notes || null,
        score: result?.score ?? null, result_label: result?.label ?? null, result_level: result?.level ?? null,
      });
      inFlight.current = false;
      if (latest.current !== snap) { setStatus("dirty"); setTimeout(() => saveRef.current?.(), 300); return; }
      setStatus("saved");
      setSavedAt(new Date());
    } catch {
      inFlight.current = false;
      setStatus("error");
    }
  };
  useUnsavedGuard(status === "dirty" || status === "saving", () => { saveRef.current?.(); });
  useEffect(() => {
    if (status !== "dirty") return;
    const t = setTimeout(() => saveRef.current?.(), 1200);
    return () => clearTimeout(t);
  }, [status, answers, date, notes]);

  if (isLoading || !record) return <p className="text-muted-foreground">Carregando...</p>;
  if (!def) return <p className="text-muted-foreground">Não foi possível abrir este questionário.</p>;

  const set = (id: string, v: number | undefined) => { setAnswers((a) => ({ ...a, [id]: v })); setStatus("dirty"); };
  const answered = def.questions.filter((q) => answers[q.id] !== undefined).length;
  const sections = [...new Set(def.questions.map((q) => q.section ?? ""))];
  const statusText = status === "saving" ? "Salvando..." : status === "dirty" ? "Alterações não salvas" : status === "error" ? "Erro ao salvar" : savedAt ? `Salvo às ${format(savedAt, "HH:mm:ss")}` : "";

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button variant="ghost" className="gap-2 rounded-xl" onClick={async () => { if (status === "dirty") await saveRef.current?.(); navigate(`/pacientes/${patientId}?aba=questionarios`); }}>
          <ArrowLeft className="h-4 w-4" /> Voltar
        </Button>
        <div className="flex items-center gap-3">
          <span className={status === "error" ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>{statusText}</span>
          <Button variant="outline" className="rounded-xl" onClick={() => window.print()}><Printer className="mr-1 h-4 w-4" /> Imprimir / PDF</Button>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="type-page-title">{def.name}</h1>
          <p className="text-sm text-muted-foreground">{patient?.name} · {answered} de {def.questions.length} respondidas</p>
        </div>
        <div className="space-y-1 print:hidden">
          <Label className="text-xs">Data da aplicação</Label>
          <DateInput className="h-9 rounded-xl" value={date} onChange={(e) => { setDate(e.target.value); setStatus("dirty"); }} />
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{def.description}</p>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {sections.map((s) => (
            <Card key={s} className="card-soft break-inside-avoid"><CardContent className="space-y-5 p-4 sm:p-5">
              {s && <h2 className="type-section-title">{s}</h2>}
              {def.questions.filter((q) => (q.section ?? "") === s).map((q, i) => (
                <div key={q.id} className="space-y-2">
                  <p className="text-sm font-medium">{s ? "" : `${i + 1}. `}{q.text}</p>
                  {q.help && <p className="text-xs text-muted-foreground">{q.help}</p>}
                  {q.type === "number" ? (
                    <div className="w-40"><NumberField label="" unit={q.unit} value={answers[q.id]} onChange={(v) => set(q.id, v)} /></div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {q.options!.map((o) => (
                        <button key={o.label} type="button" onClick={() => set(q.id, answers[q.id] === o.value ? undefined : o.value)}
                          className={cn("rounded-xl border px-3 py-1.5 text-left text-xs transition-colors", answers[q.id] === o.value ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>
                          {o.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </CardContent></Card>
          ))}
        </div>

        <div className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Card className="card-soft"><CardContent className="space-y-3 p-4 sm:p-5">
            <h2 className="type-section-title">Resultado</h2>
            {!result ? <p className="text-sm text-muted-foreground">Responda todas as perguntas para ver o resultado.</p> : (
              <>
                <div className={cn("rounded-xl px-4 py-3", LEVEL_STYLE[result.level])}>
                  {result.scoreText && <p className="text-xs">{result.scoreText}</p>}
                  <p className="font-semibold">{result.label}</p>
                </div>
                {result.details?.map((d) => <p key={d} className="text-xs text-muted-foreground">{d}</p>)}
                {result.guidance && <p className="text-sm">{result.guidance}</p>}
              </>
            )}
            {def.reference && <p className="border-t pt-2 text-[11px] text-muted-foreground">Referência: {def.reference}</p>}
          </CardContent></Card>
          <Card className="card-soft"><CardContent className="space-y-2 p-4 sm:p-5">
            <Label>Observações</Label>
            <Textarea className="rounded-xl" rows={4} value={notes} onChange={(e) => { setNotes(e.target.value); setStatus("dirty"); }} />
          </CardContent></Card>
        </div>
      </div>
    </div>
  );
}
