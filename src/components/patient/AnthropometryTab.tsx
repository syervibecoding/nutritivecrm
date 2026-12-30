import { safely } from "@/lib/safely";
import { useNavigate } from "react-router-dom";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useClinicalList, useCreateClinical, useDeleteClinical, useDuplicateClinical, type AnthropometricAssessment } from "@/hooks/useClinical";
import type { AdultMeasures, AdultResults } from "@/lib/nutrition/anthropometry";
import { toast } from "sonner";

const num = (v: number | undefined) => (v === undefined ? "—" : v.toLocaleString("pt-BR"));

type Row = { m: AdultMeasures; r: AdultResults };
/** Indicadores para o gráfico e a comparação. lowerIsBetter só colore a variação (não é julgamento clínico). */
const METRICS: { key: string; label: string; unit: string; get: (x: Row) => number | undefined; lowerIsBetter?: boolean }[] = [
  { key: "peso", label: "Peso", unit: "kg", get: (x) => x.m.weightKg },
  { key: "imc", label: "IMC", unit: "kg/m²", get: (x) => x.r.bmi },
  { key: "gordura", label: "% de gordura", unit: "%", get: (x) => x.r.fatPercent ?? x.m.bioimpedance?.fatPercent, lowerIsBetter: true },
  { key: "mg", label: "Massa gorda", unit: "kg", get: (x) => x.r.fatMassKg ?? x.m.bioimpedance?.fatMassKg, lowerIsBetter: true },
  { key: "mlg", label: "Massa livre de gordura", unit: "kg", get: (x) => x.r.leanMassKg ?? x.m.bioimpedance?.leanMassKg },
  { key: "cintura", label: "Cintura", unit: "cm", get: (x) => x.m.circumferences?.waist, lowerIsBetter: true },
  { key: "quadril", label: "Quadril", unit: "cm", get: (x) => x.m.circumferences?.hip },
  { key: "abdomen", label: "Abdômen", unit: "cm", get: (x) => x.m.circumferences?.abdomen, lowerIsBetter: true },
  { key: "braco", label: "Braço relaxado", unit: "cm", get: (x) => x.m.circumferences?.relaxedArm },
  { key: "rce", label: "Cintura/estatura", unit: "", get: (x) => x.r.waistHeightRatio, lowerIsBetter: true },
  { key: "somatorio", label: "Soma das dobras", unit: "mm", get: (x) => x.r.totalSkinfoldSum, lowerIsBetter: true },
];
const rowOf = (a: AnthropometricAssessment): Row => ({ m: (a.measures ?? {}) as unknown as AdultMeasures, r: (a.results ?? {}) as unknown as AdultResults });
const fmt2 = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

export function AnthropometryTab({ patientId }: { patientId: string }) {
  const navigate = useNavigate();
  const { data: items = [], isLoading } = useClinicalList("anthropometric_assessments", patientId);
  const create = useCreateClinical("anthropometric_assessments");
  const duplicate = useDuplicateClinical("anthropometric_assessments");
  const remove = useDeleteClinical("anthropometric_assessments");

  const open = (a: AnthropometricAssessment) => navigate(`/pacientes/${patientId}/antropometria/${a.id}`);

  const createNew = async () => {
    try {
      const last = items[0];
      const record = await create.mutateAsync({
        patient_id: patientId,
        protocol: last?.protocol ?? "nenhum",
        density_equation: last?.density_equation ?? "brozek",
        measures: last ? { heightCm: (last.measures as unknown as AdultMeasures).heightCm } : {},
      });
      open(record);
    } catch {
      toast.error("Não foi possível criar a avaliação");
    }
  };

  const [metric, setMetric] = useState("peso");
  const metricDef = METRICS.find((x) => x.key === metric)!;
  // Só oferece no gráfico o que tem pelo menos dois valores
  const chartMetrics = METRICS.filter((mt) => items.filter((a) => mt.get(rowOf(a)) !== undefined).length >= 2);
  const chartData = [...items].reverse()
    .map((a) => ({ data: format(parseISO(a.assessed_at), "dd/MM/yy"), valor: metricDef.get(rowOf(a)) }))
    .filter((d) => d.valor !== undefined);

  // Comparação: por padrão a primeira e a última avaliação
  const [cmpA, setCmpA] = useState<string>("");
  const [cmpB, setCmpB] = useState<string>("");
  const aId = cmpA || items[items.length - 1]?.id;
  const bId = cmpB || items[0]?.id;
  const A = items.find((x) => x.id === aId);
  const B = items.find((x) => x.id === bId);

  return (
    <div className="space-y-4">
      <Card className="card-soft">
        <CardContent className="space-y-4 p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="type-section-title">Avaliações antropométricas</h2>
            <Button size="sm" className="rounded-xl" onClick={createNew} disabled={create.isPending}><Plus className="mr-1 h-4 w-4" /> Nova avaliação</Button>
          </div>
          {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : items.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma avaliação ainda. Crie a primeira para registrar peso, dobras, circunferências e bioimpedância.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr><th className="py-2">Data</th><th>Peso (kg)</th><th>IMC</th><th>% gordura</th><th>MLG (kg)</th><th>RCQ</th><th /></tr>
                </thead>
                <tbody>
                  {items.map((a) => {
                    const m = a.measures as unknown as AdultMeasures;
                    const r = a.results as unknown as AdultResults;
                    return (
                      <tr key={a.id} className="border-t border-border/50">
                        <td className="py-2 font-medium">{format(parseISO(a.assessed_at), "dd/MM/yyyy")}</td>
                        <td>{num(m.weightKg)}</td>
                        <td>{num(r.bmi)}</td>
                        <td>{num(r.fatPercent ?? m.bioimpedance?.fatPercent)}</td>
                        <td>{num(r.leanMassKg ?? m.bioimpedance?.leanMassKg)}</td>
                        <td>{num(r.waistHipRatio)}</td>
                        <td className="text-right">
                          <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Editar" onClick={() => open(a)}><Pencil className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Duplicar" onClick={() => safely(async () => { await duplicate.mutateAsync(a); toast.success("Avaliação duplicada"); }, "Não foi possível duplicar a avaliação.")}><Copy className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Excluir" onClick={() => safely(async () => { if (confirm("Excluir esta avaliação?")) await remove.mutateAsync(a.id); }, "Não foi possível excluir a avaliação.")}><Trash2 className="h-4 w-4" /></Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {items.length > 1 && A && B && (
        <Card className="card-soft">
          <CardContent className="space-y-3 p-4 sm:p-6">
            <h2 className="type-section-title">Comparar avaliações</h2>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Select value={aId} onValueChange={setCmpA}>
                <SelectTrigger className="w-full rounded-xl sm:w-44" aria-label="Avaliação inicial"><SelectValue /></SelectTrigger>
                <SelectContent>{items.map((x) => <SelectItem key={x.id} value={x.id}>{format(parseISO(x.assessed_at), "dd/MM/yyyy")}</SelectItem>)}</SelectContent>
              </Select>
              <span className="text-muted-foreground">comparada com</span>
              <Select value={bId} onValueChange={setCmpB}>
                <SelectTrigger className="w-full rounded-xl sm:w-44" aria-label="Avaliação final"><SelectValue /></SelectTrigger>
                <SelectContent>{items.map((x) => <SelectItem key={x.id} value={x.id}>{format(parseISO(x.assessed_at), "dd/MM/yyyy")}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr><th className="py-2">Indicador</th><th className="text-right">{format(parseISO(A.assessed_at), "dd/MM/yy")}</th><th className="text-right">{format(parseISO(B.assessed_at), "dd/MM/yy")}</th><th className="text-right">Variação</th></tr>
                </thead>
                <tbody>
                  {METRICS.map((mt) => {
                    const va = mt.get(rowOf(A)), vb = mt.get(rowOf(B));
                    if (va === undefined && vb === undefined) return null;
                    const d = va !== undefined && vb !== undefined ? vb - va : undefined;
                    const good = d === undefined || d === 0 || mt.lowerIsBetter === undefined ? null : mt.lowerIsBetter ? d < 0 : d > 0;
                    return (
                      <tr key={mt.key} className="border-t border-border/50">
                        <td className="py-1.5">{mt.label}{mt.unit ? <span className="text-xs text-muted-foreground"> ({mt.unit})</span> : null}</td>
                        <td className="text-right">{va === undefined ? "—" : fmt2(va)}</td>
                        <td className="text-right">{vb === undefined ? "—" : fmt2(vb)}</td>
                        <td className={cn("text-right font-medium", good === true && "text-emerald-700 dark:text-emerald-400", good === false && "text-destructive")}>
                          {d === undefined ? "—" : `${d > 0 ? "+" : ""}${fmt2(d)}`}{d !== undefined && va ? <span className="ml-1 text-xs font-normal text-muted-foreground">({d > 0 ? "+" : ""}{fmt2((d / va) * 100)}%)</span> : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-muted-foreground">Verde e vermelho indicam só a direção usual (ex.: cintura menor em verde). Interprete conforme o objetivo do paciente.</p>
          </CardContent>
        </Card>
      )}

      {chartMetrics.length > 0 && (
        <Card className="card-soft">
          <CardContent className="p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="type-section-title">Evolução</h2>
              <Select value={chartMetrics.some((x) => x.key === metric) ? metric : chartMetrics[0].key} onValueChange={setMetric}>
                <SelectTrigger className="w-full rounded-xl sm:w-56" aria-label="Indicador do gráfico"><SelectValue /></SelectTrigger>
                <SelectContent>{chartMetrics.map((x) => <SelectItem key={x.key} value={x.key}>{x.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartMetrics.some((x) => x.key === metric) ? chartData : [...items].reverse().map((a) => ({ data: format(parseISO(a.assessed_at), "dd/MM/yy"), valor: chartMetrics[0].get(rowOf(a)) })).filter((d) => d.valor !== undefined)}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="data" fontSize={12} />
                  <YAxis fontSize={12} domain={["auto", "auto"]} />
                  <Tooltip formatter={(v: number) => [`${fmt2(v)} ${(chartMetrics.find((x) => x.key === metric) ?? chartMetrics[0]).unit}`, (chartMetrics.find((x) => x.key === metric) ?? chartMetrics[0]).label]} />
                  <Line type="monotone" dataKey="valor" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
