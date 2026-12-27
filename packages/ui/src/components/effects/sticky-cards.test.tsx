import { act, render, screen, within } from "@testing-library/react";
import { type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  MockResizeObserver,
  recordAnimate,
  setReducedMotion,
  triggerResize,
} from "../../../test/observers.js";
import { StickyCard, StickyCards, type StickyCardsProps } from "./sticky-cards.js";

testEffectContract({
  slug: "sticky-cards",
  render: (props) => (
    <StickyCards {...props}>
      <StickyCard>One</StickyCard>
      <StickyCard>Two</StickyCard>
    </StickyCards>
  ),
});

/** The heights of the cards by their words. A box of 400 px scrolls, and the space between two is 40. */
let heights: Record<string, number>;
const view = 400;

const words = ["One", "Two", "Three"];
const Cards = ({ names = words, ...props }: StickyCardsProps & { names?: string[] }) => (
  <StickyCards {...props}>
    {names.map((name) => (
      <StickyCard key={name} data-testid={name}>
        <p>{name}</p>
      </StickyCard>
    ))}
  </StickyCards>
);
const Box = ({ children }: { children: ReactNode }) => (
  <div data-testid="box" style={{ overflowY: "scroll" }}>
    {children}
  </div>
);

const list = () => screen.getByRole("list");
const all = () => screen.getAllByRole("listitem");
const held = () => all().filter((card) => card.hasAttribute("data-held")).length;
/** Where a card is held below the first one, and the space above and below it. */
const placeOf = (card: HTMLElement) =>
  ["at", "above", "below"].map((name) =>
    card.style.getPropertyValue(`--glowyx-sticky-cards-${name}`),
  );
const heightOf = (card: Element) => heights[card.textContent ?? ""] ?? 0;

describe("StickyCards", () => {
  beforeEach(() => {
    heights = { One: 200, Two: 200, Three: 200, Four: 200, High: 900 };
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(view);
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
      new DOMRect(),
    ] as unknown as DOMRectList);
    // jsdom lays nothing out, and knows neither the spaces nor var().
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
      const style = real(element, pseudo);
      const known: Record<string, string> = {};
      if (element.matches("[data-sticky-cards-card]")) {
        Object.assign(known, { height: `${heightOf(element)}px`, scrollMarginTop: "20px" });
      } else if (element.matches("[data-glowyx-sticky-cards]")) {
        const cards = [...element.querySelectorAll("li")];
        const height = cards.reduce((sum, card) => sum + heightOf(card) + 40, -40);
        Object.assign(known, { rowGap: "40px", columnGap: "10px", height: `${height}px` });
      } else if (element.matches("p")) known.borderRadius = "12px";
      return new Proxy(style, {
        get: (from, name) => known[String(name)] ?? Reflect.get(from, name, from),
      });
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("holds each a little below the one before, with room to leave together", () => {
    render(<Cards />, { wrapper: Box });
    expect(held()).toBe(3);
    // The foot of the last one is 20 below that of the first, and 10 below that of the second.
    expect(all().map(placeOf)).toEqual([
      ["0px", "0px", "20px"],
      ["10px", "-20px", "10px"],
      ["20px", "-10px", "0px"],
    ]);
  });

  it("is a plain list on a server", () => {
    const html = renderToString(<Cards />);
    expect(html).toContain('role="list"');
    expect(html).not.toContain('data-held=""');
    expect(html).not.toMatch(/-(at|above|below|radius):\s*-?\d/);
  });

  it("is a plain list with one card, and with none", () => {
    const { rerender } = render(<Cards names={["One"]} />, { wrapper: Box });
    expect(held()).toBe(0);
    rerender(<Cards names={[]} />);
    expect(screen.queryAllByRole("listitem")).toEqual([]);
    rerender(<Cards />);
    expect(held()).toBe(3);
    rerender(<Cards names={["Two"]} />);
    expect(held()).toBe(0);
    expect(placeOf(screen.getByTestId("Two"))).toEqual(["", "", ""]);
  });

  it("is a plain list in a low window", () => {
    // In the mock no query matches, so the window has less than 480 px.
    render(<Cards />);
    expect(held()).toBe(0);
  });

  it("is a plain list where CSS would hold it in a box that doesn't scroll", () => {
    const { rerender } = render(<Cards />, {
      wrapper: ({ children }) => (
        <Box>
          <div style={{ overflowY: "hidden" }}>{children}</div>
        </Box>
      ),
    });
    expect(held()).toBe(0);
    rerender(<Cards key="again" />);
    expect(held()).toBe(0);
  });

  it("measures again when a card is added, moved or grows", () => {
    const { rerender } = render(<Cards />, { wrapper: Box });
    rerender(<Cards names={["One", "Two", "Three", "Four"]} />);
    expect(all().map((card) => placeOf(card)[0])).toEqual(["0px", "10px", "20px", "30px"]);
    rerender(<Cards names={["Four", "One", "Two", "Three"]} />);
    expect(placeOf(screen.getByTestId("Four"))[0]).toBe("0px");
    expect(placeOf(screen.getByTestId("One"))[0]).toBe("10px");
    // Now it is too high for the room: 400, less 24 that stay free, less 900, counted from 20.
    heights.One = 900;
    act(() => triggerResize(screen.getByTestId("One")));
    expect(placeOf(screen.getByTestId("One"))[0]).toBe("-544px");
    // It takes no place from the next one.
    expect(placeOf(screen.getByTestId("Two"))[0]).toBe("10px");
  });

  it("leaves its measures alone in a closed tab", () => {
    render(<Cards />, { wrapper: Box });
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([] as unknown as DOMRectList);
    heights.One = 0;
    act(() => triggerResize(list()));
    expect(held()).toBe(3);
  });

  it("makes a card smaller with each one on top of it", () => {
    const made = recordAnimate();
    render(<Cards />, { wrapper: Box });
    // Nothing lies on the last one.
    expect(made.map(({ target }) => target.parentElement)).toEqual(all().slice(0, 2));
    // The list is 680 long, so its whole way is 1080. The second card touches the first at 20 and is held at 210.
    expect(made[0]?.keyframes).toEqual([
      { offset: 0, transform: "scale(1)" },
      { offset: 0.38889, transform: "scale(1)" },
      { offset: 0.56481, transform: "scale(0.97)" },
      { offset: 0.60185, transform: "scale(0.97)" },
      { offset: 0.77778, transform: "scale(0.94)" },
      { offset: 1, transform: "scale(0.94)" },
    ]);
  });

  it("keeps the size of a card that is higher than the room", () => {
    const made = recordAnimate();
    render(<Cards names={["High", "One", "Two"]} />, { wrapper: Box });
    expect(made.map(({ target }) => target.textContent)).toEqual(["One"]);
  });

  it("darkens them as well, or does neither", () => {
    const made = recordAnimate();
    const shades = () => list().querySelectorAll("[data-sticky-cards-shade]").length;
    const { rerender } = render(<Cards recede="none" />, { wrapper: Box });
    expect(made).toEqual([]);
    expect(shades()).toBe(0);
    rerender(<Cards recede="shrink-dim" />);
    expect(shades()).toBe(3);
    const looks = made
      .filter(({ target }) => target.parentElement?.parentElement === all()[0])
      .map(({ keyframes }) => (keyframes as Keyframe[]).at(-1)?.opacity);
    expect(looks).toEqual([expect.closeTo(0.128)]);
  });

  it("holds the cards with reduced motion, and leaves them as they are", () => {
    setReducedMotion(true);
    const made = recordAnimate();
    render(<Cards recede="shrink-dim" />, { wrapper: Box });
    expect(held()).toBe(3);
    expect(made).toEqual([]);
    act(() => setReducedMotion(false));
    expect(made.length).toBeGreaterThan(0);
    act(() => setReducedMotion(true));
    expect(made.every(({ cancel }) => cancel.mock.calls.length === 1)).toBe(true);
  });

  it("writes the numbers as variables, only when they are given", () => {
    const written = () =>
      ["top", "peek", "gap"].map((name) =>
        list().style.getPropertyValue(`--glowyx-sticky-cards-${name}`),
      );
    const { rerender } = render(<Cards />);
    expect(written()).toEqual(["", "", ""]);
    rerender(<Cards top={96} peek={0} gap={12.5} />);
    expect(written()).toEqual(["96px", "0px", "12.5px"]);
    rerender(<Cards top={Number.NaN} peek={-4} gap={undefined} />);
    expect(written()).toEqual(["", "0px", ""]);
  });

  it("rounds its rim as what it holds", () => {
    render(<Cards />, { wrapper: Box });
    expect(all()[0]?.style.getPropertyValue("--glowyx-sticky-cards-radius")).toBe("12px");
  });

  it("can be numbered, and a card can be alone", () => {
    render(
      <StrictMode>
        <StickyCards render={<ol />}>
          <StickyCard>
            <p>In a list</p>
          </StickyCard>
        </StickyCards>
        <StickyCard render={<div />} data-testid="alone">
          Alone
        </StickyCard>
      </StrictMode>,
    );
    expect(list().tagName).toBe("OL");
    expect(within(list()).getByText("In a list")).toBeInTheDocument();
    expect(screen.getByTestId("alone")).not.toHaveAttribute("data-held");
  });

  it("watches each card once, and lets go of all", () => {
    const { rerender, unmount } = render(<Cards />, { wrapper: Box });
    const watching = (card: Element) =>
      [...MockResizeObserver.instances].filter(({ elements }) => elements.has(card)).length;
    const [first] = all();
    if (!first) throw new Error("No card");
    const before = watching(first);
    rerender(<Cards className="other" />);
    expect(watching(first)).toBe(before);
    unmount();
    expect(watching(first)).toBe(0);
  });
});
