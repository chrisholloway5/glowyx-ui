import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, render, screen } from "@testing-library/react";
import { clampRgb, interpolate, wcagContrast } from "culori";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion } from "../../../test/observers.js";
import { cardClasses } from "../../lib/card-classes.js";
import { SpotlightCard } from "./spotlight-card.js";

testEffectContract({
  slug: "spotlight-card",
  render: (props) => <SpotlightCard {...props}>Fast</SpotlightCard>,
});

describe("Spotlight Card", () => {
  const boxes: Record<string, DOMRect> = {
    a: new DOMRect(100, 100, 200, 100),
    b: new DOMRect(324, 100, 200, 100),
  };
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      return boxes[this.id] ?? new DOMRect();
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function settle(): void {
    for (let i = 0; vi.getTimerCount() > 0 && i < 300; i++) vi.advanceTimersByTime(16);
  }
  const move = (clientX: number, clientY: number, pointerType = "mouse") =>
    document.body.dispatchEvent(
      new PointerEvent("pointermove", { bubbles: true, clientX, clientY, pointerType }),
    );
  const root = (id: string) => document.getElementById(id) as HTMLElement;
  const property = (id: string, name: string) =>
    root(id)
      .querySelector<HTMLElement>("[data-spotlight-card-light]")
      ?.style.getPropertyValue(`--glowyx-spotlight-card-${name}`) ?? "";
  const read = (id: string, name: string) => Number.parseFloat(property(id, name) || "0");

  it("is a Card", () => {
    render(<SpotlightCard id="a">Fast</SpotlightCard>);
    expect(root("a")).toHaveAttribute("data-slot", "card");
    expect(root("a")).toHaveClass(...cardClasses.split(" "));
  });

  it.each([
    { given: ["red"], used: ["red", "red", "red"] },
    { given: ["red", "blue"], used: ["red", "blue", "blue"] },
    { given: ["red", "blue", "lime", "pink"], used: ["red", "blue", "lime"] },
  ])("takes the colours $given", ({ given, used }) => {
    render(
      <SpotlightCard id="a" colors={given}>
        Fast
      </SpotlightCard>,
    );
    const own = (n: number) =>
      root("a").style.getPropertyValue(`--glowyx-spotlight-card-color-${n}`);
    expect([own(1), own(2), own(3)]).toEqual(used);
  });

  it("hides the theme's three glows when it is given no colours", () => {
    render(
      <SpotlightCard id="a" colors={[]}>
        Fast
      </SpotlightCard>,
    );
    for (const n of [1, 2, 3])
      expect(root("a").style.getPropertyValue(`--glowyx-spotlight-card-color-${n}`)).toContain(
        `--glow-${n}`,
      );
  });

  it("lights two cards from one pointer", () => {
    render(
      <>
        <SpotlightCard id="a">One</SpotlightCard>
        <SpotlightCard id="b">Two</SpotlightCard>
      </>,
    );
    move(312, 150);
    settle();
    expect([read("a", "x"), read("a", "y"), read("a", "light")]).toEqual([212, 50, 1]);
    expect([read("b", "x"), read("b", "y"), read("b", "light")]).toEqual([-12, 50, 1]);
    move(1000, 150);
    settle();
    expect([read("a", "light"), read("b", "light")]).toEqual([0, 0]);
    expect(property("a", "x")).toBe("");
  });

  it("begins where its light would first touch the card", () => {
    render(
      <SpotlightCard id="a" size={50}>
        Fast
      </SpotlightCard>,
    );
    move(351, 150);
    settle();
    expect(read("a", "light")).toBe(0);
    move(349, 150);
    settle();
    expect(read("a", "light")).toBe(1);
  });

  it.each([
    { given: { size: 5000, intensity: 3 }, size: "1000px", intensity: "1" },
    { given: { size: -1, intensity: -1 }, size: "1px", intensity: "0" },
    { given: { size: Number.NaN, intensity: Number.NaN }, size: "220px", intensity: "0.14" },
  ])("holds $given to its ranges", ({ given, size, intensity }) => {
    render(
      <SpotlightCard id="a" {...given}>
        Fast
      </SpotlightCard>,
    );
    const own = (name: string) =>
      root("a").style.getPropertyValue(`--glowyx-spotlight-card-${name}`);
    expect([own("size"), own("intensity")]).toEqual([size, intensity]);
  });

  it("follows keyboard focus inside it, and not a click on a button", () => {
    render(
      <SpotlightCard id="a">
        <button type="button">Open</button>
      </SpotlightCard>,
    );
    const button = screen.getByRole("button");
    let visible = false;
    vi.spyOn(button, "matches").mockImplementation((s) =>
      s === ":focus-visible" ? visible : Element.prototype.matches.call(button, s),
    );
    for (const [name, value] of Object.entries({
      offsetLeft: 24,
      offsetTop: 40,
      offsetWidth: 80,
      offsetHeight: 20,
    }))
      Object.defineProperty(button, name, { value });
    move(150, 120);
    settle();
    act(() => button.focus());
    settle();
    expect([read("a", "x"), read("a", "y")]).toEqual([50, 20]);
    act(() => button.blur());
    visible = true;
    act(() => button.focus());
    settle();
    expect([read("a", "x"), read("a", "y"), read("a", "light")]).toEqual([64, 50, 1]);
  });

  it("ignores a finger, and follows nobody under reduced motion", () => {
    render(<SpotlightCard id="a">Fast</SpotlightCard>);
    move(150, 120, "touch");
    settle();
    expect(read("a", "light")).toBe(0);
    act(() => setReducedMotion(true));
    move(150, 120);
    settle();
    expect(read("a", "light")).toBe(0);
    expect(root("a")).not.toHaveAttribute("data-following");
  });
});

describe("text on Spotlight Card's light", () => {
  const tokens = readFileSync(join(import.meta.dirname, "../../styles/tokens.css"), "utf8");
  const [light = "", dark = ""] = tokens.split(":host(.dark)");
  const token = (mode: string, name: string) =>
    new RegExp(`--${name}: ([^;]+);`).exec(mode)?.[1] ?? "";

  // 0.2 is what the docs allow under text.
  it.each([
    { name: "light", mode: light, intensity: undefined },
    { name: "dark", mode: dark, intensity: undefined },
    { name: "light", mode: light, intensity: 0.2 },
    { name: "dark", mode: dark, intensity: 0.2 },
  ])("keeps 4.5:1 in $name mode at an intensity of $intensity", ({ mode, intensity }) => {
    render(
      <SpotlightCard data-testid="card" intensity={intensity}>
        Text
      </SpotlightCard>,
    );
    const strength = Number(
      screen.getByTestId("card").style.getPropertyValue("--glowyx-spotlight-card-intensity"),
    );
    for (const glow of ["glow-1", "glow-2", "glow-3"]) {
      const lit = interpolate(
        [token(mode, "card"), clampRgb(token(mode, glow)) ?? ""],
        "rgb",
      )(strength);
      const ratio = wcagContrast(token(mode, "muted-foreground"), lit);
      expect(ratio, glow).toBeGreaterThanOrEqual(4.5);
    }
  });
});
