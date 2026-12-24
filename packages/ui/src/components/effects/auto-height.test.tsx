import { act, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  type MockAnimation,
  recordAnimate,
  setAnimations,
  setReducedMotion,
  triggerResize,
} from "../../../test/observers.js";
import { AutoHeight, type AutoHeightProps } from "./auto-height.js";

testEffectContract({
  slug: "auto-height",
  render: (props) => <AutoHeight {...props}>Saved</AutoHeight>,
});

function Form(props: AutoHeightProps) {
  const [lines, setLines] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setLines(lines + 1)}>
        Add
      </button>
      <AutoHeight {...props}>
        <p>Name</p>
        {["Line 0", "Line 1", "Line 2"].slice(0, lines).map((line) => (
          <p key={line}>{line}</p>
        ))}
      </AutoHeight>
    </>
  );
}

describe("Auto Height", () => {
  /** What the content measures, what a box that moves shows of it, and the width of the page around it. */
  let natural = { width: 300, height: 100 };
  let shown = { width: 300, height: 100 };
  let around = 300;
  let moves: MockAnimation[];

  const box = () => document.querySelector("[data-glowyx-auto-height]") as HTMLElement;
  const content = () => document.querySelector("[data-auto-height-content]") as HTMLElement;
  const last = () => moves.at(-1) as MockAnimation;

  beforeEach(() => {
    natural = { width: 300, height: 100 };
    shown = { ...natural };
    around = 300;
    moves = recordAnimate();
    const { getComputedStyle } = window;
    vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
      const size =
        element === content() ? natural : box()?.hasAttribute("data-moving") ? shown : natural;
      const { width, height } = size;
      return element === box() || element === content()
        ? ({ width: `${width}px`, height: `${height}px` } as CSSStyleDeclaration)
        : getComputedStyle(element, pseudo);
    });
    vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(() => around);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, "visibilityState");
  });

  /** Puts something new inside, which makes the content this high. */
  const change = (height: number, width = natural.width) =>
    act(async () => {
      natural = { width, height };
      screen.getByRole("button").click();
    });
  const finish = () => act(() => last().onfinish?.call(last() as Animation, {} as never));

  it("doesn't move when it mounts", () => {
    render(<Form />);
    act(() => triggerResize(content(), 300, 100));
    expect(moves).toHaveLength(0);
    expect(box()).not.toHaveAttribute("data-moving");
  });

  it("moves from the old height to the new, clipped only on its way", async () => {
    const onSettled = vi.fn();
    render(<Form onSettled={onSettled} />);
    await change(180);
    expect(moves).toHaveLength(1);
    expect(last().target).toBe(box());
    expect(last()).toMatchObject({
      keyframes: [{ height: "100px" }, { height: "180px" }],
      options: { duration: 250 },
    });
    expect(box()).toHaveAttribute("data-moving");
    // The browser reports the same change once more.
    act(() => triggerResize(content(), 300, 180));
    expect(onSettled).not.toHaveBeenCalled();
    finish();
    expect(box()).not.toHaveAttribute("data-moving");
    expect(box().style.height).toBe("");
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it("goes on from the height on screen when the content changes on the way", async () => {
    render(<Form duration={0.4} />);
    await change(180);
    shown = { width: 300, height: 140 };
    await change(60);
    expect(moves[0]?.cancel).toHaveBeenCalled();
    expect(last()).toMatchObject({
      keyframes: [{ height: "140px" }, { height: "60px" }],
      options: { duration: 400 },
    });
  });

  it("keeps its pace when new words leave the height as it is", async () => {
    render(<Form />);
    await change(180);
    (last() as { currentTime: number }).currentTime = 120;
    await change(180);
    expect(last()).toMatchObject({
      keyframes: [{ height: "100px" }, { height: "180px" }],
      currentTime: 120,
    });
  });

  it("follows a picture that loads, and not a page that gets narrower", () => {
    render(<Form />);
    natural = { width: 220, height: 160 };
    act(() => triggerResize(content(), 220, 160));
    expect(moves).toHaveLength(0);
    natural = { width: 220, height: 300 };
    act(() => triggerResize(content(), 220, 300));
    expect(last().keyframes).toEqual([{ height: "160px" }, { height: "300px" }]);
  });

  it("ends its move when the page gets narrower on the way, and says so", async () => {
    const onSettled = vi.fn();
    render(<Form onSettled={onSettled} />);
    await change(180);
    natural = { width: 220, height: 240 };
    act(() => triggerResize(content(), 220, 240));
    expect(moves).toHaveLength(1);
    expect(box()).not.toHaveAttribute("data-moving");
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it("follows both sides, and holds the width that the words will have", async () => {
    render(<Form axis="both" />);
    await change(40, 420);
    expect(last().keyframes).toEqual([
      { width: "300px", height: "100px" },
      { width: "420px", height: "40px" },
    ]);
    expect(content().style.width).toBe("420px");
    finish();
    expect(content().style.width).toBe("");
    around = 200;
    natural = { width: 200, height: 80 };
    act(() => triggerResize(content(), 200, 80));
    expect(moves).toHaveLength(1);
  });

  it.each([
    ["with reduced motion", () => setReducedMotion(true), {}],
    ["without a duration", () => {}, { duration: 0 }],
    [
      "in a hidden tab",
      () =>
        Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }),
      {},
    ],
  ])("takes the new size at once %s, and says so", async (_, prepare, props) => {
    prepare();
    const onSettled = vi.fn();
    render(<Form {...props} onSettled={onSettled} />);
    await change(180);
    expect(moves).toHaveLength(0);
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it("doesn't move in a panel that is hidden, nor when that opens", async () => {
    natural = { width: 0, height: 0 };
    const onSettled = vi.fn();
    render(<Form onSettled={onSettled} />);
    await change(0);
    natural = { width: 300, height: 180 };
    act(() => triggerResize(content(), 300, 180));
    expect(moves).toHaveLength(0);
    expect(onSettled).not.toHaveBeenCalled();
  });

  it("goes along with a panel inside that opens by itself", async () => {
    class Effect {
      getKeyframes = () => [{ height: "0px" }, { height: "80px" }];
    }
    vi.stubGlobal("KeyframeEffect", Effect);
    render(<Form />);
    setAnimations([{ playState: "running", effect: new Effect() as unknown as AnimationEffect }]);
    await change(120);
    expect(moves).toHaveLength(0);
    setAnimations([]);
    await change(200);
    expect(last().keyframes).toEqual([{ height: "120px" }, { height: "200px" }]);
    vi.unstubAllGlobals();
  });

  it("is a plain box in a browser without what it needs", async () => {
    Reflect.deleteProperty(Element.prototype, "animate");
    render(<Form />);
    await change(180);
    expect(box()).toHaveTextContent("Line 0");
    expect(box()).not.toHaveAttribute("data-moving");
  });
});
