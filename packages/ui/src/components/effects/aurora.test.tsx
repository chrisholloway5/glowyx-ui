import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { setReducedMotion, triggerIntersection } from "../../../test/observers.js";
import { Aurora } from "./aurora.js";

function setVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

function layers(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>("[data-aurora-layer]")];
}

const palette = ["#a00", "#0a0", "#00a"] as const;

/** Checked by tsc, never rendered. */
export function TypeChecks() {
  return (
    <>
      <Aurora colors={palette} />
      {/* @ts-expect-error one colour for each of the three layers */}
      <Aurora colors={["#a00", "#0a0"]} />
    </>
  );
}

describe("Aurora", () => {
  afterEach(() => {
    Reflect.deleteProperty(document, "visibilityState");
  });

  it("is decorative: hidden from assistive tech and ignores the pointer", () => {
    render(<Aurora data-testid="a" />);
    const a = screen.getByTestId("a");
    expect(a).toHaveAttribute("aria-hidden", "true");
    expect(a.className).toContain("pointer-events-none");
  });

  it("draws three layers in the glow colours by default, with fallbacks", () => {
    render(<Aurora data-testid="a" />);
    const all = layers(screen.getByTestId("a"));
    expect(all).toHaveLength(3);
    all.forEach((layer, i) => {
      expect(layer.style.getPropertyValue("--glowyx-aurora-color")).toMatch(
        new RegExp(`^var\\(--glow-${i + 1}, oklch\\(.+\\)\\)$`),
      );
    });
  });

  // Its root is aria-hidden, so content inside it would vanish for screen readers too.
  it("takes no children and keeps its layers if given some", () => {
    // @ts-expect-error Aurora sits beside the content it lights, never around it.
    render(<Aurora data-testid="a">Hello</Aurora>);
    const a = screen.getByTestId("a");
    expect(layers(a)).toHaveLength(3);
    expect(a).not.toHaveTextContent("Hello");
  });

  it("uses custom colours", () => {
    render(<Aurora data-testid="a" colors={["red", "green", "blue"]} />);
    const colours = layers(screen.getByTestId("a")).map((l) =>
      l.style.getPropertyValue("--glowyx-aurora-color"),
    );
    expect(colours).toEqual(["red", "green", "blue"]);
  });

  it("is paused until it scrolls into view", () => {
    render(<Aurora data-testid="a" />);
    const a = screen.getByTestId("a");
    expect(a).toHaveAttribute("data-paused");
    act(() => triggerIntersection(a, true));
    expect(a).not.toHaveAttribute("data-paused");
  });

  it("pauses while the tab is hidden", () => {
    render(<Aurora data-testid="a" />);
    const a = screen.getByTestId("a");
    act(() => triggerIntersection(a, true));
    act(() => setVisibility("hidden"));
    expect(a).toHaveAttribute("data-paused");
  });

  it("only drifts when the user has not asked for reduced motion", () => {
    setReducedMotion(true);
    render(<Aurora />);
    const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("\n");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\)\{[^@]*animation:glowyx-aurora-drift/,
    );
    expect(css).toContain("@keyframes glowyx-aurora-drift");
  });

  // React 18 escapes & < > " ' in a server-rendered <style>, and browsers do not decode them
  // there: the rules would break and the text would not match on hydration.
  it("keeps its CSS free of characters React 18 escapes", () => {
    render(<Aurora />);
    const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("\n");
    expect(css).toContain("@keyframes glowyx-aurora-drift");
    expect(css).not.toMatch(/[&<>"']/);
  });

  it("scales layer durations with speed", () => {
    render(<Aurora data-testid="a" speed={2} />);
    const [first] = layers(screen.getByTestId("a"));
    expect(first?.style.getPropertyValue("--glowyx-aurora-duration")).toBe("10s");
  });

  it.each([0, -1, Number.NaN])("holds still at speed %s", (speed) => {
    render(<Aurora data-testid="a" speed={speed} />);
    const a = screen.getByTestId("a");
    act(() => triggerIntersection(a, true));
    expect(a).toHaveAttribute("data-paused");
    // Still a real time, so the light rests on a frame of its drift.
    expect(layers(a)[0]?.style.getPropertyValue("--glowyx-aurora-duration")).toBe("20s");
  });

  it("keeps its pace when speed goes to 0, so the light stops where it is", () => {
    const { rerender } = render(<Aurora data-testid="a" speed={2} />);
    const a = screen.getByTestId("a");
    const duration = () => layers(a)[0]?.style.getPropertyValue("--glowyx-aurora-duration");
    act(() => triggerIntersection(a, true));
    rerender(<Aurora data-testid="a" speed={0} />);
    expect(a).toHaveAttribute("data-paused");
    // Another duration would move the light to another place.
    expect(duration()).toBe("10s");
    rerender(<Aurora data-testid="a" speed={4} />);
    expect(a).not.toHaveAttribute("data-paused");
    expect(duration()).toBe("5s");
  });

  it("stays paused while paused is set, and goes on at its own speed when it isn't", () => {
    const { rerender } = render(<Aurora data-testid="a" speed={2} paused />);
    const a = screen.getByTestId("a");
    const duration = () => layers(a)[0]?.style.getPropertyValue("--glowyx-aurora-duration");
    act(() => triggerIntersection(a, true));
    expect(a).toHaveAttribute("data-paused");
    // The same duration in both states: another one would move the light to another place.
    expect(duration()).toBe("10s");
    rerender(<Aurora data-testid="a" speed={2} />);
    expect(a).not.toHaveAttribute("data-paused");
    expect(duration()).toBe("10s");
  });

  it("sets the blur radius", () => {
    render(<Aurora data-testid="a" blur={40} />);
    expect(screen.getByTestId("a").style.getPropertyValue("--glowyx-aurora-blur")).toBe("40px");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Aurora ref={ref} data-testid="a" className="opacity-50" />);
    const a = screen.getByTestId("a");
    expect(ref.current).toBe(a);
    expect(a.className).toContain("opacity-50");
  });

  it("marks itself as ours with the class glowyx, before the caller's own", () => {
    render(<Aurora data-testid="a" className="opacity-50" />);
    const a = screen.getByTestId("a");
    expect(a).not.toHaveAttribute("data-slot");
    expect(a.classList[0]).toBe("glowyx");
    expect(a).toHaveClass("opacity-50");
  });

  it("server-renders paused without touching window", () => {
    expect(renderToString(<Aurora />)).toContain("data-paused");
  });
});
