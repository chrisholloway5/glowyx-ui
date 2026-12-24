import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, forwardRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { CodeFrame, type CodeFrameProps } from "./code-frame.js";

const Frame = forwardRef<HTMLDivElement, Partial<CodeFrameProps>>(function Frame(
  { lines = 84, ...props },
  ref,
) {
  return (
    <CodeFrame ref={ref} label="date.ts" lines={lines} {...props}>
      <pre>
        <code>{Array.from({ length: lines }, (_, index) => `line ${index + 1}`).join("\n")}</code>
      </pre>
    </CodeFrame>
  );
});

const frame = () => document.querySelector("[data-slot=code-frame]") as HTMLElement;
const box = () => document.querySelector("[data-slot=code-frame-box]") as HTMLElement;

describe("CodeFrame", () => {
  it("shows the first lines and a button for all", async () => {
    const onOpenChange = vi.fn();
    const { container } = render(<Frame maxLines={20} onOpenChange={onOpenChange} />);
    const button = screen.getByRole("button", { name: "Show all 84 lines" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveAttribute("aria-controls", box().id);
    expect(frame()).toHaveAttribute("data-folded");
    // They are in the page, for a selection that reaches into them and for the browser's search.
    expect(screen.getByText(/line 84/)).toBeInTheDocument();
    await expectNoA11yViolations(container);
    await userEvent.click(button);
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(frame()).not.toHaveAttribute("data-folded");
    expect(button).toHaveTextContent("Show less");
    await userEvent.click(button);
    expect(frame()).toHaveAttribute("data-folded");
  });

  it("hides no fewer than three lines", () => {
    const { rerender } = render(<Frame lines={22} maxLines={20} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(frame()).not.toHaveAttribute("data-folded");
    rerender(<Frame lines={23} maxLines={20} />);
    expect(screen.getByRole("button", { name: "Show all 23 lines" })).toBeInTheDocument();
  });

  it("shows one line at least while it is folded", () => {
    render(<Frame lines={10} maxLines={0} />);
    expect(frame()).toHaveAttribute("data-folded");
    expect(frame().style.getPropertyValue("--glowyx-code-frame-lines")).toBe("1");
  });

  it("opens when the browser goes to something in the hidden lines", () => {
    render(<Frame maxLines={20} />);
    box().scrollTop = 400;
    fireEvent.scroll(box());
    expect(frame()).not.toHaveAttribute("data-folded");
  });

  it("wraps its lines by a button that says whether it does", async () => {
    const onWrapChange = vi.fn();
    render(
      <Frame
        wrapToggle
        onWrapChange={onWrapChange}
        actions={<button type="button">Copy</button>}
      />,
    );
    const button = screen.getByRole("button", { name: "Wrap lines" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(onWrapChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(frame()).toHaveAttribute("data-wrap");
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
  });

  it("stays as its owner says", async () => {
    render(<Frame maxLines={20} open={false} wrap={false} wrapToggle />);
    await userEvent.click(screen.getByRole("button", { name: /^Show all/ }));
    await userEvent.click(screen.getByRole("button", { name: "Wrap lines" }));
    expect(frame()).toHaveAttribute("data-folded");
    expect(frame()).not.toHaveAttribute("data-wrap");
  });

  it("is folded in the server's HTML, forwards its ref and merges className last", () => {
    expect(renderToString(<Frame maxLines={20} />)).toContain("data-folded");
    const ref = createRef<HTMLDivElement>();
    render(
      <Frame ref={ref} className="text-xs/5" showLabel={(all) => `Alle ${all}`} maxLines={5} />,
    );
    expect(ref.current).toBe(frame());
    expect(frame()).toHaveClass("text-xs/5");
    expect(frame()).not.toHaveClass("text-[0.8125rem]/6");
    expect(screen.getByRole("button", { name: "Alle 84" })).toBeInTheDocument();
  });
});
