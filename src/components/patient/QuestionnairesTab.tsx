import { safely } from "@/lib/safely";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useClinicalList, useCreateClinical, useDeleteClinical, useDuplicateClinical } from "@/hooks/useClinical";
import { useQuestionnaireTemplates } from "@/hooks/useQuestionnaires";
import { BUILTIN_QUESTIONNAIRES } from "@/lib/questionnaires/builtin";
import { LEVEL_STYLE } from "@/lib/questionnaires/resolve";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";

export function QuestionnairesTab({ patientId }: { patientId: string }) {
  const navigate = useNavigate();
  const { data: list = [], isLoading } = useClinicalList("questionnaire_responses", patientId);
  const { data: mine = [] } = useQuestionnaireTemplates();
  const create = useCreateClinical("questionnaire_responses");
  const duplicate = useDuplicateClinical("questionnaire_responses");
  const remove = useDeleteClinical("questionnaire_responses");
  const [picking, setPicking] = useState(false);
  const open = (id: string) => navigate(`/pacientes/${patientId}/questionario/${id}`);

  const start = async (key: string, name: string, definition?: unknown) => {
    try {
      const r = await create.mutateAsync({ patient_id: patientId, questionnaire_key: key, name, definition: (definition ?? null) as Json });
      setPicking(false);
      open(r.id);
    } catch {
      toast.error("Não foi possível iniciar o questionário");
    }
  };

  // Evolução: questionários aplicados mais de uma vez, com pontuação
  const evolution = useMemo(() => {
    const byKey = new Map<string, { name: string; points: { date: string; score: number }[] }>();
    [...list].reverse().forEach((r) => {
      if (r.score === null) return;
      const e = byKey.get(r.questionnaire_key) ?? { name: r.name, points: [] };
      e.points.push({ date: format(parseISO(r.applied_at), "dd/MM/yy"), score: Number(r.score) });
      byKey.set(r.questionnaire_key, e);
    });
    return [...byKey.entries()].filter(([, v]) => v.points.length > 1);
  }, [list]);

  return (
    <Card className="card-soft">
      <CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="type-section-title">Questionários</h2>
          <Button size="sm" className="rounded-xl" onClick={() => setPicking(true)}><Plus className="mr-1 h-4 w-4" /> Aplicar questionário</Button>
        </div>

        {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : list.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum questionário aplicado.</p> : (
          <div className="space-y-2">
            {list.map((r) => (
              <div key={r.id} className="flex items-center gap-3 rounded-xl bg-muted/50 p-4">
                <button className="min-w-0 flex-1 text-left" onClick={() => open(r.id)}>
                  <p className="text-sm font-medium">{r.name}</p>
                  <p className="text-xs text-muted-foreground">{format(parseISO(r.applied_at), "dd/MM/yyyy")}</p>
                </button>
                {r.result_label ? (
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", LEVEL_STYLE[(r.result_level as keyof typeof LEVEL_STYLE) ?? "info"])}>{r.result_label}</span>
                ) : <Badge variant="outline" className="rounded-full text-[10px]">Incompleto</Badge>}
                <div className="flex shrink-0">
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Abrir" onClick={() => open(r.id)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Aplicar de novo com as mesmas respostas" title="Aplicar de novo com as mesmas respostas" onClick={() => safely(async () => { const c = await duplicate.mutateAsync(r); open(c.id); }, "Não foi possível aplicar de novo.")}><Copy className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Excluir" onClick={() => safely(async () => { if (confirm(`Excluir "${r.name}"?`)) await remove.mutateAsync(r.id); }, "Não foi possível excluir o questionário.")}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {evolution.map(([key, e]) => (
          <div key={key} className="space-y-1">
            <p className="text-sm font-medium">Evolução: {e.name}</p>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={e.points} margin={{ left: -10, right: 10, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" name="Pontuação" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </CardContent>

      <Dialog open={picking} onOpenChange={setPicking}>
        <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Aplicar questionário</DialogTitle>
            <DialogDescription>Instrumentos validados do sistema e os questionários que você criou em Meu consultório.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {BUILTIN_QUESTIONNAIRES.map((q) => (
              <button key={q.key} disabled={create.isPending} onClick={() => start(q.key, q.name)} className="w-full rounded-xl border p-3 text-left hover:bg-muted">
                <p className="text-sm font-medium">{q.name}</p>
                <p className="text-xs text-muted-foreground">{q.description}</p>
              </button>
            ))}
            {mine.map((t) => (
              <button key={t.id} disabled={create.isPending} onClick={() => start(`custom:${t.id}`, t.name, { name: t.name, description: t.description, questions: t.questions, bands: t.bands })} className="w-full rounded-xl border border-primary/30 p-3 text-left hover:bg-muted">
                <p className="flex items-center gap-2 text-sm font-medium">{t.name}<Badge className="rounded-full text-[10px]">Meu</Badge></p>
                <p className="text-xs text-muted-foreground">{t.description || `${t.questions.length} perguntas`}</p>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
