import { act, fireEvent, render, screen } from "@testing-library/react";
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

  it("remembers a pause under this name in the browser", () => {
    vi.useFakeTimers();
    const first = render(
      <Backdrop storageKey="backdrop-paused">
        <BackdropLayer>
          <Probe />
        </BackdropLayer>
        <BackdropPause />
      </Backdrop>,
    );
    expect(screen.getByTestId("probe")).toHaveTextContent("false");
    fireEvent.click(screen.getByRole("button", { name: "Pause motion" }));
    expect(screen.getByTestId("probe")).toHaveTextContent("true");
    // The browser is written to a little later, so that many presses are one write.
    act(() => {
      vi.advanceTimersByTime(200);
    });
    first.unmount();

    // The next visit starts where the last one left, without a press.
    render(
      <Backdrop storageKey="backdrop-paused">
        <BackdropLayer>
          <Probe />
        </BackdropLayer>
      </Backdrop>,
    );
    expect(screen.getByTestId("probe")).toHaveTextContent("true");
    vi.useRealTimers();
  });

  it("holds the effects still while paused is given, and lets them go on when it changes", () => {
    const onPausedChange = vi.fn();
    const { rerender } = render(
      <Backdrop paused onPausedChange={onPausedChange}>
        <BackdropLayer>
          <Probe />
        </BackdropLayer>
        <BackdropPause />
      </Backdrop>,
    );
    expect(screen.getByTestId("probe")).toHaveTextContent("true");
    fireEvent.click(screen.getByRole("button", { name: "Resume motion" }));
    expect(onPausedChange).toHaveBeenCalledWith(false);
    // Nothing of its own: only a new `paused` moves the effects.
    expect(screen.getByTestId("probe")).toHaveTextContent("true");
    rerender(
      <Backdrop paused={false} onPausedChange={onPausedChange}>
        <BackdropLayer>
          <Probe />
        </BackdropLayer>
        <BackdropPause />
      </Backdrop>,
    );
    expect(screen.getByTestId("probe")).toHaveTextContent("false");
  });

  it("stands still at first when defaultPaused is given", () => {
    render(
      <Backdrop defaultPaused>
        <BackdropLayer>
          <Probe />
        </BackdropLayer>
        <BackdropPause />
      </Backdrop>,
    );
    expect(screen.getByTestId("probe")).toHaveTextContent("true");
    expect(screen.getByRole("button", { name: "Resume motion" })).toBeDefined();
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
