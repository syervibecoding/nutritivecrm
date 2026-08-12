import { useState } from "react";
import { Plus, Pencil, Trash2, Package as PackageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  const [form, setForm] = useState({ name: "", num_consultations: 1, description: "", price: 0 });

  const resetForm = () => { setForm({ name: "", num_consultations: 1, description: "", price: 0 }); setEditingId(null); };

  const handleOpen = (pkg?: typeof packages[0]) => {
    if (pkg) { setEditingId(pkg.id); setForm({ name: pkg.name, num_consultations: pkg.num_consultations, description: pkg.description || "", price: Number(pkg.price) || 0 }); }
    else resetForm();
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) { await updatePkg.mutateAsync({ id: editingId, ...form }); toast.success("Atualizado!"); }
      else { await createPkg.mutateAsync(form); toast.success("Criado!"); }
      setOpen(false); resetForm();
    } catch { toast.error("Erro ao salvar"); }
  };

  const handleDelete = async (id: string) => {
    try { await deletePkg.mutateAsync(id); toast.success("Removido!"); }
    catch { toast.error("Não é possível remover pacotes vinculados"); }
  };

  return (
    <div className="space-y-6 page-enter">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="type-page-title">Pacotes</h1>
          <p className="mt-1 text-sm text-muted-foreground">Gerencie os tipos de pacotes de consulta</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="rounded-xl" onClick={() => handleOpen()}><Plus className="mr-1 h-4 w-4" /> Novo Pacote</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editingId ? "Editar Pacote" : "Novo Pacote"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1"><Label>Nome</Label><Input className="rounded-xl" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required /></div>
              <div className="space-y-1"><Label>Nº de Consultas</Label><Input className="rounded-xl" type="number" min={1} value={form.num_consultations} onChange={(e) => setForm((f) => ({ ...f, num_consultations: parseInt(e.target.value) || 1 }))} required /></div>
              <div className="space-y-1"><Label>Valor (R$)</Label><Input className="rounded-xl" type="number" min={0} step={0.01} value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: parseFloat(e.target.value) || 0 }))} /></div>
              <div className="space-y-1"><Label>Descrição (opcional)</Label><Input className="rounded-xl" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></div>
              <div className="flex gap-3 pt-2">
                <Button type="submit" className="rounded-xl" disabled={createPkg.isPending || updatePkg.isPending}>{editingId ? "Salvar" : "Criar"}</Button>
                <Button type="button" variant="outline" className="rounded-xl" onClick={() => setOpen(false)}>Cancelar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : (
        <div className="grid gap-4 stagger sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => (
            <Card key={pkg.id} className="card-soft interactive-card group">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10">
                    <PackageIcon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button size="icon" variant="ghost" className="h-8 w-8 rounded-xl" onClick={() => handleOpen(pkg)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 rounded-xl" onClick={() => handleDelete(pkg.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                  </div>
                </div>
                <h3 className="mt-3 font-semibold">{pkg.name}</h3>
                <p className="text-3xl font-semibold font-display tabular-nums text-primary">R$ {Number(pkg.price || 0).toFixed(2).replace('.', ',')}</p>
                <p className="text-xs text-muted-foreground">{pkg.num_consultations} {pkg.num_consultations === 1 ? "consulta" : "consultas"}</p>
                {pkg.description && <p className="mt-2 text-xs text-muted-foreground">{pkg.description}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
