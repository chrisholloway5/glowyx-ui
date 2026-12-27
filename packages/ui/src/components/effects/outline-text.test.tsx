import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  MockIntersectionObserver,
  setAnimations,
  triggerIntersection,
} from "../../../test/observers.js";
import { OutlineText, type OutlineTextProps } from "./outline-text.js";

testEffectContract({
  slug: "outline-text",
  render: (props) => (
    <OutlineText fill="view" {...props}>
      Harbour
    </OutlineText>
  ),
});

const word = () => screen.getByText("Harbour");
const own = (name: string) => word().style.getPropertyValue(`--glowyx-outline-text-${name}`);
const layers = () => [...word().querySelectorAll("[data-outline-text-layer]")];
const show = (props: OutlineTextProps = {}) =>
  render(<OutlineText {...props}>Harbour</OutlineText>);
const sentCss = (props: OutlineTextProps) =>
  [
    ...renderToString(<OutlineText {...props}>Harbour</OutlineText>).matchAll(
      /<style[^>]*>([\s\S]*?)<\/style>/g,
    ),
  ]
    .map((found) => found[1])
    .join("");

describe("OutlineText", () => {
  it("is one inline element with nothing else in it when nothing fills it", () => {
    const { container } = show();
    expect(word().childElementCount).toBe(0);
    expect(word()).not.toHaveClass("inline-block");
    expect(container).toHaveTextContent(/^Harbour$/);
    expect(sentCss({})).toBe("");
  });

  it("holds the words once: the ink is printed from an attribute and hidden from assistive tech", () => {
    render(<OutlineText fill="hover">{["Pier ", 7]}</OutlineText>);
    const root = screen.getByText("Pier 7");
    const ink = root.querySelectorAll("[data-outline-text-layer]");
    expect(ink).toHaveLength(2);
    for (const layer of ink) {
      expect(layer).toHaveAttribute("data-text", "Pier 7");
      expect(layer).toHaveAttribute("aria-hidden", "true");
      expect(layer).toBeEmptyDOMElement();
    }
  });

  it("starts empty where something has to happen first, and full where it runs by itself", () => {
    const { rerender } = show({ fill: "hover" });
    expect(word()).toHaveAttribute("data-empty");
    for (const fill of ["view", "scroll", "pointer"] as const) {
      rerender(<OutlineText fill={fill}>Harbour</OutlineText>);
      expect(word(), fill).not.toHaveAttribute("data-empty");
    }
  });

  it.each(["none", "hover"] as const)("filled holds the ink in, with fill=%s", (fill) => {
    const { rerender } = show({ fill, filled: false });
    expect(word()).toHaveAttribute("data-empty");
    expect(layers()).toHaveLength(2);
    rerender(
      <OutlineText fill={fill} filled>
        Harbour
      </OutlineText>,
    );
    expect(word()).not.toHaveAttribute("data-empty");
    expect(word()).toHaveAttribute("data-filled");
  });

  it("filled needs no reveal and follows no pointer", () => {
    const { rerender } = show({ fill: "view", filled: true });
    expect(MockIntersectionObserver.instances.size).toBe(0);
    expect(word()).not.toHaveAttribute("data-reveal");
    rerender(
      <OutlineText fill="pointer" filled>
        Harbour
      </OutlineText>,
    );
    expect(word()).not.toHaveAttribute("data-following");
    rerender(<OutlineText fill="pointer">Harbour</OutlineText>);
    expect(word()).toHaveAttribute("data-following");
    expect(layers(), "no edge runs through the light of a pointer").toHaveLength(1);
  });

  it("waits off the screen, runs when it is seen, and once", () => {
    setAnimations([
      {
        animationName: "glowyx-outline-text-run",
        effect: { getComputedTiming: () => ({ endTime: 800 }) } as AnimationEffect,
      },
    ]);
    show({ fill: "view" });
    act(() => triggerIntersection(word(), false));
    expect(word()).toHaveAttribute("data-reveal", "armed");
    act(() => triggerIntersection(word(), true));
    expect(word()).toHaveAttribute("data-reveal", "playing");
    fireEvent.animationEnd(layers()[0] as Element);
    expect(word()).toHaveAttribute("data-reveal", "done");
    act(() => triggerIntersection(word(), false));
    expect(word()).toHaveAttribute("data-reveal", "done");
  });

  it("draws the line twice as wide where the inside covers half of it, and once where nothing does", () => {
    const { rerender } = show();
    expect(own("stroke")).toBe("calc(var(--glowyx-outline-text-line,max(1px,0.02em)) * 2)");
    rerender(<OutlineText thickness="thick">Harbour</OutlineText>);
    expect(own("stroke")).toBe("calc(var(--glowyx-outline-text-line,max(1px,0.04em)) * 2)");
    rerender(<OutlineText surface="transparent">Harbour</OutlineText>);
    expect(own("stroke")).toBe("calc(var(--glowyx-outline-text-line,max(1px,0.02em)) * 1)");
    expect(own("surface")).toBe("transparent");
  });

  it("takes the page's background inside, and the text's colour for the line, until told otherwise", () => {
    const { rerender } = show();
    expect(own("surface")).toContain("--background");
    expect(word().style.color).toBe("");
    rerender(
      <OutlineText surface="var(--card)" color="rebeccapurple">
        Harbour
      </OutlineText>,
    );
    expect(own("surface")).toBe("var(--card)");
    expect(word().style.color).toBe("rebeccapurple");
  });

  it("sends the hover's CSS only with a word that needs it, and in a form React 18 can send", () => {
    expect(sentCss({ fill: "view" })).not.toContain(":hover");
    const css = sentCss({ fill: "hover" });
    expect(css).toContain(":focus-visible");
    expect(css).not.toMatch(/[&<>"']/);
  });

  it("makes no layer of nothing", () => {
    const { container } = render(<OutlineText fill="view">{""}</OutlineText>);
    expect(container.querySelector("[data-outline-text-layer]")).toBeNull();
  });
});
