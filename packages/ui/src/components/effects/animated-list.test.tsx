import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ComponentProps, Fragment, StrictMode, useLayoutEffect, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  recordAnimate,
  setAnimations,
  setReducedMotion,
  triggerIntersection,
} from "../../../test/observers.js";
import { AnimatedList, type AnimatedListProps } from "./animated-list.js";

// The contract's server runs in jsdom, where the component finds a document and takes useLayoutEffect,
// about which React 18 warns. So it gets what a real server gets. "says nothing on a server" below
// looks at a server without a document, with none of this.
const server = vi.hoisted(() => ({ rendering: false }));
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  const useLayoutEffect: typeof react.useLayoutEffect = (effect, deps) =>
    (server.rendering ? react.useEffect : react.useLayoutEffect)(effect, deps);
  return { ...react, useLayoutEffect };
});
vi.mock("react-dom/server", async (original) => {
  const real = await original<typeof import("react-dom/server")>();
  const renderToString: typeof real.renderToString = (...args) => {
    server.rendering = true;
    try {
      return real.renderToString(...args);
    } finally {
      server.rendering = false;
    }
  };
  return { ...real, renderToString };
});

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

/**
 * Lays every list out as rows of 50 px, from `top()` px below the top of the window. jsdom has no
 * layout, and no scroll anchoring: a `top` that changes with the list stands in for that.
 */
function layOut(top: () => number) {
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return items().indexOf(this) * 50;
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(50);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => new DOMRect(0, top(), 300, 500),
  );
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(function (
    this: HTMLElement,
  ) {
    return (this.closest("[hidden]") ? [] : [new DOMRect()]) as unknown as DOMRectList;
  });
}
/** Where a list of `length` items begins, of which the browser holds the last ones where they are. */
const anchored = (top: number, length: number) => () => top - (items().length - length) * 50;
/** Which items were moved, and from where. */
const moves = (made: ReturnType<typeof recordAnimate>) =>
  made.map((m) => [m.target.textContent, (m.keyframes as Keyframe[])[0]?.translate]);

/** Draws an item and drops the props it was given. */
function Dropping({ name }: { name: string }) {
  return <li>{name}</li>;
}

/** Notes the order it has in every commit, before the list's own effects. */
function Measuring({ seen, ...props }: ComponentProps<"li"> & { seen: string[] }) {
  const ref = useRef<HTMLLIElement>(null);
  useLayoutEffect(() => {
    seen.push(ref.current?.style.getPropertyValue("--glowyx-animated-list-order") ?? "");
  });
  return <li {...props} ref={ref} />;
}

describe("AnimatedList", () => {
  beforeEach(() => setAnimations([{ animationName: enter }]));
  afterEach(() => vi.restoreAllMocks());

  it("says nothing on a server", async () => {
    const said = vi.spyOn(console, "error");
    const { renderToString } =
      await vi.importActual<typeof import("react-dom/server")>("react-dom/server");
    vi.resetModules();
    vi.stubGlobal("document", undefined);
    try {
      const { AnimatedList: OnServer } = await import("./animated-list.js");
      const html = renderToString(
        <OnServer>
          <li>a</li>
        </OnServer>,
      );
      expect(html).toContain("data-animated-list-item");
    } finally {
      vi.unstubAllGlobals();
      vi.resetModules();
    }
    expect(said.mock.calls).toEqual([]);
  });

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

  it("slides the others from where they were", () => {
    layOut(() => 100);
    const made = recordAnimate();
    const { rerender } = render(list("abc"));
    rerender(list("abc"));
    expect(made).toHaveLength(0);
    rerender(list("zabc"));
    expect(moves(made)).toEqual([
      ["a", "0px -50px"],
      ["b", "0px -50px"],
      ["c", "0px -50px"],
    ]);
    expect(made[0]?.keyframes).toEqual([{ translate: "0px -50px" }, { translate: "0px 0px" }]);
    expect(made[0]?.options).toEqual({
      duration: 450,
      easing: "cubic-bezier(.2,.7,.2,1)",
      composite: "add",
    });
  });

  it("moves nothing that the browser holds in place when an item is added above it", () => {
    // Offsets are whole pixels and a scroll need not be, so the two can differ by a part of one.
    layOut(() => (items().length > 3 ? -69.6 : -20));
    const made = recordAnimate();
    const { rerender } = render(list("abc"));
    rerender(list("zabc"));
    expect(made).toHaveLength(0);
  });

  it("moves nothing that the browser holds in place when the top item in view goes", () => {
    layOut(anchored(-120, 6));
    const made = recordAnimate();
    const { rerender } = render(list("abcdef"));
    rerender(list("abdef"));
    // The one before it comes into view from above. The others stay.
    expect(moves(made)).toEqual([["b", "0px -50px"]]);
  });

  it("lays out what is on its way in view, for the browser to hold it, and leaves the rest alone", () => {
    const top = anchored(-100, 6);
    layOut(top);
    vi.spyOn(document.documentElement, "scrollTop", "get").mockReturnValue(100);
    /** The items that are to be laid out, each time that the list is measured. */
    const asked = new Set<string>();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this !== root()) return new DOMRect(0, top() + items().indexOf(this) * 50, 300, 50);
      const some = items().filter((el) => el.style.columnFill === "auto");
      if (some.length) asked.add(some.map((el) => el.textContent).join(""));
      return new DOMRect(0, top(), 300, 500);
    });
    const { rerender } = render(list("abcdef"));
    const d = items()[3] as HTMLElement;
    d.style.columnFill = "balance";
    vi.spyOn(window, "getComputedStyle").mockImplementation(
      (el) =>
        ({ transform: "none", translate: el === d ? "0px 20px" : "none" }) as CSSStyleDeclaration,
    );
    rerender(list("zabcdef"));
    // The first two are above the window.
    expect([...asked]).toEqual(["cdef"]);
    asked.clear();
    rerender(list("yzabcdef"));
    expect([...asked]).toEqual(["d"]);
    expect(
      items()
        .map((el) => el.style.columnFill)
        .join(""),
    ).toBe("balance");
  });

  it("gives an item its order back before an effect of its own runs", () => {
    const seen: string[] = [];
    const draw = (names: string) => (
      <AnimatedList>
        {[...names].map((name) =>
          name === "b" ? <Measuring key={name} seen={seen} /> : <li key={name}>{name}</li>,
        )}
      </AnimatedList>
    );
    const { rerender } = render(draw("ab"));
    rerender(draw("zab"));
    expect(seen).toEqual(["1", "1"]);
  });

  it("slides what the browser has moved on screen, and by no more than that", () => {
    // It could scroll back by 20 px only.
    layOut(() => (items().length > 3 ? 80 : 100));
    const made = recordAnimate();
    const { rerender } = render(list("abc"));
    rerender(list("zabc"));
    expect(moves(made)).toEqual([
      ["a", "0px -30px"],
      ["b", "0px -30px"],
      ["c", "0px -30px"],
    ]);
  });

  it("slides items that change places", () => {
    layOut(() => 100);
    const made = recordAnimate();
    const { rerender } = render(list("ab"));
    rerender(list("ba"));
    expect(moves(made)).toEqual([
      ["b", "0px 50px"],
      ["a", "0px -50px"],
    ]);
    expect(named("late")).toEqual([]);
  });

  it("closes the gap when an item goes", () => {
    layOut(() => 100);
    const made = recordAnimate();
    const { rerender } = render(list("abc"));
    rerender(list("bc"));
    expect(moves(made)).toEqual([
      ["b", "0px 50px"],
      ["c", "0px 50px"],
    ]);
  });

  it("slides only the items on screen", () => {
    layOut(() => 0);
    const made = recordAnimate();
    const rows = Array.from({ length: 300 }, (_, i) => `Row ${i}`);
    const draw = (names: string[]) => (
      <AnimatedList>
        {names.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </AnimatedList>
    );
    const { rerender } = render(draw(rows));
    rerender(draw(["New", ...rows]));
    expect(made.length).toBe(Math.ceil(window.innerHeight / 50));
  });

  it("slides nothing under reduced motion", () => {
    setReducedMotion(true);
    layOut(() => 100);
    const made = recordAnimate();
    const { rerender } = render(list("abc"));
    rerender(list("zabc"));
    expect(made).toHaveLength(0);
    expect(items()).toHaveLength(4);
  });

  it("has let every item in under reduced motion, for when that is turned off", () => {
    const { rerender } = render(list("ab"));
    expect(named("entered")).toEqual([]);
    act(() => setReducedMotion(true));
    expect(named("entered")).toEqual(["a", "b"]);
    rerender(list("zab"));
    expect(named("entered")).toEqual(["z", "a", "b"]);
    see(false);
    rerender(list("yzab"));
    expect(root()).toHaveAttribute("data-reveal", "armed");
    expect(named("entered")).toEqual([]);
  });

  it("slides nothing while it is held", () => {
    layOut(() => 100);
    const made = recordAnimate();
    const { rerender } = render(list("abc"));
    see(false);
    rerender(list("zabc"));
    expect(made).toHaveLength(0);
  });

  it("works without Element.animate", () => {
    layOut(() => 100);
    const { rerender } = render(list("abc"));
    rerender(list("zabc"));
    expect(items()).toHaveLength(4);
  });

  it("slides nothing when the list was hidden", () => {
    layOut(() => 100);
    const made = recordAnimate();
    const draw = (names: string, hidden: boolean) => <div hidden={hidden}>{list(names)}</div>;
    const { rerender } = render(draw("abc", true));
    rerender(draw("zabc", false));
    expect(made).toHaveLength(0);
    rerender(draw("yzabc", false));
    expect(made).toHaveLength(4);
  });

  it("slides nothing when one of its items grows", () => {
    layOut(() => 100);
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return items().indexOf(this) * (root().title === "large" ? 80 : 50);
    });
    const made = recordAnimate();
    const { rerender } = render(list("abc"));
    rerender(list("abc", { title: "large" }));
    expect(made).toHaveLength(0);
  });

  it("starts from where a grown item has put the others", () => {
    layOut(() => 100);
    const made = recordAnimate();
    const { rerender } = render(list("ab"));
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return items().indexOf(this) * 50 + (this.textContent === "b" ? 80 : 0);
    });
    rerender(list("zab"));
    expect(moves(made)).toEqual([
      ["a", "0px -50px"],
      ["b", "0px -50px"],
    ]);
  });
});
