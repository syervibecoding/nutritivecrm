import { useState } from "react";
import { Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMessageTemplates, useUpdateTemplate } from "@/hooks/usePatients";
import { toast } from "sonner";
import { FOLLOW_UP_STEPS } from "@/lib/follow-up";

const STEP_LABELS: Record<string, string> = {
  pos_consulta: "Pós-Consulta",
  "7_dias": "7 Dias",
  "15_dias": "15 Dias",
  "30_dias": "30 Dias + Ebook",
  "45_dias": "45 Dias",
  "60_dias": "60 Dias",
  encerramento: "Encerramento",
  reagendamento: "Reagendamento",
};

export default function Messages() {
  const { data: templates = [], isLoading } = useMessageTemplates();
  const updateTemplate = useUpdateTemplate();
  const [edits, setEdits] = useState<Record<string, string>>({});

  const handleSave = async (id: string) => {
    const text = edits[id];
    if (!text) return;
    try {
      await updateTemplate.mutateAsync({ id, template_text: text });
      setEdits((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      toast.success("Template salvo!");
    } catch {
      toast.error("Erro ao salvar template");
    }
  };

  if (isLoading) {
    return <p className="text-muted-foreground">Carregando...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Mensagens</h1>
        <p className="mt-1 text-muted-foreground">
          Edite os templates de mensagem para cada etapa. Use <Badge variant="secondary" className="mx-1 text-xs">{"{nome}"}</Badge> e <Badge variant="secondary" className="mx-1 text-xs">{"{data_consulta}"}</Badge> como variáveis.
        </p>
      </div>

      <div className="space-y-4">
        {templates.map((t) => {
          const isEdited = edits[t.id] !== undefined;
          return (
            <Card key={t.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium">{STEP_LABELS[t.step_name] || t.step_name}</CardTitle>
                  {isEdited && (
                    <Button size="sm" onClick={() => handleSave(t.id)} disabled={updateTemplate.isPending}>
                      <Save className="mr-1 h-3 w-3" /> Salvar
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <Textarea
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
