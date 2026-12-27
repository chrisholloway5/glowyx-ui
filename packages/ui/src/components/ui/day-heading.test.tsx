import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import { DayHeading, type DayHeadingProps } from "./day-heading.js";

const seen = () => {
  const text = document.querySelector("[data-slot=day-heading-text]");
  return (text?.querySelector("[aria-hidden]") ?? text)?.textContent;
};
const here = { locale: "en-GB", timeZone: "UTC" };

function draw(props: DayHeadingProps) {
  return render(<DayHeading {...here} {...props} />);
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-24T23:59:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
});

it("says Today, and changes to Yesterday at midnight on its own", () => {
  draw({ date: "2026-12-24" });
  expect(seen()).toBe("Today");
  act(() => vi.advanceTimersByTime(61_000));
  expect(seen()).toBe("Yesterday");
  expect(screen.getByRole("heading")).toHaveAccessibleName(
    /^Yesterday, Thursday,? 24 December 2026$/,
  );
});

it("knows whose day it is", () => {
  // In Tokyo it is Christmas Day already.
  draw({ date: "2026-12-25", timeZone: "Asia/Tokyo" });
  expect(seen()).toBe("Today");
});

it("goes on to the weekday, the date, and the year only when it is another one", () => {
  const { rerender } = draw({ date: "2026-12-21" });
  expect(seen()).toBe("Monday");
  expect(screen.getByRole("heading")).toHaveAccessibleName(/^Monday,? 21 December 2026$/);
  rerender(<DayHeading {...here} date="2026-11-02" />);
  expect(seen()).toBe("2 November");
  rerender(<DayHeading {...here} date="2025-11-02" />);
  expect(seen()).toBe("2 November 2025");
  rerender(<DayHeading {...here} date="2026-11-02" dateStyle="full" />);
  expect(seen()).toMatch(/^Monday,? 2 November$/);
});

it("is a heading of its level, or plain text", async () => {
  const { container, rerender } = draw({ date: "2026-12-24", headingLevel: 2 });
  expect(
    screen.getByRole("heading", { level: 2, name: /^Today, Thursday,? 24 December 2026$/ }),
  ).toBeInTheDocument();
  rerender(<DayHeading {...here} date="2026-12-24" headingLevel={null} />);
  expect(screen.queryByRole("heading")).toBeNull();
  await vi.waitFor(() => expectNoA11yViolations(container));
});

it("writes the date on the server and hydrates cleanly to the word", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const box = document.createElement("div");
  document.body.append(box);
  const page = <DayHeading {...here} date="2026-12-24" />;
  box.innerHTML = renderToString(page);
  expect(seen()).toBe("24 December 2026");
  const root = await act(async () => hydrateRoot(box, page));
  expect(seen()).toBe("Today");
  expect(error).not.toHaveBeenCalled();
  await act(async () => root.unmount());
  box.remove();
  error.mockRestore();
});

it("has the word on the server when that knows the time", () => {
  const html = renderToString(
    <DateSettingsProvider {...here} now="2026-12-24T12:00:00Z">
      <DayHeading date="2026-12-24" />
    </DateSettingsProvider>,
  );
  expect(html).toContain(">Today<");
});

it("names the group without a time, and what is no day", () => {
  const { rerender } = draw({ date: null });
  expect(seen()).toBe("No date");
  rerender(<DayHeading {...here} date="2026-12-24T10:00:00Z" labels={{ noDate: "Sans date" }} />);
  expect(seen()).toBe("Sans date");
});

it("keeps a sum out of the heading, and hides its lines", () => {
  const { container } = draw({ date: "2026-12-24", variant: "line", children: "£ 12" });
  expect(screen.getByRole("heading")).not.toHaveTextContent("£ 12");
  expect(container).toHaveTextContent("£ 12");
  const lines = container.querySelectorAll("[data-slot=day-heading-line]");
  expect(lines).toHaveLength(2);
  for (const line of lines) expect(line).toHaveAttribute("aria-hidden", "true");
});

it("takes your words, and hands on ref and className", () => {
  const ref = createRef<HTMLElement>();
  draw({
    ref,
    date: "2026-12-24",
    labels: { named: (day: string, date: string) => `${date} (${day})` },
    sticky: true,
    className: "bg-card",
  } as DayHeadingProps);
  expect(screen.getByRole("heading")).toHaveAccessibleName(/2026 \(Today\)$/);
  expect(ref.current).toHaveClass("bg-card", "sticky");
  expect(ref.current).not.toHaveClass("bg-background");
});
