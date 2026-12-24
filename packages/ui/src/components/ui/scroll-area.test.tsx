import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { ScrollArea, type ScrollAreaProps } from "./scroll-area.js";

const releases = Array.from({ length: 30 }, (_, index) => `Release ${index + 1}`);

function Example(props: ScrollAreaProps) {
  return (
    <ScrollArea className="h-40" {...props}>
      {releases.map((name) => (
        <p key={name}>{name}</p>
      ))}
    </ScrollArea>
  );
}

const slots = (container: HTMLElement) =>
  [...container.querySelectorAll("[data-slot]")].map((element) =>
    element.getAttribute("data-slot"),
  );

describe("ScrollArea", () => {
  it("renders its children inside the scrolling viewport", () => {
    const { container } = render(<Example />);
    const viewport = container.querySelector<HTMLElement>("[data-slot=scroll-area-viewport]");
    expect(viewport?.querySelector("[data-slot=scroll-area-content]")).toContainElement(
      screen.getByText("Release 1"),
    );
    expect(viewport?.style.overflow).toBe("scroll");
  });

  it("holds the hidden inputs among its content, so they scroll with the rest", () => {
    const { container } = render(<Example />);
    expect(container.querySelector("[data-slot=scroll-area-content]")).toHaveClass(
      holdHiddenInputs,
    );
  });

  it("gives viewportRef the scrolling element", () => {
    const viewportRef = createRef<HTMLDivElement>();
    const { container } = render(<Example viewportRef={viewportRef} />);
    expect(viewportRef.current).toBe(container.querySelector("[data-slot=scroll-area-viewport]"));
  });

  it("calls onScroll as the viewport scrolls", () => {
    const scrolled = vi.fn();
    const { container } = render(
      <Example
        onScroll={(event) => scrolled(event.currentTarget, event.currentTarget.scrollTop)}
      />,
    );
    const viewport = container.querySelector("[data-slot=scroll-area-viewport]") as HTMLElement;
    viewport.scrollTop = 200;
    fireEvent.scroll(viewport);
    expect(scrolled.mock.calls).toEqual([[viewport, 200]]);
  });

  it("keeps the viewport out of the Tab order while nothing overflows", () => {
    const { container } = render(<Example />);
    expect(container.querySelector("[data-slot=scroll-area-viewport]")).toHaveAttribute(
      "tabindex",
      "-1",
    );
  });

  it("gives its name to the viewport, which takes the focus", () => {
    const { container } = render(
      <>
        <h2 id="releases">All releases</h2>
        <Example aria-label="Releases" />
        <Example aria-labelledby="releases" />
        <Example />
      </>,
    );
    const viewports = container.querySelectorAll("[data-slot=scroll-area-viewport]");
    expect(screen.getByRole("region", { name: "Releases" })).toBe(viewports[0]);
    expect(screen.getByRole("region", { name: "All releases" })).toBe(viewports[1]);
    expect(viewports[2]).not.toHaveAttribute("role");
    const root = container.querySelector("[data-slot=scroll-area]");
    expect(root).not.toHaveAttribute("aria-label");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    // ScrollArea itself takes the ref: a function component gets no ref prop before React 19.
    const { container } = render(
      <ScrollArea ref={ref} className="h-72 max-w-xs">
        Release 1
      </ScrollArea>,
    );
    const root = container.querySelector("[data-slot=scroll-area]");
    expect(ref.current).toBe(root);
    expect(root).toHaveClass("relative", "flex", "min-h-0", "flex-col", "h-72", "max-w-xs");
  });

  it("puts data-slot on every part", () => {
    const { container } = render(<Example />);
    // jsdom measures no overflow, so Base UI draws no scrollbar, thumb or corner.
    expect(slots(container)).toEqual([
      "scroll-area",
      "scroll-area-viewport",
      "scroll-area-content",
    ]);
  });

  it("server-renders without touching window", () => {
    const html = renderToString(<Example />);
    expect(html).toContain("Release 1");
    expect(html).toContain('data-slot="scroll-area-viewport"');
  });

  it("has no axe violations", async () => {
    render(<Example />);
    await expectNoA11yViolations(document.body);
  });
});
