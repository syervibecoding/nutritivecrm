import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const mutateAsync = vi.fn().mockResolvedValue(undefined);
const navigate = vi.fn();
vi.mock("react-router-dom", async (orig) => ({ ...(await orig<typeof import("react-router-dom")>()), useNavigate: () => navigate }));
vi.mock("@/hooks/usePackages", () => ({ usePackages: () => ({ data: [] }) }));
vi.mock("@/hooks/useFollowUpConfig", () => ({ useFollowUpConfigs: () => ({ data: [] }) }));
vi.mock("@/hooks/usePatients", () => ({
  useTodayTasks: () => ({ data: [] }),
  usePatients: () => ({ isLoading: false, data: [
    { id: "a", name: "Ana", phone: "1", status: "ativo", package_id: null, first_consultation_date: "2026-12-01", birth_date: null },
    { id: "b", name: "Bruno", phone: "2", status: "ativo", package_id: null, first_consultation_date: "2026-12-01", birth_date: null },
    { id: "c", name: "Carla", phone: "3", status: "ativo", package_id: null, first_consultation_date: "2026-12-01", birth_date: null },
  ] }),
  useDeletePatients: () => ({ mutateAsync, isPending: false }),
}));
import Patients from "./Patients";

describe("Pacientes: excluir por fora", () => {
  it("exclui um pela lixeira sem abrir o paciente", async () => {
    render(<MemoryRouter><Patients /></MemoryRouter>);
    fireEvent.click(screen.getByLabelText("Excluir Bruno"));
    expect(navigate).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Excluir" }));
    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(["b"]));
  });
  it("exclui vários selecionados", async () => {
    mutateAsync.mockClear();
    render(<MemoryRouter><Patients /></MemoryRouter>);
    fireEvent.click(screen.getByLabelText("Selecionar Ana"));
    fireEvent.click(screen.getByLabelText("Selecionar Carla"));
    expect(screen.getByText("2 selecionados")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Excluir selecionados/ }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Excluir 2 pacientes?")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Excluir" }));
    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(["a", "c"]));
    expect(navigate).not.toHaveBeenCalled();
  });
});
