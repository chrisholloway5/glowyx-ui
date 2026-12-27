import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { triggerIntersection } from "../../../test/observers.js";
import { MotionScopeContext } from "../../hooks/use-motion-scope.js";
import { WeightText } from "./weight-text.js";

testEffectContract({
  slug: "weight-text",
  render: (props) => (
    <WeightText motion="wave" {...props}>
      Slow and heavy
    </WeightText>
  ),
});

const root = () => document.querySelector("[data-glowyx-weight-text]") as HTMLElement;
const all = (part: string) => [
  ...root().querySelectorAll<HTMLElement>(`[data-weight-text-${part}]`),
];
const texts = (part: string) => all(part).map((each) => each.textContent);
const read = (name: string) => root().style.getPropertyValue(`--glowyx-weight-text-${name}`);
const places = () =>
  all("piece").map((each) => Number(each.style.getPropertyValue("--glowyx-weight-text-index")));

describe("Weight Text", () => {
  it("is read once, whole, and seen in words that have a heavy twin", () => {
    render(<WeightText>Hello you</WeightText>);
    expect(screen.getByText("Hello you")).toHaveClass("sr-only", "select-none");
    expect(all("copy")[0]).toHaveAttribute("aria-hidden", "true");
    expect(all("copy")[0]).toHaveTextContent("Hello you");
    expect(all("word").map((each) => each.dataset.text)).toEqual(["Hello", "you"]);
    expect(texts("piece")).toEqual([..."Helloyou"]);
  });

  it("goes from light to heavy, or back", () => {
    const { rerender } = render(<WeightText>Hi</WeightText>);
    expect([read("rest"), read("peak")]).toEqual(["300", "calc(800 - 100*var(--glow-dark,0))"]);
    rerender(
      <WeightText light={200} heavy={650} from="heavy">
        Hi
      </WeightText>,
    );
    expect([read("rest"), read("peak")]).toEqual(["650", "200"]);
    // What no font has.
    rerender(
      <WeightText light={-5} heavy={5000}>
        Hi
      </WeightText>,
    );
    expect([read("rest"), read("peak")]).toEqual(["100", "900"]);
    rerender(<WeightText light={Number.NaN}>Hi</WeightText>);
    expect(read("rest")).toBe("300");
  });

  it("changes as one when it breathes, scrolls or is long", () => {
    const { rerender } = render(<WeightText motion="breathe">Hello you</WeightText>);
    expect(texts("piece")).toEqual(["Hello you"]);
    expect(read("loop")).toBe("glowyx-weight-text-breathe");
    rerender(<WeightText motion="scroll">Hello you</WeightText>);
    expect(texts("piece")).toEqual(["Hello you"]);
    rerender(<WeightText motion="wave">{"a".repeat(40)}</WeightText>);
    expect(all("piece")).toHaveLength(40);
    rerender(<WeightText motion="wave">{"a".repeat(41)}</WeightText>);
    expect(all("piece")).toHaveLength(1);
    expect(read("loop")).toBe("glowyx-weight-text-breathe");
  });

  it("begins at the start, in the middle or scattered, and is through within a cycle", () => {
    const { rerender } = render(
      <WeightText motion="wave" duration={5}>
        abcde
      </WeightText>,
    );
    expect(places()).toEqual([0, 1, 2, 3, 4]);
    expect(read("stagger")).toBe("0.75s");
    rerender(
      <WeightText motion="wave" duration={5} order="center">
        abcde
      </WeightText>,
    );
    expect(places()).toEqual([2, 1, 0, 1, 2]);
    expect(read("stagger")).toBe("1.5s");
    rerender(<WeightText order="scattered">abcde</WeightText>);
    expect([...places()].sort()).toEqual([0, 1, 2, 3, 4]);
    expect(places()).not.toEqual([0, 1, 2, 3, 4]);
  });

  it("shows no more than thirty weights a second in a loop", () => {
    const { rerender } = render(<WeightText motion="breathe">Hi</WeightText>);
    // Eight parts of a cycle of 3 s.
    expect(Number(read("steps"))).toBe(11);
    rerender(<WeightText motion="wave">Hi</WeightText>);
    expect(Number(read("steps"))).toBe(5);
    rerender(
      <WeightText motion="wave" duration={0.1}>
        Hi
      </WeightText>,
    );
    expect(Number(read("steps"))).toBe(1);
  });

  it("answers the pointer in 0.4 s and loops in 3", () => {
    const { rerender } = render(<WeightText>Hi</WeightText>);
    expect(read("duration")).toBe("0.4s");
    expect(root()).toHaveAttribute("data-weight-text-hover");
    expect(root()).not.toHaveAttribute("data-paused");
    rerender(<WeightText motion="wave">Hi</WeightText>);
    expect(read("duration")).toBe("3s");
    expect(root()).not.toHaveAttribute("data-weight-text-hover");
    expect(root()).toHaveAttribute("data-paused", "");
    act(() => triggerIntersection(root(), true));
    expect(root()).not.toHaveAttribute("data-paused");
  });

  it("rests when it is paused, by itself or by a button for the page", () => {
    const { rerender } = render(<WeightText paused>Hi</WeightText>);
    expect(root()).toHaveAttribute("data-paused", "asked");
    rerender(
      <MotionScopeContext.Provider value={{ paused: true, setPaused: () => {} }}>
        <WeightText motion="breathe">Hi</WeightText>
      </MotionScopeContext.Provider>,
    );
    expect(root()).toHaveAttribute("data-paused", "asked");
  });

  it("keeps the words of other scripts in order", () => {
    const { rerender } = render(<WeightText>مرحبا بكم</WeightText>);
    // Letters that hang together change together, from right to left.
    expect(texts("piece")).toEqual(["مرحبا", "بكم"]);
    expect(root().querySelector("[dir=rtl]")).toContainElement(all("word")[0] ?? null);
    rerender(<WeightText motion="breathe">مرحبا بكم</WeightText>);
    expect(all("piece")[0]).toHaveAttribute("dir", "rtl");
    // Both directions: boxes would turn them round, so there is one for all.
    rerender(<WeightText>Glowyx مرحبا</WeightText>);
    expect(all("word").map((each) => each.dataset.text)).toEqual(["Glowyx مرحبا"]);
    // No spaces: a box for each "word" would never break.
    rerender(<WeightText>東京の夜</WeightText>);
    expect(all("word").map((each) => each.dataset.text)).toEqual(["東京の夜"]);
    expect(texts("piece")).toEqual([..."東京の夜"]);
  });

  it("draws nothing for no text", () => {
    render(<WeightText> </WeightText>);
    expect(all("copy")).toHaveLength(0);
  });
});
