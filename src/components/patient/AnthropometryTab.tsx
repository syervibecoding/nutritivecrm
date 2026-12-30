import { safely } from "@/lib/safely";
import { useNavigate } from "react-router-dom";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useClinicalList, useCreateClinical, useDeleteClinical, useDuplicateClinical, type AnthropometricAssessment } from "@/hooks/useClinical";
import type { AdultMeasures, AdultResults } from "@/lib/nutrition/anthropometry";
import { toast } from "sonner";

const num = (v: number | undefined) => (v === undefined ? "—" : v.toLocaleString("pt-BR"));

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

  const chartData = [...items].reverse().map((a) => {
    const m = a.measures as unknown as AdultMeasures;
    const r = a.results as unknown as AdultResults;
    return {
      data: format(parseISO(a.assessed_at), "dd/MM/yy"),
      Peso: m.weightKg,
      IMC: r.bmi,
      "% gordura": r.fatPercent ?? m.bioimpedance?.fatPercent,
    };
  });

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

      {chartData.length > 1 && (
        <Card className="card-soft">
          <CardContent className="p-4 sm:p-6">
            <h2 className="mb-4 type-section-title">Evolução</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="data" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="Peso" stroke="hsl(var(--primary))" strokeWidth={2} connectNulls />
                  <Line type="monotone" dataKey="IMC" stroke="hsl(var(--chart-2, 200 70% 50%))" strokeWidth={2} connectNulls />
                  <Line type="monotone" dataKey="% gordura" stroke="hsl(var(--destructive))" strokeWidth={2} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
