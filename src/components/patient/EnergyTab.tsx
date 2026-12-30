import { safely } from "@/lib/safely";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useClinicalList, useCreateClinical, useDeleteClinical, useDuplicateClinical } from "@/hooks/useClinical";
import { getFormula } from "@/lib/nutrition/energy";
import { toast } from "sonner";

export function EnergyTab({ patientId }: { patientId: string }) {
  const navigate = useNavigate();
  const { data: items = [], isLoading } = useClinicalList("energy_calculations", patientId);
  const create = useCreateClinical("energy_calculations");
  const duplicate = useDuplicateClinical("energy_calculations");
  const remove = useDeleteClinical("energy_calculations");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const record = await create.mutateAsync({ patient_id: patientId, name: name.trim() || "Sem nome" });
      setOpen(false);
      setName("");
      navigate(`/pacientes/${patientId}/calculo/${record.id}`);
    } catch {
      toast.error("Não foi possível criar o cálculo");
    }
  };

  return (
    <Card className="card-soft">
      <CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="type-section-title">Cálculo energético</h2>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button size="sm" className="rounded-xl"><Plus className="mr-1 h-4 w-4" /> Novo cálculo</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo cálculo energético</DialogTitle>
                <DialogDescription>Dê um nome para reconhecer o cálculo depois, por exemplo "Dias de treino".</DialogDescription>
              </DialogHeader>
              <form className="space-y-3" onSubmit={submit}>
                <div className="space-y-1"><Label>Nome</Label><Input className="rounded-xl" value={name} onChange={(e) => setName(e.target.value)} autoFocus /></div>
                <Button type="submit" className="rounded-xl" disabled={create.isPending}>Criar e abrir</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum cálculo ainda.</p>
        ) : (
          <div className="space-y-2">
            {items.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-xl bg-muted/50 p-4">
                <button className="text-left" onClick={() => navigate(`/pacientes/${patientId}/calculo/${c.id}`)}>
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(parseISO(c.calculated_at), "dd/MM/yyyy")} · {getFormula(c.formula)?.label ?? c.formula}
                    {c.tee_kcal ? ` · ${Math.round(Number(c.tee_kcal)).toLocaleString("pt-BR")} kcal/dia` : ""}
                  </p>
                </button>
                <div>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Editar" onClick={() => navigate(`/pacientes/${patientId}/calculo/${c.id}`)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Duplicar" onClick={() => safely(async () => { await duplicate.mutateAsync(c); toast.success("Cálculo duplicado"); }, "Não foi possível duplicar o cálculo.")}><Copy className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Excluir" onClick={() => safely(async () => { if (confirm("Excluir este cálculo?")) await remove.mutateAsync(c.id); }, "Não foi possível excluir o cálculo.")}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
