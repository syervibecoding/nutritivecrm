import { safely } from "@/lib/safely";
import { useMemo, useState } from "react";
import { DateInput } from "@/components/ui/date-input";
import { Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { AI_NOTICE, askAi } from "@/lib/ai/client";
import { htmlToLines } from "@/lib/documents/sanitize";
import { format, parseISO } from "date-fns";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NumberField } from "@/components/patient/NumberField";
import { cn } from "@/lib/utils";
import { useClinicalList, useCreateClinical, useDeleteClinical, useUpdateClinical } from "@/hooks/useClinical";
import { ANALYTES, homaIR, labFlag, newLabValue, type LabFlag, type LabValue } from "@/lib/nutrition/labs";
import type { Sex } from "@/lib/nutrition/anthropometry";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";

const FLAG: Record<LabFlag, { label: string; cls: string }> = {
  low: { label: "Abaixo", cls: "text-amber-600" },
  high: { label: "Acima", cls: "text-destructive" },
  ok: { label: "Dentro", cls: "text-emerald-600" },
  unknown: { label: "", cls: "" },
};
const n = (v: number | undefined) => (v === undefined ? "" : v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }));
const refText = (v: LabValue) => (v.refMin !== undefined && v.refMax !== undefined ? `${n(v.refMin)}–${n(v.refMax)}` : v.refMin !== undefined ? `≥ ${n(v.refMin)}` : v.refMax !== undefined ? `≤ ${n(v.refMax)}` : "—");

type Draft = { id?: string; collected_at: string; laboratory: string; notes: string; results: LabValue[] };

export function LabResultsTab({ patientId, sex }: { patientId: string; sex: Sex | null }) {
  const { data: list = [], isLoading } = useClinicalList("lab_results", patientId);
  const create = useCreateClinical("lab_results");
  const update = useUpdateClinical("lab_results");
  const remove = useDeleteClinical("lab_results");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [custom, setCustom] = useState("");
  const [chartAnalyte, setChartAnalyte] = useState<string>("");
  const [ai, setAi] = useState<{ id: string; notes: string | null; html: string } | null>(null);
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const interpret = async (id: string, notes: string | null) => {
    setAiBusy(id);
    try {
      const r = await askAi({ task: "interpret_labs", lab_result_id: id });
      setAi({ id, notes, html: r.result });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setAiBusy(null);
    }
  };

  const analytesWithData = useMemo(() => {
    const names = new Set<string>();
    list.forEach((r) => (r.results as unknown as LabValue[]).forEach((v) => v.value !== undefined && names.add(v.analyte)));
    return [...names];
  }, [list]);
  const selected = chartAnalyte || analytesWithData[0] || "";
  const series = useMemo(() => [...list].reverse().flatMap((r) => {
    const v = (r.results as unknown as LabValue[]).find((x) => x.analyte === selected && x.value !== undefined);
    return v ? [{ date: format(parseISO(r.collected_at), "dd/MM/yy"), value: v.value, refMin: v.refMin, refMax: v.refMax }] : [];
  }), [list, selected]);

  const addAnalyte = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setDraft((d) => (!d || d.results.some((r) => r.analyte === clean) ? d : { ...d, results: [...d.results, newLabValue(clean, sex)] }));
  };
  const setRow = (i: number, patch: Partial<LabValue>) => draft && setDraft({ ...draft, results: draft.results.map((r, j) => (j === i ? { ...r, ...patch } : r)) });

  const submit = async () => {
    if (!draft) return;
    const values = { collected_at: draft.collected_at, laboratory: draft.laboratory.trim() || null, notes: draft.notes.trim() || null, results: draft.results.filter((r) => r.value !== undefined) as unknown as Json };
    try {
      if (draft.id) await update.mutateAsync({ ...values, id: draft.id });
      else await create.mutateAsync({ ...values, patient_id: patientId });
      setDraft(null);
      toast.success("Exames salvos");
    } catch {
      toast.error("Não foi possível salvar");
    }
  };

  return (
    <Card className="card-soft">
      <CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="type-section-title">Resultados de exames</h2>
            <p className="text-xs text-muted-foreground">Digite os valores do laudo. As referências sugeridas são gerais para adultos; use as do laboratório quando forem diferentes.</p>
          </div>
          <Button size="sm" className="rounded-xl" onClick={() => setDraft({ collected_at: format(new Date(), "yyyy-MM-dd"), laboratory: "", notes: "", results: [] })}><Plus className="mr-1 h-4 w-4" /> Registrar exames</Button>
        </div>

        {series.length > 1 && (
          <div className="space-y-2">
            <Select value={selected} onValueChange={setChartAnalyte}>
              <SelectTrigger className="h-9 w-full rounded-xl sm:w-72"><SelectValue /></SelectTrigger>
              <SelectContent>{analytesWithData.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
            </Select>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series} margin={{ left: -10, right: 10, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} domain={["auto", "auto"]} />
                  <Tooltip />
                  {series.at(-1)?.refMin !== undefined && <ReferenceLine y={series.at(-1)!.refMin} strokeDasharray="4 4" className="stroke-muted-foreground" />}
                  {series.at(-1)?.refMax !== undefined && <ReferenceLine y={series.at(-1)!.refMax} strokeDasharray="4 4" className="stroke-muted-foreground" />}
                  <Line type="monotone" dataKey="value" name={selected} stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : list.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum exame registrado.</p> : (
          <div className="space-y-3">
            {list.map((r) => {
              const values = r.results as unknown as LabValue[];
              const homa = homaIR(values);
              return (
                <div key={r.id} className="rounded-xl bg-muted/50 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{format(parseISO(r.collected_at), "dd/MM/yyyy")}{r.laboratory ? ` · ${r.laboratory}` : ""}</p>
                    <div>
                      <Button size="sm" variant="ghost" className="h-8 rounded-xl text-xs" disabled={aiBusy === r.id} onClick={() => interpret(r.id, r.notes)}><Sparkles className="mr-1 h-3.5 w-3.5" />{aiBusy === r.id ? "Interpretando..." : "Interpretar com IA"}</Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Editar" onClick={() => setDraft({ id: r.id, collected_at: r.collected_at, laboratory: r.laboratory ?? "", notes: r.notes ?? "", results: values })}><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Excluir" onClick={() => safely(async () => { if (confirm("Excluir estes resultados?")) await remove.mutateAsync(r.id); }, "Não foi possível excluir os resultados.")}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                  <div className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                    {values.map((v) => {
                      const f = labFlag(v);
                      return (
                        <div key={v.analyte} className="flex justify-between text-xs">
                          <span className="text-muted-foreground">{v.analyte}</span>
                          <span><span className="font-medium">{n(v.value)} {v.unit}</span> <span className="text-muted-foreground">({refText(v)})</span> <span className={cn("font-semibold", FLAG[f].cls)}>{FLAG[f].label}</span></span>
                        </div>
                      );
                    })}
                    {homa !== undefined && <div className="flex justify-between text-xs"><span className="text-muted-foreground">HOMA-IR (calculado)</span><span className="font-medium">{n(homa)}</span></div>}
                  </div>
                  {r.notes && <p className="mt-2 whitespace-pre-line text-xs">{r.notes}</p>}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      <Dialog open={!!ai} onOpenChange={(o) => !o && setAi(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle>Interpretação dos exames</DialogTitle><DialogDescription>{AI_NOTICE}</DialogDescription></DialogHeader>
          {ai && <div className="doc-content rounded-xl border p-4 text-sm" dangerouslySetInnerHTML={{ __html: ai.html }} />}
          <div className="flex flex-wrap gap-2">
            <Button className="rounded-xl" onClick={() => safely(async () => {
              if (!ai) return;
              const notes = `${ai.notes ? `${ai.notes}\n\n` : ""}Interpretação (IA):\n${htmlToLines(ai.html)}`;
              await update.mutateAsync({ id: ai.id, notes });
              setAi(null);
              toast.success("Interpretação salva nas observações");
            }, "Não foi possível salvar a interpretação.")}>Salvar nas observações</Button>
            <Button variant="ghost" className="rounded-xl" onClick={() => setAi(null)}>Descartar</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Editar exames" : "Registrar exames"}</DialogTitle>
            <DialogDescription>Adicione os exames do laudo e digite os valores. Linhas sem valor não são salvas.</DialogDescription>
          </DialogHeader>
          {draft && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1"><Label className="text-xs">Data da coleta</Label><DateInput className="rounded-xl" value={draft.collected_at} onChange={(e) => setDraft({ ...draft, collected_at: e.target.value })} /></div>
                <div className="space-y-1"><Label className="text-xs">Laboratório</Label><Input className="rounded-xl" value={draft.laboratory} onChange={(e) => setDraft({ ...draft, laboratory: e.target.value })} /></div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Select value="" onValueChange={addAnalyte}>
                  <SelectTrigger className="h-9 w-full rounded-xl sm:w-64"><SelectValue placeholder="Adicionar exame da lista" /></SelectTrigger>
                  <SelectContent>{ANALYTES.filter((a) => !draft.results.some((r) => r.analyte === a.name)).map((a) => <SelectItem key={a.name} value={a.name}>{a.group} · {a.name}</SelectItem>)}</SelectContent>
                </Select>
                <Input className="h-9 w-48 rounded-xl" placeholder="Outro exame" value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { addAnalyte(custom); setCustom(""); } }} />
                <Button size="sm" variant="outline" className="h-9 rounded-xl" onClick={() => { addAnalyte(custom); setCustom(""); }} disabled={!custom.trim()}>Adicionar</Button>
                <Button size="sm" variant="ghost" className="h-9 rounded-xl" onClick={() => ["Hemoglobina", "Ferritina", "Glicemia de jejum", "Hemoglobina glicada (HbA1c)", "Colesterol total", "HDL", "LDL", "Triglicerídeos", "TSH", "Vitamina D (25-OH)", "Vitamina B12"].forEach((a) => addAnalyte(a))}>+ Rotina básica</Button>
              </div>
              {draft.results.length > 0 && (
                <div className="-mx-1 overflow-x-auto px-1">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-muted-foreground"><tr><th>Exame</th><th>Valor</th><th>Unidade</th><th>Ref. mín.</th><th>Ref. máx.</th><th /></tr></thead>
                  <tbody>
                    {draft.results.map((r, i) => {
                      const f = labFlag(r);
                      return (
                        <tr key={r.analyte} className="border-t border-border/40">
                          <td className="py-1 pr-2">{r.analyte} <span className={cn("text-xs font-semibold", FLAG[f].cls)}>{FLAG[f].label}</span></td>
                          <td className="w-24 pr-2"><NumberField label="" value={r.value} onChange={(v) => setRow(i, { value: v })} /></td>
                          <td className="w-24 pr-2"><Input className="h-9 rounded-xl" value={r.unit} onChange={(e) => setRow(i, { unit: e.target.value })} /></td>
                          <td className="w-20 pr-2"><NumberField label="" value={r.refMin} onChange={(v) => setRow(i, { refMin: v })} /></td>
                          <td className="w-20 pr-2"><NumberField label="" value={r.refMax} onChange={(v) => setRow(i, { refMax: v })} /></td>
                          <td><Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Remover" onClick={() => setDraft({ ...draft, results: draft.results.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></Button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              )}
              <div className="space-y-1"><Label className="text-xs">Observações / interpretação</Label><Textarea className="rounded-xl" rows={3} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} /></div>
              <Button className="rounded-xl" onClick={submit} disabled={create.isPending || update.isPending}>Salvar exames</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
