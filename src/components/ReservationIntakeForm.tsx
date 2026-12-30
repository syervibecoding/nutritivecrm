import { useState } from "react";
import { Leaf, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { attendanceLabels, availabilityLabels, consentText, reservationSchema } from "@/lib/reservations";
import { z } from "zod";

type Props={name:string;invitation:string;pending?:boolean;error?:string;preview?:boolean;onSubmit?:(data:z.infer<typeof reservationSchema>,website:string)=>void};
export function ReservationIntakeForm({name,invitation,pending,error,preview,onSubmit}:Props) {
  const [values,setValues]=useState({name:"",phone:"",objective:"",city:"",attendance_preference:"sem_preferencia",contact_availability:"sem_preferencia",consent:false});
  const [website,setWebsite]=useState("");
  const [validation,setValidation]=useState<Record<string,string>>({});
  const field=(key:string,value:string|boolean)=>setValues(v=>({...v,[key]:value}));
  const submit=(e:React.FormEvent)=>{
    e.preventDefault();
    if(preview || pending) return;
    const parsed=reservationSchema.safeParse(values);
    if(!parsed.success) {setValidation(Object.fromEntries(parsed.error.issues.map(i=>[i.path[0],i.message])));return;}
    setValidation({});onSubmit?.(parsed.data,website);
  };
  const message=(key:string)=>validation[key]&&<p id={`${key}-error`} className="text-xs text-destructive">{validation[key]}</p>;
  return <div className="space-y-7">
    <header className="space-y-4">
      <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary"><Leaf className="h-3.5 w-3.5"/> Um primeiro passo para cuidar de você</div>
      <div><p className="mb-2 text-sm font-medium text-primary">{name}</p><h1 className="type-page-title">Vamos conversar?</h1></div>
      <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">{invitation}</p>
      <p className="rounded-xl bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">Esta é uma lista de interessados. A consulta e o horário serão combinados depois, diretamente com a nutricionista.</p>
    </header>
    <form onSubmit={submit} className="space-y-5" noValidate>
      <fieldset disabled={pending} className="space-y-5">
        <div className="space-y-2"><Label htmlFor="reservation-name">Seu nome *</Label><Input id="reservation-name" autoComplete="name" maxLength={100} value={values.name} onChange={e=>field("name",e.target.value)} aria-invalid={!!validation.name} aria-describedby="name-error" placeholder="Como podemos chamar você?"/>{message("name")}</div>
        <div className="space-y-2"><Label htmlFor="reservation-phone">WhatsApp com DDD e país *</Label><Input id="reservation-phone" type="tel" autoComplete="tel" maxLength={30} value={values.phone} onChange={e=>field("phone",e.target.value)} aria-invalid={!!validation.phone} aria-describedby="phone-error" placeholder="+55 (11) 99999-9999"/><p className="text-xs text-muted-foreground">Será usado pela nutricionista para conversar sobre sua consulta.</p>{message("phone")}</div>
        <div className="space-y-2"><Label htmlFor="reservation-objective">O que você busca com a consulta? <span className="font-normal text-muted-foreground">(opcional)</span></Label><Textarea id="reservation-objective" maxLength={500} rows={3} value={values.objective} onChange={e=>field("objective",e.target.value)} placeholder="Conte brevemente seu objetivo"/><p className="text-xs text-muted-foreground">Não envie exames nem informações clínicas detalhadas.</p>{message("objective")}</div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="reservation-attendance">Como prefere ser atendido?</Label><Select value={values.attendance_preference} onValueChange={v=>field("attendance_preference",v)}><SelectTrigger id="reservation-attendance"><SelectValue/></SelectTrigger><SelectContent>{Object.entries(attendanceLabels).map(([key,label])=><SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label htmlFor="reservation-availability">Melhor período para contato</Label><Select value={values.contact_availability} onValueChange={v=>field("contact_availability",v)}><SelectTrigger id="reservation-availability"><SelectValue/></SelectTrigger><SelectContent>{Object.entries(availabilityLabels).map(([key,label])=><SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent></Select></div>
        </div>
        {values.attendance_preference==="presencial"&&<div className="space-y-2"><Label htmlFor="reservation-city">Sua cidade *</Label><Input id="reservation-city" maxLength={100} autoComplete="address-level2" value={values.city} onChange={e=>field("city",e.target.value)} aria-invalid={!!validation.city} aria-describedby="city-error"/>{message("city")}</div>}
        <div aria-hidden="true" className="hidden"><label htmlFor="reservation-website">Website</label><input id="reservation-website" value={website} onChange={e=>setWebsite(e.target.value)} tabIndex={-1} autoComplete="off"/></div>
        <div className="rounded-2xl border border-border bg-muted/30 p-4"><div className="flex gap-3"><Checkbox id="reservation-consent" checked={values.consent} onCheckedChange={v=>field("consent",v===true)} aria-describedby="consent-error"/><Label htmlFor="reservation-consent" className="text-xs font-normal leading-relaxed">{consentText}</Label></div>{message("consent")}</div>
        {(error || Object.keys(validation).length>0)&&<p role="alert" className="text-sm text-destructive">{error || "Confira os campos destacados antes de enviar."}</p>}
        <Button type="submit" disabled={pending || preview} className="w-full rounded-xl gap-2">{preview?"Prévia — nenhum dado será enviado":pending?"Salvando seu interesse...":"Quero demonstrar interesse"}<ArrowRight className="h-4 w-4"/></Button>
      </fieldset>
    </form>
    <p className="flex justify-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0"/> Suas respostas ficam privadas para a nutricionista.</p>
  </div>;
}
