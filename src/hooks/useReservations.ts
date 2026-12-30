import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useMaster } from "@/contexts/MasterContext";
import { formSettingsSchema, requestUpdateSchema } from "@/lib/reservations";
import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";

export function useReservationOwner() {
  const { user } = useAuth();
  const { impersonatedUserId } = useMaster();
  return impersonatedUserId || user?.id;
}
export function useReservationForm() {
  const owner = useReservationOwner();
  return useQuery({queryKey:["reservation-form",owner],enabled:!!owner,queryFn:async()=>{
    const {data,error}=await supabase.from("reservation_forms").select("*").eq("user_id",owner!).maybeSingle();
    if(error) throw error;
    return data;
  }});
}
export function useSaveReservationForm() {
  const owner = useReservationOwner();
  const client = useQueryClient();
  return useMutation({ mutationFn:async (values:z.infer<typeof formSettingsSchema>)=>{
    if(!owner) throw new Error("Entre na sua conta.");
    const parsed=formSettingsSchema.parse(values);
    const {data,error}=await supabase.from("reservation_forms").upsert({display_name:parsed.display_name!,invitation:parsed.invitation!,is_active:parsed.is_active!,user_id:owner},{onConflict:"user_id"}).select().single();
    if(error) throw error;
    return data;
  },onSuccess:()=>client.invalidateQueries({queryKey:["reservation-form",owner]}) });
}
export function useReservationRequests(search:string,status:string,page:number) {
  const owner = useReservationOwner();
  return useQuery({queryKey:["reservation-requests",owner,search,status,page],enabled:!!owner,queryFn:async()=>{
    let q=supabase.from("reservation_requests").select("*",{count:"exact"}).eq("user_id",owner!).order("created_at",{ascending:false}).order("id",{ascending:false});
    const term=search.trim().replace(/[^\p{L}\p{N} @+-]/gu,"").slice(0,100);
    if(term) q=q.or(`name.ilike.%${term}%,phone.ilike.%${term.replace(/\D/g,"") || term}%`);
    if(status!=="todos") q=q.eq("status",z.enum(["novo","em_contato","consulta_combinada","sem_interesse"]).parse(status));
    let rows:Tables<"reservation_requests">[]=[];
    let total=0;
    while(rows.length<20){
      const {data,error,count}=await q.range(page*20+rows.length,page*20+19);
      if(error) throw error;
      total=count || 0;
      if(!data?.length) break;
      rows.push(...data);
      if(page*20+rows.length>=total) break;
    }
    return {rows,total};
  }});
}
export function useNewReservationCount() {
  const owner=useReservationOwner();
  return useQuery({queryKey:["reservation-count",owner],enabled:!!owner,queryFn:async()=>{
    const {count,error}=await supabase.from("reservation_requests").select("id",{head:true,count:"exact"}).eq("user_id",owner!).eq("status","novo");
    if(error) throw error;
    return count || 0;
  }});
}
export function useChangeReservation() {
  const owner=useReservationOwner();
  const client=useQueryClient();
  return useMutation({mutationFn:async (input:{id:string;remove?:boolean;status?:string;notes?:string})=>{
    const id=z.string().uuid().parse(input.id);
    if(!owner) throw new Error("Entre na sua conta.");
    const query=input.remove?supabase.from("reservation_requests").delete():supabase.from("reservation_requests").update(requestUpdateSchema.parse({status:input.status,notes:input.notes}));
    const {data,error}=await query.eq("id",id).eq("user_id",owner).select("id").single();
    if(error || !data) throw error || new Error("Registro não encontrado.");
  },onSuccess:()=>{client.invalidateQueries({queryKey:["reservation-requests",owner]});client.invalidateQueries({queryKey:["reservation-count",owner]});}});
}
