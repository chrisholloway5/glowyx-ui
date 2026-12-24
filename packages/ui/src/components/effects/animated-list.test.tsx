import { fireEvent, render } from "@testing-library/react";
import { Fragment } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations } from "../../../test/observers.js";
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
});
