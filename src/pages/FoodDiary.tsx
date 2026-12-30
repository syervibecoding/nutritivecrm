import { useEffect, useMemo, useState } from "react";
import { usePatients } from "@/hooks/usePatients";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DiaryFeed } from "@/components/portal/DiaryFeed";
import { useDiaryFeed } from "@/hooks/usePortal";

/** Diário alimentar de todos os pacientes: a fila de fotos para reagir e comentar. */
export default function FoodDiary() {
  const [days, setDays] = useState(7);
  const [unreacted, setUnreacted] = useState(true);
  const [patientId, setPatientId] = useState("todos");
  const [meal, setMeal] = useState("todas");
  const { data: patients = [] } = usePatients();
  const { data: all = [], isLoading } = useDiaryFeed({ days, patientId: patientId === "todos" ? undefined : patientId });

  // "Só os que ainda não reagi": o card continua na tela depois da reação, para dar tempo de comentar
  const [pinned, setPinned] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!unreacted) return;
    setPinned((prev) => {
      const next = new Set(prev);
      all.forEach((e) => { if (!e.reaction) next.add(e.id); });
      return next.size === prev.size ? prev : next;
    });
  }, [all, unreacted]);
  useEffect(() => { setPinned(new Set()); }, [unreacted, days, patientId]);

  const meals = useMemo(() => [...new Set(all.map((e) => e.meal).filter(Boolean))] as string[], [all]);
  const entries = all.filter((e) => (!unreacted || !e.reaction || pinned.has(e.id)) && (meal === "todas" || e.meal === meal));
  const activePatients = patients.filter((p) => p.status !== "finalizado").sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  return (
    <div className="space-y-6 page-enter">
      <div>
        <h1 className="type-page-title">Diário alimentar</h1>
        <p className="text-sm text-muted-foreground">Refeições que seus pacientes registraram no portal.</p>
      </div>
      <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <Select value={String(days)} onValueChange={(v) => setDays(Number(v))}>
            <SelectTrigger className="h-9 w-full rounded-xl sm:w-40"><SelectValue /></SelectTrigger>
            <SelectContent>{[7, 15, 30, 45, 60, 90].map((d) => <SelectItem key={d} value={String(d)}>Últimos {d} dias</SelectItem>)}</SelectContent>
          </Select>
          <Select value={patientId} onValueChange={setPatientId}>
            <SelectTrigger className="h-9 w-full rounded-xl sm:w-56" aria-label="Paciente"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os pacientes</SelectItem>
              {activePatients.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
          {meals.length > 1 && (
            <Select value={meal} onValueChange={setMeal}>
              <SelectTrigger className="h-9 w-full rounded-xl sm:w-44" aria-label="Refeição"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as refeições</SelectItem>
                {meals.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <label className="flex items-center gap-2 text-sm"><Switch checked={unreacted} onCheckedChange={setUnreacted} /> Só os que ainda não reagi</label>
        </div>
        {all.length >= 200 && <p className="text-xs text-muted-foreground">Mostrando os 200 registros mais recentes. Use o filtro de paciente ou um período menor para ver os demais.</p>}
        {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : <DiaryFeed entries={entries} showPatient />}
      </CardContent></Card>
    </div>
  );
}
