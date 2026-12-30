import { safely } from "@/lib/safely";
import { useState } from "react";
import { Copy, ExternalLink, MessageCircle, RefreshCw } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DiaryFeed } from "@/components/portal/DiaryFeed";
import { useDiaryFeed, usePatientPortal, useSavePortal } from "@/hooks/usePortal";
import { toast } from "sonner";

export function PortalTab({ patientId, patientName, phone }: { patientId: string; patientName: string; phone: string | null }) {
  const { data: portal, isLoading } = usePatientPortal(patientId);
  const save = useSavePortal();
  const [days, setDays] = useState(30);
  const { data: entries = [] } = useDiaryFeed({ patientId, days });
  const link = portal ? `${window.location.origin}/p/${portal.access_token}` : "";
  const firstName = patientName.split(" ")[0];
  const digits = (phone ?? "").replace(/\D/g, "");
  const wa = digits ? `https://wa.me/${digits.length <= 11 ? `55${digits}` : digits}?text=${encodeURIComponent(`Olá, ${firstName}! Este é o seu acesso ao acompanhamento nutricional: plano alimentar, metas e diário. ${link}`)}` : null;

  return (
    <div className="space-y-6">
      <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="type-section-title">Portal do paciente</h2>
          <p className="text-xs text-muted-foreground">Um link pessoal, sem senha, onde o paciente vê o que você liberou (planos, metas, orientações, documentos), marca as metas e envia fotos das refeições. Trate o link como uma senha: se vazar, gere outro.</p>
        </div>
        {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : !portal ? (
          <Button className="rounded-xl" disabled={save.isPending} onClick={() => save.mutate({ patientId }, { onSuccess: () => toast.success("Acesso ao portal criado"), onError: () => toast.error("Não foi possível criar o acesso. Tente de novo.") })}>Criar acesso ao portal</Button>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <Input readOnly value={link} className="min-w-0 flex-1 basis-64 rounded-xl text-xs" onFocus={(e) => e.target.select()} />
              <Button variant="outline" className="rounded-xl" onClick={() => safely(async () => { await navigator.clipboard.writeText(link); toast.success("Link copiado"); }, "Não foi possível copiar. Selecione o link e copie manualmente.")}><Copy className="mr-1 h-4 w-4" /> Copiar</Button>
              {wa && <Button variant="outline" className="rounded-xl" asChild><a href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle className="mr-1 h-4 w-4" /> WhatsApp</a></Button>}
              <Button variant="ghost" className="rounded-xl" asChild><a href={link} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-1 h-4 w-4" /> Ver como paciente</a></Button>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <label className="flex flex-wrap items-center gap-2"><Switch checked={portal.is_active} onCheckedChange={(v) => save.mutate({ patientId, id: portal.id, is_active: v }, { onSuccess: () => toast.success(v ? "Acesso ativado" : "Acesso desativado"), onError: () => toast.error("Não foi possível salvar. Tente de novo.") })} /> Acesso ativo</label>
              <label className="flex flex-wrap items-center gap-2"><Switch checked={portal.diary_enabled} onCheckedChange={(v) => save.mutate({ patientId, id: portal.id, diary_enabled: v }, { onSuccess: () => toast.success(v ? "Diário alimentar ativado" : "Diário alimentar desativado"), onError: () => toast.error("Não foi possível salvar. Tente de novo.") })} /> Diário alimentar</label>
              <Button size="sm" variant="ghost" className="rounded-xl" onClick={() => { if (confirm("Gerar um novo link? O link atual deixa de funcionar.")) save.mutate({ patientId, id: portal.id, regenerate: true }, { onSuccess: () => toast.success("Novo link gerado. Envie o link novo ao paciente."), onError: () => toast.error("Não foi possível gerar o link. Tente de novo.") }); }}><RefreshCw className="mr-1 h-4 w-4" /> Gerar novo link</Button>
              <span className="text-xs text-muted-foreground">{portal.last_access_at ? `Último acesso: ${format(parseISO(portal.last_access_at), "dd/MM/yyyy HH:mm")}` : "Ainda não acessou"}</span>
            </div>
            <p className="text-xs text-muted-foreground">Para aparecer no portal, ligue "Disponível para o paciente" em cada plano, meta, orientação ou documento.</p>
          </>
        )}
      </CardContent></Card>

      <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="type-section-title">Diário alimentar</h2>
          <Select value={String(days)} onValueChange={(v) => setDays(Number(v))}>
            <SelectTrigger className="h-9 w-36 rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent>{[7, 15, 30, 60, 90].map((d) => <SelectItem key={d} value={String(d)}>Últimos {d} dias</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <DiaryFeed entries={entries} />
      </CardContent></Card>
    </div>
  );
}
