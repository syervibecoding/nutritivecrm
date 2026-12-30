import { safely } from "@/lib/safely";
import { useMemo, useState } from "react";
import { DateInput } from "@/components/ui/date-input";
import { CalendarCheck, Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { addDays, addMonths, format, parseISO } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useClinicalList, useCreateClinical, useDeleteClinical, useDuplicateClinical, useUpdateClinical, type PatientGoal } from "@/hooks/useClinical";
import { useGoalCheckins, useToggleCheckin } from "@/hooks/useDocuments";
import { WEEKDAYS, goalProgress, isDueOn, validateGoal } from "@/lib/nutrition/goals";
import { toast } from "sonner";
import { askAi } from "@/lib/ai/client";

const today = () => format(new Date(), "yyyy-MM-dd");
const LEVEL = { low: "bg-destructive", mid: "bg-amber-500", high: "bg-emerald-500", none: "bg-muted-foreground" } as const;

type Draft = { id?: string; name: string; description: string; start_date: string; end_date: string; frequency: number; weekdays: number[]; released_to_patient: boolean };
const blank = (): Draft => ({ name: "", description: "", start_date: today(), end_date: format(addMonths(new Date(), 1), "yyyy-MM-dd"), frequency: 7, weekdays: [], released_to_patient: false });

export function GoalsTab({ patientId }: { patientId: string }) {
  const { data: goals = [], isLoading } = useClinicalList("patient_goals", patientId);
  const create = useCreateClinical("patient_goals");
  const update = useUpdateClinical("patient_goals");
  const duplicate = useDuplicateClinical("patient_goals");
  const remove = useDeleteClinical("patient_goals");
  const ids = useMemo(() => goals.map((g) => g.id), [goals]);
  const { data: checkins = [] } = useGoalCheckins(ids);
  const toggle = useToggleCheckin();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [history, setHistory] = useState<PatientGoal | null>(null);
  const [specificDays, setSpecificDays] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);

  const openDraft = (g?: PatientGoal) => {
    const d = g ? { id: g.id, name: g.name, description: g.description ?? "", start_date: g.start_date, end_date: g.end_date, frequency: g.frequency, weekdays: g.weekdays, released_to_patient: g.released_to_patient } : blank();
    setDraft(d);
    setSpecificDays(d.weekdays.length > 0);
  };

  const submit = async () => {
    if (!draft) return;
    const values = { ...draft, name: draft.name.trim(), description: draft.description.trim() || null, weekdays: specificDays ? draft.weekdays : [] };
    if (!values.name) return toast.error("Dê um nome à meta.");
    const err = validateGoal(values);
    if (err) return toast.error(err);
    try {
      if (draft.id) await update.mutateAsync({ ...values, id: draft.id });
      else await create.mutateAsync({ ...values, patient_id: patientId });
      setDraft(null);
      toast.success("Meta salva");
    } catch {
      toast.error("Não foi possível salvar a meta");
    }
  };

  const now = new Date();

  return (
    <Card className="card-soft">
      <CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="type-section-title">Metas</h2>
            <p className="text-xs text-muted-foreground">Metas de comportamento com frequência semanal. Os check-ins podem ser marcados aqui; pelo paciente, quando o portal estiver ativo.</p>
          </div>
          <Button size="sm" className="rounded-xl" onClick={() => openDraft()}><Plus className="mr-1 h-4 w-4" /> Nova meta</Button>
        </div>

        {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : goals.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma meta ainda.</p> : (
          <div className="space-y-3">
            {goals.map((g) => {
              const done = checkins.filter((c) => c.goal_id === g.id);
              const p = goalProgress(g, done.length, now);
              const todayStr = today();
              const todayCheck = done.find((c) => c.checkin_date === todayStr);
              return (
                <div key={g.id} className="space-y-2 rounded-xl bg-muted/50 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{g.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {g.frequency}x por semana{g.weekdays.length ? ` · ${WEEKDAYS.filter((w) => g.weekdays.includes(w.value)).map((w) => w.short).join(", ")}` : ""} ·{" "}
                        {p.finished ? `Concluída em ${format(parseISO(g.end_date), "dd/MM/yyyy")}` : `De ${format(parseISO(g.start_date), "dd/MM")} até ${format(parseISO(g.end_date), "dd/MM/yyyy")}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <label className="mr-2 flex items-center gap-2 text-xs text-muted-foreground" title="Disponível para o paciente no portal">
                        <Switch checked={g.released_to_patient} onCheckedChange={(v) => update.mutate({ id: g.id, released_to_patient: v }, { onSuccess: () => toast.success(v ? "Meta disponível no portal" : "Meta retirada do portal"), onError: () => toast.error("Não foi possível mudar a liberação da meta.") })} /> Paciente
                      </label>
                      {isDueOn(g, now) && (
                        <Button size="sm" variant={todayCheck ? "default" : "outline"} className="h-8 rounded-xl" onClick={() => toggle.mutate({ goalId: g.id, date: todayStr, existingId: todayCheck?.id }, { onError: () => toast.error("Não foi possível registrar o check-in. Tente de novo.") })}>
                          <CalendarCheck className="mr-1 h-4 w-4" /> {todayCheck ? "Feito hoje" : "Check-in hoje"}
                        </Button>
                      )}
                      <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Editar" onClick={() => openDraft(g)}><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Duplicar" onClick={() => duplicate.mutate({ ...g, end_date: format(addDays(new Date(), Math.max(1, Math.round((parseISO(g.end_date).getTime() - parseISO(g.start_date).getTime()) / 864e5))), "yyyy-MM-dd") }, { onSuccess: () => toast.success("Meta duplicada"), onError: () => toast.error("Não foi possível duplicar a meta.") })}><Copy className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Excluir" onClick={() => safely(async () => { if (confirm(`Excluir a meta "${g.name}"?`)) await remove.mutateAsync(g.id); }, "Não foi possível excluir a meta.")}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                  {/* Barra: período inteiro (fundo), esperado até hoje (cinza) e realizado (cor) */}
                  <div className="relative h-2.5 overflow-hidden rounded-full bg-muted">
                    <div className="absolute inset-y-0 left-0 bg-muted-foreground/30" style={{ width: `${p.elapsedPct}%` }} />
                    <div className={cn("absolute inset-y-0 left-0", LEVEL[p.level])} style={{ width: `${p.donePct}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Check-ins: {done.length} de {p.expected} esperados até agora ({p.percent}%) · {p.total} no período ·{" "}
                    <button className="underline" onClick={() => setHistory(g)}>ver dias</button>
                  </p>
                  {g.description && <p className="whitespace-pre-line text-xs">{g.description}</p>}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Editar meta" : "Nova meta"}</DialogTitle>
            <DialogDescription>Ex.: beber 2 litros de água, comer uma fruta no lanche, caminhar 30 minutos.</DialogDescription>
          </DialogHeader>
          {draft && (
            <div className="space-y-3">
              <div className="space-y-1"><Label className="text-xs">Meta</Label><Input className="rounded-xl" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} autoFocus /></div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1"><Label className="text-xs">Início</Label><DateInput className="rounded-xl" value={draft.start_date} onChange={(e) => setDraft({ ...draft, start_date: e.target.value })} /></div>
                <div className="space-y-1"><Label className="text-xs">Término</Label><DateInput className="rounded-xl" value={draft.end_date} onChange={(e) => setDraft({ ...draft, end_date: e.target.value })} /></div>
                <div className="space-y-1">
                  <Label className="text-xs">Frequência</Label>
                  <Select value={String(draft.frequency)} onValueChange={(v) => setDraft({ ...draft, frequency: Number(v) })}>
                    <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>{[1, 2, 3, 4, 5, 6, 7].map((n) => <SelectItem key={n} value={String(n)}>{n}x por semana</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm"><Switch checked={specificDays} onCheckedChange={setSpecificDays} /> Escolher os dias da semana</label>
              {specificDays && (
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAYS.map((w) => {
                    const on = draft.weekdays.includes(w.value);
                    return <Button key={w.value} type="button" size="sm" variant={on ? "default" : "outline"} className="h-8 rounded-full" onClick={() => setDraft({ ...draft, weekdays: on ? draft.weekdays.filter((x) => x !== w.value) : [...draft.weekdays, w.value] })}>{w.short}</Button>;
                  })}
                </div>
              )}
              <div className="space-y-1"><div className="flex items-center justify-between"><Label className="text-xs">Descrição para o paciente</Label>
                <Button type="button" size="sm" variant="ghost" className="h-7 rounded-xl text-xs" disabled={aiBusy || draft.name.trim().length < 3} onClick={async () => {
                  setAiBusy(true);
                  try {
                    const r = await askAi({ task: "generate_goal", patient_id: patientId, request: `${draft.name}${draft.description ? `. ${draft.description}` : ""}` });
                    setDraft((d) => (d ? { ...d, description: r.result } : d));
                  } catch (e) {
                    toast.error((e as Error).message);
                  } finally {
                    setAiBusy(false);
                  }
                }}>{aiBusy ? "Escrevendo..." : "Sugerir com IA"}</Button></div><Textarea className="rounded-xl" rows={4} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></div>
              <label className="flex items-center gap-2 text-sm"><Switch checked={draft.released_to_patient} onCheckedChange={(v) => setDraft({ ...draft, released_to_patient: v })} /> Disponível para o paciente</label>
              <Button className="rounded-xl" onClick={submit} disabled={create.isPending || update.isPending}>Salvar meta</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!history} onOpenChange={(o) => !o && setHistory(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{history?.name}</DialogTitle><DialogDescription>Dias com check-in.</DialogDescription></DialogHeader>
          <div className="flex flex-wrap gap-1.5">
            {checkins.filter((c) => c.goal_id === history?.id).map((c) => (
              <span key={c.id} className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">{format(parseISO(c.checkin_date), "dd/MM")}</span>
            ))}
            {checkins.every((c) => c.goal_id !== history?.id) && <p className="text-sm text-muted-foreground">Nenhum check-in ainda.</p>}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
