import { act, render } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion } from "../../../test/observers.js";
import {
  FloatingReactions,
  type FloatingReactionsActions,
  type FloatingReactionsProps,
} from "./floating-reactions.js";

testEffectContract({
  slug: "floating-reactions",
  render: (props) => <FloatingReactions {...props} />,
});

const all = () => [...document.querySelectorAll<HTMLElement>("[data-floating-reactions-one]")];
const texts = () => all().map((one) => one.textContent);
const spoken = () => document.querySelector("[role=status]")?.textContent;
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

function show(props: FloatingReactionsProps = {}) {
  const actionsRef = createRef<FloatingReactionsActions>();
  const { rerender, unmount } = render(<FloatingReactions actionsRef={actionsRef} {...props} />);
  const send: FloatingReactionsActions["send"] = (...sent) =>
    act(() => actionsRef.current?.send(...sent));
  return { actionsRef, rerender, unmount, send };
}
const hide = (hidden: boolean) =>
  Object.defineProperty(document, "visibilityState", {
    value: hidden ? "hidden" : "visible",
    configurable: true,
  });

describe("Floating Reactions", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, "visibilityState");
  });

  it("shows a reaction for its duration, and leaves nothing behind", () => {
    const { send } = show({ duration: 2 });
    send("❤️");
    expect(texts()).toEqual(["❤️"]);
    wait(1990);
    expect(all()).toHaveLength(1);
    wait(10);
    expect(all()).toHaveLength(0);
  });

  it("shows the same id once, from a socket that repeats itself", () => {
    const { send } = show();
    send("❤️", { id: "a" });
    wait(500);
    send("❤️", { id: "a" });
    send("👏", { id: "b" });
    expect(texts()).toEqual(["❤️", "👏"]);
    wait(5000);
    send("❤️", { id: "a" });
    expect(all()).toHaveLength(0);
  });

  it("gives an id the same way, size and turn for everybody in the call", () => {
    const styleOf = () => all()[0]?.getAttribute("style");
    const one = show();
    one.send("❤️", { id: "a" });
    const here = styleOf();
    one.unmount();
    const other = show();
    other.send("👏", { id: "of somebody else" });
    expect(styleOf()).not.toBe(here);
    wait(5000);
    other.send("❤️", { id: "a" });
    expect(styleOf()).toBe(here);
  });

  it("lets equal ones within a tenth of a second rise as one with a count", () => {
    const { send } = show();
    for (let i = 0; i < 3; i++) send("❤️");
    send("👏");
    expect(texts()).toEqual(["❤️3", "👏"]);
    wait(110);
    send("❤️");
    expect(texts()).toEqual(["❤️3", "👏", "❤️"]);
    // From another place it is another one.
    send("❤️", { from: "start" });
    expect(all()).toHaveLength(4);
  });

  it("counts icons as equal by their label, and never guesses without one", () => {
    const { send } = show();
    send(<svg />, { label: "star" });
    send(<svg />, { label: "star" });
    send(<svg />);
    send(<svg />);
    expect(texts()).toEqual(["2", "", ""]);
  });

  it("never holds more than max, and lets those that have just begun go on", () => {
    const { actionsRef, send } = show({ max: 24, duration: 2 });
    act(() => {
      for (let i = 0; i < 1000; i++) actionsRef.current?.send(`r${i}`);
    });
    expect(texts()).toEqual(Array.from({ length: 24 }, (_, i) => `r${i}`));
    wait(900);
    send("too early");
    // An equal one is on its way: it is counted there, so that a press always shows.
    send("r5");
    expect(texts()).not.toContain("too early");
    expect(texts()).toContain("r52");
    wait(200);
    // The oldest has gone more than half of its way, and makes room.
    send("new");
    expect(all()).toHaveLength(24);
    expect(texts()).toContain("new");
    expect(texts()).not.toContain("r0");
    // Nobody's timer takes away somebody else.
    wait(900);
    expect(texts()).toEqual(["new"]);
  });

  it("drops what comes while the tab is hidden", () => {
    const { send } = show();
    hide(true);
    send("❤️", { id: "a" });
    hide(false);
    expect(all()).toHaveLength(0);
    send("❤️", { id: "a" });
    expect(all()).toHaveLength(0);
    wait(20_000);
    expect(spoken()).toBe("");
    send("❤️", { id: "b" });
    expect(all()).toHaveLength(1);
  });

  it("takes the latest from props, but not one that was there before the layer", () => {
    const { rerender } = show({ latest: { id: 1, reaction: "❤️" } });
    expect(all()).toHaveLength(0);
    rerender(<FloatingReactions latest={{ id: 2, reaction: "👏", name: "Ada" }} names />);
    expect(texts()).toEqual(["👏Ada"]);
    // Another render of the page with the same one in a new object.
    rerender(<FloatingReactions latest={{ id: 2, reaction: "👏", name: "Ada" }} names />);
    rerender(<FloatingReactions latest={null} names />);
    expect(texts()).toEqual(["👏Ada"]);
  });

  it("names people only when asked, and doesn't count two people as one then", () => {
    const { send, rerender, actionsRef } = show();
    send("❤️", { name: "Ada" });
    send("❤️", { name: "Bo" });
    expect(texts()).toEqual(["❤️2"]);
    wait(5000);
    rerender(<FloatingReactions actionsRef={actionsRef} names />);
    send("❤️", { name: "Ada" });
    send("❤️", { name: "Bo" });
    expect(texts()).toEqual(["❤️Ada", "❤️Bo"]);
  });

  it("begins at an element, and at the nearest place in the layer when that lies outside", () => {
    const rects = new Map<Element, DOMRect>();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      return rects.get(this) ?? new DOMRect(100, 50, 400, 300);
    });
    const button = document.createElement("button");
    const { send } = show();
    const at = () => {
      const { left, top } = all().at(-1)?.style ?? {};
      return [left, top];
    };
    rects.set(button, new DOMRect(200, 100, 40, 20));
    send("❤️", { from: button });
    expect(at()).toEqual(["120px", "60px"]);
    rects.set(button, new DOMRect(200, 400, 40, 20));
    send("👏", { from: button });
    expect(at()).toEqual(["120px", "300px"]);
  });

  it("tells a screen reader how many came and which, at most every ten seconds", () => {
    const { send } = show();
    expect(spoken()).toBe("");
    send("❤️");
    send("👏");
    send("👏");
    wait(900);
    expect(spoken()).toBe("");
    wait(200);
    expect(spoken()).toBe("3 reactions: 👏, ❤️");
    send(<svg />, { label: "star" });
    wait(9000);
    expect(spoken()).toBe("");
    wait(1000);
    expect(spoken()).toBe("1 reaction: star");
    // It is never read a second time without a new one.
    wait(30_000);
    expect(spoken()).toBe("");
  });

  it("says it in other words, or not at all", () => {
    const { send } = show({ summaryLabel: (count, kinds) => `${count} Reaktionen, ${kinds[0]}` });
    send("❤️");
    wait(1100);
    expect(spoken()).toBe("1 Reaktionen, ❤️");
  });

  it("says nothing with announce false", () => {
    const { send } = show({ announce: false });
    send("❤️");
    wait(30_000);
    expect(spoken() ?? "").toBe("");
  });

  it("keeps what is drawn from the page's screen readers, and lets presses through", () => {
    const { send } = show();
    send("❤️");
    expect(all()[0]?.closest("[aria-hidden=true]")).not.toBeNull();
    expect(document.querySelector("[data-glowyx-floating-reactions]")).toHaveClass(
      "pointer-events-none",
    );
  });

  it("is shorter with reduced motion, whatever the duration", () => {
    act(() => setReducedMotion(true));
    const { send } = show({ duration: 8 });
    send("❤️");
    wait(1300);
    expect(all()).toHaveLength(1);
    wait(200);
    expect(all()).toHaveLength(0);
  });

  it("holds numbers to what works", () => {
    const { send } = show({ duration: Number.NaN, max: 0, lane: -50 });
    send("❤️");
    send("👏");
    expect(texts()).toEqual(["❤️"]);
    wait(2300);
    expect(all()).toHaveLength(1);
    wait(200);
    expect(all()).toHaveLength(0);
  });

  it("is quiet when it goes while something rises, in StrictMode too", () => {
    const log = vi.spyOn(console, "error");
    const actionsRef = createRef<FloatingReactionsActions>();
    const { unmount } = render(
      <StrictMode>
        <FloatingReactions actionsRef={actionsRef} />
      </StrictMode>,
    );
    const { send } = actionsRef.current ?? { send: () => {} };
    act(() => send("❤️"));
    expect(all()).toHaveLength(1);
    unmount();
    send("❤️");
    expect(vi.getTimerCount()).toBe(0);
    expect(log).not.toHaveBeenCalled();
  });
});
