import { useState } from "react";
import { todayIso } from "@/lib/dates";
import { DateInput } from "@/components/ui/date-input";
import { Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useClinicalList, useCreateClinical, useDeleteClinical } from "@/hooks/useClinical";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { useQueryClient } from "@tanstack/react-query";
import { startNewCycle } from "@/hooks/usePatients";

const KIND_LABELS: Record<string, string> = { primeira: "Primeira consulta", retorno: "Retorno", online: "Online", outro: "Outro" };

export function ConsultationsTab({ patientId }: { patientId: string }) {
  const { data: items = [], isLoading } = useClinicalList("consultations", patientId);
  const create = useCreateClinical("consultations");
  const remove = useDeleteClinical("consultations");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ consulted_at: todayIso(), kind: "retorno", notes: "", newCycle: false });
  const qc = useQueryClient();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.consulted_at) return toast.error("Informe a data da consulta.");
    try {
      await create.mutateAsync({ patient_id: patientId, consulted_at: form.consulted_at, kind: form.kind, notes: form.notes || null });
      if (form.newCycle) {
        try {
          const n = await startNewCycle(patientId, form.consulted_at);
          ["patients", "follow-up-steps", "today-tasks", "follow-up-all"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
          toast.success(`Consulta registrada e novo ciclo iniciado (${n} etapas)`);
        } catch {
          toast.error("A consulta foi registrada, mas não foi possível iniciar o novo ciclo. Tente de novo pela edição do paciente.");
        }
      } else toast.success("Consulta registrada");
      setOpen(false);
      setForm({ consulted_at: todayIso(), kind: "retorno", notes: "", newCycle: false });
    } catch {
      toast.error("Não foi possível registrar a consulta. Tente de novo.");
    }
  };

  return (
    <Card className="card-soft">
      <CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="type-section-title">Histórico de consultas</h2>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button size="sm" className="rounded-xl"><Plus className="mr-1 h-4 w-4" /> Registrar consulta</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Registrar consulta</DialogTitle>
                <DialogDescription>Anote o que foi feito e combinado nesta consulta.</DialogDescription>
              </DialogHeader>
              <form className="space-y-3" onSubmit={submit}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1"><Label>Data</Label><DateInput className="rounded-xl" value={form.consulted_at} onChange={(e) => setForm((f) => ({ ...f, consulted_at: e.target.value }))} required /></div>
                  <div className="space-y-1"><Label>Tipo</Label>
                    <Select value={form.kind} onValueChange={(v) => setForm((f) => ({ ...f, kind: v }))}>
                      <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent>{Object.entries(KIND_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1"><Label>Anotações</Label><Textarea className="min-h-32 rounded-xl" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} /></div>
                {form.kind !== "outro" && (
                  <label className="flex cursor-pointer items-start gap-2 rounded-xl bg-muted/50 p-3 text-sm">
                    <Checkbox className="mt-0.5" checked={form.newCycle} onCheckedChange={(v) => setForm((f) => ({ ...f, newCycle: v === true }))} />
                    <span>
                      <span className="font-medium">Iniciar novo ciclo de acompanhamento a partir desta data</span>
                      <span className="block text-xs text-muted-foreground">As mensagens pendentes do ciclo anterior são substituídas pelas novas etapas. As já enviadas continuam no histórico.</span>
                    </span>
                  </label>
                )}
                <Button type="submit" className="rounded-xl" disabled={create.isPending}>Salvar</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma consulta registrada.</p>
        ) : (
          <div className="space-y-3">
            {items.map((c) => (
              <div key={c.id} className="rounded-xl bg-muted/50 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{format(parseISO(c.consulted_at), "dd/MM/yyyy")}</span>
                    <Badge variant="secondary" className="rounded-full text-[11px]">{KIND_LABELS[c.kind] ?? c.kind}</Badge>
                  </div>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Excluir consulta" onClick={async () => {
                    if (!confirm("Excluir esta consulta?")) return;
                    try { await remove.mutateAsync(c.id); toast.success("Consulta excluída"); }
                    catch { toast.error("Não foi possível excluir a consulta. Tente de novo."); }
                  }}><Trash2 className="h-4 w-4" /></Button>
                </div>
                {c.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{c.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
