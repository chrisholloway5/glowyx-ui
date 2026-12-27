import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { triggerIntersection } from "../../../test/observers.js";
import { wordsOf } from "../../../test/words-of.js";
import { MotionScopeContext } from "../../hooks/use-motion-scope.js";
import { cobalt, coral, deepen } from "../../lib/glow.js";
import { WaveText, type WaveTextProps } from "./wave-text.js";

testEffectContract({
  slug: "wave-text",
  render: (props) => <WaveText {...props}>Working on it</WaveText>,
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-wave-text]") as HTMLElement;
const copy = () => root().querySelector("[data-wave-text-copy]") as HTMLElement;
const pieces = () => [...root().querySelectorAll<HTMLElement>("[data-wave-text-piece]")];
const words = () => pieces().map((piece) => piece.textContent);
/** One of its custom properties. */
const read = (name: string) => root().style.getPropertyValue(`--glowyx-wave-text-${name}`);
/** How many percent of a cycle a letter is on its way. */
const share = () => Number(/-(\d+)$/.exec(read("motion"))?.[1]);
const boxes = () => pieces().every((piece) => piece.classList.contains("inline-block"));
const nothing = () => {};

describe("Wave Text", () => {
  it("is read once, whole, and seen in letters that follow each other", () => {
    render(<WaveText>Hello you</WaveText>);
    expect(screen.getByText("Hello you")).toHaveClass("sr-only", "select-none");
    expect(copy()).toHaveAttribute("aria-hidden", "true");
    expect(copy()).toHaveTextContent("Hello you");
    expect(words()).toEqual([..."Helloyou"]);
    expect(
      pieces().map((piece) => piece.style.getPropertyValue("--glowyx-wave-text-index")),
    ).toEqual([..."01234567"]);
  });

  it("keeps each word in a box of its own, so that no line breaks inside", () => {
    render(<WaveText>Hello you</WaveText>);
    expect([...copy().children].map((word) => word.textContent)).toEqual(["Hello", "you"]);
    for (const word of copy().children) expect(word).toHaveClass("inline-block", "max-w-full");
    expect(copy()).toHaveAttribute("dir", "ltr");
  });

  it("rises, shines, or does both", () => {
    const { rerender } = render(<WaveText motion="rise">Hi</WaveText>);
    expect(read("motion")).toMatch(/^glowyx-wave-text-rise-\d+$/);
    rerender(<WaveText motion="light">Hi</WaveText>);
    expect(read("motion")).toMatch(/^glowyx-wave-text-light-\d+$/);
    // Nothing moves, so the letters stay plain text with their kerning.
    expect(boxes()).toBe(false);
    rerender(<WaveText>Hi</WaveText>);
    expect(read("motion")).toMatch(/^glowyx-wave-text-rise-(\d+),glowyx-wave-text-light-\1$/);
    expect(boxes()).toBe(true);
  });

  it("rises low or high", () => {
    const { rerender } = render(<WaveText>Hi</WaveText>);
    expect(read("height")).toBe(".08em");
    rerender(<WaveText height="high">Hi</WaveText>);
    expect(read("height")).toBe(".22em");
  });

  it("is about five letters long, whatever the length of the text", () => {
    const { rerender } = render(<WaveText>Hello</WaveText>);
    for (const length of [2, 11, 25, 59]) {
      rerender(<WaveText>{"a".repeat(length)}</WaveText>);
      const apart = Number.parseFloat(read("stagger"));
      const letters = (2.4 * share()) / 100 / apart;
      expect(letters, String(length)).toBeGreaterThan(4.4);
      expect(letters, String(length)).toBeLessThan(5.6);
      // The last letter is back before the rest begins.
      const end = apart * (length - 1) + (2.4 * share()) / 100;
      expect(end, String(length)).toBeCloseTo(2.4 * 0.6, 1);
    }
  });

  it("goes from word to word in a long text", () => {
    const text = Array.from({ length: 13 }, () => "waves").join(" ");
    render(<WaveText>{text}</WaveText>);
    expect(words()).toEqual(text.split(" "));
    expect(boxes()).toBe(true);
  });

  it("brings the keyframes that its length needs", () => {
    const html = renderToString(<WaveText>Hello you</WaveText>);
    const [, names = ""] = /--glowyx-wave-text-motion:([^;]+)/.exec(html) ?? [];
    expect(names.split(",")).toHaveLength(2);
    for (const name of names.split(",")) expect(html).toContain(`@keyframes ${name}{`);
  });

  it("takes numbers that make no sense for the nearest that do", () => {
    const { rerender } = render(<WaveText rest={5}>Hi</WaveText>);
    expect(share()).toBeGreaterThan(0);
    for (const rest of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      rerender(<WaveText rest={rest}>Hi</WaveText>);
      expect(Number.parseFloat(read("stagger")), String(rest)).toBeGreaterThan(0);
      expect(share(), String(rest)).toBeLessThanOrEqual(100);
    }
    for (const duration of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      rerender(<WaveText duration={duration}>Hi</WaveText>);
      expect(root(), String(duration)).toHaveAttribute("data-paused", "asked");
    }
  });

  it("passes as often as it is told", () => {
    const { rerender } = render(<WaveText>Hi</WaveText>);
    expect(read("repeat")).toBe("infinite");
    for (const [repeat, times] of [
      [1, "1"],
      [2.6, "3"],
      [-4, "0"],
      [Number.NaN, "1"],
    ] as const) {
      rerender(<WaveText repeat={repeat}>Hi</WaveText>);
      expect(read("repeat"), String(repeat)).toBe(times);
    }
  });

  it("waits until it is seen, and rests when it is asked to", () => {
    const { rerender } = render(<WaveText>Hi</WaveText>);
    expect(root()).toHaveAttribute("data-paused", "");
    act(() => triggerIntersection(root(), true));
    expect(root()).not.toHaveAttribute("data-paused");
    rerender(<WaveText paused>Hi</WaveText>);
    expect(root()).toHaveAttribute("data-paused", "asked");
    rerender(<WaveText>Hi</WaveText>);
    expect(root()).not.toHaveAttribute("data-paused");
    act(() => triggerIntersection(root(), false));
    expect(root()).toHaveAttribute("data-paused", "");
  });

  it("obeys a pause for all of the page", () => {
    render(
      <MotionScopeContext.Provider value={{ paused: true, setPaused: nothing }}>
        <WaveText>Hi</WaveText>
      </MotionScopeContext.Provider>,
    );
    act(() => triggerIntersection(root(), true));
    expect(root()).toHaveAttribute("data-paused", "asked");
  });

  it("starts at rest with a new text, and goes on with the same one", () => {
    const { rerender } = render(<WaveText>Hello</WaveText>);
    const [first] = pieces();
    rerender(<WaveText height="high">Hello</WaveText>);
    expect(pieces()[0]).toBe(first);
    rerender(<WaveText>Hello you</WaveText>);
    expect(pieces()[0]).not.toBe(first);
  });

  it("shines in the theme's cobalt and coral, or in colours of your own", () => {
    const { rerender } = render(<WaveText>Hi</WaveText>);
    const both = () => [read("body"), read("edge")];
    expect(both()).toEqual([deepen(cobalt, 90), deepen(coral, 68)]);
    rerender(<WaveText colors={["red"]}>Hi</WaveText>);
    expect(both()).toEqual(["red", "red"]);
  });

  describe("scripts", () => {
    const show = (text: string, props: WaveTextProps = {}) => {
      render(<WaveText {...props}>{text}</WaveText>);
      expect(copy().textContent).toBe(text);
    };

    it("moves whole words of Arabic, from right to left on any page", () => {
      show("خصم 50% اليوم");
      expect(words()).toEqual(["خصم", "50%", "اليوم"]);
      expect(boxes()).toBe(true);
      expect(pieces()[0]?.closest("[dir]")).toHaveAttribute("dir", "rtl");
    });

    it("leaves the letters in place where both directions meet", () => {
      show("شكرا John Smith");
      expect(boxes()).toBe(false);
      expect(copy()).not.toHaveAttribute("dir");
    });

    it("lets a line of Japanese break where it may, and only there", () => {
      show("「GitHub」に接続中。");
      expect(words()).toEqual(["「GitHub」", "に", "接", "続", "中。"]);
      // Without a box around them all, which couldn't break.
      expect(pieces()[0]?.parentElement).toBe(copy());
    });

    it("moves emoji and joined scripts whole", () => {
      show("Well done 👩‍🚀 नमस्ते");
      expect(words()).toEqual([..."Welldone", "👩‍🚀", "नमस्ते"]);
    });

    it("breaks a long text without spaces as plain text", () => {
      show("海".repeat(80));
      expect(pieces()).toHaveLength(1);
      expect(boxes()).toBe(false);
    });
  });

  it("draws nothing without a text", () => {
    render(<WaveText />);
    expect(pieces()).toHaveLength(0);
    expect(wordsOf(root())).toBe("");
  });
});
