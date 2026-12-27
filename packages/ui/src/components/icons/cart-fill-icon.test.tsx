import { render } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartFillIcon } from "./cart-fill-icon.js";

const slot = (name: string) => `[data-slot=cart-fill-icon${name}]`;
const icon = () => document.querySelector(slot("")) as SVGSVGElement;
const boxes = () => Array.from(icon().querySelectorAll(slot("-box")));
const shown = () => boxes().filter((box) => !box.classList.contains("opacity-0")).length;

/** What was moved by script, by its slot, and the first and the last keyframe. */
const animate = vi.fn(function (this: Element, _keyframes: Keyframe[], _options: object) {});
const moved = () =>
  animate.mock.contexts.map((element) =>
    (element as Element).getAttribute("data-slot")?.replace("cart-fill-icon-", ""),
  );

let reduced = false;
const original = Element.prototype.animate;

beforeEach(() => {
  reduced = false;
  animate.mockClear();
  Element.prototype.animate = animate as unknown as typeof original;
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query.includes("reduce"),
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

/** What a server wrote is put into the page by hand, so nobody else takes it away. */
afterEach(() => {
  Element.prototype.animate = original;
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const levels = [
  [undefined, 0, null],
  [0, 0, "empty"],
  [1, 1, "some"],
  [3, 1, "some"],
  [4, 2, "some"],
  [5, 2, "some"],
  [6, 3, "full"],
  [120, 3, "full"],
] as const;

describe("CartFillIcon", () => {
  it("holds up to three boxes", () => {
    const { rerender } = render(<CartFillIcon />);
    for (const [count, drawn, level] of [...levels].reverse()) {
      rerender(<CartFillIcon count={count} />);
      expect(shown(), `${count}`).toBe(drawn);
      expect(icon().getAttribute("data-level"), `${count}`).toBe(level);
    }
  });

  it("draws every level on the server as it is", () => {
    for (const [count, drawn, level] of levels) {
      document.body.innerHTML = renderToString(<CartFillIcon count={count} />);
      expect(shown(), `${count}`).toBe(drawn);
      expect(icon().getAttribute("data-level"), `${count}`).toBe(level);
    }
  });

  it("is full from the count that is asked for", () => {
    const drawn = (full: number) =>
      [1, 2, 3, 4].map((count) => {
        document.body.innerHTML = renderToString(<CartFillIcon count={count} full={full} />);
        return shown();
      });
    expect(drawn(3)).toEqual([1, 2, 3, 3]);
    expect(drawn(2)).toEqual([1, 3, 3, 3]);
    for (const full of [1, 0, -4, Number.NaN]) expect(drawn(full), `${full}`).toEqual([3, 3, 3, 3]);
    expect(drawn(Number.POSITIVE_INFINITY)).toEqual([1, 1, 1, 1]);
  });

  it("takes odd counts as Cart Button does", () => {
    const { rerender } = render(<CartFillIcon count={-1} />);
    expect([shown(), icon().getAttribute("data-level")]).toEqual([0, "empty"]);
    // Half a kilogram is one thing in the cart.
    rerender(<CartFillIcon count={0.5} />);
    expect([shown(), icon().getAttribute("data-level")]).toEqual([1, "some"]);
    rerender(<CartFillIcon count={Number.POSITIVE_INFINITY} />);
    expect([shown(), icon().getAttribute("data-level")]).toEqual([3, "full"]);
    for (const count of [Number.NaN, null as never]) {
      rerender(<CartFillIcon count={count} />);
      expect([shown(), icon().getAttribute("data-level")]).toEqual([0, null]);
    }
  });

  it("moves nothing when it first appears", () => {
    render(
      <StrictMode>
        <CartFillIcon count={3} refusedKey={2} />
      </StrictMode>,
    );
    expect(animate).not.toHaveBeenCalled();
  });

  it("lets a box fall for each thing more and lifts one for each thing less", () => {
    const { rerender } = render(<CartFillIcon count={1} />);
    rerender(<CartFillIcon count={2} />);
    expect(moved()).toEqual(["guest"]);
    const [falls] = animate.mock.calls[0] ?? [];
    expect(falls?.[0]).toMatchObject({ translate: "0px -6px" });
    expect(falls?.at(-1)).toMatchObject({ translate: "0px 0px" });

    // One more is drawn: it falls by its own transition.
    rerender(<CartFillIcon count={4} />);
    expect(animate).toHaveBeenCalledOnce();

    rerender(<CartFillIcon count={5} />);
    rerender(<CartFillIcon count={4} />);
    expect(moved()).toEqual(["guest", "guest", "guest"]);
    const [lifts] = animate.mock.calls[2] ?? [];
    expect(lifts?.[0]).toMatchObject({ translate: "0px 0px" });
    expect(lifts?.at(-1)).toMatchObject({ translate: "0px -6px" });
  });

  it("only lets the heap bounce once it is full", () => {
    const { rerender } = render(<CartFillIcon count={5} />);
    rerender(<CartFillIcon count={6} />);
    expect(animate).not.toHaveBeenCalled();
    rerender(<CartFillIcon count={7} />);
    expect(moved()).toEqual(["heap"]);
    // One is lifted off it, and it is as high as before.
    rerender(<CartFillIcon count={6} />);
    expect(moved()).toEqual(["heap", "guest"]);
  });

  it("shakes each time the refusal changes, and for nothing else", () => {
    const { rerender } = render(<CartFillIcon count={2} />);
    rerender(<CartFillIcon count={2} refusedKey={1} />);
    expect(moved()).toEqual(["cart"]);
    rerender(<CartFillIcon count={2} refusedKey={1} size="lg" className="text-info" />);
    rerender(<CartFillIcon count={2} refusedKey={1} full={9} />);
    expect(animate).toHaveBeenCalledOnce();
    rerender(<CartFillIcon count={2} refusedKey={2} full={9} />);
    expect(moved()).toEqual(["cart", "cart"]);
  });

  it("is filled at once when the page learns what is in the cart", () => {
    const { rerender } = render(<CartFillIcon />);
    const unknown = boxes();
    rerender(<CartFillIcon count={2} />);
    // New elements have no transition from what the old ones were.
    const known = boxes();
    for (const box of known) expect(unknown).not.toContain(box);
    rerender(<CartFillIcon count={6} />);
    rerender(<CartFillIcon count={0} />);
    expect(boxes()).toEqual(known);
    expect(animate).not.toHaveBeenCalled();
  });

  it("stands still with reduced motion", () => {
    reduced = true;
    const { rerender } = render(<CartFillIcon count={1} />);
    for (const count of [2, 1, 6, 7]) rerender(<CartFillIcon count={count} refusedKey={count} />);
    expect(animate).not.toHaveBeenCalled();
    expect(shown()).toBe(3);
    expect(icon()).toHaveClass("motion-reduce:**:transition-none");
  });

  it("needs no animations in the browser", () => {
    Element.prototype.animate = undefined as never;
    const { rerender } = render(<CartFillIcon count={1} />);
    rerender(<CartFillIcon count={2} refusedKey={1} />);
    rerender(<CartFillIcon count={8} />);
    rerender(<CartFillIcon count={9} />);
    expect(shown()).toBe(3);
  });

  it("is hidden beside a text and named where it stands alone", () => {
    const { rerender } = render(<CartFillIcon count={2} />);
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    rerender(<CartFillIcon count={2} label="Cart, 2 things" />);
    expect(icon()).toHaveAttribute("aria-label", "Cart, 2 things");
    expect(icon()).toHaveAttribute("role", "img");
  });

  it("hands its ref, its size and other attributes to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    render(
      <CartFillIcon ref={ref} count={1} size={32} weight="bold" className="text-info" id="cart" />,
    );
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("width", "2rem");
    expect(icon()).toHaveAttribute("stroke-width", "2.5");
    expect(icon()).toHaveAttribute("id", "cart");
    expect(icon()).toHaveClass("text-info");
    for (const name of ["count", "full", "refusedkey", "data-on", "data-off"]) {
      expect(icon()).not.toHaveAttribute(name);
    }
  });
});
