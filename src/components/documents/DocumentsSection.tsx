import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { normalizeText } from "@/lib/nutrition/foods";
import { safely } from "@/lib/safely";
import { useNavigate } from "react-router-dom";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useClinicalList, useCreateClinical, useDeleteClinical, useDuplicateClinical, useUpdateClinical } from "@/hooks/useClinical";
import { DOCUMENT_KINDS, type DocumentKind } from "@/lib/documents/templates";
import { htmlToText } from "@/lib/documents/sanitize";
import { formatBRL } from "@/lib/documents/extenso";
import { toast } from "sonner";

/** Lista de documentos de um ou mais tipos, com criar, liberar ao paciente, duplicar e excluir. */
export function DocumentsSection({ patientId, kinds, title, emptyText }: {
  patientId: string;
  kinds: DocumentKind[];
  title: string;
  emptyText?: string;
}) {
  const navigate = useNavigate();
  const { data: all = [], isLoading } = useClinicalList("clinical_documents", patientId);
  const create = useCreateClinical("clinical_documents");
  const update = useUpdateClinical("clinical_documents");
  const duplicate = useDuplicateClinical("clinical_documents");
  const remove = useDeleteClinical("clinical_documents");
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<DocumentKind | "todos">("todos");
  const ofSection = all.filter((d) => kinds.includes(d.kind as DocumentKind));
  const q = normalizeText(query.trim());
  // Busca no título e no texto, sem acento
  const docs = ofSection.filter((d) =>
    (kindFilter === "todos" || d.kind === kindFilter)
    && (!q || normalizeText(d.title).includes(q) || normalizeText(htmlToText(d.content)).includes(q)));
  const kindsPresent = kinds.filter((k) => ofSection.some((d) => d.kind === k));
  const open = (id: string) => navigate(`/pacientes/${patientId}/documento/${id}`);

  const createDoc = async (kind: DocumentKind) => {
    try {
      const doc = await create.mutateAsync({ patient_id: patientId, kind, title: DOCUMENT_KINDS[kind].defaultTitle, content: "" });
      open(doc.id);
    } catch {
      toast.error("Não foi possível criar o documento");
    }
  };

  return (
    <Card className="card-soft">
      <CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="type-section-title">{title}</h2>
          <div className="flex flex-wrap gap-2">
            {kinds.map((k) => (
              <Button key={k} size="sm" className="rounded-xl" variant={kinds.length > 1 ? "outline" : "default"} disabled={create.isPending} onClick={() => createDoc(k)}>
                <Plus className="mr-1 h-4 w-4" /> {kinds.length > 1 ? DOCUMENT_KINDS[k].label : "Novo"}
              </Button>
            ))}
          </div>
        </div>
        {ofSection.length > 3 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-1 basis-56">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="h-9 rounded-xl pl-9" placeholder="Buscar no título ou no texto" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            {kindsPresent.length > 1 && (
              <div className="flex flex-wrap gap-1">
                <Button size="sm" variant={kindFilter === "todos" ? "default" : "outline"} className="h-8 rounded-xl" onClick={() => setKindFilter("todos")}>Todos</Button>
                {kindsPresent.map((k) => (
                  <Button key={k} size="sm" variant={kindFilter === k ? "default" : "outline"} className="h-8 rounded-xl" onClick={() => setKindFilter(k)}>{DOCUMENT_KINDS[k].label}</Button>
                ))}
              </div>
            )}
          </div>
        )}
        {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : docs.length === 0 ? (
          <p className="text-sm text-muted-foreground">{ofSection.length > 0 ? "Nada encontrado com esse filtro." : emptyText ?? "Nenhum registro ainda."}</p>
        ) : (
          <div className="space-y-2">
            {docs.map((d) => {
              const meta = DOCUMENT_KINDS[d.kind as DocumentKind];
              const amount = (d.data as { amount?: number } | null)?.amount;
              const preview = htmlToText(d.content);
              return (
                <div key={d.id} className="flex items-center gap-3 rounded-xl bg-muted/50 p-4">
                  <button className="min-w-0 flex-1 text-left" onClick={() => open(d.id)}>
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {d.title}
                      {kinds.length > 1 && <Badge variant="secondary" className="rounded-full text-[10px]">{meta?.label}</Badge>}
                      {amount ? <span className="text-xs text-muted-foreground">{formatBRL(amount)}</span> : null}
                    </p>
                    <p className="text-xs text-muted-foreground">{format(parseISO(d.document_date), "dd/MM/yyyy")}</p>
                    {preview && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{preview}</p>}
                  </button>
                  {meta?.releasable && (
                    <label className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground" title="Disponível para o paciente no portal">
                      <Switch checked={d.released_to_patient} onCheckedChange={(v) => safely(async () => {
                        await update.mutateAsync({ id: d.id, released_to_patient: v });
                        toast.success(v ? "Disponível para o paciente" : "Não está mais disponível para o paciente");
                      }, "Não foi possível mudar a liberação do documento.")} />
                      <span className="hidden sm:inline">Paciente</span>
                    </label>
                  )}
                  <div className="flex shrink-0">
                    <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Editar" onClick={() => open(d.id)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Duplicar" onClick={() => safely(async () => { await duplicate.mutateAsync(d); toast.success("Documento duplicado"); }, "Não foi possível duplicar o documento.")}><Copy className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Excluir" onClick={() => safely(async () => { if (confirm(`Excluir "${d.title}"?`)) await remove.mutateAsync(d.id); }, "Não foi possível excluir o documento.")}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
