import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { errorBudget } from "../../lib/error-budget-math.js";
import { ErrorBudget, type ErrorBudgetProps } from "./error-budget.js";

// Thirty days, and at 99.9 % that is 43.2 minutes.
const may = { from: "2026-05-01", to: "2026-05-31" };
const point = (day: number, bad: number) => ({
  at: `2026-05-${String(day).padStart(2, "0")}`,
  bad,
  total: 1440,
});
const chart = (props: Partial<ErrorBudgetProps> = {}) => (
  <ErrorBudget
    label="May"
    target={0.999}
    window={may}
    points={[point(5, 10), point(11, 11.6)]}
    locale="en-US"
    {...props}
  />
);
const sentence = () => document.querySelector("[data-slot=error-budget-sentence]")?.textContent;
const meter = () => document.querySelector("[role=meter]");

describe("errorBudget", () => {
  const base = { target: 0.999, window: may, points: [point(5, 10), point(11, 11.6)] };

  it("reckons by hand: half used after a third of the window", () => {
    const budget = errorBudget({ ...base, now: "2026-05-11" });
    expect(budget).toMatchObject({ allowed: 43.2, used: 21.6, left: 21.6, pace: 1.5 });
    expect(budget.goneAt).toBe(Date.UTC(2026, 4, 21));
  });

  it("lasts where the pace is even or less", () => {
    expect(errorBudget({ ...base, now: "2026-05-31" }).goneAt).toBeNull();
  });

  it("allows nothing at a target of 1, and divides by no zero", () => {
    const budget = errorBudget({ ...base, target: 1, now: "2026-05-11" });
    expect(budget).toMatchObject({ allowed: 0, used: 21.6, left: -21.6, pace: null });
    expect(budget.goneAt).toBe(Date.UTC(2026, 4, 5));
    // Times nothing is no number.
    expect(budget.burn.map(({ rate }) => rate)).toEqual([null, null]);
  });

  it("reckons an empty window, and now before and after it", () => {
    const none = errorBudget({ ...base, window: { from: "2026-05-01", to: "2026-05-01" } });
    expect(none).toMatchObject({ allowed: 0, used: 0, pace: null, goneAt: null, early: true });
    const unread = errorBudget({ ...base, window: { from: "1 May", to: "2026-05-31" } });
    expect(unread).toMatchObject({ allowed: 0, used: 0, early: true });
    expect(errorBudget({ ...base, now: "2026-04-01" })).toMatchObject({ used: 0, early: true });
    expect(errorBudget({ ...base, now: "2026-07-01" })).toMatchObject({ used: 21.6, pace: 0.5 });
  });

  it("counts requests out of as many as the window will bring", () => {
    const budget = errorBudget({
      ...base,
      unit: "requests",
      now: "2026-05-11",
      points: [{ at: "2026-05-10", bad: 50, total: 100_000 }],
    });
    expect(budget).toMatchObject({ allowed: 300, used: 50, left: 250 });
  });

  it("warns of a fast burn over each stretch", () => {
    const budget = errorBudget({
      ...base,
      now: "2026-05-11T12:00",
      points: [
        { at: "2026-05-11T06:00", bad: 0, total: 1000 },
        { at: "2026-05-11T11:00", bad: 0, total: 300 },
        { at: "2026-05-11T12:00", bad: 2, total: 100 },
      ],
    });
    expect(budget.burn).toEqual([
      { over: 1, rate: 20, warn: true },
      { over: 6, rate: 5, warn: false },
    ]);
  });

  it("knows no pace of a stretch that is shorter than the points are apart, or has none", () => {
    const daily = { ...base, points: [point(10, 0), point(11, 11)] };
    const rates = (props = {}) => errorBudget({ ...daily, ...props }).burn.map(({ rate }) => rate);
    expect(rates()).toEqual([null, null]);
    expect(rates({ burn: [{ over: 24, warnAt: 1 }] })).toEqual([7.63888888889]);
    expect(rates({ burn: [{ over: 24, warnAt: 1 }], now: "2026-05-20" })).toEqual([null]);
  });

  it("knows nothing yet at the very start, and of a window without points", () => {
    const start = errorBudget({ ...base, now: "2026-05-01" });
    expect(start).toMatchObject({ allowed: 43.2, pace: null, measured: null, early: true });
    expect(errorBudget({ ...base, points: [] })).toEqual({ ...start, used: 0, left: 43.2 });
    const open = { from: "2026-05-01", to: "the end" };
    expect(errorBudget({ ...base, window: open }).allowed).toBe(0);
    // The first point speaks of the time since the window began.
    const first = [{ at: "2026-05-01T01:00", bad: 6, total: 60 }];
    expect(errorBudget({ ...base, points: first }).burn[0]?.rate).toBe(100);
  });

  it("is gone at the point that used up the last of it, not at the first bad one", () => {
    const points = [point(3, 20), point(4, 20), point(5, 20), point(6, 20)];
    expect(errorBudget({ ...base, points }).goneAt).toBe(Date.UTC(2026, 4, 5));
  });

  it("reads days without a time in the time zone that it is given", () => {
    const timeZone = "America/New_York";
    const budget = errorBudget({ ...base, timeZone, now: "2026-05-11" });
    // Midnight in New York is four hours later than in UTC.
    expect(budget.goneAt).toBe(Date.UTC(2026, 4, 21, 4));
    // March has a day of 23 hours there.
    const march = { from: "2026-03-01", to: "2026-04-01" };
    expect(errorBudget({ ...base, timeZone, window: march }).allowed).toBe(44.58);
  });

  it("reckons up to the last point, whatever their order", () => {
    const turned = [point(11, 11.6), point(5, 10)];
    expect(errorBudget({ ...base, points: turned })).toMatchObject({ used: 21.6, pace: 1.5 });
  });

  it("leaves out a point that nobody could read, and says how much was measured", () => {
    const broken = { at: "2026-05-06", bad: null as unknown as number, total: 1440 };
    const nan = { at: "2026-05-07", bad: 1, total: Number.NaN };
    const budget = errorBudget({ ...base, points: [...base.points, broken, nan] });
    expect(budget).toMatchObject({ used: 21.6, measured: 0.2 });
    expect(errorBudget({ ...base, unit: "requests" }).measured).toBeNull();
    expect(errorBudget({ ...base, now: "2026-05-01" }).measured).toBeNull();
  });
});

describe("ErrorBudget", () => {
  it("says how much is used and when it will be gone", () => {
    render(chart());
    expect(sentence()).toBe(
      "50% used: 21.6 of 43.2 min, gone by May 21 at the pace so far, 80% of the time not measured",
    );
    expect(meter()).toHaveAttribute("aria-valuenow", "50");
    // The sentence says it already.
    expect(screen.queryByRole("meter")).toBeNull();
    expect(screen.getByRole("table")).toHaveTextContent("Budget left");
  });

  const day = (n: number, bad: number, total = 1440) => ({ ...point(n, bad), total });
  /** Every minute since the start of the month measured, and all that went wrong in one point. */
  const whole = (n: number, bad: number) => [day(n, bad, (n - 1) * 1440)];

  it("never says that all is used, or nothing, before it is", () => {
    const { rerender } = render(chart({ points: whole(11, 43.19) }));
    expect(sentence()).toMatch(/^99\.98% used: 43\.19 of 43\.2 min/);
    rerender(chart({ points: whole(11, 0.004) }));
    expect(sentence()).toMatch(/^0\.01% used: 0\.004 of 43\.2 min/);
    rerender(chart({ points: whole(11, 43.2) }));
    expect(sentence()).toBe("100% used: 43.2 of 43.2 min, used up by May 11");
  });

  it("counts requests once, one of them as one", () => {
    const requests = (bad: number, total: number) =>
      chart({ unit: "requests", points: [day(16, bad, total)], burn: [] });
    const { rerender } = render(requests(3480, 2_952_350));
    expect(sentence()).toMatch(/^59% used: 3,480 of 5,905 requests/);
    rerender(requests(2, 500));
    expect(sentence()).toBe("200% used: 2 of 1 request, over by 1 request, used up by May 16");
    // No traffic is not a promise that allows no failure.
    rerender(requests(0, 0));
    expect(sentence()).toBe("too early to tell how fast it goes");
  });

  it("writes a small budget with the digits that it has", () => {
    render(chart({ target: 0.9999, points: whole(11, 1.44) }));
    expect(sentence()).toMatch(/^33% used: 1\.44 of 4\.32 min/);
  });

  it("tells a window that is over from one that will last", () => {
    const { rerender } = render(chart({ points: whole(11, 1) }));
    expect(sentence()).toContain("lasts the window at the pace so far");
    rerender(chart({ points: whole(31, 1) }));
    expect(sentence()).toBe("2% used: 1 of 43.2 min, lasted the window");
  });

  it("says the time too in a window of a few days", () => {
    const window = { from: "2026-05-01", to: "2026-05-02" };
    const points = [{ at: "2026-05-01T12:00", bad: 1.2, total: 720 }];
    render(chart({ window, points }));
    expect(sentence()).toContain("gone by May 1 at 2:24 PM at the pace so far");
  });

  it("says by how much it is over", () => {
    render(chart({ points: [point(11, 55.2)] }));
    expect(sentence()).toMatch(/^128% used: 55\.2 of 43\.2 min, over by 12 min, used up by May 11/);
    expect(meter()).toHaveAttribute("aria-valuenow", "100");
  });

  it("says that it is too early right after the start", () => {
    render(chart({ points: [{ at: "2026-05-01T02:00", bad: 1, total: 120 }] }));
    expect(sentence()).toContain("too early to tell");
  });

  it("is empty without points", () => {
    render(chart({ points: [] }));
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  it("merges className last, forwards ref, and renders on a server", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(chart({ ref, className: "opacity-50" } as never));
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
    expect(renderToString(chart())).toContain("error-budget");
  });

  it("writes for a German reader once the page has hydrated, without a complaint", async () => {
    const container = document.body.appendChild(document.createElement("div"));
    const chart = (
      <ErrorBudget label="May" target={0.999} window={may} points={[point(11, 21.6)]} />
    );
    container.innerHTML = renderToString(chart);
    const Numbers = Intl.NumberFormat;
    // A call with no locale formats in German, as a visitor's browser would.
    vi.spyOn(Intl, "NumberFormat").mockImplementation(
      class extends Numbers {
        constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
          super(locales ?? "de-DE", options);
        }
      },
    );
    const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      hydrateRoot(container, chart);
    });
    expect(complaint).not.toHaveBeenCalled();
    expect(container).toHaveTextContent("21,6");
    vi.restoreAllMocks();
    container.remove();
  });

  it("leaves out points before the window, and keeps numbers at the edges", () => {
    const early = { at: "2026-04-30", bad: 99, total: 1 };
    const base = { target: 0.999, window: may, points: [early, point(5, 10)] };
    expect(errorBudget(base).used).toBe(10);
    const start = errorBudget({ ...base, unit: "requests", now: "2026-05-01" });
    expect(start).toMatchObject({ allowed: 0, used: 0, goneAt: null });
    const strict = errorBudget({
      ...base,
      target: 1,
      points: [point(2, 0), point(5, 10)],
      now: "2026-05-05T00:30",
    });
    expect(strict.goneAt).toBe(Date.UTC(2026, 4, 5));
    expect(strict.burn[0]).toEqual({ over: 1, rate: null, warn: true });
  });

  const table = () =>
    screen.getAllByRole("row").map((r) => Array.from(r.children, (c) => c.textContent).slice(1));
  const slot = (name: string) => document.querySelectorAll(`[data-slot=error-budget-${name}]`);

  it("tables the share that is left and the even pace to the end of the window", () => {
    const { rerender } = render(chart({ points: [point(11, 21.6)] }));
    expect(table()).toEqual([
      ["Budget left", "Even pace"],
      ["100%", "100%"],
      ["50%", "66.7%"],
      ["No data", "0%"],
    ]);
    rerender(chart({ points: [point(31, 0)] }));
    expect(table()).toHaveLength(3);
    // The points stop before the time that it is reckoned to: the even pace still goes to the end.
    rerender(chart({ points: [point(11, 21.6)], now: "2026-06-02" }));
    expect(table().at(-1)).toEqual(["No data", "0%"]);
    rerender(chart({ target: 1, points: [day(2, 0), day(11, 1, 12_960)] }));
    expect(
      table()
        .slice(2, 4)
        .map((r) => r[0]),
    ).toEqual(["100%", "0%"]);
    expect(sentence()).toBe("No failure is allowed, over by 1 min, used up by May 11");
    rerender(chart({ target: 1, points: whole(11, 0) }));
    expect(sentence()).toBe("No failure is allowed");
    rerender(chart({ window: { from: "2026-05-11", to: "2026-05-11" }, points: [point(11, 0)] }));
    expect(table()[2]).toEqual(["100%", "0%"]);
  });

  it("colours the bar by the pace, marks the end, and names a fast burn", () => {
    const tone = () => meter()?.getAttribute("data-tone");
    const burn = [{ over: 24, warnAt: 2 }];
    const last = (bad: number) => chart({ points: [point(10, 0), point(11, bad)], burn });
    const { rerender } = render(last(1));
    expect(tone()).toBe("success");
    expect(slot("burn")[0]).not.toHaveAttribute("data-warn");
    expect(slot("burn")[0]?.textContent).toBe("Last 24 hr: 0.7 times the even pace");
    expect(document.querySelector("[data-slot*=annotation]")).toBeNull();
    rerender(last(30));
    expect(tone()).toBe("warning");
    expect(document.querySelector("[data-slot*=annotation]")).not.toBeNull();
    expect(slot("burn")[0]).toHaveAttribute("data-warn");
    expect(slot("burn")[0]).toHaveTextContent(/^Burning fast\. /);
    expect(slot("burn")[0]?.className).toContain("border-destructive");
    rerender(last(50));
    expect(tone()).toBe("error");
    // Nothing to say about an hour of daily points, and no list of nothing.
    rerender(chart({ points: [point(10, 0), point(11, 30)] }));
    expect(slot("burn")).toHaveLength(0);
    expect(slot("burns")).toHaveLength(0);
    // Too early to tell is neither good nor bad.
    rerender(chart({ points: [{ at: "2026-05-01T02:00", bad: 1, total: 120 }] }));
    expect(tone()).toBe("brand");
    // Where no failure is allowed the first one fills the bar.
    rerender(chart({ target: 1, points: whole(11, 0) }));
    expect([tone(), meter()?.getAttribute("aria-valuenow")]).toEqual(["success", "0"]);
    rerender(chart({ target: 1, points: whole(11, 1) }));
    expect([tone(), meter()?.getAttribute("aria-valuenow")]).toEqual(["error", "100"]);
    expect(screen.getAllByRole("columnheader")[0]).toHaveTextContent("Time");
  });

  it("has no axe violations", async () => {
    render(chart());
    await expectNoA11yViolations(document.body);
  });
});
