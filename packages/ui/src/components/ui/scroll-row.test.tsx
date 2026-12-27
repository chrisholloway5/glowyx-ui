import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerResize } from "../../../test/observers.js";
import {
  ScrollRow,
  ScrollRowItem,
  ScrollRowNext,
  type ScrollRowProps,
  ScrollRowViewport,
} from "./scroll-row.js";

const ROOM = 300;
const WIDTH = 100;

/** jsdom lays nothing out: items of 100px, without a gap, in a row of 300px. */
function layOut() {
  const isRow = (element: Element) => element.matches("[data-slot=scroll-row-viewport]");
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(function (this: Element) {
    return isRow(this) ? ROOM : 0;
  });
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(function (this: Element) {
    return isRow(this) ? Math.max(ROOM, this.children.length * WIDTH) : 0;
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const row = this.parentElement;
    if (!row || !isRow(row)) return new DOMRect(0, 0, ROOM, 50);
    const index = [...row.children].indexOf(this);
    return new DOMRect(index * WIDTH - row.scrollLeft, 0, WIDTH, 50);
  });
}

const scrollTo = vi.fn();
Element.prototype.scrollTo = scrollTo as unknown as typeof Element.prototype.scrollTo;

afterEach(() => {
  vi.restoreAllMocks();
  scrollTo.mockReset();
});

const days = (count: number, props: Partial<ScrollRowProps> = {}) => (
  <ScrollRow label="Days" {...props}>
    {/* jsdom's own style for a list pushes it in. */}
    <ScrollRowViewport style={{ padding: 0 }}>
      {Array.from({ length: count }, (_, day) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the days have no other name.
        <ScrollRowItem key={day}>
          <a href={`#${day}`}>{`Day ${day}`}</a>
        </ScrollRowItem>
      ))}
    </ScrollRowViewport>
  </ScrollRow>
);
const row = () => screen.getByRole("list");
const next = () => screen.getByRole("button", { name: "Next Days" });
const previous = () => screen.getByRole("button", { name: "Previous Days" });

async function scroll(to: number) {
  row().scrollLeft = to;
  fireEvent.scroll(row());
  await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
}

describe("ScrollRow", () => {
  it("is a named region with a list, and buttons named after it", async () => {
    layOut();
    const { container } = render(days(8));
    expect(screen.getByRole("region", { name: "Days" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(8);
    expect(previous()).toHaveAttribute("aria-disabled", "true");
    expect(next()).not.toHaveAttribute("aria-disabled");
    await expectNoA11yViolations(container);
  });

  it("has no arrows and no fade when everything fits, nor on a server", () => {
    layOut();
    render(days(3));
    expect(screen.queryByRole("button")).toBeNull();
    expect(row()).not.toHaveAttribute("data-overflowing");
    expect(renderToString(days(8))).not.toContain("<button");
  });

  it("moves on by what is wholly in sight, to the start of the first one that was cut", async () => {
    layOut();
    render(days(8));
    await scroll(50);
    fireEvent.click(next());
    // Items 1 and 2 are whole, 3 is cut.
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 300, behavior: "smooth" });
  });

  it("goes on from where the first press leads when it is pressed twice", () => {
    layOut();
    render(days(12));
    fireEvent.click(next());
    fireEvent.click(next());
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 600, behavior: "smooth" });
  });

  it("takes the same steps back", async () => {
    layOut();
    render(days(12));
    await scroll(600);
    fireEvent.click(previous());
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 300, behavior: "smooth" });
  });

  it("keeps the focus on an arrow at the end, where it does nothing", async () => {
    layOut();
    render(days(5));
    next().focus();
    await scroll(200);
    expect(next()).toHaveFocus();
    expect(next()).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(next());
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("fades the item that is cut, and no whole one", async () => {
    layOut();
    render(days(8));
    const fade = (side: string) => row().style.getPropertyValue(`--glowyx-scroll-row-fade-${side}`);
    expect([fade("l"), fade("r")]).toEqual(["0px", "0px"]);
    await scroll(110);
    expect([fade("l"), fade("r")]).toEqual(["10px", "10px"]);
    await scroll(150);
    expect([fade("l"), fade("r")]).toEqual(["32px", "32px"]);
  });

  it("says that the end is reached once, and again after more have come", async () => {
    layOut();
    const onEndReached = vi.fn();
    const { rerender } = render(days(5, { onEndReached }));
    expect(onEndReached).not.toHaveBeenCalled();
    await scroll(200);
    await scroll(100);
    await scroll(200);
    expect(onEndReached).toHaveBeenCalledTimes(1);
    rerender(days(9, { onEndReached }));
    await scroll(200);
    expect(onEndReached).toHaveBeenCalledTimes(1);
    await scroll(600);
    expect(onEndReached).toHaveBeenCalledTimes(2);
  });

  it("says it of another list that is as long as the one before", () => {
    layOut();
    const onEndReached = vi.fn();
    const row = (names: string[]) => (
      <ScrollRow label="Days" onEndReached={onEndReached}>
        <ScrollRowViewport style={{ padding: 0 }}>
          {names.map((day) => (
            <ScrollRowItem key={day}>{day}</ScrollRowItem>
          ))}
        </ScrollRowViewport>
      </ScrollRow>
    );
    const { rerender } = render(row(["a", "b"]));
    rerender(row(["a", "b"]));
    expect(onEndReached).toHaveBeenCalledTimes(1);
    rerender(row(["c", "d"]));
    expect(onEndReached).toHaveBeenCalledTimes(2);
  });

  it("asks for more at once when a row isn't full", () => {
    layOut();
    const onEndReached = vi.fn();
    render(days(2, { onEndReached }));
    expect(onEndReached).toHaveBeenCalledTimes(1);
  });

  it("is a stop of Tab itself when nothing in it is", () => {
    layOut();
    const { rerender } = render(days(8));
    expect(row()).not.toHaveAttribute("tabindex");
    rerender(
      <ScrollRow label="Days">
        <ScrollRowViewport>
          {["Mon", "Tue", "Wed", "Thu", "Fri"].map((day) => (
            <ScrollRowItem key={day}>{day}</ScrollRowItem>
          ))}
        </ScrollRowViewport>
      </ScrollRow>,
    );
    expect(screen.getByRole("list", { name: "Days" })).toHaveAttribute("tabindex", "0");
  });

  it("shows the label as a heading beside the arrows", () => {
    layOut();
    render(days(8, { arrows: "header", headingLevel: 3 }));
    expect(screen.getByRole("heading", { level: 3, name: "Days" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Days" })).toContainElement(next());
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("takes an arrow in another place, and other words", () => {
    layOut();
    const ref = createRef<HTMLElement>();
    render(
      <ScrollRow label="Tage" arrows="none" nextLabel="Weiter">
        <ScrollRowNext ref={ref} />
        <ScrollRowViewport>
          {["Mo", "Di", "Mi", "Do"].map((day) => (
            <ScrollRowItem key={day}>{day}</ScrollRowItem>
          ))}
        </ScrollRowViewport>
      </ScrollRow>,
    );
    expect(ref.current).toBe(screen.getByRole("button", { name: "Weiter Tage" }));
  });

  it("works out the width of its items from how many it shows", () => {
    render(days(3, { perView: { base: 1.2, sm: 3 }, gap: 2 }));
    const { style } = screen.getByRole("region");
    expect(style.getPropertyValue("--glowyx-scroll-row-item")).toContain(
      "calc((100% - var(--glowyx-scroll-row-gap) * 1) / 1.2)",
    );
    expect(style.getPropertyValue("--glowyx-scroll-row-item-sm")).toContain(
      "calc((100% - var(--glowyx-scroll-row-gap) * 2) / 3)",
    );
  });

  it("brings an item that is cut wholly into sight when the keyboard gets to it", async () => {
    layOut();
    render(days(8));
    row().scrollLeft = 50;
    act(() => screen.getByRole("link", { name: "Day 3" }).focus());
    // Not in the same moment: the browser's own scrolling to the focus comes after it.
    expect(scrollTo).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(scrollTo).toHaveBeenLastCalledWith({ left: 100, behavior: "smooth" }),
    );
  });

  it("keeps the place when items come in before it, and not when some come after", async () => {
    layOut();
    const row = (names: string[]) => (
      <ScrollRow label="Days">
        <ScrollRowViewport style={{ padding: 0 }}>
          {names.map((day) => (
            <ScrollRowItem key={day}>{day}</ScrollRowItem>
          ))}
        </ScrollRowViewport>
      </ScrollRow>
    );
    const { rerender } = render(row([..."cdefgh"]));
    await scroll(150);
    rerender(row([..."abcdefgh"]));
    expect(screen.getByRole("list").scrollLeft).toBe(350);
    rerender(row([..."abcdefghij"]));
    expect(screen.getByRole("list").scrollLeft).toBe(350);
    rerender(row([..."cdefghij"]));
    expect(screen.getByRole("list").scrollLeft).toBe(150);
  });

  it("measures again when its size changes", () => {
    layOut();
    render(days(8));
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(320);
    act(() => triggerResize(row(), 320, 50));
    expect(row().style.getPropertyValue("--glowyx-scroll-row-fade-r")).toBe("20px");
  });

  it("says where its parts belong", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ScrollRowNext />)).toThrow("goes inside a <ScrollRow>");
  });
});
