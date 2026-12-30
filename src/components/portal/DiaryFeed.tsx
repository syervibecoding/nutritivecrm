import { toast } from "sonner";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Send, X } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useDiaryMessage, useReactToEntry, type DiaryEntryView } from "@/hooks/usePortal";
import { REACTIONS } from "@/lib/portal/client";

/** Cartões do diário alimentar com reação e conversa curta com o paciente. */
export function DiaryFeed({ entries, showPatient }: { entries: DiaryEntryView[]; showPatient?: boolean }) {
  const react = useReactToEntry();
  const message = useDiaryMessage();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [zoom, setZoom] = useState<string | null>(null);

  if (entries.length === 0) return <p className="text-sm text-muted-foreground">Nenhum registro no período.</p>;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {entries.map((e) => (
          <div key={e.id} className="space-y-2 rounded-2xl border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                {showPatient && <Link to={`/pacientes/${e.patient_id}?aba=portal`} className="text-sm font-semibold hover:underline">{e.patient_name}</Link>}
                <p className="text-sm font-medium">{e.meal}</p>
                <p className="text-xs text-muted-foreground">{format(parseISO(e.eaten_at), "EEE, dd/MM 'às' HH:mm", { locale: ptBR })}</p>
              </div>
            </div>
            {e.photo_url && <button type="button" className="block w-full" onClick={() => setZoom(e.photo_url)}><img src={e.photo_url} alt={e.meal} loading="lazy" className="max-h-56 w-full rounded-xl object-cover" /></button>}
            {e.comment && <p className="text-sm">{e.comment}</p>}
            <div className="flex gap-1">
              {REACTIONS.map((r) => (
                <button key={r} type="button" onClick={() => react.mutate({ id: e.id, reaction: e.reaction === r ? null : r })}
                  className={cn("rounded-xl px-2 py-1 text-xl transition", e.reaction === r ? "bg-primary/15 ring-1 ring-primary" : "opacity-60 hover:opacity-100")}>{r}</button>
              ))}
            </div>
            {e.messages.map((m) => (
              <div key={m.id} className={cn("flex items-start justify-between gap-2 rounded-xl px-3 py-2 text-sm", m.author === "nutri" ? "bg-primary/10" : "bg-muted")}>
                <span>{m.author === "patient" && <strong className="mr-1">Paciente:</strong>}{m.body}</span>
                {m.author === "nutri" && <button type="button" aria-label="Apagar mensagem" className="text-muted-foreground" onClick={() => { if (confirm("Apagar este comentário?")) message.mutate({ entry_id: e.id, deleteId: m.id }, { onError: () => toast.error("Não foi possível apagar o comentário.") }); }}><X className="h-3.5 w-3.5" /></button>}
              </div>
            ))}
            <div className="flex gap-2">
              <Input className="h-9 rounded-xl" maxLength={200} placeholder="Comentar (até 200 caracteres)" value={draft[e.id] ?? ""} onChange={(ev) => setDraft((d) => ({ ...d, [e.id]: ev.target.value }))} />
              <Button size="icon" className="h-9 w-9 shrink-0 rounded-xl" aria-label="Enviar" disabled={!draft[e.id]?.trim() || message.isPending}
                onClick={async () => { try { await message.mutateAsync({ entry_id: e.id, body: draft[e.id].trim() }); setDraft((d) => ({ ...d, [e.id]: "" })); } catch { toast.error("Não foi possível enviar o comentário. Tente de novo."); } }}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
      {zoom && (
        <button type="button" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setZoom(null)} aria-label="Fechar foto">
          <img src={zoom} alt="Foto ampliada" className="max-h-full max-w-full rounded-xl" />
        </button>
      )}
    </>
  );
}
