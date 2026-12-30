import { useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Leaf, CheckCircle2 } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { ReservationIntakeForm } from "@/components/ReservationIntakeForm";
import { Button } from "@/components/ui/button";
import { reservationSchema } from "@/lib/reservations";

async function invoke(body:unknown) {
  const {data,error}=await supabase.functions.invoke("reservations",{body});
  if(error) {
    let message="Não foi possível conectar. Tente novamente.";
    if(error.context instanceof Response) {const response=await error.context.json().catch(()=>null);message=response?.error || message;}
    throw new Error(message);
  }
  return data;
}
export default function ReservationPublic() {
  const {token}=useParams();
  const valid=z.string().uuid().safeParse(token).success;
  const [submissionId]=useState(()=>crypto.randomUUID());
  const form=useQuery({queryKey:["public-reservation",token],enabled:valid,retry:false,queryFn:async()=>{
    const result=await invoke({action:"get",token});
    return z.object({display_name:z.string(),invitation:z.string()}).parse(result.form);
  }});
  const submit=useMutation({mutationFn:({payload,website}:{payload:z.infer<typeof reservationSchema>;website:string})=>invoke({action:"submit",token,submission_id:submissionId,payload,website})});
  return <main className="min-h-screen bg-background px-4 py-8 sm:py-14">
    <div className="mx-auto mb-7 flex max-w-xl items-center gap-2 text-primary"><Leaf className="h-5 w-5"/><span className="font-display text-sm font-semibold">Nutritive <span className="text-xs font-normal text-muted-foreground">CRM</span></span></div>
    <section className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-9 page-enter">
      {!valid || form.isError?<div className="space-y-4"><h1 className="type-section-title">Formulário indisponível</h1><p className="text-sm text-muted-foreground">{form.error?.message || "Este link não é válido. Peça o link correto à nutricionista."}</p>{valid&&<Button variant="outline" onClick={()=>form.refetch()}>Tentar novamente</Button>}</div>:
      form.isPending?<p role="status" className="text-sm text-muted-foreground">Carregando formulário...</p>:
      submit.isSuccess?<div className="space-y-4 py-6 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-primary"/><h1 className="type-page-title">Interesse registrado!</h1><p className="text-sm leading-relaxed text-muted-foreground">Suas informações foram salvas para {form.data.display_name}. A nutricionista poderá entrar em contato para explicar os planos e combinar a consulta.</p><p className="text-xs text-muted-foreground">Ainda não há consulta ou horário reservado.</p></div>:
      <ReservationIntakeForm name={form.data.display_name} invitation={form.data.invitation} pending={submit.isPending} error={submit.error?.message} onSubmit={(payload,website)=>submit.mutate({payload,website})}/>}
    </section>
    <p className="mx-auto mt-6 max-w-xl text-center text-xs text-muted-foreground">Cuidado começa com uma boa conversa.</p>
  </main>;
}
