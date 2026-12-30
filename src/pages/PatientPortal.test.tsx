import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { format } from "date-fns";
import PatientPortal from "./PatientPortal";

const today = format(new Date(), "yyyy-MM-dd");
const call = vi.fn();
vi.mock("@/lib/portal/client", async (orig) => ({ ...(await orig<typeof import("@/lib/portal/client")>()), portalCall: (b: unknown) => call(b) }));

const data = {
  patient: { firstName: "Ana" }, professional: { name: "Dra. Teste", council: "CRN-3 1", phone: null }, diaryEnabled: true,
  plans: [{ id: "p1", name: "Plano verão", method: "alimentos", planned_at: today, guidance: "Beba água", meals: [
    { id: "m1", name: "Café da manhã", time: "07:00", items: [{ id: "i1", name: "Pão francês", quantity: 1, measureName: "unidade", grams: 50, unit: "g" }] },
  ] }],
  documents: [{ id: "d1", kind: "orientacao", title: "Hidratação", document_date: today, content: "<p>Beba <b>água</b></p><script>alert(1)</script>" }],
  goals: [{ id: "g1", name: "Beber 2 L de água", description: null, start_date: today, end_date: today, frequency: 7, weekdays: [], checkins: [] }],
  pregnancy: null, diary: [],
};

describe("portal do paciente", () => {
  it("mostra plano, marca meta e sanitiza materiais", async () => {
    call.mockImplementation(async (b: { action: string }) => (b.action === "get" ? data : { ok: true }));
    const id = "6f1c2c3e-1111-4222-8333-944455556666";
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={[`/p/${id}`]}><Routes><Route path="/p/:token" element={<PatientPortal />} /></Routes></MemoryRouter>
      </QueryClientProvider>,
    );
    expect(await screen.findByText("Olá, Ana!")).toBeTruthy();
    expect(screen.getByText("Pão francês")).toBeTruthy();
    expect(screen.getByText("1 unidade (50 g)")).toBeTruthy();
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Metas" }));
    fireEvent.click(await screen.findByText("Marcar como feito hoje"));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "checkin", token: id, goal_id: "g1", date: today, done: true }));
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Materiais" }));
    const doc = await screen.findByText("Hidratação");
    expect(doc.closest("details")!.innerHTML).not.toContain("script");
  });
});
