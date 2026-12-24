import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion } from "../../../test/observers.js";
import { push } from "../../lib/dock-lens.js";
import { Dock, DockItem, type DockProps } from "./dock.js";

const icon = <svg aria-hidden="true" />;

testEffectContract({
  slug: "dock",
  render: (props) => (
    <Dock label="Main" {...props}>
      <DockItem label="Home" href="#home">
        {icon}
      </DockItem>
      <DockItem label="Search">{icon}</DockItem>
    </Dock>
  ),
});

// @ts-expect-error A bar of icons needs a name.
export const nameless = <Dock />;
// @ts-expect-error So does each icon.
export const unnamed = <DockItem href="#home" />;

describe("Dock's parts", () => {
  it("is a named landmark with a list of named links and buttons", () => {
    render(
      <Dock label="Main">
        <DockItem label="Home" href="/" aria-current="page">
          {icon}
        </DockItem>
        <DockItem label="Search">{icon}</DockItem>
      </Dock>,
    );
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(within(nav).getByRole("list")).getAllByRole("listitem")).toHaveLength(2);
    expect(within(nav).getByRole("list")).toHaveAttribute("role", "list");
    const home = screen.getByRole("link", { name: "Home" });
    expect(home).toHaveAttribute("aria-current", "page");
    expect(home).not.toHaveAttribute("aria-label");
    expect(screen.getByRole("button", { name: "Search" })).toHaveAttribute("type", "button");
  });

  it("reads an icon's own title to nobody", () => {
    render(
      <Dock label="Main">
        <DockItem label="Home">
          <svg role="img">
            <title>House</title>
          </svg>
        </DockItem>
      </Dock>,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("Home");
  });

  it("is a group of tools when render says so", () => {
    render(
      <Dock
        label="Tools"
        // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form
        render={<div role="group" />}
      >
        <DockItem label="Undo">{icon}</DockItem>
      </Dock>,
    );
    expect(screen.getByRole("group", { name: "Tools" }).tagName).toBe("DIV");
  });

  it("takes a router's link, without a type of ours", () => {
    render(
      <Dock label="Main">
        <DockItem label="Inbox" render={<a href="/inbox" />}>
          {icon}
        </DockItem>
      </Dock>,
    );
    const link = screen.getByRole("link", { name: "Inbox" });
    expect(link).toHaveAttribute("href", "/inbox");
    expect(link).not.toHaveAttribute("type");
  });

  it("turns a button off, and never a link", () => {
    const pressed = vi.fn();
    render(
      <Dock label="Main">
        <DockItem label="Undo" disabled onClick={pressed}>
          {icon}
        </DockItem>
        <DockItem label="Home" href="/" disabled>
          {icon}
        </DockItem>
      </Dock>,
    );
    expect(screen.getByRole("button")).toBeDisabled();
    fireEvent.click(screen.getByRole("button"));
    expect(pressed).not.toHaveBeenCalled();
    expect(screen.getByRole("link")).not.toHaveAttribute("disabled");
  });

  it("gives an item's className, ref and handlers to the link itself", () => {
    const ref = createRef<HTMLElement>();
    const onClick = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <Dock label="Main">
        <DockItem ref={ref} label="Home" href="/" className="caller" onClick={onClick}>
          {icon}
        </DockItem>
      </Dock>,
    );
    expect(ref.current).toBe(screen.getByRole("link"));
    expect([...(ref.current?.classList ?? [])].at(-1)).toBe("caller");
    fireEvent.click(screen.getByRole("link"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("lights its lamps in the theme's cobalt, or in a colour of the caller's", () => {
    const bar = (color?: string) => (
      <Dock label="Main" color={color}>
        <DockItem label="Home">{icon}</DockItem>
      </Dock>
    );
    const { rerender } = render(bar());
    const colour = () =>
      screen.getByRole("navigation").style.getPropertyValue("--glowyx-dock-color");
    expect(colour()).toContain("--glow-1");
    rerender(bar("red"));
    expect(colour()).toBe("red");
  });

  it("draws the focus ring in the theme's ring colour at full strength", () => {
    render(
      <Dock label="Main">
        <DockItem label="Home">{icon}</DockItem>
      </Dock>,
    );
    expect(document.querySelector("[data-dock-icon]")).toHaveClass(
      "group-focus-visible/dock-item:shadow-[0_0_0_calc(3px/var(--glowyx-dock-scale,1))_var(--ring,oklch(0.55_0.22_265))]",
      "group-focus-visible/dock-item:outline-hidden",
    );
  });
});

describe("Dock's lens", () => {
  /** The item that `matches` calls hovered, and the one it calls focused. */
  let hovered: Element | undefined;
  let focused: Element | undefined;

  beforeEach(() => {
    hovered = focused = undefined;
    vi.useFakeTimers();
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(1000);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.matches("[data-dock-item]")
        ? new DOMRect(300 + this.offsetLeft, 508, 44, 60)
        : new DOMRect(300, 500, 236, 62);
    });
    const { matches } = Element.prototype;
    vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector) {
      if (selector === ":hover") return this === hovered;
      if (selector === ":focus-visible") return this === focused;
      return matches.call(this, selector);
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const names = ["Home", "Search", "Inbox", "Saved", "Settings"];
  const item = (name: string) => screen.getByRole("link", { name });

  /** Five items of 44 px in a row, whose labels float, as from 640 px on. */
  function show(props: Partial<DockProps> = {}, place = "absolute") {
    render(
      <Dock label="Main" {...props}>
        {names.map((name) => (
          <DockItem key={name} label={name} href="#x">
            {icon}
          </DockItem>
        ))}
      </Dock>,
    );
    names.forEach((name, i) => {
      for (const [key, value] of Object.entries({
        offsetLeft: 8 + 44 * i,
        offsetTop: 8,
        offsetWidth: 44,
        offsetHeight: 60,
      }))
        Object.defineProperty(item(name), key, { value, configurable: true });
      const label = item(name).querySelector<HTMLElement>("[data-dock-label]") as HTMLElement;
      label.style.position = place;
      Object.defineProperty(label, "offsetWidth", { value: 60 });
    });
  }
  function settle(): void {
    for (let i = 0; vi.getTimerCount() > 0 && i < 300; i++) vi.advanceTimersByTime(16);
  }
  /** Moves the pointer onto an item, with the events a browser sends for it. */
  function pointAt(name: string, pointerType = "mouse", scale = 1): void {
    const from = hovered ?? null;
    hovered = item(name);
    const at = {
      bubbles: true,
      clientX: 300 + scale * (8 + 44 * names.indexOf(name) + 22),
      clientY: 530,
      pointerType,
    };
    hovered.dispatchEvent(new PointerEvent("pointerover", { ...at, relatedTarget: from }));
    hovered.dispatchEvent(new PointerEvent("pointermove", at));
    settle();
  }
  function focus(name: string): void {
    focused = item(name);
    act(() => (focused as HTMLElement).focus());
    settle();
  }
  const read = (name: string, property: string) =>
    Number.parseFloat(item(name).style.getPropertyValue(`--glowyx-dock-${property}`) || "0");
  const marked = (mark: string) =>
    [...document.querySelectorAll(`[data-${mark}]`)].map((el) => el.textContent);

  it("grows the icon under the pointer most, and leaves that point where it is", () => {
    show();
    pointAt("Inbox");
    expect(read("Inbox", "shift")).toBeCloseTo(0, 2);
    expect(read("Inbox", "scale")).toBeCloseTo((44 + 2 * push(22, 0.4)) / 44, 3);
    expect(read("Search", "shift")).toBeLessThan(0);
    expect(read("Saved", "shift")).toBeCloseTo(-read("Search", "shift"), 2);
    expect(read("Home", "scale")).toBeLessThan(read("Search", "scale"));
    expect(read("Inbox", "lamp")).toBeCloseTo(1, 3);
    expect(marked("active")).toEqual(["Inbox"]);
  });

  it("is at rest when the pointer has left", () => {
    show();
    pointAt("Inbox");
    hovered = undefined;
    window.dispatchEvent(
      new PointerEvent("pointermove", { clientX: 900, clientY: 100, pointerType: "mouse" }),
    );
    settle();
    for (const name of names)
      expect([read(name, "shift"), read(name, "scale"), read(name, "lamp")]).toEqual([0, 1, 0]);
    expect(marked("active")).toEqual([]);
  });

  it.each([
    [5, 2],
    [0.5, 1],
    [Number.NaN, 1.4],
  ])("takes a magnification of %s for %s", (magnification, used) => {
    show({ magnification });
    pointAt("Inbox");
    expect(read("Inbox", "scale")).toBeCloseTo((44 + 2 * push(22, used - 1)) / 44, 3);
  });

  it("grows less with less room beside it, so the page never scrolls sideways", () => {
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(300 + 236 + 20);
    show();
    pointAt("Inbox");
    // 20 px of room, 8 of them kept: 2 × 12 / 120.
    expect(read("Inbox", "scale")).toBeCloseTo((44 + 2 * push(22, 0.2)) / 44, 3);
  });

  it("grows the icon under the pointer in a scaled parent, and the one that has the focus", () => {
    // Drawn at 236 px, as the stub says, and laid out at half of it.
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(118);
    show();
    pointAt("Home", "mouse", 2);
    expect(marked("active")).toEqual(["Home"]);
    expect(read("Home", "shift")).toBeCloseTo(0, 2);
    pointAt("Search", "mouse", 2);
    expect(marked("active")).toEqual(["Search"]);
    expect(read("Search", "shift")).toBeCloseTo(0, 2);
    const bar = screen.getByRole("navigation").style;
    expect(Number.parseFloat(bar.getPropertyValue("--glowyx-dock-end"))).toBeCloseTo(
      push(118 - 74, 0.4),
      2,
    );
    focus("Saved");
    expect(marked("active")).toEqual(["Saved"]);
    expect(read("Saved", "shift")).toBeCloseTo(0, 2);
  });

  it.each([
    ["auto", 0.2],
    ["hidden", 0.2],
    ["visible", 0.4],
  ])("counts the room to the sides of a box with overflow %s", (overflowX, extra) => {
    show();
    const box = screen.getByRole("navigation").parentElement as HTMLElement;
    box.style.overflowX = overflowX;
    // 20 px on each side of the bar, inside a border of 2.
    Object.defineProperties(box, {
      getBoundingClientRect: { value: () => new DOMRect(278, 400, 280, 200) },
      clientLeft: { value: 2 },
      clientWidth: { value: 276 },
    });
    pointAt("Inbox");
    expect(read("Inbox", "scale")).toBeCloseTo((44 + 2 * push(22, extra)) / 44, 3);
  });

  it("lights and doesn't grow where the labels stand under the icons", () => {
    show({}, "static");
    pointAt("Inbox");
    expect(read("Inbox", "scale")).toBe(1);
    expect(read("Inbox", "lamp")).toBeGreaterThan(0.8);
    expect(marked("active")).toEqual(["Inbox"]);
  });

  it("stays with an item while the pointer is on its label", () => {
    show();
    pointAt("Inbox");
    const label = item("Inbox").querySelector("[data-dock-label]");
    label?.dispatchEvent(
      new PointerEvent("pointermove", {
        bubbles: true,
        clientX: 460,
        clientY: 480,
        pointerType: "mouse",
      }),
    );
    settle();
    expect(marked("active")).toEqual(["Inbox"]);
    expect(read("Inbox", "shift")).toBeCloseTo(0, 2);
  });

  it("keeps both labels, one from the pointer and one from focus, 4 px apart", () => {
    show();
    focus("Search");
    expect(marked("active")).toEqual(["Search"]);
    pointAt("Inbox");
    expect([marked("active"), marked("beside")]).toEqual([["Inbox"], ["Search"]]);
    expect(read("Inbox", "nudge")).toBe(0);
    expect(read("Search", "nudge")).toBeLessThan(0);
    focus("Saved");
    expect([marked("active"), marked("beside")]).toEqual([["Saved"], ["Inbox"]]);
  });

  it("drops the second label when focus or the pointer has gone, though nothing else moves", () => {
    show();
    focus("Search");
    pointAt("Inbox");
    focused = undefined;
    act(() => item("Search").blur());
    settle();
    expect([marked("active"), marked("beside")]).toEqual([["Inbox"], []]);
    focus("Saved");
    expect([marked("active"), marked("beside")]).toEqual([["Saved"], ["Inbox"]]);
    hovered = undefined;
    fireEvent.pointerLeave(screen.getByRole("navigation"), { relatedTarget: document.body });
    settle();
    expect([marked("active"), marked("beside")]).toEqual([["Saved"], []]);
  });

  it("puts every label away on Escape, until the next visit", () => {
    show();
    focus("Search");
    pointAt("Inbox");
    const heard = vi.fn();
    window.addEventListener("keydown", heard);
    expect(fireEvent.keyDown(item("Search"), { key: "Escape" })).toBe(true);
    window.removeEventListener("keydown", heard);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(marked("dismissed")).toEqual(["Search", "Inbox"]);
    // A scroll measures again. That is no new visit.
    window.dispatchEvent(new Event("scroll"));
    settle();
    expect(marked("dismissed")).toEqual(["Search", "Inbox"]);
    pointAt("Saved");
    expect(marked("dismissed")).toEqual(["Search"]);
    pointAt("Inbox");
    expect(marked("dismissed")).toEqual(["Search"]);
    pointAt("Search");
    expect(marked("dismissed")).toEqual([]);
  });

  it("ignores a key and a focus that come from the window", () => {
    show();
    expect(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    }).not.toThrow();
    expect(marked("dismissed")).toEqual([]);
  });

  it("does nothing for a finger", () => {
    show();
    pointAt("Inbox", "touch");
    expect(item("Inbox").style.getPropertyValue("--glowyx-dock-scale")).toBe("");
    expect(marked("active")).toEqual([]);
  });

  it("gives every label its place under reduced motion before anyone comes, and nothing else", () => {
    setReducedMotion(true);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(300 + 236);
    show();
    // `show` sets the sizes after the first render. A resize places the labels again.
    window.dispatchEvent(new Event("resize"));
    // The middle of the last item is at 506 and its label is 60 wide, on a page of 536.
    expect(read("Settings", "nudge")).toBe(-8);
    expect(read("Home", "nudge")).toBe(0);
    expect(item("Settings").style.getPropertyValue("--glowyx-dock-scale")).toBe("");
  });

  it("moves labels aside and hides them on Escape under reduced motion too", () => {
    setReducedMotion(true);
    show();
    focus("Saved");
    pointAt("Inbox");
    expect(read("Inbox", "nudge")).toBe(0);
    // Two labels 60 wide need 64 between their middles, and the items are 44 apart.
    expect(read("Saved", "nudge")).toBe(20);
    expect(marked("active")).toEqual([]);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(marked("dismissed")).toEqual(["Inbox", "Saved"]);
  });

  it("moves the second label as far as it takes in a scaled parent", () => {
    setReducedMotion(true);
    // Drawn at 236 px, as the stub says, and laid out at half of it.
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(118);
    show();
    focus("Saved");
    pointAt("Inbox");
    // Drawn at 120 px, the labels need 124 between their middles, and the items are 44 apart.
    expect(read("Saved", "nudge")).toBe(80 / 2);
  });
});
