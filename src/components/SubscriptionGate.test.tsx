import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { SubscriptionGate } from "./SubscriptionGate";
vi.mock("@/hooks/useSubscription",()=>({useSubscription:()=>({isActive:false,isLoading:false})}));
vi.mock("@/hooks/useUserRole",()=>({useUserRole:()=>({data:{isMaster:false},isLoading:false})}));
vi.mock("@/hooks/useFreeAccess",()=>({useMyFreeAccess:()=>({hasFreeAccess:false,isLoading:false})}));
describe("Free reservations do not unlock paid areas",()=>{
  it("redirects an unpaid account away from protected content",()=>{
    render(<MemoryRouter initialEntries={["/dashboard"]}><Routes><Route path="/dashboard" element={<SubscriptionGate><p>Área paga privada</p></SubscriptionGate>}/><Route path="/assinatura" element={<p>Assinar acesso completo</p>}/></Routes></MemoryRouter>);
    expect(screen.getByText("Assinar acesso completo")).toBeInTheDocument();expect(screen.queryByText("Área paga privada")).not.toBeInTheDocument();
  });
});
