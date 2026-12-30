import { useState } from "react";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AI_NOTICE, askAi, keepsTags, type AiTask } from "@/lib/ai/client";
import type { DocumentKind } from "@/lib/documents/templates";
import { toast } from "sonner";

type Drug = { name: string; dose: string; schedule: string; until: string };
const blankDrug = (): Drug => ({ name: "", dose: "", schedule: "", until: "" });

/** Ações de IA do editor de documentos. O resultado aparece numa prévia antes de entrar no texto. */
export function AiPanel({ kind, documentId, patientId, content, beforeRun, onInsert, onReplace }: {
  kind: DocumentKind;
  documentId: string;
  patientId: string;
  content: string;
  beforeRun: () => Promise<void>;
  onInsert: (html: string) => void;
  onReplace: (html: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ title: string; html: string; mode: "insert" | "replace" } | null>(null);
  const [drugsOpen, setDrugsOpen] = useState(false);
  const [drugs, setDrugs] = useState<Drug[]>([blankDrug()]);
  const [drugNotes, setDrugNotes] = useState("");
  const [request, setRequest] = useState("");
  const [tone, setTone] = useState<"simples" | "formal" | "ludico">("simples");
  const [remaining, setRemaining] = useState<number | null>(null);

  const run = async (task: AiTask, title: string, mode: "insert" | "replace") => {
    if (task.task === "rewrite" && task.text.length > 20000) {
      toast.error("Texto longo demais para reescrever de uma vez (máximo de cerca de 20 mil caracteres). Selecione um trecho menor.");
      return;
    }
    setBusy(true);
    try {
      try { await beforeRun(); } catch { toast.error("Não foi possível salvar o documento antes de usar a IA. Confira a data e tente de novo."); return; }
      const r = await askAi(task);
      setRemaining(r.remaining);
      if (task.task === "rewrite" && !keepsTags(task.text, r.result)) {
        toast.error("A IA alterou as tags de dados ({{...}}). Tente de novo.");
        return;
      }
      setPreview({ title, html: r.result, mode });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const hasText = content.replace(/<[^>]+>/g, "").trim().length >= 10;

  return (
    <Card className="card-soft"><CardContent className="space-y-3 p-4 sm:p-5">
      <h2 className="type-section-title flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> Assistente de IA</h2>

      {kind === "anamnese" && (
        <Button size="sm" variant="outline" className="w-full rounded-xl" disabled={busy || !hasText}
          onClick={() => run({ task: "interpret_anamnesis", document_id: documentId }, "Interpretação da anamnese", "insert")}>
          Interpretar anamnese
        </Button>
      )}
      {(kind === "anamnese" || kind === "prontuario") && (
        <Button size="sm" variant="outline" className="w-full rounded-xl" disabled={busy} onClick={() => setDrugsOpen(true)}>Fármaco-nutriente</Button>
      )}
      {(kind === "orientacao" || kind === "manipulado") && (
        <div className="space-y-2">
          <Textarea className="rounded-xl text-sm" rows={3} placeholder={kind === "orientacao" ? "Ex.: orientações para constipação, linguagem simples, com lista de alimentos ricos em fibra" : "Ex.: explicar para o paciente como tomar a fórmula e cuidados"} value={request} onChange={(e) => setRequest(e.target.value)} />
          <Button size="sm" variant="outline" className="w-full rounded-xl" disabled={busy || request.trim().length < 5}
            onClick={() => run({ task: "generate_guidance", patient_id: patientId, request }, "Texto sugerido", "insert")}>
            Escrever com IA
          </Button>
        </div>
      )}
      {/* Atestado e recibo são quase só dados do paciente: não há o que reescrever com IA */}
      {kind !== "atestado" && kind !== "recibo" && <div className="flex flex-wrap gap-2">
        <Select value={tone} onValueChange={(v) => setTone(v as typeof tone)}>
          <SelectTrigger className="h-9 rounded-xl text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="simples">Simples, para leigos</SelectItem>
            <SelectItem value="formal">Formal e técnico</SelectItem>
            <SelectItem value="ludico">Leve, com metáforas</SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" variant="outline" className="h-9 shrink-0 rounded-xl" disabled={busy || !hasText}
          onClick={() => run({ task: "rewrite", text: content, tone, patient_id: patientId }, "Texto reescrito", "replace")}>Reescrever</Button>
      </div>}
      {busy && <p className="text-xs text-muted-foreground">A IA está escrevendo...</p>}
      <p className="text-[11px] text-muted-foreground">Nome e CPF do paciente são trocados por marcadores antes do envio.{remaining !== null ? ` Restam ${remaining} usos neste mês.` : ""}</p>

      <Dialog open={drugsOpen} onOpenChange={setDrugsOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Análise fármaco-nutriente</DialogTitle>
            <DialogDescription>Medicamentos em uso. A IA descreve interações com nutrientes e sugere condutas para cada um.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {drugs.map((d, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_0.8fr_auto]">
                <Input className="h-9 rounded-xl" placeholder="Medicamento *" value={d.name} onChange={(e) => setDrugs((l) => l.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                <Input className="h-9 rounded-xl" placeholder="Dose *" value={d.dose} onChange={(e) => setDrugs((l) => l.map((x, j) => (j === i ? { ...x, dose: e.target.value } : x)))} />
                <Input className="h-9 rounded-xl" placeholder="Horário" value={d.schedule} onChange={(e) => setDrugs((l) => l.map((x, j) => (j === i ? { ...x, schedule: e.target.value } : x)))} />
                <Input className="h-9 rounded-xl" placeholder="Até quando" value={d.until} onChange={(e) => setDrugs((l) => l.map((x, j) => (j === i ? { ...x, until: e.target.value } : x)))} />
                <Button size="icon" variant="ghost" className="h-9 w-9" aria-label="Remover" disabled={drugs.length === 1} onClick={() => setDrugs((l) => l.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
            <Button size="sm" variant="ghost" className="rounded-xl" onClick={() => setDrugs((l) => [...l, blankDrug()])}><Plus className="mr-1 h-4 w-4" /> Medicamento</Button>
            <Textarea className="rounded-xl" rows={2} placeholder="Observações (opcional)" value={drugNotes} onChange={(e) => setDrugNotes(e.target.value)} />
            <Button className="rounded-xl" disabled={busy || drugs.some((d) => d.name.trim().length < 2 || !d.dose.trim())} onClick={async () => {
              setDrugsOpen(false);
              await run({ task: "drug_nutrient", patient_id: patientId, drugs: drugs.map((d) => ({ name: d.name.trim(), dose: d.dose.trim(), schedule: d.schedule.trim(), until: d.until.trim() })), notes: drugNotes }, "Análise fármaco-nutriente", "insert");
            }}>{busy ? "Analisando..." : "Analisar"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{preview?.title}</DialogTitle>
            <DialogDescription>{AI_NOTICE}</DialogDescription>
          </DialogHeader>
          {preview && <div className="doc-content rounded-xl border p-4 text-sm" dangerouslySetInnerHTML={{ __html: preview.html }} />}
          <div className="flex flex-wrap gap-2">
            <Button className="rounded-xl" onClick={() => {
              if (!preview) return;
              if (preview.mode === "replace") onReplace(preview.html);
              else onInsert(`<hr><h3>${preview.title} (IA)</h3>${preview.html}`);
              setPreview(null);
            }}>{preview?.mode === "replace" ? "Substituir o texto" : "Inserir no fim do documento"}</Button>
            <Button variant="ghost" className="rounded-xl" onClick={() => setPreview(null)}>Descartar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </CardContent></Card>
  );
}
