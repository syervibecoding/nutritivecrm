import { safely } from "@/lib/safely";
import { useState } from "react";
import { DateInput } from "@/components/ui/date-input";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NumberField } from "@/components/patient/NumberField";
import { useClinicalList, useCreateClinical, useDeleteClinical } from "@/hooks/useClinical";
import { gestationalAge, lmpFromWeeks } from "@/lib/nutrition/pregnancy";
import { toast } from "sonner";

export function PregnancyTab({ patientId, heightCm }: { patientId: string; heightCm: number | null }) {
  const navigate = useNavigate();
  const { data: list = [], isLoading } = useClinicalList("pregnancies", patientId);
  const create = useCreateClinical("pregnancies");
  const remove = useDeleteClinical("pregnancies");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<{ pre?: number; height?: number; lmp: string; weeks?: number; type: string }>({ lmp: "", type: "unica" });
  const active = list.find((p) => !p.finished_at);

  const go = (id: string) => navigate(`/pacientes/${patientId}/gestacao/${id}`);

  const submit = async () => {
    if (!f.pre || !f.height || !f.lmp) return toast.error("Informe peso pré-gestacional, altura e DUM (ou idade gestacional).");
    if (!gestationalAge(f.lmp)) return toast.error("A DUM não pode estar no futuro.");
    if (active && !confirm("Já existe um acompanhamento em andamento. Criar outro mesmo assim?")) return;
    try {
      const p = await create.mutateAsync({ patient_id: patientId, pre_weight_kg: f.pre, height_cm: f.height, lmp: f.lmp, pregnancy_type: f.type });
      setOpen(false);
      go(p.id);
    } catch {
      toast.error("Não foi possível criar o acompanhamento");
    }
  };

  return (
    <Card className="card-soft">
      <CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="type-section-title">Acompanhamento gestacional</h2>
          <Button size="sm" className="rounded-xl" onClick={() => { setF({ lmp: "", type: "unica", height: heightCm ?? undefined }); setOpen(true); }}><Plus className="mr-1 h-4 w-4" /> Iniciar acompanhamento</Button>
        </div>
        {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : list.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum acompanhamento gestacional.</p> : list.map((p) => {
          const ga = gestationalAge(p.lmp);
          return (
            <div key={p.id} className="flex items-center gap-3 rounded-xl bg-muted/50 p-4">
              <button className="min-w-0 flex-1 text-left" onClick={() => go(p.id)}>
                <p className="flex items-center gap-2 text-sm font-medium">
                  DUM {format(parseISO(p.lmp), "dd/MM/yyyy")}
                  {p.finished_at ? <Badge variant="secondary" className="rounded-full text-[10px]">Finalizado</Badge> : <Badge className="rounded-full text-[10px]">Em andamento</Badge>}
                </p>
                <p className="text-xs text-muted-foreground">{p.finished_at ? `Finalizado em ${format(parseISO(p.finished_at), "dd/MM/yyyy")}` : ga ? `${Math.min(ga.weeks, 42)} semanas e ${ga.days} dias hoje` : ""}</p>
              </button>
              <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Excluir" onClick={() => safely(async () => { if (confirm("Excluir este acompanhamento e todas as semanas registradas?")) await remove.mutateAsync(p.id); }, "Não foi possível excluir o acompanhamento.")}><Trash2 className="h-4 w-4" /></Button>
            </div>
          );
        })}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Iniciar acompanhamento gestacional</DialogTitle>
            <DialogDescription>Informe a DUM ou a idade gestacional de hoje: um campo preenche o outro.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <NumberField label="Peso pré-gestacional" unit="kg" value={f.pre} highlight onChange={(v) => setF((x) => ({ ...x, pre: v }))} />
            <NumberField label="Altura" unit="cm" value={f.height} highlight onChange={(v) => setF((x) => ({ ...x, height: v }))} />
            <div className="space-y-1">
              <Label className="text-xs">Data da última menstruação *</Label>
              <DateInput className="rounded-xl" value={f.lmp} onChange={(e) => { const ga = e.target.value ? gestationalAge(e.target.value) : null; setF((x) => ({ ...x, lmp: e.target.value, weeks: ga ? ga.weeks : undefined })); }} />
            </div>
            <NumberField label="Idade gestacional hoje" unit="semanas" value={f.weeks} onChange={(v) => setF((x) => ({ ...x, weeks: v, lmp: v !== undefined ? format(lmpFromWeeks(v), "yyyy-MM-dd") : x.lmp }))} />
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs">Tipo de gestação</Label>
              <Select value={f.type} onValueChange={(v) => setF((x) => ({ ...x, type: v }))}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="unica">Única</SelectItem><SelectItem value="gemelar">Gemelar</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
          <Button className="rounded-xl" onClick={submit} disabled={create.isPending}>Criar e abrir</Button>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
