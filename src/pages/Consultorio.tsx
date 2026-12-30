import { safely } from "@/lib/safely";
import { useEffect, useRef, useState } from "react";
import { Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RichTextEditor, type RichTextEditorHandle } from "@/components/documents/RichTextEditor";
import { QuestionnaireBuilder } from "@/components/questionnaires/QuestionnaireBuilder";
import { useDeleteDocumentTemplate, useDocumentTemplates, useProfessionalProfile, useSaveDocumentTemplate, useUpdateProfessionalProfile } from "@/hooks/useDocuments";
import { DOCUMENT_KINDS, TAGS, customizesBuiltin, visibleBuiltins, type DocumentKind } from "@/lib/documents/templates";
import { htmlToText, sanitizeHtml } from "@/lib/documents/sanitize";
import { toast } from "sonner";

const KINDS = Object.keys(DOCUMENT_KINDS) as DocumentKind[];

export default function Consultorio() {
  const { data: profile } = useProfessionalProfile();
  const updateProfile = useUpdateProfessionalProfile();
  const { data: templates = [] } = useDocumentTemplates();
  const saveTemplate = useSaveDocumentTemplate();
  const deleteTemplate = useDeleteDocumentTemplate();
  const [form, setForm] = useState({ full_name: "", professional_council: "", professional_document: "", clinic_address: "", clinic_phone: "" });
  const [editing, setEditing] = useState<{ id?: string; kind: DocumentKind; name: string; content: string; fromBuiltin?: boolean } | null>(null);
  const editor = useRef<RichTextEditorHandle>(null);

  useEffect(() => {
    if (!profile) return;
    setForm({
      full_name: profile.full_name ?? "", professional_council: profile.professional_council ?? "",
      professional_document: profile.professional_document ?? "", clinic_address: profile.clinic_address ?? "", clinic_phone: profile.clinic_phone ?? "",
    });
  }, [profile]);

  const field = (key: keyof typeof form, label: string, placeholder?: string) => (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input className="rounded-xl" placeholder={placeholder} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} />
    </div>
  );

  return (
    <div className="space-y-6 page-enter">
      <div>
        <h1 className="type-page-title">Meu consultório</h1>
        <p className="text-sm text-muted-foreground">Dados que saem no cabeçalho e na assinatura dos documentos, e seus modelos de texto.</p>
      </div>

      <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
        <h2 className="type-section-title">Dados profissionais</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {field("full_name", "Nome completo")}
          {field("professional_council", "Registro profissional", "Ex.: CRN-3 12345")}
          {field("professional_document", "CPF ou CNPJ (para recibos)")}
          {field("clinic_phone", "Telefone do consultório")}
          <div className="sm:col-span-2">{field("clinic_address", "Endereço", "Rua, número, bairro, cidade - UF")}</div>
        </div>
        <Button className="rounded-xl" disabled={updateProfile.isPending} onClick={async () => {
          try {
            await updateProfile.mutateAsync(Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim() || null])));
            toast.success("Dados salvos");
          } catch {
            toast.error("Não foi possível salvar");
          }
        }}>Salvar dados</Button>
      </CardContent></Card>

      <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="type-section-title">Meus modelos</h2>
          <Button size="sm" className="rounded-xl" onClick={() => setEditing({ kind: "prontuario", name: "", content: "" })}><Plus className="mr-1 h-4 w-4" /> Novo modelo</Button>
        </div>
        <p className="text-sm text-muted-foreground">Os modelos prontos já vêm com o sistema. Clique no lápis para ajustar ao seu jeito: a sua versão passa a valer no lugar do modelo pronto.</p>
        <div className="space-y-5">
          {KINDS.map((k) => {
            const mine = templates.filter((t) => t.kind === k);
            const ready = visibleBuiltins(templates, k);
            if (mine.length === 0 && ready.length === 0) return null;
            return (
              <div key={k} className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{DOCUMENT_KINDS[k].plural}</p>
                {mine.map((t) => {
                  const custom = customizesBuiltin(t);
                  return (
                    <div key={t.id} className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">{t.name}<Badge className="rounded-full text-[10px]">{custom ? "Pronto, editado por você" : "Seu modelo"}</Badge></p>
                        <p className="line-clamp-1 text-xs text-muted-foreground">{htmlToText(t.content)}</p>
                      </div>
                      <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Editar" onClick={() => setEditing({ id: t.id, kind: t.kind as DocumentKind, name: t.name, content: t.content })}><Pencil className="h-4 w-4" /></Button>
                      {custom ? (
                        <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Voltar ao modelo pronto" title="Voltar ao modelo pronto" onClick={() => safely(async () => { if (confirm(`Descartar suas alterações e voltar ao modelo pronto "${t.name}"?`)) await deleteTemplate.mutateAsync(t.id); }, "Não foi possível voltar ao modelo pronto.")}><RotateCcw className="h-4 w-4" /></Button>
                      ) : (
                        <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Excluir" onClick={() => safely(async () => { if (confirm(`Excluir o modelo "${t.name}"?`)) await deleteTemplate.mutateAsync(t.id); }, "Não foi possível excluir o modelo.")}><Trash2 className="h-4 w-4" /></Button>
                      )}
                    </div>
                  );
                })}
                {ready.map((t) => (
                  <div key={t.id} className="flex items-center gap-3 rounded-xl border border-dashed p-3">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-medium">{t.name}<Badge variant="secondary" className="rounded-full text-[10px]">Modelo pronto</Badge></p>
                      <p className="line-clamp-1 text-xs text-muted-foreground">{htmlToText(t.content)}</p>
                    </div>
                    <Button size="sm" variant="outline" className="h-8 rounded-xl" onClick={() => setEditing({ kind: t.kind, name: t.name, content: t.content, fromBuiltin: true })}><Pencil className="mr-1 h-3.5 w-3.5" /> Editar</Button>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </CardContent></Card>

      <QuestionnaireBuilder />

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing?.id || editing?.fromBuiltin ? "Editar modelo" : "Novo modelo"}</DialogTitle>
            <DialogDescription>{editing?.fromBuiltin ? "Ao salvar, esta versão substitui o modelo pronto na sua conta. Mantenha o nome para isso." : "As tags são trocadas pelos dados do paciente quando você aplica o modelo."}</DialogDescription>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
                <div className="space-y-1"><Label className="text-xs">Nome</Label><Input className="rounded-xl" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
                <div className="space-y-1">
                  <Label className="text-xs">Tipo</Label>
                  <Select value={editing.kind} onValueChange={(v) => setEditing({ ...editing, kind: v as DocumentKind })} disabled={!!editing.id || editing.fromBuiltin}>
                    <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>{KINDS.map((k) => <SelectItem key={k} value={k}>{DOCUMENT_KINDS[k].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TAGS.filter((t) => !t.kinds || t.kinds.includes(editing.kind)).map((t) => (
                  <Button key={t.tag} size="sm" variant="secondary" className="h-7 rounded-full text-xs" onMouseDown={(e) => { e.preventDefault(); editor.current?.insertHtml(t.tag); }}>{t.label}</Button>
                ))}
              </div>
              <RichTextEditor ref={editor} value={editing.content} onChange={(h) => setEditing((e) => (e ? { ...e, content: h } : e))} />
              <Button className="rounded-xl" disabled={!editing.name.trim() || saveTemplate.isPending} onClick={async () => {
                const { fromBuiltin: _fb, ...tpl } = editing;
                await saveTemplate.mutateAsync({ ...tpl, name: editing.name.trim(), content: sanitizeHtml(editing.content) });
                toast.success("Modelo salvo");
                setEditing(null);
              }}>Salvar modelo</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
