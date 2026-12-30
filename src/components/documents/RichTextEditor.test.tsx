import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { RichTextEditor, type RichTextEditorHandle } from "./RichTextEditor";

describe("RichTextEditor", () => {
  it("mostra o valor, emite ao digitar e insere no fim sem cursor", () => {
    const onChange = vi.fn();
    const ref = createRef<RichTextEditorHandle>();
    const { getByRole, rerender } = render(<RichTextEditor ref={ref} value="<p>Oi</p>" onChange={onChange} />);
    const box = getByRole("textbox");
    expect(box.innerHTML).toBe("<p>Oi</p>");
    box.innerHTML = "<p>Oi mundo</p>";
    fireEvent.input(box);
    expect(onChange).toHaveBeenLastCalledWith("<p>Oi mundo</p>");
    ref.current!.insertHtml("<p>Ana</p>");
    expect(onChange).toHaveBeenLastCalledWith("<p>Oi mundo</p><p>Ana</p>");
    rerender(<RichTextEditor ref={ref} value="<p>Modelo</p>" onChange={onChange} />);
    expect(box.innerHTML).toBe("<p>Modelo</p>");
  });
});
