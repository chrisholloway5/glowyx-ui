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
    expect(budget).toMatchObject({ allowed: 0, used: 21.6, left: -21.6, pace: 0 });
    expect(budget.goneAt).toBe(Date.UTC(2026, 4, 5));
    expect(budget.burn.every(({ rate }) => Number.isFinite(rate))).toBe(true);
  });

  it("reckons an empty window, and now before and after it", () => {
    const none = errorBudget({ ...base, window: { from: "2026-05-01", to: "2026-05-01" } });
    expect(none).toMatchObject({ allowed: 0, used: 0, pace: 0, goneAt: null, early: true });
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
      points: [{ at: "2026-05-11T11:30", bad: 2, total: 100 }],
    });
    expect(budget.burn).toEqual([
      { over: 1, rate: 20, warn: true },
      { over: 6, rate: 20, warn: true },
    ]);
  });
});

describe("ErrorBudget", () => {
  it("says how much is used and when it will be gone", () => {
    render(chart());
    expect(sentence()).toBe("50% used: 21.6 min of 43.2 min, gone on May 21 at this pace");
    expect(screen.getByRole("meter", { name: "May" })).toHaveAttribute("aria-valuenow", "50");
    expect(screen.getByRole("table")).toHaveTextContent("Budget left");
  });

  it("says by how much it is over", () => {
    render(chart({ points: [point(11, 55.2)] }));
    expect(sentence()).toBe("128% used: 55.2 min of 43.2 min, over by 12 min, used up on May 11");
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "100");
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

  it("has no axe violations", async () => {
    render(chart());
    await expectNoA11yViolations(document.body);
  });
});
