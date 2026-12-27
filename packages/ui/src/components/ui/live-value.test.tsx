import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerIntersection } from "../../../test/observers.js";
import { LiveValue, type LiveValueProps } from "./live-value.js";

const NOW = Date.parse("2026-12-24T13:00:00Z");
const euros = { style: "currency", currency: "EUR" } as const;

const Live = (props: LiveValueProps) => <LiveValue data-testid="live" locale="en-IE" {...props} />;
const live = () => screen.getByTestId("live");
const figure = () => live().querySelector("[data-slot=live-value-figure]") as HTMLElement;
const words = () => live().querySelector("[data-slot=live-value-words]");
const region = () => live().querySelector("[data-slot=announcer]");
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

/** Shows one value after the other, and gives a function for more of them. */
function show(props: LiveValueProps) {
  const { rerender, unmount } = render(<Live {...props} />);
  return {
    next: (value: LiveValueProps["value"], more: Partial<LiveValueProps> = {}) =>
      rerender(<Live {...props} {...more} value={value} />),
    unmount,
  };
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("LiveValue", () => {
  it("writes the value, takes a ref and hands on what a span takes", () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <LiveValue ref={ref} value={1234.5} format={euros} locale="en-IE" className="px-1" id="a" />,
    );
    expect(ref.current?.tagName).toBe("SPAN");
    expect(ref.current).toHaveTextContent("€1,234.50");
    expect(ref.current).toHaveClass("px-1", "tabular-nums");
    expect(ref.current).toHaveAttribute("id", "a");
  });

  it("doesn't mark the first value", () => {
    show({ value: 5 });
    expect(live()).toHaveAttribute("data-state", "still");
    expect(words()).toBeNull();
  });

  it("marks a rise and a fall for a moment, and says it in hidden words", () => {
    const { next } = show({ value: 5 });
    next(6);
    expect(live()).toHaveAttribute("data-state", "up");
    expect(figure().className).toContain("--color-success");
    expect(words()).toHaveTextContent("up");
    pass(799);
    expect(live()).toHaveAttribute("data-state", "up");
    pass(1);
    expect(live()).toHaveAttribute("data-state", "still");
    expect(words()).toBeNull();
    next(4);
    expect(live()).toHaveAttribute("data-state", "down");
    expect(figure().className).toContain("--color-destructive");
    expect(words()).toHaveTextContent("down");
  });

  it("takes a fall for good, or neither for anything", () => {
    const { next } = show({ value: 5, good: "down" });
    next(4);
    expect(figure().className).toContain("--color-success");
    next(3, { good: "neither" });
    expect(live()).toHaveAttribute("data-state", "down");
    expect(figure().className).toContain("--color-primary");
  });

  it("marks nothing when the two are written alike", () => {
    const { next } = show({ value: 1.001, format: euros });
    next(1.002);
    expect(live()).toHaveAttribute("data-state", "still");
    // The next one counts from there.
    next(1.006);
    expect(live()).toHaveAttribute("data-state", "up");
  });

  it("stays lit through quick changes and goes after the last", () => {
    const { next } = show({ value: 0 });
    let value = 0;
    for (; value < 10; value += 1) {
      next(value + 1);
      pass(500);
      expect(live()).toHaveAttribute("data-state", "up");
    }
    pass(300);
    expect(live()).toHaveAttribute("data-state", "still");
  });

  it("never goes on and off more than three times a second, whatever hold says", () => {
    const { next } = show({ value: 1, hold: 10 });
    next(2);
    pass(340);
    expect(live()).toHaveAttribute("data-state", "up");
    // In whole tenths of a second.
    pass(60);
    expect(live()).toHaveAttribute("data-state", "still");
  });

  it("doesn't flicker between green and red, and ends on the way it went last", () => {
    const { next } = show({ value: 0 });
    const seen: (string | undefined)[] = [];
    const look = () => {
      const state = live().dataset.state;
      if (state !== seen.at(-1)) seen.push(state);
    };
    // Thirty times a second, up and down in turn, for three seconds.
    for (let at = 0; at < 90; at += 1) {
      next(at % 2 === 0 ? 1 : 0);
      look();
      pass(33);
      look();
    }
    expect(seen.length).toBeGreaterThan(2);
    expect(seen.length).toBeLessThanOrEqual(9);

    next(1);
    pass(2000);
    next(2);
    pass(100);
    next(1);
    expect(live()).toHaveAttribute("data-state", "up");
    pass(250);
    expect(live()).toHaveAttribute("data-state", "down");
    pass(349);
    expect(live()).toHaveAttribute("data-state", "down");
    pass(1000);
    expect(live()).toHaveAttribute("data-state", "still");
  });

  it("sees a change in the last digit of a number too long for JavaScript", () => {
    const { next } = show({ value: "12345678901234567890" });
    next("12345678901234567891");
    expect(live()).toHaveAttribute("data-state", "changed");
    expect(figure()).toHaveTextContent("12,345,678,901,234,567,891");
  });

  it("draws an arrow in a place that is always there, or no mark at all", () => {
    const sign = () => live().querySelector("[data-slot=live-value-sign]");
    const { next } = show({ value: 1, mark: "arrow" });
    expect(sign()).toBeEmptyDOMElement();
    next(2);
    expect(sign()?.querySelector("svg")).toHaveClass("text-success");
    expect(figure().className).not.toContain("--glowyx-live-value-tint");
    next(3, { mark: "none" });
    expect(sign()).toBeNull();
    expect(live()).toHaveAttribute("data-state", "still");
    expect(words()).toBeNull();
  });

  it("shows a dash for nothing, and marks neither that nor the value after it", () => {
    const { next } = show({ value: 5 });
    next(null);
    expect(live()).toHaveTextContent("–no value");
    expect(live()).toHaveAttribute("data-state", "still");
    next(7);
    expect(live()).toHaveTextContent("7");
    expect(live()).toHaveAttribute("data-state", "still");
    next(Number.NaN);
    expect(live()).toHaveTextContent("–no value");
  });

  it("marks a word that changes, without a direction", () => {
    const { next } = show({ value: "Open" });
    next("Closed");
    expect(live()).toHaveTextContent(/^Closed$/);
    expect(live()).toHaveAttribute("data-state", "changed");
    expect(figure().className).toContain("--color-primary");
    // Digits in a string are a number.
    next("12");
    pass(350);
    next("9");
    expect(live()).toHaveAttribute("data-state", "down");
  });

  it("asks compare which is more", () => {
    const grades = ["C", "B", "A"];
    const compare = vi.fn((value: number | string, before: number | string) =>
      value === "D" ? 0 : grades.indexOf(String(value)) - grades.indexOf(String(before)),
    );
    const { next } = show({ value: "B", compare });
    next("A");
    expect(compare).toHaveBeenLastCalledWith("A", "B");
    expect(live()).toHaveAttribute("data-state", "up");
    pass(1000);
    next("D");
    expect(live()).toHaveAttribute("data-state", "still");
  });

  it("keeps the room of the widest of the last eight values", () => {
    const { next } = show({ value: 1000 });
    next(999);
    expect(figure()).toHaveAttribute("data-widest", "1,000");
    for (let value = 0; value < 8; value += 1) next(value);
    expect(figure()).toHaveAttribute("data-widest", "0");
  });

  it("marks nothing off the screen or in a hidden tab", () => {
    const { next } = show({ value: 1 });
    act(() => triggerIntersection(live(), false));
    next(2);
    expect(live()).toHaveAttribute("data-state", "still");
    act(() => triggerIntersection(live(), true));
    expect(live()).toHaveAttribute("data-state", "still");
    const seen = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    next(3);
    seen.mockReturnValue("visible");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(live()).toHaveTextContent("3");
    expect(live()).toHaveAttribute("data-state", "still");
    next(4);
    expect(live()).toHaveAttribute("data-state", "up");
  });

  it("is old some time after it was measured, until there is a newer one", () => {
    const { next } = show({ value: 1, updatedAt: NOW, staleAfter: 30 });
    pass(29_999);
    expect(live()).not.toHaveAttribute("data-stale");
    pass(1);
    expect(live()).toHaveAttribute("data-stale");
    expect(words()).toHaveTextContent("out of date");
    expect(live().querySelector("[data-slot=live-value-sign] svg")).not.toBeNull();
    next(1, { updatedAt: new Date(NOW + 30_000) });
    expect(live()).not.toHaveAttribute("data-stale");
    next(1, { updatedAt: new Date(NOW - 90_000) });
    pass(0);
    expect(live()).toHaveAttribute("data-stale");
  });

  it("keeps still without a region unless it is asked to speak", () => {
    const { next } = show({ value: 1 });
    next(2);
    pass(5000);
    expect(region()).toBeNull();
  });

  it("says each change, and the last of several quick ones", () => {
    const { next } = show({ value: 1, announce: "changes", label: "Seats left" });
    expect(region()).toBeEmptyDOMElement();
    next(3);
    pass(500);
    expect(region()).toHaveTextContent(/^Seats left 3, up$/);
    for (const value of [9, 8, 7]) {
      next(value);
      pass(100);
    }
    pass(1500);
    expect(region()).toHaveTextContent(/^Seats left 7, down$/);
  });

  it("says the newest every so many seconds, and nothing when nothing changed", () => {
    const { next } = show({ value: 0, announce: { every: 10 } });
    const said: string[] = [];
    for (let second = 1; second <= 30; second += 1) {
      next(second);
      pass(1000);
      const text = region()?.textContent;
      if (text && said.at(-1) !== text) said.push(text);
    }
    expect(said).toEqual(["1, up", "10, up", "20, up"]);
    pass(20_000);
    expect(region()).toBeEmptyDOMElement();
  });

  it("draws children in place of the written value, and still marks it", () => {
    const { rerender } = render(<Live value={3}>three</Live>);
    expect(figure()).not.toHaveAttribute("data-widest");
    rerender(<Live value={4}>four</Live>);
    expect(live()).toHaveTextContent("four up");
  });

  it("uses one timer for a hundred of them, and none after they are gone", () => {
    const cells = Array.from({ length: 100 }, (_, i) => i);
    const all = (value: number) =>
      cells.map((cell) => <LiveValue key={cell} value={value + cell} />);
    const { rerender, unmount } = render(all(1));
    rerender(all(2));
    expect(vi.getTimerCount()).toBe(1);
    pass(800);
    expect(document.querySelectorAll("[data-state=still]")).toHaveLength(100);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("hydrates without a mark when the reader's language writes it otherwise", async () => {
    vi.spyOn(console, "error");
    const element = <LiveValue data-testid="live" value={1234.5} />;
    const container = document.createElement("div");
    container.innerHTML = renderToString(element);
    document.body.append(container);
    const root = await act(async () => hydrateRoot(container, element));
    expect(live()).toHaveAttribute("data-state", "still");
    expect(console.error).not.toHaveBeenCalled();
    act(() => root.unmount());
    container.remove();
  });

  it("knows on the server whether it is old, when it is told the time", () => {
    const html = (now?: number) =>
      renderToString(<LiveValue value={1} updatedAt={NOW - 60_000} staleAfter={30} now={now} />);
    expect(html(NOW)).toContain("data-stale");
    expect(html()).not.toContain("data-stale");
  });

  it("has no accessibility violations", async () => {
    vi.useRealTimers();
    const { container, rerender } = render(<Live value={1} mark="arrow" announce="changes" />);
    rerender(<Live value={2} mark="arrow" announce="changes" />);
    await expectNoA11yViolations(container);
  });
});
