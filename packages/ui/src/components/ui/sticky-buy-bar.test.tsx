import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type RefObject, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { MockIntersectionObserver, triggerIntersection } from "../../../test/observers.js";
import { StickyBuyBar, type StickyBuyBarProps } from "./sticky-buy-bar.js";

const product = { name: "Linen shirt", detail: "Blue, M", price: "€48.00" };

/** A product's page. Its button and its footer have the ids main and end. */
function Shop(props: Partial<StickyBuyBarProps>) {
  const target = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLElement>(null);
  return (
    <>
      <div ref={target} data-testid="main">
        <button type="button">Add to cart</button>
      </div>
      <StickyBuyBar
        target={target}
        endRef={end}
        product={product}
        action={<button type="button">Buy now</button>}
        {...props}
      />
      <footer ref={end} data-testid="end">
        <input aria-label="Email" />
      </footer>
    </>
  );
}
const scroll = (id: "main" | "end", isIn: boolean) =>
  act(() => triggerIntersection(screen.getByTestId(id), isIn));
/** The bar, closed or open. */
const theBar = (name = "Buy Linen shirt") => {
  const bar = document.querySelector<HTMLElement>(`[aria-label="${name}"]`);
  if (!bar) throw new Error("There is no bar");
  return bar;
};
/** Answers every media query with whether it has one of the words in it. */
const mediaWith = (...words: string[]) =>
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        matches: words.some((word) => query.includes(word)),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );

afterEach(() => {
  vi.restoreAllMocks();
});

describe("StickyBuyBar", () => {
  it("is closed and inert until the main button has gone out at the top", () => {
    const onOpenChange = vi.fn();
    render(<Shop onOpenChange={onOpenChange} />);
    expect(theBar()).toHaveAttribute("inert");
    // In sight, or still to come below: the room it looks at has no lower end.
    scroll("main", true);
    const [first] = MockIntersectionObserver.instances;
    expect(first?.rootMargin).toBe("0px 9999999px 9999999px 9999999px");
    expect(theBar()).toHaveAttribute("inert");
    expect(onOpenChange).not.toHaveBeenCalled();

    scroll("main", false);
    const bar = screen.getByRole("region", { name: "Buy Linen shirt" });
    expect(bar).not.toHaveAttribute("inert");
    expect(bar).toHaveTextContent("Linen shirt€48.00Blue, M");
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    scroll("main", true);
    expect(theBar()).toHaveAttribute("inert");
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it("goes where the end of the page comes into sight, and is back above it", () => {
    render(<Shop />);
    scroll("main", false);
    scroll("end", true);
    expect(theBar()).toHaveAttribute("inert");
    scroll("end", false);
    expect(theBar()).not.toHaveAttribute("inert");
  });

  it("gives the focus to the main button when it closes with the focus in it", async () => {
    render(<Shop />);
    scroll("main", false);
    await userEvent.click(screen.getByRole("button", { name: "Buy now" }));
    scroll("main", true);
    expect(screen.getByRole("button", { name: "Add to cart" })).toHaveFocus();
  });

  it("leaves a focus alone that is elsewhere", () => {
    render(<Shop />);
    scroll("main", false);
    screen.getByLabelText("Email").focus();
    scroll("main", true);
    expect(screen.getByLabelText("Email")).toHaveFocus();
  });

  it("makes room in the page while it is open", () => {
    const { unmount } = render(<Shop side="top" offset={56} />);
    const { style } = document.documentElement;
    expect(theBar()).toHaveStyle({ top: "56px" });
    expect(style.getPropertyValue("--glowyx-inset-top")).toBe("");
    scroll("main", false);
    expect(style.getPropertyValue("--glowyx-inset-top")).not.toBe("");
    unmount();
    expect(style.getPropertyValue("--glowyx-inset-top")).toBe("");
  });

  it("is for phones, unless it is asked for everywhere", () => {
    mediaWith("min-width: 48rem");
    const { rerender } = render(<Shop defaultOpen />);
    expect(document.querySelector("section")).toBeNull();
    rerender(<Shop defaultOpen from="always" />);
    expect(theBar()).not.toHaveAttribute("inert");
  });

  it("steps aside while somebody types with a keyboard on the screen", () => {
    mediaWith("pointer: coarse");
    render(<Shop defaultOpen />);
    act(() => screen.getByLabelText("Email").focus());
    expect(theBar()).toHaveAttribute("inert");
    act(() => screen.getByLabelText("Email").blur());
    expect(theBar()).not.toHaveAttribute("inert");
  });

  it("does as its owner says", () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Shop open={false} onOpenChange={onOpenChange} />);
    scroll("main", false);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(theBar()).toHaveAttribute("inert");
    rerender(<Shop open />);
    expect(theBar()).not.toHaveAttribute("inert");
  });

  it("shows only the one that opened last, and warns once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(
      <>
        <StickyBuyBar open label="One" />
        <StickyBuyBar open={false} label="Two" />
      </>,
    );
    expect(theBar("One")).not.toHaveAttribute("inert");
    expect(warn).not.toHaveBeenCalled();
    rerender(
      <>
        <StickyBuyBar open label="One" />
        <StickyBuyBar open label="Two" />
      </>,
    );
    expect(theBar("One")).toHaveAttribute("inert");
    expect(theBar("Two")).not.toHaveAttribute("inert");
    expect(warn).toHaveBeenCalledTimes(1);
    rerender(
      <>
        <StickyBuyBar open label="One" />
        <StickyBuyBar open={false} label="Two" />
      </>,
    );
    expect(theBar("One")).not.toHaveAttribute("inert");
  });

  it("takes other content, a ref and attributes", () => {
    const ref = createRef<HTMLElement>();
    render(
      <StickyBuyBar ref={ref} defaultOpen label="Book" className="z-50" id="bar">
        <a href="/book">Book a table</a>
      </StickyBuyBar>,
    );
    expect(theBar("Book")).toBe(ref.current);
    expect(ref.current).toHaveClass("z-50");
    expect(ref.current).toHaveAttribute("id", "bar");
    expect(screen.getByRole("link", { name: "Book a table" })).toBeInTheDocument();
  });

  it("draws nothing on a server", () => {
    const target: RefObject<HTMLElement> = { current: null as unknown as HTMLElement };
    expect(renderToString(<StickyBuyBar target={target} product={product} defaultOpen />)).toBe("");
    // What its owner has open at every width is no guess.
    expect(renderToString(<StickyBuyBar product={product} open from="always" />)).toContain(
      "Linen",
    );
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Shop defaultOpen />);
    await expectNoA11yViolations(container);
  });
});
