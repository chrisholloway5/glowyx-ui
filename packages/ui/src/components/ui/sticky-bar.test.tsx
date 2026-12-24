import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { StickyBar, type StickyBarProps } from "./sticky-bar.js";

const root = document.documentElement;
const bar = () => screen.getByTestId("bar");
const Bar = (props: StickyBarProps) => <StickyBar data-testid="bar" {...props} />;

/** jsdom lays nothing out: the bar stands `top` px down a page whose window is `view` px high. */
function layOut({ top = 200, height = 40, view = 600 } = {}) {
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(height);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(view);
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(4000);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    () => new DOMRect(0, top - root.scrollTop, 300, height),
  );
}

async function scrollTo(y: number) {
  root.scrollTop = y;
  fireEvent.scroll(document);
  await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
}

afterEach(() => {
  vi.restoreAllMocks();
  root.scrollTop = 0;
  root.removeAttribute("style");
});

describe("StickyBar", () => {
  it("is a plain element without a role, and takes className, ref and render", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <StickyBar data-testid="bar" ref={ref} className="p-4" render={<header />}>
        Filters
      </StickyBar>,
    );
    expect(ref.current).toBe(bar());
    expect(bar().tagName).toBe("HEADER");
    expect(bar()).toHaveClass("sticky", "p-4");
    expect(bar()).toHaveAttribute("data-edge", "top");
    await expectNoA11yViolations(container);
  });

  it("sticks without a script", () => {
    const html = renderToString(<StickyBar>Filters</StickyBar>);
    expect(html).toMatch(/class="[^"]*\bsticky\b/);
    expect(html).not.toContain("data-stuck");
  });

  it("says once that it sticks, and once that it doesn't", async () => {
    layOut();
    const onStuckChange = vi.fn();
    render(<Bar onStuckChange={onStuckChange} />);
    await scrollTo(200);
    expect(bar()).not.toHaveAttribute("data-stuck");
    await scrollTo(202);
    await scrollTo(400);
    expect(bar()).toHaveAttribute("data-stuck");
    expect(onStuckChange.mock.calls).toEqual([[true]]);
    await scrollTo(100);
    expect(bar()).not.toHaveAttribute("data-stuck");
    expect(onStuckChange.mock.calls).toEqual([[true], [false]]);
  });

  it("sticks to the bottom until its own place comes into sight", async () => {
    layOut({ top: 1000 });
    render(<Bar edge="bottom" />);
    expect(bar()).toHaveAttribute("data-stuck");
    await scrollTo(440);
    expect(bar()).not.toHaveAttribute("data-stuck");
  });

  it("tells the page its height, and stops when it is gone", () => {
    layOut();
    const { unmount } = render(<Bar />);
    expect(root.style.getPropertyValue("--glowyx-inset-top")).toBe("40px");
    unmount();
    expect(root.style.getPropertyValue("--glowyx-inset-top")).toBe("");
  });

  it("with an offset it stands there, and tells nobody", () => {
    layOut();
    render(<Bar offset={4} />);
    expect(root.style.getPropertyValue("--glowyx-inset-top")).toBe("");
    expect(bar().style.getPropertyValue("--glowyx-sticky-bar-rest")).toBe(
      "calc(var(--spacing, 0.25rem) * 4)",
    );
  });

  it("doesn't stick when it is higher than half the window", async () => {
    layOut({ height: 320 });
    render(<Bar />);
    expect(bar()).not.toHaveClass("sticky");
    expect(root.style.getPropertyValue("--glowyx-inset-top")).toBe("");
    await scrollTo(900);
    expect(bar()).not.toHaveAttribute("data-stuck");
  });

  it("leaves on the way down and comes back on the way up, or with the focus", async () => {
    layOut();
    render(
      <Bar hideOnScroll>
        <button type="button">Sort</button>
      </Bar>,
    );
    await scrollTo(300);
    expect(bar()).toHaveAttribute("data-away");
    // Its room is free for what sticks below it.
    expect(root.style.getPropertyValue("--glowyx-inset-top")).toBe("");
    await scrollTo(260);
    expect(bar()).not.toHaveAttribute("data-away");
    await scrollTo(500);
    expect(bar()).toHaveAttribute("data-away");
    act(() => screen.getByRole("button").focus());
    expect(bar()).not.toHaveAttribute("data-away");
  });

  it("with stuckOnly it is out of reach until it sticks", async () => {
    layOut();
    render(<Bar stuckOnly>Title</Bar>);
    expect(bar()).toHaveClass("invisible");
    await scrollTo(300);
    expect(bar()).toHaveClass("visible");
    expect(bar()).not.toHaveClass("invisible");
  });

  it("names what keeps it from sticking", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <div id="shell" className="outer" style={{ overflowX: "hidden", overflowY: "hidden" }}>
        <Bar />
      </div>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('<div id="shell" class="outer">');
    expect(bar()).not.toHaveClass("sticky");
  });

  it("finds the panel that scrolls, and tells that one its height", () => {
    layOut();
    render(
      <div data-testid="panel" style={{ overflowX: "auto", overflowY: "auto" }}>
        <Bar />
      </div>,
    );
    const panel = screen.getByTestId("panel");
    expect(panel.style.getPropertyValue("--glowyx-inset-top")).toBe("40px");
    expect(root.style.getPropertyValue("--glowyx-inset-top")).toBe("");
  });

  it("stands before the next bar again when it comes back", async () => {
    layOut();
    render(
      <>
        <Bar hideOnScroll />
        <StickyBar data-testid="second" />
      </>,
    );
    const before = (id: string) =>
      screen.getByTestId(id).style.getPropertyValue("--glowyx-inset-before");
    expect([before("bar"), before("second")]).toEqual(["0px", "40px"]);
    await scrollTo(400);
    expect(before("second")).toBe("0px");
    await scrollTo(300);
    expect([before("bar"), before("second")]).toEqual(["0px", "40px"]);
  });

  it("at the bottom the last bar of the page is nearest to the edge, whichever came first", () => {
    layOut();
    const bars = (names: string[]) =>
      names.map((name) => <StickyBar key={name} edge="bottom" data-testid={name} />);
    const { rerender } = render(bars(["b", "d"]));
    rerender(bars(["a", "b", "c", "d"]));
    expect(
      ["a", "b", "c", "d"].map((name) =>
        screen.getByTestId(name).style.getPropertyValue("--glowyx-inset-before"),
      ),
    ).toEqual(["120px", "80px", "40px", "0px"]);
  });

  it("follows when another element scrolls at another width", () => {
    layOut();
    render(
      <div data-testid="panel">
        <Bar />
      </div>,
    );
    const panel = screen.getByTestId("panel");
    expect(root.style.getPropertyValue("--glowyx-inset-top")).toBe("40px");
    panel.style.overflowX = "auto";
    panel.style.overflowY = "auto";
    fireEvent(window, new Event("resize"));
    expect(panel.style.getPropertyValue("--glowyx-inset-top")).toBe("40px");
    expect(root.style.getPropertyValue("--glowyx-inset-top")).toBe("");
  });
});
