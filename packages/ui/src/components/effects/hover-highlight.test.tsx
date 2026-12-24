import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { recordAnimate, setReducedMotion, triggerResize } from "../../../test/observers.js";
import { HoverHighlight, HoverHighlightItem, type HoverHighlightProps } from "./hover-highlight.js";

testEffectContract({
  slug: "hover-highlight",
  render: (props) => (
    <HoverHighlight {...props}>
      <HoverHighlightItem value="one">One</HoverHighlightItem>
    </HoverHighlight>
  ),
});

const List = ({
  names = ["One", "Two", "Three"],
  ...props
}: HoverHighlightProps & { names?: string[] }) => (
  <HoverHighlight {...props}>
    <ul>
      {names.map((name) => (
        <li key={name}>
          <HoverHighlightItem value={name.toLowerCase()} render={<a href={`#${name}`}>{name}</a>} />
        </li>
      ))}
    </ul>
  </HoverHighlight>
);

describe("Hover Highlight", () => {
  /** Where each item lies, by its text. */
  let places: Record<string, [x: number, y: number, width: number]>;
  let ringed: Element | null;

  beforeEach(() => {
    places = { One: [0, 0, 60], Two: [60, 0, 80], Three: [140, 0, 90] };
    ringed = null;
    const place = (el: HTMLElement) => places[el.textContent ?? ""];
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return place(this)?.[0] ?? 0;
    });
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return place(this)?.[1] ?? 0;
    });
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return place(this)?.[2] ?? 0;
    });
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(32);
    vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.parentElement?.closest("[data-glowyx-hover-highlight]") ?? null;
    });
    const { matches } = Element.prototype;
    vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector) {
      return selector === ":focus-visible" ? this === ringed : matches.call(this, selector);
    });
  });
  afterEach(() => vi.restoreAllMocks());

  const show = async (props: Parameters<typeof List>[0] = {}) => {
    const view = render(<List {...props} />);
    await act(async () => {});
    return {
      ...view,
      update: async (next: Parameters<typeof List>[0]) => {
        view.rerender(<List {...next} />);
        await act(async () => {});
      },
    };
  };
  const root = () => document.querySelector("[data-glowyx-hover-highlight]") as HTMLElement;
  const pane = () => document.querySelector<HTMLElement>("[data-hover-highlight-pane]");
  /** Where the pane is and how wide, or null when there is none to see. */
  const at = () => {
    const drawn = pane();
    if (!drawn?.hasAttribute("data-shown")) return null;
    // jsdom leaves out a y of 0.
    const [x, y = 0] = (drawn.style.transform.match(/-?\d+/g) ?? []).map(Number);
    return [x, y, Number.parseFloat(drawn.style.width)];
  };
  const glides = () => pane()?.hasAttribute("data-glide");
  const over = (name: string, pointerType = "mouse") =>
    fireEvent.pointerOver(screen.getByText(name), { pointerType });
  const leave = () => fireEvent.pointerLeave(root());
  const tabTo = (name: string) => {
    ringed = screen.getByText(name);
    act(() => screen.getByText(name).focus());
  };
  const one = [0, 0, 60];
  const two = [60, 0, 80];
  const three = [140, 0, 90];

  it("appears in place, then glides, and fades away with the pointer", async () => {
    await show();
    expect(pane()).toBeNull();
    over("Two");
    expect(at()).toEqual(two);
    expect(glides()).toBe(false);
    over("Three");
    expect(at()).toEqual(three);
    expect(glides()).toBe(true);
    leave();
    expect(at()).toBeNull();
    over("One");
    expect(at()).toEqual(one);
    expect(glides()).toBe(false);
  });

  it("stays where it was in a gap and on an item out of use", async () => {
    await show();
    over("Two");
    fireEvent.pointerOver(root(), { pointerType: "mouse" });
    expect(at()).toEqual(two);
    screen.getByText("Three").setAttribute("aria-disabled", "true");
    over("Three");
    expect(at()).toEqual(two);
  });

  it("goes back to the current item, and to another one that is chosen", async () => {
    const { update } = await show({ value: "one" });
    expect(at()).toEqual(one);
    over("Three");
    leave();
    expect(at()).toEqual(one);
    expect(glides()).toBe(true);
    await update({ value: "two" });
    expect(at()).toEqual(two);
    expect(glides()).toBe(true);
    await update({ value: null });
    expect(at()).toBeNull();
  });

  it("follows the keyboard, and not a finger or a click", async () => {
    await show({ value: "one" });
    over("Two", "touch");
    expect(at()).toEqual(one);
    act(() => screen.getByText("Two").focus());
    expect(at()).toEqual(one);
    tabTo("Three");
    expect(at()).toEqual(three);
    // Whatever moved last leads.
    over("Two");
    expect(at()).toEqual(two);
    leave();
    expect(at()).toEqual(three);
    act(() => screen.getByText("Three").blur());
    expect(at()).toEqual(one);
  });

  it.each([
    ["hover", two, null],
    ["focus", null, three],
  ] as const)("follows only the %s when asked", async (follow, pointed, focused) => {
    await show({ follow });
    over("Two");
    expect(at()).toEqual(pointed);
    leave();
    tabTo("Three");
    expect(at()).toEqual(focused);
  });

  it("goes along with an item that moves to another line, without a glide", async () => {
    await show();
    over("One");
    over("Three");
    places.Three = [0, 32, 120];
    act(() => triggerResize(root(), 150, 64));
    expect(at()).toEqual([0, 32, 120]);
    expect(glides()).toBe(false);
  });

  it("fades when the lit item goes, or falls back to the current one", async () => {
    const { update } = await show();
    over("Two");
    await update({ names: ["One", "Three"] });
    expect(at()).toBeNull();
    await update({ value: "one" });
    over("Two");
    await update({ value: "one", names: ["One", "Three"] });
    expect(at()).toEqual(one);
  });

  it("tells which item it is on, once each", async () => {
    const onHighlightChange = vi.fn();
    await show({ value: "one", onHighlightChange });
    expect(onHighlightChange).not.toHaveBeenCalled();
    over("Two");
    over("Two");
    over("Three");
    leave();
    expect(onHighlightChange.mock.calls).toEqual([["two"], ["three"], ["one"]]);
  });

  it("lies in the last two pixels as an underline", async () => {
    await show({ variant: "underline", value: "two" });
    expect(at()).toEqual([60, 30, 80]);
    expect(pane()?.style.height).toBe("2px");
  });

  it("fades in at the new item with reduced motion", async () => {
    const played = recordAnimate();
    setReducedMotion(true);
    await show();
    over("One");
    expect(played).toHaveLength(0);
    over("Two");
    expect(played.map(({ keyframes }) => keyframes)).toEqual([[{ opacity: 0 }, { opacity: 1 }]]);
    expect(played[0]?.target).toBe(pane());
    const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("");
    expect(css).toContain(
      "(prefers-reduced-motion: reduce){[data-hover-highlight-pane][data-glide]",
    );
  });

  it("sends no pane from a server, and has the current item draw itself until there is one", () => {
    expect(renderToString(<List />)).not.toMatch(/highlight-pane=|highlight-current=/);
    const html = renderToString(<List value="two" />);
    expect(html).not.toContain("highlight-pane=");
    expect(html.match(/highlight-current=/g)).toHaveLength(1);
    expect(html).toMatch(/highlight-current="" href="#Two"|href="#Two"[^>]*highlight-current=/);
  });

  it("hides the pane from screen readers, and an item alone is what it was", async () => {
    await show({ value: "one" });
    expect(pane()).toHaveAttribute("aria-hidden", "true");
    render(<HoverHighlightItem value="x">Alone</HoverHighlightItem>);
    expect(screen.getByText("Alone")).toBeVisible();
  });
});
