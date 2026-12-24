// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ColorField } from "./color-field";
import * as color from "./read-color";

vi.mock("./read-color", { spy: true });

const heard = vi.fn();
function Brand({ format }: { format: "hex" | "css" }) {
  const [value, setValue] = useState("#2351de");
  const change = (next: string) => {
    heard(next);
    setValue(next);
  };
  return <ColorField label="Brand colour" format={format} value={value} onValueChange={change} />;
}
const field = () => screen.getByRole("textbox", { name: "Brand colour" });
const picker = () => screen.getByLabelText<HTMLInputElement>("Brand colour, picker");
const type = (text: string) => fireEvent.change(field(), { target: { value: text } });

beforeEach(() => {
  heard.mockClear();
  vi.stubGlobal("CSS", { supports: (_: string, value: string) => /^(?:teal|#\w+)$/.test(value) });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.mocked(color.canvasTells).mockReturnValue(true);
  vi.mocked(color.paintedHex).mockImplementation((text) =>
    text === "teal" ? "#008080" : undefined,
  );
  // Its own calls go past the mocks above.
  vi.mocked(color.readHex).mockImplementation((text) =>
    text === "teal" ? color.paintedHex("teal") : /^#[\da-f]{6}$/.exec(text)?.[0],
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ColorField", () => {
  it("hands a name on as it is, or as a hex", () => {
    render(<Brand format="css" />);
    type("teal");
    expect(heard.mock.calls).toEqual([["teal"]]);
    expect(picker().value).toBe("#008080");
    cleanup();
    render(<Brand format="hex" />);
    type("teal");
    expect(heard).toHaveBeenLastCalledWith("#008080");
    // What was typed stays while the field has the focus.
    expect(field()).toHaveProperty("value", "teal");
    fireEvent.blur(field());
    expect(field()).toHaveProperty("value", "#008080");
  });

  it("keeps the last colour while the text is none, and says so", () => {
    render(<Brand format="hex" />);
    type("tea");
    expect(heard).not.toHaveBeenCalled();
    expect(picker().value).toBe("#2351de");
    expect(field().getAttribute("aria-invalid")).toBe("true");
    const described = field().getAttribute("aria-describedby")?.split(" ") ?? [];
    const text = described.map((id) => document.getElementById(id)?.textContent).join("");
    expect(text).toBe("That isn't a colour. Try #2351de, teal or oklch(0.6 0.2 30).");
  });

  it("says when the browser hides what a colour is", () => {
    vi.mocked(color.canvasTells).mockReturnValue(false);
    vi.mocked(color.paintedHex).mockReturnValue(undefined);
    render(<Brand format="hex" />);
    type("teal");
    expect(screen.getByText(/^This browser hides what colour that is\./)).toBeTruthy();
    cleanup();
    render(<Brand format="css" />);
    type("teal");
    expect(heard).toHaveBeenLastCalledWith("teal");
    expect(picker().value).toBe("#808080");
  });

  it("takes the picker's colours", () => {
    render(<Brand format="hex" />);
    fireEvent.input(picker(), { target: { value: "#e6ff00" } });
    expect(heard).toHaveBeenLastCalledWith("#e6ff00");
    expect(field()).toHaveProperty("value", "#e6ff00");
  });

  it("reads from left to right on every page, and has no accessibility violations", async () => {
    const { container } = render(<Brand format="hex" />);
    expect(field().getAttribute("dir")).toBe("ltr");
    const { violations } = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(violations.map(({ id }) => id)).toEqual([]);
  });
});
