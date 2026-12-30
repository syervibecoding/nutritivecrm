import { describe, expect, it } from "vitest";
import { reservationSchema, entryDestination, reservationWhatsApp, requestUpdateSchema } from "./reservations";
const base={name:"Ana Teste",phone:"+55 (11) 99999-9999",objective:"",attendance_preference:"online",city:"",contact_availability:"tarde",consent:true};
describe("Reservas",()=>{
  it("opens free reservations without paid access",()=>expect(entryDestination(false,false,false)).toBe("/reservas"));
  it("keeps subscribers in the dashboard",()=>expect(entryDestination(false,true,false)).toBe("/dashboard"));
  it("keeps granted access in the dashboard",()=>expect(entryDestination(false,false,true)).toBe("/dashboard"));
  it("keeps the master destination",()=>expect(entryDestination(true,false,false)).toBe("/master"));
  it("normalizes a WhatsApp number",()=>expect(reservationSchema.parse(base).phone).toBe("5511999999999"));
  it("rejects invalid WhatsApp",()=>expect(reservationSchema.safeParse({...base,phone:"123"}).success).toBe(false));
  it("requires consent",()=>expect(reservationSchema.safeParse({...base,consent:false}).success).toBe(false));
  it("requires city for in-person attendance",()=>expect(reservationSchema.safeParse({...base,attendance_preference:"presencial"}).success).toBe(false));
  it("accepts city for in-person attendance",()=>expect(reservationSchema.safeParse({...base,attendance_preference:"presencial",city:"São Paulo"}).success).toBe(true));
  it("allows online attendance without city",()=>expect(reservationSchema.safeParse(base).success).toBe(true));
  it("limits the objective",()=>expect(reservationSchema.safeParse({...base,objective:"a".repeat(501)}).success).toBe(false));
  it("rejects a visitor-supplied owner",()=>expect(reservationSchema.safeParse({...base,user_id:"other"}).success).toBe(false));
  it("limits private notes",()=>expect(requestUpdateSchema.safeParse({status:"novo",notes:"a".repeat(1001)}).success).toBe(false));
  it("encodes the manual WhatsApp message",()=>{const url=new URL(reservationWhatsApp(base.phone,"Olá, Ana! 🌿 & planos"));expect(url.searchParams.get("text")).toBe("Olá, Ana! 🌿 & planos");expect(url.searchParams.get("phone")).toBe("5511999999999");});
});
