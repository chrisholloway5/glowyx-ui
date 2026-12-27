import { act, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import { DueDate, type DueDateProps } from "./due-date.js";

const settings = { locale: "en-GB", timeZone: "Europe/London" } as const;
/** The deadline as it stands there, and its state. */
const says = (props: DueDateProps) => {
  const { container, unmount } = render(<DueDate {...settings} {...props} />);
  const time = container.querySelector("time");
  // Intl puts a narrow space before PM.
  const said = [time?.textContent.replace(/\s/g, " "), time?.getAttribute("data-state")];
  unmount();
  return said;
};

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-24T15:00:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
});

it("says how close a day is", () => {
  expect(says({ value: "2026-12-24" })).toEqual(["Due today", "today"]);
  expect(says({ value: "2026-12-25" })).toEqual(["Due tomorrow", "soon"]);
  expect(says({ value: "2026-12-27" })).toEqual(["Due in 3 days", "soon"]);
  expect(says({ value: "2026-12-28" })).toEqual(["Due in 4 days", "upcoming"]);
  expect(says({ value: "2026-12-30" })).toEqual(["Due in 6 days", "upcoming"]);
  expect(says({ value: "2026-12-31" })).toEqual(["Due 31 Dec", "upcoming"]);
  // The year is worth its place when it is another one.
  expect(says({ value: "2027-01-02" })).toEqual(["Due 2 Jan 2027", "upcoming"]);
});

it("says due today on the day itself and overdue on the next", () => {
  vi.setSystemTime(Date.parse("2026-12-24T23:59:59Z"));
  expect(says({ value: "2026-12-24" })).toEqual(["Due today", "today"]);
  vi.setSystemTime(Date.parse("2026-12-25T00:00:00Z"));
  expect(says({ value: "2026-12-24" })).toEqual(["1 day overdue", "overdue"]);
  expect(says({ value: "2026-11-25" })).toEqual(["30 days overdue", "overdue"]);
  expect(says({ value: "2026-11-24" })).toEqual(["24 Nov, overdue", "overdue"]);
});

it("counts the days where the reader is, also over a change of the clocks", () => {
  // In Auckland it is the 25th already.
  expect(says({ value: "2026-12-24", timeZone: "Pacific/Auckland" })[0]).toBe("1 day overdue");
  expect(says({ value: "2026-12-24", timeZone: "America/New_York" })[0]).toBe("Due today");
  // The day after has 23 hours.
  vi.setSystemTime(Date.parse("2026-03-28T23:30:00Z"));
  expect(says({ value: "2026-03-30" })[0]).toBe("Due in 2 days");
  vi.setSystemTime(Date.parse("2026-03-29T23:30:00Z"));
  expect(says({ value: "2026-03-30" })[0]).toBe("Due today");
});

it("is overdue one minute after a moment", () => {
  const value = "2026-12-24T17:00:00Z";
  expect(says({ value })).toEqual(["Due today at 17:00", "today"]);
  vi.setSystemTime(Date.parse("2026-12-24T17:00:59Z"));
  expect(says({ value })).toEqual(["Due today at 17:00", "today"]);
  vi.setSystemTime(Date.parse("2026-12-24T17:01:00Z"));
  expect(says({ value })).toEqual(["Overdue since 17:00", "overdue"]);
  vi.setSystemTime(Date.parse("2026-12-25T08:00:00Z"));
  expect(says({ value })).toEqual(["1 day overdue", "overdue"]);
  // The last minute of a day isn't followed by another one of it.
  vi.setSystemTime(Date.parse("2026-12-25T00:00:10Z"));
  expect(says({ value: "2026-12-24T23:59:30Z" })).toEqual(["Overdue since 23:59", "overdue"]);
});

it("makes no day of a few minutes over midnight", () => {
  const value = "2026-12-24T23:59:00Z";
  vi.setSystemTime(Date.parse("2026-12-25T00:04:00Z"));
  expect(says({ value })).toEqual(["Overdue since 23:59", "overdue"]);
  expect(says({ value, format: "both" })[0]).toBe("Overdue since 23:59 · 24 Dec");
  vi.setSystemTime(Date.parse("2026-12-25T11:59:00Z"));
  expect(says({ value })[0]).toBe("1 day overdue");
  expect(says({ value, completedAt: "2026-12-25T00:04:00Z" })[0]).toBe("Done 5 minutes late");
  expect(says({ value, completedAt: "2026-12-25T09:30:00Z" })[0]).toBe("Done 9 hours late");
  expect(says({ value, completedAt: "2026-12-26T10:00:00Z" })[0]).toBe("Done 2 days late");
  // A day without a time is all that is known of it.
  expect(says({ value, completedAt: "2026-12-25" })[0]).toBe("Done 1 day late");
});

it("turns from the time to the day by itself, half a day after a moment", () => {
  render(<DueDate {...settings} value="2026-12-24T21:00:00Z" />);
  const words = () => document.querySelector("time")?.textContent;
  act(() => vi.advanceTimersByTime(18 * 3_600_000 - 1000));
  expect(words()).toBe("Overdue since 21:00");
  act(() => vi.advanceTimersByTime(1000));
  expect(words()).toBe("1 day overdue");
});

it("writes a moment on the reader's clock", () => {
  const value = "2026-12-25T03:30:00Z";
  expect(says({ value })).toEqual(["Due tomorrow at 03:30", "soon"]);
  expect(says({ value, timeZone: "America/New_York", locale: "en-US" })).toEqual([
    "Due today at 10:30 PM",
    "today",
  ]);
  expect(says({ value: new Date(value), hourCycle: 12 })[0]).toBe("Due tomorrow at 03:30 am");
  expect(says({ value: "2026-12-28T09:00:00Z" })[0]).toBe("Due in 4 days");
  expect(says({ value: "2026-12-28T09:00:00Z", format: "date" })[0]).toBe("28 Dec, 09:00");
  expect(says({ value: "2026-12-28T09:00:00Z", format: "date", locale: "en-US" })[0]).toBe(
    "Dec 28, 9:00 AM",
  );
});

it("counts as near from as many days or hours before as you say", () => {
  expect(says({ value: "2026-12-29", soon: 5 })[1]).toBe("soon");
  expect(says({ value: "2026-12-25", soon: 0 })[1]).toBe("upcoming");
  const value = "2026-12-26T09:00:00Z";
  expect(says({ value, soon: { hours: 42 } })[1]).toBe("soon");
  expect(says({ value, soon: { hours: 41 } })[1]).toBe("upcoming");
  expect(says({ value: "2026-12-26", soon: { hours: 48 } })[1]).toBe("soon");
});

it("keeps calm when it is done", () => {
  const value = "2026-12-20";
  expect(says({ value, completedAt: "2026-12-19" })).toEqual(["Done 19 Dec", "done"]);
  expect(says({ value, completedAt: "2026-12-20T23:59:00Z" })).toEqual(["Done 20 Dec", "done"]);
  expect(says({ value, completedAt: "2026-12-22" })).toEqual(["Done 2 days late", "done"]);
  expect(says({ value, completedAt: true })).toEqual(["Done", "done"]);
  for (const completedAt of [false, null, undefined]) {
    expect(says({ value, completedAt })[1]).toBe("overdue");
  }
  const moment = "2026-12-20T12:00:00Z";
  expect(says({ value: moment, completedAt: "2026-12-20T12:00:30Z" })[0]).toBe("Done 20 Dec");
  expect(says({ value: moment, completedAt: "2026-12-20T12:20:00Z" })[0]).toBe(
    "Done 20 minutes late",
  );
  expect(says({ value: moment, completedAt: "2026-12-20T15:59:00Z" })[0]).toBe("Done 3 hours late");
  render(<DueDate {...settings} value={value} completedAt="2026-12-22" />);
  expect(screen.getByText("Done 2 days late").closest("time")).not.toHaveClass("text-destructive");
});

it("writes the date alone, or both", () => {
  const value = "2026-12-22";
  expect(says({ value, format: "date" })[0]).toBe("22 Dec, 2 days overdue");
  expect(says({ value, format: "both" })[0]).toBe("2 days overdue · 22 Dec");
  expect(says({ value: "2026-12-30", format: "date" })[0]).toBe("30 Dec");
  expect(says({ value: "2026-12-31", format: "both" })[0]).toBe("Due 31 Dec");
  expect(says({ value: "2026-05-22", format: "both" })[0]).toBe("22 May, overdue");
  expect(says({ value: "2026-05-22", format: "date" })[0]).toBe("22 May, 216 days overdue");
  expect(says({ value: "2026-12-24T17:00:00Z", format: "both" })[0]).toBe(
    "Due today at 17:00 · 24 Dec",
  );
  expect(says({ value, format: "both", completedAt: "2026-12-21" })[0]).toBe("Done · 22 Dec");
  expect(says({ value, format: "both", completedAt: "2026-12-23" })[0]).toBe(
    "Done 1 day late · 22 Dec",
  );
});

it("never uses a colour without the word", async () => {
  const { container, rerender } = render(<DueDate {...settings} value="2026-12-22" />);
  for (const variant of ["text", "icon", "badge"] as const) {
    for (const format of ["relative", "date", "both"] as const) {
      rerender(<DueDate {...settings} value="2026-12-22" {...{ variant, format }} />);
      expect(container.querySelector("time")).toHaveTextContent("2 days overdue");
      // Where the words can't be seen, a sign stands for them.
      if (format === "date") expect(container.querySelector("svg")).toBeInTheDocument();
    }
  }
  // It waits with timers of its own.
  vi.useRealTimers();
  await expectNoA11yViolations(container);
});

it("writes the date alone on the server", () => {
  expect(renderToString(<DueDate {...settings} value="2026-12-24" />)).toContain(">24 Dec 2026<");
  expect(renderToString(<DueDate {...settings} value="2026-12-24" />)).not.toContain("data-state");
  const now = "2026-12-23T12:00:00Z";
  expect(renderToString(<DueDate {...settings} value="2026-12-24" now={now} />)).toContain(
    ">Due tomorrow<",
  );
  expect(
    renderToString(
      <DateSettingsProvider {...settings} now={now}>
        <DueDate value="2026-12-22" />
      </DateSettingsProvider>,
    ),
  ).toContain(">1 day overdue<");
});

it("takes the server's HTML over without a complaint", async () => {
  const onRecoverableError = vi.fn();
  for (const now of [undefined, "2026-12-23T12:00:00Z"]) {
    const box = document.body.appendChild(document.createElement("div"));
    const due = <DueDate value="2026-12-24T17:00:00Z" locale="en-GB" now={now} />;
    box.innerHTML = renderToString(due);
    const root = await act(async () => hydrateRoot(box, due, { onRecoverableError }));
    expect(box).toHaveTextContent(/^Due today at \d\d:00$/);
    await act(async () => root.unmount());
    box.remove();
  }
  expect(onRecoverableError).not.toHaveBeenCalled();
});

it("turns at midnight without a reload", () => {
  render(
    <>
      <DueDate {...settings} value="2026-12-24" />
      <DueDate {...settings} value="2026-12-25" />
      <DueDate {...settings} value="2026-12-24T17:00:00Z" />
      <DueDate {...settings} value="2026-12-25T17:00:00Z" soon={{ hours: 20 }} />
    </>,
  );
  const states = () =>
    [...document.querySelectorAll("time")].map((time) => time.getAttribute("data-state"));
  expect(states()).toEqual(["today", "soon", "today", "upcoming"]);
  act(() => vi.advanceTimersByTime(2 * 3_600_000 + 59_000));
  expect(states()).toEqual(["today", "soon", "today", "upcoming"]);
  act(() => vi.advanceTimersByTime(1000));
  expect(states()).toEqual(["today", "soon", "overdue", "upcoming"]);
  act(() => vi.advanceTimersByTime(4 * 3_600_000));
  expect(states()).toEqual(["today", "soon", "overdue", "soon"]);
  act(() => vi.advanceTimersByTime(3 * 3_600_000));
  expect(states()).toEqual(["overdue", "today", "overdue", "today"]);
});

it("shows nothing without a value, or the words you give", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const { container, rerender } = render(<DueDate value={null} />);
  expect(container).toBeEmptyDOMElement();
  rerender(<DueDate value={undefined} placeholder="No due date" className="italic" />);
  expect(screen.getByText("No due date")).toHaveClass("italic");
  expect(container.querySelector("time")).toBeNull();
  // A time without a zone is another moment for everybody.
  rerender(<DueDate value="2026-12-24T17:00" />);
  expect(container).toBeEmptyDOMElement();
  expect(warn).toHaveBeenCalledTimes(1);
  warn.mockRestore();
});

it("hands the state, the days and the text to a function", () => {
  render(
    <DueDate {...settings} value="2026-12-21" title="Rent">
      {({ state, days, text }) => <b>{`${state} ${days} ${text}`}</b>}
    </DueDate>,
  );
  expect(screen.getByText("overdue -3 3 days overdue")).toBeInTheDocument();
  expect(screen.getByTitle("Rent")).toHaveAttribute("datetime", "2026-12-21");
});

it("speaks the reader's language, with your words", () => {
  const labels = {
    due: (when: string) => `Fällig ${when}`,
    dueOn: (date: string) => `Fällig am ${date}`,
    at: (day: string, time: string) => `${day} um ${time}`,
    overdue: (length: string) => `${length} überfällig`,
  };
  const german = { locale: "de", labels };
  expect(says({ value: "2026-12-26", ...german })[0]).toBe("Fällig übermorgen");
  expect(says({ value: "2026-12-31", ...german })[0]).toBe("Fällig am 31. Dez.");
  expect(says({ value: "2026-12-21", ...german })[0]).toBe("3 Tage überfällig");
  expect(says({ value: "2026-12-24T17:00:00Z", ...german })[0]).toBe("Fällig heute um 17:00");
  expect(says({ value: "2026-12-21", locale: "ar-EG" })[0]).toBe("٣ أيام overdue");
});

it("gives its element the ref, the class and every other prop", () => {
  const ref = vi.fn();
  for (const variant of ["text", "badge"] as const) {
    const { unmount } = render(
      <DueDate
        {...settings}
        ref={ref}
        value="2026-12-24T17:00:00Z"
        variant={variant}
        className="mt-9"
        data-testid="due"
      />,
    );
    const time = screen.getByTestId("due");
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveClass("mt-9");
    expect(time).toHaveAttribute("datetime", "2026-12-24T17:00:00.000Z");
    expect(time).toHaveAttribute("data-slot", "due-date");
    expect(ref).toHaveBeenLastCalledWith(time);
    unmount();
  }
});
