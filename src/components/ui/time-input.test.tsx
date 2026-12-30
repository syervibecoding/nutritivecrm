import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { TimeInput, normalizeTime } from "./time-input";
import { tacoMeasures } from "@/lib/nutrition/householdMeasures";

describe("horário das refeições", () => {
  it("entende formas comuns de digitar", () => {
    expect(normalizeTime("9")).toBe("09:00");
    expect(normalizeTime("09")).toBe("09:00");
    expect(normalizeTime("930")).toBe("09:30");
    expect(normalizeTime("0930")).toBe("09:30");
    expect(normalizeTime("21h")).toBe("21:00");
    expect(normalizeTime("7h30")).toBe("07:30");
    expect(normalizeTime("12:30")).toBe("12:30");
    expect(normalizeTime("25")).toBeNull();
    expect(normalizeTime("9:75")).toBeNull();
  });
  it("completa ao sair do campo", () => {
    const onChange = vi.fn();
    render(<TimeInput value="" onChange={onChange} />);
    const input = screen.getByLabelText("Horário") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "9" } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith("09:00");
    expect(input.value).toBe("09:00");
  });
});

describe("medidas caseiras da TACO", () => {
  it("ovo de galinha entra como unidade de 50 g", () => {
    expect(tacoMeasures(489)?.[0]).toEqual({ name: "unidade", grams: 50 });
    expect(tacoMeasures(99999)).toBeUndefined();
  });
});
