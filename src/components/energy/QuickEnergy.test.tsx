import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QuickEnergy } from "./QuickEnergy";

describe("QuickEnergy", () => {
  it("calcula pela Mifflin com atividade sedentária e aplica a meta", () => {
    const onUse = vi.fn();
    render(<QuickEnergy sex="feminino" age={30} weightKg={60} heightCm={165} onUse={onUse} />);
    // TMB = 600 + 1031,25 - 150 - 161 = 1320; GET = 1320 × 1,2 = 1584
    expect(screen.getByText("1.584 kcal")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Usar"));
    expect(onUse).toHaveBeenCalledWith(1584, expect.stringContaining("Mifflin"));
  });
  it("avisa quando falta peso", () => {
    render(<QuickEnergy sex="feminino" age={30} onUse={() => {}} />);
    expect(screen.getByText("Informe peso e altura.")).toBeInTheDocument();
  });
});
