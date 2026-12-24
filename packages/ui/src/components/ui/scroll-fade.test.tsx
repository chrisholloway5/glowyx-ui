import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerResize } from "../../../test/observers.js";
import { ScrollArea } from "./scroll-area.js";
import { ScrollFade, type ScrollFadeProps } from "./scroll-fade.js";

/** jsdom lays nothing out: every box is 100 × 100 with what `content` says in it. */
let content = { width: 100, height: 400 };

beforeEach(() => {
  content = { width: 100, height: 400 };
  vi.useFakeTimers();
  for (const name of ["clientWidth", "clientHeight", "offsetWidth", "offsetHeight"] as const) {
    vi.spyOn(HTMLElement.prototype, name, "get").mockReturnValue(100);
  }
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(100);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(100);
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(() => content.width);
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(() => content.height);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const box = () => document.querySelector("[data-slot=scroll-fade]") as HTMLElement;

/** What the four sides say is left to scroll, clockwise from the top. */
const left = () =>
  ["top", "right", "bottom", "left"].map((side) =>
    box().style.getPropertyValue(`--glowyx-scroll-fade-${side}`),
  );

function scrollTo(place: { scrollTop?: number; scrollLeft?: number }) {
  Object.assign(box(), place);
  fireEvent.scroll(box());
  act(() => vi.advanceTimersByTime(20));
}

function Example(props: ScrollFadeProps) {
  return (
    <ScrollFade aria-label="Stops" {...props}>
      <p>Harbour gate</p>
    </ScrollFade>
  );
}

describe("ScrollFade", () => {
  it("fades nothing when all of it fits", () => {
    content = { width: 100, height: 100 };
    render(<Example />);
    expect(left()).toEqual(["0px", "0px", "0px", "0px"]);
    expect(box()).not.toHaveAttribute("data-overflowing");
    expect(box()).not.toHaveAttribute("tabindex");
  });

  it("fades the edge with more behind it, by no more than what is left to scroll", () => {
    render(<Example />);
    expect(box()).toHaveAttribute("data-overflowing");
    expect(left()).toEqual(["0px", "0px", "240px", "0px"]);
    scrollTo({ scrollTop: 290 });
    expect(left()).toEqual(["240px", "0px", "10px", "0px"]);
    scrollTo({ scrollTop: 300 });
    expect(left()).toEqual(["240px", "0px", "0px", "0px"]);
  });

  it("knows the start on the right where people read from right to left", () => {
    content = { width: 300, height: 100 };
    render(<Example axis="x" style={{ direction: "rtl" }} />);
    expect(left()).toEqual(["0px", "0px", "0px", "200px"]);
    scrollTo({ scrollLeft: -150 });
    expect(left()).toEqual(["0px", "150px", "0px", "50px"]);
  });

  it("looks at its own axis only, and at the edge it is asked for", () => {
    content = { width: 300, height: 300 };
    const { rerender } = render(<Example axis="x" />);
    expect(left()).toEqual(["0px", "200px", "0px", "0px"]);
    rerender(<Example axis="both" />);
    expect(left()).toEqual(["0px", "200px", "200px", "0px"]);
    rerender(<Example axis="both" edges="start" />);
    expect(left()).toEqual(["0px", "0px", "0px", "0px"]);
    scrollTo({ scrollTop: 50, scrollLeft: 60 });
    expect(left()).toEqual(["50px", "0px", "0px", "60px"]);
    rerender(<Example axis="both" edges="end" />);
    expect(left()).toEqual(["0px", "140px", "150px", "0px"]);
  });

  it("always fades both edges when asked, also when all of it fits", () => {
    content = { width: 100, height: 100 };
    render(<Example edges="always" />);
    expect(left()).toEqual(["240px", "0px", "240px", "0px"]);
    expect(box()).toHaveAttribute("data-overflowing");
  });

  it("sees new content after a render", () => {
    const { rerender } = render(<Example />);
    content = { width: 100, height: 130 };
    rerender(<Example />);
    expect(left()).toEqual(["0px", "0px", "30px", "0px"]);
  });

  it("is a named Tab stop only while it scrolls and holds nothing to focus", () => {
    const { rerender } = render(<Example />);
    expect(screen.getByRole("region", { name: "Stops" })).toHaveAttribute("tabindex", "0");
    rerender(
      <ScrollFade aria-label="Stops">
        <a href="#gate">Harbour gate</a>
      </ScrollFade>,
    );
    expect(box()).not.toHaveAttribute("tabindex");
    rerender(<Example tabIndex={-1} />);
    expect(box()).toHaveAttribute("tabindex", "-1");
  });

  it("stands on an element of the caller's, whose role it leaves alone", () => {
    const ref = createRef<HTMLElement>();
    render(
      <ScrollFade ref={ref} render={<ul />} aria-label="Stops" className="h-40 overflow-auto">
        <li>Harbour gate</li>
      </ScrollFade>,
    );
    expect(screen.getByRole("list", { name: "Stops" })).toBe(ref.current);
    expect(ref.current).toHaveClass("h-40");
    expect(ref.current?.children).toHaveLength(1);
  });

  it("goes on when another element takes its place", () => {
    const { rerender } = render(<Example render={<div />} />);
    rerender(<Example render={<section />} />);
    expect(box().tagName).toBe("SECTION");
    expect(left()).toEqual(["0px", "0px", "240px", "0px"]);
    scrollTo({ scrollTop: 290 });
    expect(left()).toEqual(["240px", "0px", "10px", "0px"]);
    content = { width: 100, height: 100 };
    act(() => triggerResize(box()));
    expect(left()[2]).toBe("0px");
  });

  it("takes a size in quarter rems or any length", () => {
    const size = () => box().style.getPropertyValue("--glowyx-scroll-fade-size");
    const { rerender } = render(<Example style={{ height: 50 }} />);
    expect(size()).toContain("* 8");
    expect(box().style.height).toBe("50px");
    rerender(<Example size="10%" />);
    expect(size()).toBe("10%");
  });

  it("server-renders as one element", () => {
    const html = renderToString(<Example />);
    expect(html).toContain('data-slot="scroll-fade"');
    expect(html).toContain("Harbour gate");
  });

  it("has no axe violations", async () => {
    vi.useRealTimers();
    render(<Example />);
    await expectNoA11yViolations(document.body);
  });
});

describe("ScrollArea with a fade", () => {
  const viewport = () => document.querySelector("[data-slot=scroll-area-viewport]");

  it("fades its viewport and stays one element there", () => {
    const viewportRef = createRef<HTMLDivElement>();
    render(
      <ScrollArea fade="shadow" aria-label="News" viewportRef={viewportRef}>
        News
      </ScrollArea>,
    );
    expect(viewport()).toHaveAttribute("data-variant", "shadow");
    expect(viewport()).toBe(viewportRef.current);
    expect(screen.getByRole("region", { name: "News" })).toBe(viewport());
    expect(document.querySelector("[data-slot=scroll-fade]")).toBeNull();
  });

  it("fades by itself when its scrollbar is hidden, and not otherwise", () => {
    const { rerender } = render(<ScrollArea>News</ScrollArea>);
    expect(viewport()).not.toHaveAttribute("data-variant");
    rerender(<ScrollArea scrollbar="hidden">News</ScrollArea>);
    expect(viewport()).toHaveAttribute("data-variant", "mask");
    expect(document.querySelector("[data-slot=scroll-area-scrollbar]")).toBeNull();
  });
});
