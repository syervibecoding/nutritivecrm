import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NumberField } from "@/components/patient/NumberField";
import { FORMULAS, computeEnergy, getFormula } from "@/lib/nutrition/energy";
import type { Sex } from "@/lib/nutrition/anthropometry";

/** Fórmulas que funcionam só com sexo, idade, peso e altura (sem massa magra, gestação ou valor manual). */
const QUICK = FORMULAS.filter((f) => !f.needs?.length);
const GROUPS = [...new Set(QUICK.map((f) => f.group))];

/** Cálculo rápido do gasto energético dentro do plano alimentar. */
export function QuickEnergy({ sex, age, weightKg, heightCm, onUse }: {
  sex?: Sex | null;
  age: number | null;
  weightKg?: number;
  heightCm?: number;
  onUse: (kcal: number, label: string) => void;
}) {
  const [formulaId, setFormulaId] = useState(age !== null && age < 19 ? "eer2023_child" : "mifflin");
  const formula = getFormula(formulaId)!;
  const options = formula.activity({ sex: sex ?? "feminino", age: age ?? 30 });
  const [activity, setActivity] = useState<number | undefined>();
  const [weight, setWeight] = useState<number | undefined>(weightKg);
  const [height, setHeight] = useState<number | undefined>(heightCm);
  const act = activity !== undefined && options.some((o) => o.value === activity) ? activity : options[Math.min(1, options.length - 1)].value;

  const result = useMemo(() => {
    if (!sex || age === null) return { error: "Cadastre sexo e data de nascimento do paciente." };
    if (!weight || !height) return { error: "Informe peso e altura." };
    return computeEnergy({ sex, age, weightKg: weight, heightCm: height }, { formulaId, activity: act, injury: 1, metActivities: [] });
  }, [sex, age, weight, height, formulaId, act]);

  return (
    <div className="space-y-2 rounded-xl border border-dashed p-3">
      <p className="text-xs font-medium">Calcular por fórmula</p>
      <Select value={formulaId} onValueChange={setFormulaId}>
        <SelectTrigger className="h-9 rounded-xl text-xs"><SelectValue /></SelectTrigger>
        <SelectContent>
          {GROUPS.map((g) => (
            <SelectGroup key={g}>
              <SelectLabel>{g}</SelectLabel>
              {QUICK.filter((f) => f.group === g).map((f) => <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>)}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
      {options.length > 1 && (
        <div className="space-y-1">
          <Label className="text-xs">Atividade física</Label>
          <Select value={String(act)} onValueChange={(v) => setActivity(Number(v))}>
            <SelectTrigger className="h-9 rounded-xl text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>{options.map((o) => <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <NumberField label="Peso" unit="kg" value={weight} onChange={setWeight} />
        <NumberField label="Altura" unit="cm" value={height} onChange={setHeight} />
      </div>
      {"tee" in result && result.tee ? (
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm">
            {result.bmr ? <span className="text-xs text-muted-foreground">TMB {result.bmr} · </span> : null}
            GET <strong>{result.tee.toLocaleString("pt-BR")} kcal</strong>
          </p>
          <Button size="sm" className="h-8 rounded-xl" onClick={() => onUse(result.tee!, formula.label)}>Usar</Button>
        </div>
      ) : <p className="text-xs text-amber-600">{result.error}</p>}
      <p className="text-[11px] text-muted-foreground">{formula.reference}</p>
    </div>
  );
}
