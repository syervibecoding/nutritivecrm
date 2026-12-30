import { useState } from "react";
import { Save } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMessageTemplates, useUpdateTemplate } from "@/hooks/usePatients";
import { toast } from "sonner";
import { useFollowUpConfigs } from "@/hooks/useFollowUpConfig";
import { stepLabel, stepRank } from "@/lib/follow-up";


export default function Messages() {
  const { data: rawTemplates = [], isLoading } = useMessageTemplates();
  const { data: configs = [] } = useFollowUpConfigs();
  // Na ordem do ciclo (7 dias antes de 15 dias), não em ordem alfabética
  const templates = [...rawTemplates].sort((a, b) => stepRank(a.step_name, configs) - stepRank(b.step_name, configs));
  const updateTemplate = useUpdateTemplate();
  const [edits, setEdits] = useState<Record<string, string>>({});

  const handleSave = async (id: string) => {
    const text = edits[id];
    if (!text) return;
    try {
      await updateTemplate.mutateAsync({ id, template_text: text });
      setEdits((prev) => { const next = { ...prev }; delete next[id]; return next; });
      toast.success("Mensagem salva");
    } catch { toast.error("Não foi possível salvar a mensagem. Tente de novo."); }
  };

  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando...</p>;

  return (
    <div className="space-y-6 page-enter">
      <div>
        <h1 className="type-page-title">Mensagens</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Edite os templates. Use <Badge variant="secondary" className="mx-1 rounded-full text-[11px]">{"{nome}"}</Badge> e <Badge variant="secondary" className="mx-1 rounded-full text-[11px]">{"{data_consulta}"}</Badge> como variáveis.
        </p>
      </div>

      <div className="space-y-3">
        {templates.map((t) => {
          const isEdited = edits[t.id] !== undefined;
          return (
            <Card key={t.id} className="card-soft interactive-card">
              <CardContent className="p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{stepLabel(t.step_name, configs)}</h3>
                  {isEdited && (
                    <Button size="sm" className="rounded-xl" onClick={() => handleSave(t.id)} disabled={updateTemplate.isPending}>
                      <Save className="mr-1 h-3 w-3" /> Salvar
                    </Button>
                  )}
                </div>
                <Textarea
                  className="rounded-xl"
                  value={edits[t.id] ?? t.template_text}
                  onChange={(e) => setEdits((prev) => ({ ...prev, [t.id]: e.target.value }))}
                  rows={3}
                />
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
