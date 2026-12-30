import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NumberField } from "@/components/patient/NumberField";
import { useSaveCustomFood } from "@/hooks/useFoods";
import { per100FromPortion, type Food, type NutrientKey, type Nutrients } from "@/lib/nutrition/foods";
import { toast } from "sonner";

const FIELDS: { key: NutrientKey; label: string; unit: string }[] = [
  { key: "kcal", label: "Energia", unit: "kcal" },
  { key: "ptn", label: "Proteína", unit: "g" },
  { key: "cho", label: "Carboidrato", unit: "g" },
  { key: "lip", label: "Lipídio", unit: "g" },
  { key: "fib", label: "Fibra", unit: "g" },
  { key: "sat", label: "Gordura saturada", unit: "g" },
  { key: "na", label: "Sódio", unit: "mg" },
  { key: "ca", label: "Cálcio", unit: "mg" },
  { key: "fe", label: "Ferro", unit: "mg" },
];

/**
 * Cadastro de alimento próprio a partir do rótulo: o nutricionista informa os valores de uma porção
 * e o sistema guarda por 100 g/ml.
 */
export function CustomFoodDialog({ open, onOpenChange, initialName = "", food, onSaved }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initialName?: string;
  food?: (Food & { id: string }) | null;
  onSaved?: (food: Food) => void;
}) {
  const save = useSaveCustomFood();
  const [name, setName] = useState("");
  const [unit, setUnit] = useState<"g" | "ml">("g");
  const [portion, setPortion] = useState<number | undefined>(100);
  const [values, setValues] = useState<Nutrients>({});

  useEffect(() => {
    if (!open) return;
    setName(food?.name ?? initialName);
    setUnit(food?.unit ?? "g");
    setPortion(100);
    setValues(food?.nutrients ?? {});
  }, [open, food, initialName]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !portion) return toast.error("Informe o nome e o tamanho da porção.");
    try {
      const nutrients = per100FromPortion(values, portion);
      const saved = await save.mutateAsync({ id: food?.id, name: name.trim(), unit, nutrients });
      toast.success("Alimento salvo");
      onSaved?.({ key: `custom:${saved.id}`, name: saved.name, category: saved.category, source: "Meus alimentos", unit, nutrients });
      onOpenChange(false);
    } catch {
      toast.error("Não foi possível salvar o alimento");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{food ? "Editar alimento" : "Novo alimento"}</DialogTitle>
          <DialogDescription>Copie os valores do rótulo para a porção indicada. O sistema converte para 100 {unit}.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid gap-3 sm:grid-cols-[1fr_100px_140px]">
            <div className="space-y-1"><Label className="text-xs">Nome</Label><Input className="h-9 rounded-xl" value={name} onChange={(e) => setName(e.target.value)} autoFocus /></div>
            <div className="space-y-1">
              <Label className="text-xs">Unidade</Label>
              <Select value={unit} onValueChange={(v) => setUnit(v as "g" | "ml")}>
                <SelectTrigger className="h-9 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="g">g</SelectItem><SelectItem value="ml">ml</SelectItem></SelectContent>
              </Select>
            </div>
            <NumberField label="Porção" unit={unit} value={portion} onChange={setPortion} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {FIELDS.map((f) => (
              <NumberField key={f.key} label={f.label} unit={f.unit} value={values[f.key]} onChange={(v) => setValues((p) => ({ ...p, [f.key]: v }))} />
            ))}
          </div>
          <Button type="submit" className="rounded-xl" disabled={save.isPending}>{save.isPending ? "Salvando..." : "Salvar alimento"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
