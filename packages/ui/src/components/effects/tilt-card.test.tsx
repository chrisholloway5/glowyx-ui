import { act, render, screen } from "@testing-library/react";
import { clampRgb, interpolate, wcagContrast } from "culori";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultClasses } from "../../../test/default-classes.js";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion } from "../../../test/observers.js";
import { defaultThemeCss } from "../../../test/themes.js";
import { cardClasses } from "../../lib/card-classes.js";
import { CardContent, CardHeader } from "../ui/card.js";
import { TiltCard } from "./tilt-card.js";

testEffectContract({
  slug: "tilt-card",
  render: (props) => <TiltCard {...props}>Team plan</TiltCard>,
});

describe("Tilt Card", () => {
  const sized = (width: number, height: number) =>
    vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue(new DOMRect(100, 100, width, height));
  beforeEach(() => {
    vi.useFakeTimers();
    sized(200, 100);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** Runs frames until nothing asks for one more. */
  function settle(): void {
    for (let i = 0; vi.getTimerCount() > 0 && i < 300; i++) vi.advanceTimersByTime(16);
  }
  const move = (target: EventTarget, clientX: number, clientY: number, pointerType = "mouse") =>
    target.dispatchEvent(
      new PointerEvent("pointermove", { bubbles: true, clientX, clientY, pointerType }),
    );
  const card = () => screen.getByTestId("card");
  const read = (name: string) =>
    Number.parseFloat(card().style.getPropertyValue(`--glowyx-tilt-card-${name}`) || "0");

  it("is a Card, and holds Card's parts", () => {
    render(
      <TiltCard data-testid="card" className="p-0">
        <CardHeader>Team plan</CardHeader>
        <CardContent>For ten people</CardContent>
      </TiltCard>,
    );
    expect(card()).toHaveAttribute("data-slot", "card");
    for (const name of defaultClasses(cardClasses)) {
      if (name !== "py-6") expect(defaultClasses(card())).toEqual(expect.arrayContaining([name]));
    }
    expect(
      card().querySelectorAll("[data-slot=card-header], [data-slot=card-content]"),
    ).toHaveLength(2);
    expect(card()).not.toHaveAttribute("role");
  });

  it("leaves out the light and the paper without glare, and keeps the shadow", () => {
    render(
      <TiltCard data-testid="card" glare={false}>
        Photo
      </TiltCard>,
    );
    const pieces = [...card().querySelectorAll("[aria-hidden=true]")];
    expect(
      pieces.map((el) => el.getAttributeNames().find((name) => name.startsWith("data-"))),
    ).toEqual(["data-tilt-card-shadow"]);
  });

  it.each([
    { given: ["red"], used: ["red", "red", "red"] },
    { given: ["red", "blue"] as const, used: ["red", "blue", "blue"] },
    { given: ["red", "blue", "lime", "pink"], used: ["red", "blue", "lime"] },
  ])("takes the colours $given", ({ given, used }) => {
    render(
      <TiltCard data-testid="card" colors={given}>
        Text
      </TiltCard>,
    );
    expect(
      [1, 2, 3].map((n) => card().style.getPropertyValue(`--glowyx-tilt-card-color-${n}`)),
    ).toEqual(used);
  });

  it("shines in the theme's three glows when it is given no colours", () => {
    render(
      <TiltCard data-testid="card" colors={[]}>
        Text
      </TiltCard>,
    );
    for (const n of [1, 2, 3])
      expect(card().style.getPropertyValue(`--glowyx-tilt-card-color-${n}`)).toContain(
        `--glow-${n}`,
      );
  });

  it("raises the side the pointer is on, and lies flat again when it leaves", () => {
    render(<TiltCard data-testid="card">Text</TiltCard>);
    expect(card()).not.toHaveAttribute("data-tilting");
    move(card(), 300, 200); // the bottom right corner
    settle();
    expect(card()).toHaveAttribute("data-tilting");
    // A positive rotateX lifts the bottom edge, a negative rotateY the right one.
    expect([read("x"), read("y")]).toEqual([6, -6]);
    expect(read("slide")).toBeCloseTo(-32.4, 1);
    expect(read("light")).toBe(1);
    move(card(), 100, 100); // the top left corner
    settle();
    expect([read("x"), read("y")]).toEqual([-6, 6]);
    move(window, 90, 90);
    settle();
    expect(card()).not.toHaveAttribute("data-tilting");
    expect([read("x"), read("y"), read("light")]).toEqual([0, 0, 0]);
    // The blade goes back to its resting place, which reduced motion shows.
    expect(card().style.getPropertyValue("--glowyx-tilt-card-slide")).toBe("");
  });

  it.each([
    [90, 20],
    [-3, 0],
    [Number.NaN, 6],
  ])("takes a tilt of %s for %s", (tilt, used) => {
    render(
      <TiltCard data-testid="card" tilt={tilt}>
        Text
      </TiltCard>,
    );
    move(card(), 300, 150);
    settle();
    expect(read("y")).toBeCloseTo(-used, 3);
  });

  it.each([
    [340, 220],
    [560, 260],
    [1400, 300],
    [300, 2000],
  ])("moves the corner of a card of %s by %s no more than 6 px", (width, height) => {
    sized(width, height);
    render(<TiltCard data-testid="card">Text</TiltCard>);
    move(card(), 100 + width, 100 + height);
    settle();
    const [down, across] = [read("x"), -read("y")].map((degrees) => (degrees * Math.PI) / 180);
    if (!down || !across) throw new Error("It has not turned");
    // The corner as perspective(900px) rotateX() rotateY() draws it, from the middle of the card.
    const [x, y] = [width / 2, height / 2];
    const nearer = 1 - (x * Math.sin(across) * Math.cos(down) + y * Math.sin(down)) / 900;
    expect((x * Math.cos(across)) / nearer - x).toBeLessThan(6);
    expect((y * Math.cos(down) - x * Math.sin(across) * Math.sin(down)) / nearer - y).toBeLessThan(
      6,
    );
  });

  it("lets go of a pointer that is on something over the card, and not of one beside its edge", () => {
    render(
      <>
        <TiltCard data-testid="card">Text</TiltCard>
        <div data-testid="dialog" />
      </>,
    );
    move(card(), 300, 200);
    settle();
    // Where a turned edge leans away, the page behind the card is what the pointer is on.
    move(document.body, 299, 199);
    settle();
    expect(card()).toHaveAttribute("data-tilting");
    move(screen.getByTestId("dialog"), 250, 150);
    settle();
    expect(card()).not.toHaveAttribute("data-tilting");
  });

  it("ignores a finger, and everybody under reduced motion", () => {
    render(<TiltCard data-testid="card">Text</TiltCard>);
    move(card(), 300, 150, "touch");
    settle();
    expect(card()).not.toHaveAttribute("data-tilting");
    act(() => setReducedMotion(true));
    move(card(), 300, 150);
    settle();
    expect(card()).not.toHaveAttribute("data-tilting");
    expect(card()).not.toHaveAttribute("data-following");
  });

  it("still turns after render has made it a link", () => {
    const { rerender } = render(<TiltCard data-testid="card">Text</TiltCard>);
    rerender(
      <TiltCard data-testid="card" render={<a href="#plan" />}>
        Text
      </TiltCard>,
    );
    move(card(), 300, 150);
    settle();
    expect(card().tagName).toBe("A");
    expect(card()).toHaveAttribute("data-tilting");
  });
});

describe("text on Tilt Card's light", () => {
  const [light = "", dark = ""] = defaultThemeCss.split(":host(.dark)");
  const token = (mode: string, name: string) =>
    new RegExp(`--${name}: ([^;]+);`).exec(mode)?.[1] ?? "";

  it.each(
    [
      ["light", light],
      ["dark", dark],
    ].flatMap(([name = "", mode = ""]) =>
      [
        ["muted-foreground", "card"],
        ["muted-foreground", "muted"],
        ["muted-foreground", "secondary"],
        ["muted-foreground", "accent"],
        ["primary", "card"],
        ["destructive", "card"],
      ].map(([ink = "", surface = ""]) => ({ name, mode, ink, surface })),
    ),
  )("keeps 4.5:1 for $ink on $surface in $name mode", ({ name, mode, ink, surface }) => {
    render(<TiltCard>Text</TiltCard>);
    // The strengths come from the effect's own CSS, so that a change there is judged here.
    const css = [...document.querySelectorAll("style")].map((el) => el.textContent).join("");
    const through = 1 - Number(/\[data-tilt-card-paper\]\{[^}]*opacity:([\d.]+)/.exec(css)?.[1]);
    const edge = (n: number) => {
      const less = new RegExp(`color-${n}\\) calc\\(100% - (\\d+)%\\*var\\(--glow-dark,0\\)\\)`);
      const found = Number(less.exec(css)?.[1]);
      expect(found).toBeGreaterThan(0);
      return through * (name === "dark" ? 1 - found / 100 : 1);
    };
    const field = Number(/color-1\) (\d+)%/.exec(css)?.[1]) / 100;
    for (const [glow, strength] of [
      ["glow-1", through * field],
      ["glow-2", edge(2)],
      ["glow-3", edge(3)],
    ] as const) {
      const lit = interpolate(
        [token(mode, surface), clampRgb(token(mode, glow)) ?? ""],
        "rgb",
      )(strength);
      const ratio = wcagContrast(token(mode, ink), lit);
      expect(ratio, glow).toBeGreaterThanOrEqual(4.5);
    }
  });
});
