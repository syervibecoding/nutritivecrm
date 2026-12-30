import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { subMonths, format, parseISO, startOfMonth, isBefore, isAfter } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Patient {
  id: string;
  created_at: string;
  status: string;
  package_id: string | null;
  first_consultation_date: string;
}

interface Package {
  id: string;
  price: number | null;
}

interface DashboardChartsProps {
  patients: Patient[];
  packages: Package[];
}

const PERIOD_OPTIONS = [
  { value: "3", label: "Últimos 3 meses" },
  { value: "6", label: "Últimos 6 meses" },
  { value: "12", label: "Últimos 12 meses" },
];

export function DashboardCharts({ patients, packages }: DashboardChartsProps) {
  const [period, setPeriod] = useState("6");

  const chartData = useMemo(() => {
    const months = parseInt(period);
    const now = new Date();
    const data: { month: string; label: string; novos: number; receita: number }[] = [];

    for (let i = months - 1; i >= 0; i--) {
      const date = subMonths(now, i);
      const monthStart = startOfMonth(date);
      const monthEnd = startOfMonth(subMonths(now, i - 1));
      const key = format(date, "yyyy-MM");
      const label = format(date, "MMM/yy", { locale: ptBR });

      const newPatients = patients.filter((p) => {
        const created = parseISO(p.created_at);
        return !isBefore(created, monthStart) && isBefore(created, monthEnd);
      });

      const revenue = newPatients.reduce((sum, p) => {
        const pkg = packages.find((pk) => pk.id === p.package_id);
        return sum + (pkg ? Number(pkg.price || 0) : 0);
      }, 0);

      data.push({ month: key, label, novos: newPatients.length, receita: revenue });
    }

    return data;
  }, [patients, packages, period]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Period filter */}
      <div className="col-span-full flex justify-end">
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-[200px] rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PERIOD_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* New patients chart */}
      <Card className="card-soft">
        <CardContent className="p-4 sm:p-5">
          <h3 className="mb-4 font-display text-sm font-semibold text-muted-foreground">Novos Pacientes por Mês</h3>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} className="fill-muted-foreground" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} className="fill-muted-foreground" />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", background: "hsl(var(--background))" }}
                  labelStyle={{ fontWeight: 600 }}
                  formatter={(value: number) => [value, "Pacientes"]}
                />
                <Bar dataKey="novos" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Revenue chart */}
      <Card className="card-soft">
        <CardContent className="p-4 sm:p-5">
          <h3 className="mb-4 font-display text-sm font-semibold text-muted-foreground">Receita por Mês</h3>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} className="fill-muted-foreground" />
                <YAxis tick={{ fontSize: 12 }} className="fill-muted-foreground" tickFormatter={(v) => `R$${v}`} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", background: "hsl(var(--background))" }}
                  labelStyle={{ fontWeight: 600 }}
                  formatter={(value: number) => [`R$ ${value.toFixed(2).replace(".", ",")}`, "Receita"]}
                />
                <Line type="monotone" dataKey="receita" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 4, fill: "hsl(var(--primary))" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
