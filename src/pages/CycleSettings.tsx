import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useFollowUpConfigs, useCreateFollowUpConfig, useUpdateFollowUpConfig, useDeleteFollowUpConfig } from "@/hooks/useFollowUpConfig";
import { Plus, Pencil, Trash2, GripVertical } from "lucide-react";
import { toast } from "sonner";

export default function CycleSettings() {
  const { data: configs = [], isLoading } = useFollowUpConfigs();
  const createConfig = useCreateFollowUpConfig();
  const updateConfig = useUpdateFollowUpConfig();
  const deleteConfig = useDeleteFollowUpConfig();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ label: "", days_after: 0 });

  const handleOpenNew = () => {
    setEditingId(null);
    setForm({ label: "", days_after: 0 });
    setDialogOpen(true);
  };

  const handleOpenEdit = (config: typeof configs[0]) => {
    setEditingId(config.id);
    setForm({ label: config.label, days_after: config.days_after });
    setDialogOpen(true);
  };

  const generateStepName = (label: string, days: number) => {
    return label
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "") || `step_${days}d`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.label.trim()) { toast.error("Preencha o nome da etapa"); return; }

    try {
      if (editingId) {
        await updateConfig.mutateAsync({ id: editingId, label: form.label, days_after: form.days_after });
        toast.success("Etapa atualizada");
      } else {
        const nextOrder = configs.length > 0 ? Math.max(...configs.map(c => c.step_order)) + 1 : 1;
        // Identificador único: duas etapas "Retorno" não podem dividir o mesmo modelo de mensagem
        const base = generateStepName(form.label, form.days_after);
        const taken = new Set(configs.map((c) => c.step_name));
        let stepName = base;
        if (taken.has(stepName)) stepName = `${base}_${form.days_after}d`;
        for (let n = 2; taken.has(stepName); n++) stepName = `${base}_${form.days_after}d_${n}`;
        await createConfig.mutateAsync({
          step_name: stepName,
          label: form.label,
          days_after: form.days_after,
          step_order: nextOrder,
        });
        toast.success("Etapa criada");
      }
      setDialogOpen(false);
    } catch {
      toast.error("Não foi possível salvar a etapa. Tente de novo.");
    }
  };

  const handleDelete = async (config: typeof configs[0]) => {
    try {
      await deleteConfig.mutateAsync({ id: config.id, step_name: config.step_name });
      toast.success("Etapa excluída");
    } catch {
      toast.error("Não foi possível excluir a etapa. Tente de novo.");
    }
  };

  if (isLoading) return <p className="text-muted-foreground">Carregando...</p>;

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="type-page-title">Ciclo de Acompanhamento</h1>
          <p className="mt-1 text-sm text-muted-foreground">Configure as etapas do seu ciclo de follow-up</p>
        </div>
        <Button onClick={handleOpenNew} className="gap-2 rounded-xl">
          <Plus className="h-4 w-4" /> Nova Etapa
        </Button>
      </div>

      <Card className="card-soft interactive-card">
        <CardContent className="p-4 sm:p-6">
          {configs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma etapa configurada. Crie a primeira etapa do seu ciclo.</p>
          ) : (
            <div className="space-y-2">
              {configs.map((config, i) => (
                <div
                  key={config.id}
                  className="flex items-center gap-4 rounded-xl bg-muted/50 p-4 transition-colors hover:bg-muted/70"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-primary/30 bg-primary/10 font-bold text-primary text-sm">
                    {i + 1}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{config.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {config.days_after === 0 ? "No dia da consulta" : `${config.days_after} dia${config.days_after > 1 ? "s" : ""} após a consulta`}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" className="rounded-xl" aria-label={`Editar ${config.label}`} onClick={() => handleOpenEdit(config)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="ghost" className="rounded-xl text-destructive hover:text-destructive" aria-label={`Excluir ${config.label}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remover etapa?</AlertDialogTitle>
                          <AlertDialogDescription>
                            A etapa "{config.label}" e seu template de mensagem serão removidos. Pacientes já cadastrados não serão afetados.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="rounded-xl">Cancelar</AlertDialogCancel>
                          <AlertDialogAction className="rounded-xl" onClick={() => handleDelete(config)}>Remover</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar Etapa" : "Nova Etapa"}</DialogTitle>
            <DialogDescription>
              {editingId ? "Atualize os dados desta etapa do ciclo." : "Adicione uma nova etapa ao seu ciclo de acompanhamento."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label>Nome da Etapa</Label>
              <Input
                className="rounded-xl"
                placeholder="Ex: Retorno 10 Dias"
                value={form.label}
                onChange={(e) => setForm(f => ({ ...f, label: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Dias após a consulta</Label>
              <Input
                className="rounded-xl"
                type="number"
                min={0}
                value={form.days_after}
                onChange={(e) => setForm(f => ({ ...f, days_after: parseInt(e.target.value) || 0 }))}
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" className="rounded-xl" disabled={createConfig.isPending || updateConfig.isPending}>
                {(createConfig.isPending || updateConfig.isPending) ? "Salvando..." : "Salvar"}
              </Button>
              <Button type="button" variant="outline" className="rounded-xl" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
