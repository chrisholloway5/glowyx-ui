import { act, fireEvent, render, screen } from "@testing-library/react";
import { Fragment, StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations, triggerIntersection } from "../../../test/observers.js";
import { AnimatedList, type AnimatedListProps } from "./animated-list.js";

testEffectContract({
  slug: "animated-list",
  // The contract draws it as a <section> too and wants every attribute kept. Our own role is for
  // <ul> and <ol> alone, so this one is the caller's.
  render: (props) => (
    <AnimatedList role="list" {...props}>
      <li>Ana joined the team</li>
      <li>Version 2 is live</li>
    </AnimatedList>
  ),
});

const enter = "glowyx-animated-list-enter";
const root = () =>
  document.querySelector<HTMLElement>("[data-glowyx-animated-list]") as HTMLElement;
const items = () => [...root().querySelectorAll<HTMLElement>("li")];
const see = (on: boolean) => act(() => triggerIntersection(root(), on));
/** Every item's own animation has ended. */
const arrive = () => {
  for (const el of items()) fireEvent.animationEnd(el, { animationName: enter });
};
const named = (mark: "late" | "entered") =>
  items()
    .filter((el) => el.hasAttribute(`data-animated-list-${mark}`))
    .map((el) => el.textContent);
const orders = () => items().map((el) => el.style.getPropertyValue("--glowyx-animated-list-order"));
/** One item for each letter, with the letter as its key. */
const list = (names: string, props: AnimatedListProps = {}) => (
  <AnimatedList {...props}>
    {[...names].map((name) => (
      <li key={name}>{name}</li>
    ))}
  </AnimatedList>
);

/** Draws an item and drops the props it was given. */
function Dropping({ name }: { name: string }) {
  return <li>{name}</li>;
}

describe("AnimatedList", () => {
  beforeEach(() => setAnimations([{ animationName: enter }]));
  afterEach(() => vi.restoreAllMocks());

  it("numbers its items in gaps that shrink", () => {
    render(list("abcd"));
    expect(orders()).toEqual(["0", "1", "1.875", "2.641"]);
    expect(named("entered")).toEqual([]);
  });

  it("starts the last of 300 items within eight staggers", () => {
    render(
      <AnimatedList>
        {Array.from({ length: 300 }, (_, i) => `Row ${i}`).map((name) => (
          <li key={name}>{name}</li>
        ))}
      </AnimatedList>,
    );
    expect(orders()).toHaveLength(300);
    expect(Math.max(...orders().map(Number))).toBeLessThanOrEqual(8);
  });

  it("leaves items their own ref, class, style and handlers, inside a fragment too", () => {
    const ref = vi.fn();
    const onPointerDown = vi.fn();
    render(
      <AnimatedList>
        Loose text
        <Fragment key="group">
          <li ref={ref} className="mine" style={{ color: "red" }} onPointerDown={onPointerDown}>
            a
          </li>
        </Fragment>
        <li>b</li>
      </AnimatedList>,
    );
    const [a] = items() as [HTMLElement];
    fireEvent.pointerDown(a);
    expect(ref).toHaveBeenCalledWith(a);
    expect(onPointerDown).toHaveBeenCalledTimes(1);
    expect(a).toHaveClass("mine", { exact: true });
    expect(a.style.color).toBe("red");
    expect(orders()).toEqual(["0", "1"]);
    expect(root()).toHaveTextContent("Loose text");
  });

  it("shows a component that drops our props, and leaves it alone", () => {
    render(
      <AnimatedList>
        <Dropping name="a" />
        <li>b</li>
      </AnimatedList>,
    );
    expect(items().map((el) => el.textContent)).toEqual(["a", "b"]);
    expect(items().map((el) => el.hasAttribute("data-animated-list-item"))).toEqual([false, true]);
  });

  it("numbers an inner list by itself", () => {
    render(
      <AnimatedList>
        <li>a</li>
        <li>
          <AnimatedList>
            <li>c</li>
            <li>d</li>
          </AnimatedList>
        </li>
      </AnimatedList>,
    );
    expect(orders()).toEqual(["0", "1", "0", "1"]);
  });

  it("ends with its last item, for last: to find", () => {
    render(list("ab"));
    expect(root().lastElementChild).toBe(items()[1]);
  });

  it("says it is a list, unless it is another element or the caller says what it is", () => {
    const { rerender } = render(list("a"));
    expect(root()).toHaveAttribute("role", "list");
    rerender(list("a", { render: <ol /> }));
    expect(root().tagName).toBe("OL");
    expect(root()).toHaveAttribute("role", "list");
    rerender(list("a", { render: <div /> }));
    expect(root()).not.toHaveAttribute("role");
    rerender(list("a", { role: "log" }));
    expect(root()).toHaveAttribute("role", "log");
  });

  it("makes its times safe, and is cobalt by default", () => {
    render(list("a", { delay: -1, duration: Number.NaN, stagger: 0.1 }));
    const own = (name: string) => root().style.getPropertyValue(`--glowyx-animated-list-${name}`);
    expect([own("delay"), own("duration"), own("stagger")]).toEqual(["0s", "0s", "0.1s"]);
    expect(own("color")).toBe("var(--glow-1, oklch(0.58 0.22 265))");
  });

  it("marks the items that ended before hydration, whatever else moves in them", () => {
    setAnimations([{ animationName: "spin" }]);
    render(list("ab"));
    expect(named("entered")).toEqual(["a", "b"]);
  });

  it("lets a new item in at once, and leaves the others their numbers", () => {
    const { rerender } = render(list("abc"));
    const [a] = items();
    rerender(list("zabc"));
    expect(items()[1]).toBe(a);
    expect(named("late")).toEqual(["z"]);
    expect(orders()).toEqual(["0", "0", "1", "1.875"]);
    rerender(list("yxzabc"));
    expect(named("late")).toEqual(["y", "x", "z"]);
    expect(orders()).toEqual(["0", "1", "0", "0", "1", "1.875"]);
  });

  it("lets a new page of items in, in order", () => {
    const { rerender } = render(list("ab"));
    rerender(list("xy"));
    expect(named("late")).toEqual(["x", "y"]);
    expect(orders()).toEqual(["0", "1"]);
  });

  it("lets the first items of an empty list in, in order", () => {
    const { rerender } = render(list(""));
    rerender(list("ab"));
    expect(named("late")).toEqual(["a", "b"]);
    expect(orders()).toEqual(["0", "1"]);
  });

  it("takes no item for a new one in StrictMode", () => {
    const { rerender } = render(<StrictMode>{list("ab")}</StrictMode>);
    expect([named("late"), named("entered")]).toEqual([[], []]);
    rerender(<StrictMode>{list("zab")}</StrictMode>);
    expect(named("late")).toEqual(["z"]);
  });

  it("does not play again on another element", () => {
    const { rerender } = render(list("ab"));
    rerender(list("ab", { render: <ol /> }));
    expect(named("entered")).toEqual(["a", "b"]);
    expect(named("late")).toEqual([]);
    rerender(list("zab", { render: <ol /> }));
    expect(named("late")).toEqual(["z"]);
  });

  it("stays held on another element", () => {
    const { rerender } = render(list("ab"));
    see(false);
    setAnimations([]);
    rerender(list("ab", { render: <ol /> }));
    expect(root().tagName).toBe("OL");
    expect(root()).toHaveAttribute("data-reveal", "armed");
    expect(named("entered")).toEqual([]);
  });

  it("begins anew when it is held again", () => {
    const { rerender } = render(list("abc", { replay: true }));
    see(true);
    rerender(list("zabc", { replay: true }));
    arrive();
    expect(named("entered")).toEqual(["z", "a", "b", "c"]);
    see(false);
    expect([named("entered"), named("late")]).toEqual([[], []]);
    expect(orders()).toEqual(["0", "1", "1.875", "2.641"]);
    rerender(list("yzabc", { replay: true }));
    expect(named("late")).toEqual([]);
    expect(orders()).toEqual(["0", "1", "1.875", "2.641", "3.311"]);
    fireEvent.focus(items()[2] as Element);
    rerender(list("xyzabc", { replay: true }));
    expect(named("entered")).toEqual(["a"]);
    see(true);
    expect(root()).toHaveAttribute("data-reveal", "playing");
  });

  it("shows an item that focus goes into, and calls the handlers of the caller", () => {
    const onFocus = vi.fn();
    const onAnimationEnd = vi.fn();
    render(
      <AnimatedList onFocus={onFocus} onAnimationEnd={onAnimationEnd}>
        <li>a</li>
        <li>
          <button type="button">Open</button>
        </li>
      </AnimatedList>,
    );
    const button = screen.getByRole("button");
    const [a] = items() as [HTMLElement];
    fireEvent.focus(button);
    expect(named("entered")).toEqual(["Open"]);
    fireEvent.animationEnd(button, { animationName: enter });
    fireEvent.animationEnd(a, { animationName: "spin" });
    expect(named("entered")).toEqual(["Open"]);
    fireEvent.animationEnd(a, { animationName: enter });
    expect(named("entered")).toEqual(["a", "Open"]);
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onAnimationEnd).toHaveBeenCalledTimes(3);
  });

  it("shows every item when the control that holds it takes focus", () => {
    render(
      <button type="button">
        <AnimatedList render={<span />}>
          <span>a</span>
          <span>b</span>
        </AnimatedList>
      </button>,
    );
    const button = screen.getByRole("button");
    const { matches } = button;
    vi.spyOn(button, "matches").mockImplementation((selector) =>
      selector === ":focus-visible" ? true : matches.call(button, selector),
    );
    see(false);
    expect(root()).toHaveAttribute("data-reveal", "armed");
    act(() => button.focus());
    expect(root()).toHaveAttribute("data-reveal", "done");
    expect(root().querySelectorAll("[data-animated-list-entered]")).toHaveLength(2);
  });
});
