import { act, render, screen } from "@testing-library/react";
import { interpolate, wcagContrast } from "culori";
import { version } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { triggerIntersection } from "../../../test/observers.js";
import { defaultThemeCss } from "../../../test/themes.js";
import { MotionScopeContext } from "../../hooks/use-motion-scope.js";
import { GradientText } from "./gradient-text.js";

function setVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

/** `--name: value;` pairs inside `selector { … }` of the default theme. */
function themeTokens(selector: string): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const block =
    new RegExp(`(?:^|[\\s}])${escaped}\\s*\\{([^}]*)\\}`).exec(defaultThemeCss)?.[1] ?? "";
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2]]),
  );
}

function colorsOf(el: HTMLElement): string {
  return el.style.getPropertyValue("--glowyx-gradient-text-colors");
}

const palette = ["#a00", "#0a0", "#00a"] as const;

/** Checked by tsc, never rendered. */
export function TypeChecks() {
  return <GradientText colors={palette}>brilliant</GradientText>;
}

describe("GradientText", () => {
  afterEach(() => {
    Reflect.deleteProperty(document, "visibilityState");
  });

  // React 19 only: it hoists <style precedence> into <head>. React 18 leaves the
  // <style> where it was rendered, so the strict textContent check cannot hold there.
  it.skipIf(Number(version.split(".")[0]) < 19)(
    "keeps the words as ordinary text for screen readers",
    () => {
      const { container } = render(
        <p>
          Build something <GradientText>brilliant</GradientText>
        </p>,
      );
      // Exactly the words: the effect's <style> is hoisted to <head>, not left in the text.
      expect(container.querySelector("p")?.textContent).toBe("Build something brilliant");
      expect(screen.getByText("brilliant").tagName).toBe("SPAN");
    },
  );

  it("keeps the words as ordinary text apart from the style element, on any React", () => {
    const { container } = render(
      <p>
        Build something <GradientText>brilliant</GradientText>
      </p>,
    );
    const copy = container.querySelector("p")?.cloneNode(true) as HTMLElement;
    for (const style of copy.querySelectorAll("style")) style.remove();
    const words = copy.textContent;
    expect(words).toBe("Build something brilliant");
    expect(screen.getByText("brilliant").tagName).toBe("SPAN");
  });

  // The gradient is painted inside the box alone.
  it("has room for slanted letters, which a class can take away", () => {
    const { rerender } = render(<GradientText data-testid="g">x</GradientText>);
    const root = () => screen.getByTestId("g");
    const margins = () => [...root().classList].filter((name) => /^-?m[a-z]-/.test(name));
    expect(root()).toHaveClass("px-[0.22em]");
    expect(margins()).toEqual(["-ms-[0.22em]", "me-[var(--glowyx-gradient-text-end,-0.22em)]"]);
    rerender(
      <GradientText data-testid="g" className="mx-0 px-0">
        x
      </GradientText>,
    );
    expect(margins()).toEqual(["mx-0"]);
  });

  it("defaults to the cobalt and coral glow tokens with fallbacks, looping back to the first", () => {
    render(<GradientText data-testid="g">x</GradientText>);
    expect(colorsOf(screen.getByTestId("g"))).toMatch(
      /^color-mix\(in oklab, var\(--glow-1, .+\) 70%, var\(--foreground, .+\)\), color-mix\(in oklab, var\(--glow-2, .+\) 70%, var\(--foreground, .+\)\), color-mix\(in oklab, var\(--glow-1, .+\) 70%, var\(--foreground, .+\)\)$/,
    );
  });

  it("keeps its default colours at 4.5:1 or more on the default background in both modes", () => {
    render(<GradientText data-testid="g">x</GradientText>);
    const value = colorsOf(screen.getByTestId("g"));
    for (const [mode, tokens] of [
      ["light", themeTokens(":root")],
      ["dark", themeTokens(".dark")],
    ] as const) {
      const resolved = value.replace(/var\(--([\w-]+), oklch\([^)]*\)\)/g, (_, name: string) => {
        const token = tokens[name];
        if (!token) throw new Error(`--${name} missing from tokens.css`);
        return token;
      });
      const mixes = [
        ...resolved.matchAll(/color-mix\(in oklab, (oklch\([^)]*\)) (\d+)%, (oklch\([^)]*\))\)/g),
      ];
      expect(mixes).toHaveLength(3);
      for (const [, glow, percent, ink] of mixes) {
        const colour = interpolate([glow ?? "", ink ?? ""], "oklab")(1 - Number(percent) / 100);
        const ratio = wcagContrast(colour, tokens.background ?? "");
        expect(ratio, `${glow} in ${mode} mode`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("uses custom colours", () => {
    render(
      <GradientText data-testid="g" colors={["red", "blue"]}>
        x
      </GradientText>,
    );
    expect(colorsOf(screen.getByTestId("g"))).toBe("red, blue, red");
  });

  it("takes the seconds for one pass from duration, 6 by default", () => {
    render(
      <>
        <GradientText data-testid="default">x</GradientText>
        <GradientText data-testid="slow" duration={8}>
          x
        </GradientText>
      </>,
    );
    const seconds = (id: string) =>
      screen.getByTestId(id).style.getPropertyValue("--glowyx-gradient-text-duration");
    // Left to the styles, so that a variable set around it counts.
    expect(seconds("default")).toBe("");
    expect(document.head.innerHTML + document.body.innerHTML).toContain(
      "var(--glowyx-gradient-text-duration,6s)",
    );
    expect(seconds("slow")).toBe("8s");
  });

  it("stays paused while paused is set, and goes on when it isn't", () => {
    const { rerender } = render(
      <GradientText data-testid="g" paused>
        x
      </GradientText>,
    );
    const el = screen.getByTestId("g");
    act(() => triggerIntersection(el, true));
    expect(el).toHaveAttribute("data-paused");
    rerender(<GradientText data-testid="g">x</GradientText>);
    expect(el).not.toHaveAttribute("data-paused");
    rerender(
      <GradientText data-testid="g" paused>
        x
      </GradientText>,
    );
    expect(el).toHaveAttribute("data-paused");
  });

  it("is held with the part of the page around it", () => {
    const scoped = (paused: boolean) => (
      <MotionScopeContext.Provider value={{ paused, setPaused() {} }}>
        <GradientText data-testid="g">x</GradientText>
      </MotionScopeContext.Provider>
    );
    const { rerender } = render(scoped(true));
    const el = screen.getByTestId("g");
    act(() => triggerIntersection(el, true));
    expect(el).toHaveAttribute("data-paused");
    rerender(scoped(false));
    expect(el).not.toHaveAttribute("data-paused");
  });

  it("goes on when render puts the words in another element", () => {
    const { rerender } = render(<GradientText data-testid="g">x</GradientText>);
    act(() => triggerIntersection(screen.getByTestId("g"), true));
    rerender(
      <GradientText data-testid="g" render={<strong />}>
        x
      </GradientText>,
    );
    const el = screen.getByTestId("g");
    expect(el.tagName).toBe("STRONG");
    act(() => triggerIntersection(el, false));
    expect(el).toHaveAttribute("data-paused");
    act(() => triggerIntersection(el, true));
    expect(el).not.toHaveAttribute("data-paused");
  });

  it("pauses off-screen and while the tab is hidden", () => {
    render(<GradientText data-testid="g">x</GradientText>);
    const el = screen.getByTestId("g");
    expect(el).toHaveAttribute("data-paused");
    act(() => triggerIntersection(el, true));
    expect(el).not.toHaveAttribute("data-paused");
    act(() => setVisibility("hidden"));
    expect(el).toHaveAttribute("data-paused");
  });

  it("moves only for readers who haven't asked for less motion", () => {
    render(<GradientText>x</GradientText>);
    const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("\n");
    expect(css.split("animation:")).toHaveLength(2);
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\)\{\[data-glowyx-gradient-text\]\{animation:/,
    );
  });

  // React 18 escapes & < > " ' in a server-rendered <style>, and browsers do not decode them
  // there: the rules would break and the text would not match on hydration.
  it("keeps its CSS free of characters React 18 escapes", () => {
    render(<GradientText>x</GradientText>);
    const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("\n");
    expect(css).toContain("@keyframes glowyx-gradient-text-pan");
    expect(css).not.toMatch(/[&<>"']/);
  });

  it("marks itself as ours with the class glowyx, before the caller's own", () => {
    render(<GradientText className="italic">brilliant</GradientText>);
    expect(screen.getByText("brilliant").classList[0]).toBe("glowyx");
    expect(screen.getByText("brilliant")).toHaveClass("italic");
  });

  it("has no data-slot, as styles.css takes the size and weight off a heading that has one", () => {
    render(<GradientText render={<h1 />}>Ship it</GradientText>);
    expect(screen.getByRole("heading", { name: "Ship it" })).not.toHaveAttribute("data-slot");
  });

  it("server-renders without touching window", () => {
    expect(() => renderToString(<GradientText>x</GradientText>)).not.toThrow();
  });
});
