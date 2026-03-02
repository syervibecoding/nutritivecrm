import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePackages, useCreatePackage, useUpdatePackage, useDeletePackage } from "@/hooks/usePackages";
import { toast } from "sonner";

export default function Packages() {
  const { data: packages = [], isLoading } = usePackages();
  const createPkg = useCreatePackage();
  const updatePkg = useUpdatePackage();
  const deletePkg = useDeletePackage();

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", num_consultations: 1, description: "" });

  const resetForm = () => {
    setForm({ name: "", num_consultations: 1, description: "" });
    setEditingId(null);
  };

  const handleOpen = (pkg?: typeof packages[0]) => {
    if (pkg) {
      setEditingId(pkg.id);
      setForm({ name: pkg.name, num_consultations: pkg.num_consultations, description: pkg.description || "" });
    } else {
      resetForm();
    }
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updatePkg.mutateAsync({ id: editingId, ...form });
        toast.success("Pacote atualizado!");
      } else {
        await createPkg.mutateAsync(form);
        toast.success("Pacote criado!");
      }
      setOpen(false);
      resetForm();
    } catch {
      toast.error("Erro ao salvar pacote");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deletePkg.mutateAsync(id);
      toast.success("Pacote removido!");
    } catch {
      toast.error("Não é possível remover pacotes vinculados a pacientes");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Pacotes</h1>
          <p className="mt-1 text-muted-foreground">Gerencie os tipos de pacotes de consulta</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpen()}>
              <Plus className="mr-1 h-4 w-4" /> Novo Pacote
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? "Editar Pacote" : "Novo Pacote"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <Label>Nome</Label>
                <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label>Nº de Consultas</Label>
                <Input type="number" min={1} value={form.num_consultations} onChange={(e) => setForm((f) => ({ ...f, num_consultations: parseInt(e.target.value) || 1 }))} required />
              </div>
              <div className="space-y-1">
                <Label>Descrição (opcional)</Label>
                <Input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="flex gap-3 pt-2">
                <Button type="submit" disabled={createPkg.isPending || updatePkg.isPending}>
                  {editingId ? "Salvar" : "Criar"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Carregando...</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => (
            <Card key={pkg.id}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-base">
                  {pkg.name}
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" onClick={() => handleOpen(pkg)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => handleDelete(pkg.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{pkg.num_consultations}</p>
                <p className="text-sm text-muted-foreground">{pkg.num_consultations === 1 ? "consulta" : "consultas"}</p>
                {pkg.description && <p className="mt-2 text-sm text-muted-foreground">{pkg.description}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
