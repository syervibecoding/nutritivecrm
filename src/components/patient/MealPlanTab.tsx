import { safely } from "@/lib/safely";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useMealTemplates } from "@/hooks/useRecipes";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useClinicalList, useCreateClinical, useDeleteClinical, useDuplicateClinical, useUpdateClinical } from "@/hooks/useClinical";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_MEALS, dayTotals, newId, type Meal } from "@/lib/nutrition/mealPlan";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";

const METHODS = {
  alimentos: { label: "Por alimentos", desc: "Alimento, medida caseira e quantidade, com cálculo de energia, macro e micronutrientes." },
  qualitativo: { label: "Qualitativo", desc: "Texto livre por refeição, sem cálculos. Bom para orientações e planos flexíveis." },
} as const;

export function MealPlanTab({ patientId }: { patientId: string }) {
  const navigate = useNavigate();
  const { data: plans = [], isLoading } = useClinicalList("meal_plans", patientId);
  const create = useCreateClinical("meal_plans");
  const duplicate = useDuplicateClinical("meal_plans");
  const remove = useDeleteClinical("meal_plans");
  const update = useUpdateClinical("meal_plans");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [method, setMethod] = useState<keyof typeof METHODS>("alimentos");
  const { data: planTemplates = [] } = useMealTemplates("plan");
  const [templateId, setTemplateId] = useState("blank");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const tpl = planTemplates.find((t) => t.id === templateId);
      const payload = tpl?.payload as { meals?: Meal[]; guidance?: string; targets?: unknown } | undefined;
      const meals: Meal[] = payload?.meals
        ? payload.meals.map((m) => ({ ...m, id: newId(), items: (m.items ?? []).map((i) => ({ ...i, id: newId() })) }))
        : DEFAULT_MEALS.map((m) => ({ id: newId(), name: m.name, time: m.time, items: [], text: "" }));
      const plan = await create.mutateAsync({
        patient_id: patientId, name: name.trim() || tpl?.name || "Plano alimentar", method: (tpl?.method as keyof typeof METHODS) ?? method,
        meals: meals as unknown as Json, guidance: payload?.guidance ?? null, targets: (payload?.targets ?? {}) as Json,
      });
      setOpen(false);
      setName("");
      navigate(`/pacientes/${patientId}/plano/${plan.id}`);
    } catch {
      toast.error("Não foi possível criar o plano");
    }
  };

  return (
    <Card className="card-soft">
      <CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="type-section-title">Planejamento alimentar</h2>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button size="sm" className="rounded-xl"><Plus className="mr-1 h-4 w-4" /> Novo plano</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo plano alimentar</DialogTitle>
                <DialogDescription>Escolha um nome e o método de prescrição.</DialogDescription>
              </DialogHeader>
              <form className="space-y-4" onSubmit={submit}>
                <div className="space-y-1"><Label>Nome</Label><Input className="rounded-xl" placeholder="Ex.: Cardápio semanal" value={name} onChange={(e) => setName(e.target.value)} autoFocus /></div>
                {planTemplates.length > 0 && (
                  <div className="space-y-1">
                    <Label>Começar de</Label>
                    <Select value={templateId} onValueChange={setTemplateId}>
                      <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="blank">Plano em branco</SelectItem>
                        {planTemplates.map((t) => <SelectItem key={t.id} value={t.id}>Modelo: {t.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {templateId === "blank" && <RadioGroup value={method} onValueChange={(v) => setMethod(v as keyof typeof METHODS)} className="space-y-2">
                  {(Object.keys(METHODS) as (keyof typeof METHODS)[]).map((k) => (
                    <label key={k} className="flex cursor-pointer items-start gap-3 rounded-xl border p-3">
                      <RadioGroupItem value={k} className="mt-1" />
                      <span><span className="block text-sm font-medium">{METHODS[k].label}</span><span className="text-xs text-muted-foreground">{METHODS[k].desc}</span></span>
                    </label>
                  ))}
                </RadioGroup>}
                <Button type="submit" className="rounded-xl" disabled={create.isPending}>Criar e abrir</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : plans.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum plano alimentar ainda.</p>
        ) : (
          <div className="space-y-2">
            {plans.map((p) => {
              const kcal = p.method === "alimentos" ? dayTotals((p.meals as unknown as Meal[]) ?? []).kcal : undefined;
              return (
                <div key={p.id} className="flex items-center justify-between rounded-xl bg-muted/50 p-4">
                  <button className="text-left" onClick={() => navigate(`/pacientes/${patientId}/plano/${p.id}`)}>
                    <p className="flex items-center gap-2 text-sm font-medium">{p.name}<Badge variant="secondary" className="rounded-full text-[10px]">{METHODS[p.method as keyof typeof METHODS]?.label ?? p.method}</Badge></p>
                    <p className="text-xs text-muted-foreground">{format(parseISO(p.planned_at), "dd/MM/yyyy")}{kcal ? ` · ${Math.round(kcal).toLocaleString("pt-BR")} kcal/dia` : ""}</p>
                  </button>
                  <div className="flex items-center">
                    <label className="mr-2 flex items-center gap-2 text-xs text-muted-foreground" title="Disponível para o paciente no portal">
                      <Switch checked={p.released_to_patient} onCheckedChange={(v) => safely(async () => {
                        await update.mutateAsync({ id: p.id, released_to_patient: v });
                        toast.success(v ? "Plano disponível no portal do paciente" : "Plano retirado do portal");
                      }, "Não foi possível mudar a liberação do plano.")} />
                      <span className="hidden sm:inline">Paciente</span>
                    </label>
                    <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Editar" onClick={() => navigate(`/pacientes/${patientId}/plano/${p.id}`)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Duplicar" onClick={() => safely(async () => { await duplicate.mutateAsync(p); toast.success("Plano duplicado"); }, "Não foi possível duplicar o plano.")}><Copy className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Excluir" onClick={() => safely(async () => { if (confirm("Excluir este plano?")) await remove.mutateAsync(p.id); }, "Não foi possível excluir o plano.")}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
