import { useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NumberField } from "@/components/patient/NumberField";
import { useDeleteQuestionnaireTemplate, useQuestionnaireTemplates, useSaveQuestionnaireTemplate } from "@/hooks/useQuestionnaires";
import type { Band, Level, Question } from "@/lib/questionnaires/engine";
import { newId } from "@/lib/nutrition/mealPlan";
import { toast } from "sonner";

type Draft = { id?: string; name: string; description: string; questions: Question[]; bands: Band[] };
const LEVELS: { value: Level; label: string }[] = [
  { value: "ok", label: "Verde" }, { value: "warn", label: "Amarelo" }, { value: "bad", label: "Vermelho" }, { value: "info", label: "Azul (informativo)" },
];
const newQuestion = (): Question => ({ id: newId(), text: "", type: "single", options: [{ label: "Não", value: 0 }, { label: "Sim", value: 1 }] });

/** Criação de questionários próprios: perguntas de escolha única com pontos e faixas do total. */
export function QuestionnaireBuilder() {
  const { data: list = [] } = useQuestionnaireTemplates();
  const save = useSaveQuestionnaireTemplate();
  const remove = useDeleteQuestionnaireTemplate();
  const [d, setD] = useState<Draft | null>(null);

  const setQ = (i: number, q: Partial<Question>) => d && setD({ ...d, questions: d.questions.map((x, j) => (j === i ? { ...x, ...q } : x)) });
  const setB = (i: number, b: Partial<Band>) => d && setD({ ...d, bands: d.bands.map((x, j) => (j === i ? { ...x, ...b } : x)) });
  const maxScore = d ? d.questions.reduce((s, q) => s + Math.max(0, ...(q.options ?? []).map((o) => o.value)), 0) : 0;

  const submit = async () => {
    if (!d) return;
    if (!d.name.trim()) return toast.error("Dê um nome ao questionário.");
    const questions = d.questions.filter((q) => q.text.trim()).map((q) => ({ ...q, text: q.text.trim(), options: (q.options ?? []).filter((o) => o.label.trim()) }));
    if (questions.length === 0 || questions.some((q) => (q.options?.length ?? 0) < 2)) return toast.error("Cada pergunta precisa de pelo menos duas opções.");
    try {
      await save.mutateAsync({ id: d.id, name: d.name.trim(), description: d.description.trim() || null, questions, bands: d.bands.filter((b) => b.label.trim()) });
      setD(null);
      toast.success("Questionário salvo");
    } catch {
      toast.error("Não foi possível salvar");
    }
  };

  return (
    <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="type-section-title">Meus questionários</h2>
          <p className="text-xs text-muted-foreground">Monte instrumentos próprios com pontuação. Aplicações já feitas guardam uma cópia e não mudam se você editar o questionário.</p>
        </div>
        <Button size="sm" className="rounded-xl" onClick={() => setD({ name: "", description: "", questions: [newQuestion()], bands: [{ min: 0, max: 0, label: "", level: "ok" }] })}><Plus className="mr-1 h-4 w-4" /> Novo questionário</Button>
      </div>
      {list.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum questionário próprio.</p> : list.map((t) => (
        <div key={t.id} className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
          <div className="min-w-0 flex-1"><p className="text-sm font-medium">{t.name}</p><p className="text-xs text-muted-foreground">{t.questions.length} perguntas · {t.bands.length} faixas</p></div>
          <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Editar" onClick={() => setD({ id: t.id, name: t.name, description: t.description ?? "", questions: t.questions, bands: t.bands })}><Pencil className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Excluir" onClick={async () => { if (confirm(`Excluir "${t.name}"?`)) await remove.mutateAsync(t.id); }}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ))}

      <Dialog open={!!d} onOpenChange={(o) => !o && setD(null)}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{d?.id ? "Editar questionário" : "Novo questionário"}</DialogTitle>
            <DialogDescription>Cada opção vale pontos; o total é comparado com as faixas.</DialogDescription>
          </DialogHeader>
          {d && (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1"><Label className="text-xs">Nome</Label><Input className="rounded-xl" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></div>
                <div className="space-y-1"><Label className="text-xs">Descrição e referência</Label><Input className="rounded-xl" value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} /></div>
              </div>

              <div className="space-y-3">
                <p className="text-sm font-medium">Perguntas</p>
                {d.questions.map((q, i) => (
                  <div key={q.id} className="space-y-2 rounded-xl border p-3">
                    <div className="flex gap-2">
                      <Input className="h-9 rounded-xl" placeholder={`Pergunta ${i + 1}`} value={q.text} onChange={(e) => setQ(i, { text: e.target.value })} />
                      <Button size="icon" variant="ghost" className="h-9 w-9 shrink-0" aria-label="Remover pergunta" onClick={() => setD({ ...d, questions: d.questions.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                    {(q.options ?? []).map((o, k) => (
                      <div key={k} className="flex items-end gap-2 pl-4">
                        <Input className="h-8 rounded-xl text-xs" placeholder="Opção" value={o.label} onChange={(e) => setQ(i, { options: q.options!.map((x, m) => (m === k ? { ...x, label: e.target.value } : x)) })} />
                        <div className="w-20"><NumberField label="" unit="pts" value={o.value} onChange={(v) => setQ(i, { options: q.options!.map((x, m) => (m === k ? { ...x, value: v ?? 0 } : x)) })} /></div>
                        <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0" aria-label="Remover opção" onClick={() => setQ(i, { options: q.options!.filter((_, m) => m !== k) })}><X className="h-3.5 w-3.5" /></Button>
                      </div>
                    ))}
                    <Button size="sm" variant="ghost" className="ml-4 h-7 rounded-xl text-xs" onClick={() => setQ(i, { options: [...(q.options ?? []), { label: "", value: (q.options?.length ?? 0) }] })}>+ Opção</Button>
                  </div>
                ))}
                <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setD({ ...d, questions: [...d.questions, newQuestion()] })}>+ Pergunta</Button>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Faixas do total <span className="text-xs font-normal text-muted-foreground">(pontuação máxima possível: {maxScore})</span></p>
                {d.bands.map((b, i) => (
                  <div key={i} className="grid items-end gap-2 sm:grid-cols-[80px_80px_1fr_150px_auto]">
                    <NumberField label="De" value={b.min} onChange={(v) => setB(i, { min: v ?? 0 })} />
                    <NumberField label="Até" value={b.max} onChange={(v) => setB(i, { max: v ?? 0 })} />
                    <div className="space-y-1"><Label className="text-xs">Resultado</Label><Input className="h-9 rounded-xl" value={b.label} onChange={(e) => setB(i, { label: e.target.value })} /></div>
                    <div className="space-y-1">
                      <Label className="text-xs">Cor</Label>
                      <Select value={b.level} onValueChange={(v) => setB(i, { level: v as Level })}>
                        <SelectTrigger className="h-9 rounded-xl"><SelectValue /></SelectTrigger>
                        <SelectContent>{LEVELS.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <Button size="icon" variant="ghost" className="h-9 w-9" aria-label="Remover faixa" onClick={() => setD({ ...d, bands: d.bands.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
                <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setD({ ...d, bands: [...d.bands, { min: 0, max: maxScore, label: "", level: "warn" }] })}>+ Faixa</Button>
              </div>

              <Button className="rounded-xl" onClick={submit} disabled={save.isPending}>Salvar questionário</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </CardContent></Card>
  );
}
