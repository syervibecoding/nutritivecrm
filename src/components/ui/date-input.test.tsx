import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { DateInput, brToIso, isoToBr, maskBr } from "./date-input";

describe("DateInput", () => {
  it("converte e valida", () => {
    expect(isoToBr("2026-12-30")).toBe("30/12/2026");
    expect(brToIso("30/12/2026")).toBe("2026-12-30");
    expect(brToIso("31/02/2026")).toBeNull();
    expect(maskBr("30122026")).toBe("30/12/2026");
  });
  it("mostra dd/mm/aaaa e devolve aaaa-mm-dd ao digitar", () => {
    const onChange = vi.fn();
    render(<DateInput value="2026-12-29" onChange={onChange} />);
    const input = screen.getByPlaceholderText("dd/mm/aaaa") as HTMLInputElement;
    expect(input.value).toBe("29/12/2026");
    fireEvent.change(input, { target: { value: "05012027" } });
    expect(input.value).toBe("05/01/2027");
    expect(onChange).toHaveBeenLastCalledWith({ target: { value: "2027-01-05", name: undefined } });
  });
});
