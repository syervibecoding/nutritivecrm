import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useUpdatePatient } from "@/hooks/usePatients";
import { ageInYears } from "@/lib/nutrition/anthropometry";
import type { Tables } from "@/integrations/supabase/types";
import { toast } from "sonner";

export function ClinicalProfileTab({ patient }: { patient: Tables<"patients"> }) {
  const update = useUpdatePatient();
  const [form, setForm] = useState({ sex: "", height_cm: "", objective: "", clinical_notes: "", document_number: "" });

  useEffect(() => {
    setForm({
      sex: patient.sex ?? "",
      height_cm: patient.height_cm ? String(patient.height_cm) : "",
      objective: patient.objective ?? "",
      clinical_notes: patient.clinical_notes ?? "",
      document_number: patient.document_number ?? "",
    });
  }, [patient]);

  const age = patient.birth_date ? ageInYears(patient.birth_date) : null;

  const save = async () => {
    try {
      await update.mutateAsync({
        id: patient.id,
        sex: form.sex || null,
        height_cm: form.height_cm ? Number(form.height_cm.replace(",", ".")) : null,
        objective: form.objective || null,
        clinical_notes: form.clinical_notes || null,
        document_number: form.document_number.trim() || null,
      } as Parameters<typeof update.mutateAsync>[0]);
      toast.success("Perfil clínico salvo");
    } catch {
      toast.error("Não foi possível salvar");
    }
  };

  return (
    <Card className="card-soft">
      <CardContent className="space-y-5 p-4 sm:p-6">
        <div>
          <h2 className="type-section-title">Perfil clínico</h2>
          <p className="text-sm text-muted-foreground">
            Sexo e data de nascimento são usados nas fórmulas de antropometria e de gasto energético.
            {age !== null ? ` Idade atual: ${age} anos.` : " Cadastre a data de nascimento em Editar."}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1">
            <Label>Sexo biológico</Label>
            <Select value={form.sex} onValueChange={(v) => setForm((f) => ({ ...f, sex: v }))}>
              <SelectTrigger className="rounded-xl"><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="feminino">Feminino</SelectItem>
                <SelectItem value="masculino">Masculino</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Altura (cm)</Label>
            <Input className="rounded-xl" inputMode="decimal" value={form.height_cm} onChange={(e) => setForm((f) => ({ ...f, height_cm: e.target.value }))} />
          </div>
          <div className="space-y-1">
            <Label>Objetivo</Label>
            <Input className="rounded-xl" placeholder="Ex.: emagrecimento, hipertrofia" value={form.objective} onChange={(e) => setForm((f) => ({ ...f, objective: e.target.value }))} />
          </div>
          <div className="space-y-1">
            <Label>CPF</Label>
            <Input className="rounded-xl" placeholder="Usado em recibos e declarações" value={form.document_number} onChange={(e) => setForm((f) => ({ ...f, document_number: e.target.value }))} />
          </div>
        </div>
        <div className="space-y-1">
          <Label>Observações clínicas</Label>
          <Textarea className="min-h-28 rounded-xl" placeholder="Patologias, medicamentos, alergias, restrições..." value={form.clinical_notes} onChange={(e) => setForm((f) => ({ ...f, clinical_notes: e.target.value }))} />
        </div>
        <Button className="rounded-xl" onClick={save} disabled={update.isPending}>{update.isPending ? "Salvando..." : "Salvar perfil"}</Button>
      </CardContent>
    </Card>
  );
}
