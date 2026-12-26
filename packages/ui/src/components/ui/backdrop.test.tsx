import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useMotionScope } from "../../hooks/use-motion-scope.js";
import { Backdrop, BackdropContent, BackdropLayer, BackdropPause } from "./backdrop.js";
import { Section, SectionTitle } from "./section-parts.js";

const Probe = () => <i data-testid="probe">{String(useMotionScope()?.paused)}</i>;

describe("Backdrop", () => {
  it("hides the layers from assistive technology, and not the content", () => {
    const html = renderToString(
      <Backdrop>
        <BackdropLayer>
          <svg />
        </BackdropLayer>
        <BackdropContent>
          <h2>Mondays</h2>
        </BackdropContent>
      </Backdrop>,
    );
    const box = document.createElement("div");
    box.innerHTML = html;
    expect(box.querySelector("[data-slot=backdrop-layer]")).toHaveAttribute("aria-hidden", "true");
    expect(box.querySelector("[data-slot=backdrop-content]")).not.toHaveAttribute("aria-hidden");
  });

  it("is a scope of its own, which its button stops", () => {
    const onPausedChange = vi.fn();
    render(
      <Backdrop onPausedChange={onPausedChange}>
        <BackdropLayer>
          <Probe />
        </BackdropLayer>
        <BackdropPause className="m-2" />
      </Backdrop>,
    );
    expect(screen.getByRole("button")).toHaveClass("absolute", "m-2");
    fireEvent.click(screen.getByRole("button", { name: "Pause motion" }));
    expect(screen.getByTestId("probe")).toHaveTextContent("true");
    expect(onPausedChange).toHaveBeenCalledWith(true);
  });

  it("leaves another element's work to it: a Section keeps its name and its width", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Backdrop ref={ref} render={<Section separate />} className="mt-2">
        <SectionTitle>Mondays at seven</SectionTitle>
      </Backdrop>,
    );
    const section = screen.getByRole("region", { name: "Mondays at seven" });
    expect(ref.current).toBe(section);
    // Effects that follow the pointer look for this one.
    expect(section).toHaveAttribute("data-slot", "backdrop");
    expect(section).toHaveClass("mt-2", "isolate");
    expect(section.querySelector("[data-slot=container]")).not.toBeNull();
  });

  it("turns its colours with the surface, and clips unless it is fixed", () => {
    const { rerender } = render(<Backdrop surface="dark" data-testid="root" />);
    expect(screen.getByTestId("root")).toHaveClass("dark", "overflow-clip");
    rerender(<Backdrop surface="light" fixed data-testid="root" />);
    expect(screen.getByTestId("root")).toHaveClass("light");
    expect(screen.getByTestId("root")).not.toHaveClass("overflow-clip");
  });
});
