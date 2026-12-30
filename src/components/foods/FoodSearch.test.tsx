import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { FoodSearch } from "./FoodSearch";
import type { Food } from "@/lib/nutrition/foods";

const foods: Food[] = [{ key: "taco:1", name: "Pão de queijo", category: "x", source: "TACO", unit: "g", nutrients: { kcal: 295, ptn: 3.6, cho: 38.5, lip: 14 } }];

describe("FoodSearch", () => {
  it("mostra os macros separados e fecha ao clicar fora", () => {
    vi.useFakeTimers();
    render(<div><FoodSearch foods={foods} onSelect={() => {}} /><p>fora</p></div>);
    fireEvent.change(screen.getByPlaceholderText(/Buscar alimento/), { target: { value: "queijo" } });
    act(() => { vi.advanceTimersByTime(250); });
    expect(screen.getByText("P 3,6")).toBeInTheDocument();
    expect(screen.getByText("L 14")).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByText("fora"));
    act(() => { vi.advanceTimersByTime(250); });
    expect(screen.queryByText("Pão de queijo")).toBeNull();
    expect((screen.getByPlaceholderText(/Buscar alimento/) as HTMLInputElement).value).toBe("");
    vi.useRealTimers();
  });
});
