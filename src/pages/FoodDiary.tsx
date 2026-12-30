import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DiaryFeed } from "@/components/portal/DiaryFeed";
import { useDiaryFeed } from "@/hooks/usePortal";

/** Diário alimentar de todos os pacientes: a fila de fotos para reagir e comentar. */
export default function FoodDiary() {
  const [days, setDays] = useState(7);
  const [unreacted, setUnreacted] = useState(true);
  const { data: entries = [], isLoading } = useDiaryFeed({ days, unreactedOnly: unreacted });

  return (
    <div className="space-y-6 page-enter">
      <div>
        <h1 className="type-page-title">Diário alimentar</h1>
        <p className="text-sm text-muted-foreground">Refeições que seus pacientes registraram no portal.</p>
      </div>
      <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <Select value={String(days)} onValueChange={(v) => setDays(Number(v))}>
            <SelectTrigger className="h-9 w-40 rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent>{[7, 15, 30, 45, 60, 90].map((d) => <SelectItem key={d} value={String(d)}>Últimos {d} dias</SelectItem>)}</SelectContent>
          </Select>
          <label className="flex items-center gap-2 text-sm"><Switch checked={unreacted} onCheckedChange={setUnreacted} /> Só os que ainda não reagi</label>
        </div>
        {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : <DiaryFeed entries={entries} showPatient />}
      </CardContent></Card>
    </div>
  );
}
