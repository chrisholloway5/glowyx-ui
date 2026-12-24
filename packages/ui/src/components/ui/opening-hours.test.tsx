import { act, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { WeeklyHours } from "../../lib/availability-utils.js";
import {
  OpeningHours,
  type OpeningHoursProps,
  OpeningHoursStatus,
  OpeningHoursTable,
} from "./opening-hours.js";

const day = [{ start: "09:00", end: "18:00" }];
const shop: WeeklyHours = {
  timeZone: "Europe/London",
  week: { 1: day, 2: day, 3: day, 4: day, 5: day, 6: [{ start: "10:00", end: "16:00" }] },
};
const bar: WeeklyHours = {
  timeZone: "Europe/London",
  week: {
    5: [{ start: "18:00", end: "02:00" }],
    6: [
      { start: "12:00", end: "15:00" },
      { start: "18:00", end: "02:00" },
    ],
  },
};
const allDay = [{ start: "00:00", end: "00:00" }];
const always: WeeklyHours = {
  timeZone: "Europe/London",
  week: { 0: allDay, 1: allDay, 2: allDay, 3: allDay, 4: allDay, 5: allDay, 6: allDay },
};

/** Day and night, until Saturday evening. */
const nearlyAlways: WeeklyHours = {
  timeZone: "Europe/London",
  week: { ...always.week, 6: [{ start: "00:00", end: "22:00" }], 0: [] },
};

const Hours = (props: OpeningHoursProps) => <OpeningHours locale="en-GB" {...props} />;
const status = () => document.querySelector("[data-slot=status-label]") as HTMLElement;
/** Each row as "day | hours", with a star before the current one. */
const rows = () =>
  screen.getAllByRole("row").map((row) => {
    const day = within(row).getByRole("rowheader");
    const spans = Array.from(row.querySelectorAll("[data-slot=opening-hours-span]"));
    const hours = spans.map((span) =>
      Array.from(span.firstElementChild?.childNodes ?? [])
        .filter((node) => !(node instanceof Element && node.hasAttribute("aria-hidden")))
        .map((node) => node.textContent)
        .join("")
        .replace(/\s+/g, " "),
    );
    const text = hours.join(", ") || within(row).getByRole("cell").textContent;
    return `${day.getAttribute("aria-current") === "date" ? "* " : ""}${day.textContent} | ${text}`;
  });

afterEach(() => {
  vi.useRealTimers();
});

// March 2027: the 15th is a Monday, and London has no summer time yet.
describe("the sentence", () => {
  it.each([
    ["while it is open", shop, "2027-03-15T10:00Z", "Open, closes at 18:00", "open"],
    ["shortly before the end", shop, "2027-03-15T17:40Z", "Closes soon, at 18:00", "closing-soon"],
    ["before it opens", shop, "2027-03-15T07:00Z", "Closed, opens at 09:00", "closed"],
    ["in the evening", shop, "2027-03-15T19:00Z", "Closed, opens tomorrow at 09:00", "closed"],
    ["before a day off", shop, "2027-03-20T19:00Z", "Closed, opens Monday at 09:00", "closed"],
    ["in a night of the day before", bar, "2027-03-20T01:00Z", "Open, closes at 02:00", "open"],
    [
      "before a night that ends tomorrow",
      bar,
      "2027-03-19T20:00Z",
      "Open, closes at 02:00",
      "open",
    ],
    // Less than a day away, but at 23:00 nobody takes 22:00 for tomorrow's.
    [
      "on the next day",
      nearlyAlways,
      "2027-03-19T23:00Z",
      "Open, closes tomorrow at 22:00",
      "open",
    ],
    ["at every hour", always, "2027-03-15T03:00Z", "Open 24 hours a day", "open"],
    ["never", { ...shop, week: {} }, "2027-03-15T03:00Z", "Closed", "closed"],
  ] as const)("%s", (_, hours, at, text, state) => {
    render(<Hours hours={hours} at={at} />);
    // What only a reader elsewhere is told has a test of its own.
    expect(status().textContent?.replace(" (local time)", "")).toBe(text);
    expect(status().parentElement).toHaveAttribute("data-state", state);
  });

  it("looks over the holidays for the next day it opens", () => {
    const overrides = Array.from({ length: 7 }, (_, i) => ({
      date: `2027-03-${15 + i}`,
      spans: [],
    }));
    render(<Hours hours={{ ...shop, overrides }} at="2027-03-14T12:00Z" />);
    expect(status()).toHaveTextContent(/^Closed, opens Monday,? 22 March at 09:00/);
  });

  it("goes by the clocks of the place, and says so to somebody elsewhere", () => {
    const at = "2027-03-15T10:00Z";
    const { unmount } = render(<Hours hours={{ ...shop, timeZone: "Asia/Tokyo" }} at={at} />);
    expect(status()).toHaveTextContent("Closed, opens tomorrow at 09:00");
    unmount();
    const own = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const other = own === "Pacific/Kiritimati" ? "Asia/Tokyo" : "Pacific/Kiritimati";
    const { unmount: gone } = render(<Hours hours={{ ...shop, timeZone: own }} at={at} />);
    expect(status()).not.toHaveTextContent("local time");
    gone();
    render(<Hours hours={{ ...shop, timeZone: other }} at={at} />);
    expect(status()).toHaveTextContent("(local time)");
  });

  it("changes with the clock, and says a change aloud", () => {
    vi.useFakeTimers({ now: Date.parse("2027-03-15T17:29:10Z") });
    render(<Hours hours={shop} />);
    expect(status()).toHaveTextContent("Open, closes at 18:00");
    const heard = document.querySelector("[data-slot=announcer]") as HTMLElement;
    act(() => vi.advanceTimersByTime(51_000));
    expect(status()).toHaveTextContent("Closes soon, at 18:00");
    act(() => vi.advanceTimersByTime(1000));
    expect(heard).toHaveTextContent("Closes soon, at 18:00");
    act(() => vi.advanceTimersByTime(30 * 60_000));
    expect(status()).toHaveTextContent("Closed, opens tomorrow at 09:00");
  });
});

describe("the table", () => {
  it("has days in a row with the same hours as one, and marks the current one", () => {
    render(<Hours hours={shop} at="2027-03-17T10:00Z" />);
    expect(screen.getByRole("table", { name: "Opening hours" })).toBeInTheDocument();
    expect(rows()).toEqual([
      "* Monday to Friday | 09:00 to 18:00",
      "Saturday | 10:00 to 16:00",
      "Sunday | Closed",
    ]);
  });

  it("names two days and all seven", () => {
    const { rerender } = render(
      <Hours hours={{ ...shop, week: { 6: day, 0: day } }} at="2027-03-17T10:00Z" />,
    );
    expect(rows()).toEqual(["* Monday to Friday | Closed", "Saturday and Sunday | 09:00 to 18:00"]);
    rerender(<Hours hours={always} at="2027-03-17T10:00Z" />);
    expect(rows()).toEqual(["* Every day | Open 24 hours"]);
  });

  it("can have a row for each day, from the first day asked for", () => {
    render(
      <Hours hours={shop} at="2027-03-17T10:00Z" weekStartsOn={0}>
        <OpeningHoursTable groupDays={false} />
      </Hours>,
    );
    expect(rows()).toHaveLength(7);
    expect(rows()[0]).toBe("Sunday | Closed");
    expect(rows()[3]).toBe("* Wednesday | 09:00 to 18:00");
  });

  it("writes times in the direction of their language, whichever way the page runs", () => {
    const { rerender } = render(<Hours hours={shop} at="2027-03-17T10:00Z" />);
    const times = () => document.querySelector("[data-slot=opening-hours-span] > *");
    expect(times()).toHaveAttribute("dir", "ltr");
    rerender(<Hours hours={shop} at="2027-03-17T10:00Z" locale="ar-EG" />);
    expect(times()).toHaveAttribute("dir", "rtl");
  });

  it("stays with the day before until its night is over, and writes each span", () => {
    const { rerender } = render(<Hours hours={bar} at="2027-03-21T01:30Z" />);
    expect(rows()).toContain("* Saturday | 12:00 to 15:00, 18:00 to 02:00");
    rerender(<Hours hours={bar} at="2027-03-21T02:30Z" />);
    expect(rows()).toContain("* Sunday | Closed");
  });

  it("has the other hours of the days to come below the week, those alike as one", () => {
    const overrides = [
      { date: "2027-03-01", spans: [], label: "Gone by" },
      { date: "2027-03-17", spans: [{ start: "09:00", end: "13:00" }], label: "Stocktaking" },
      { date: "2027-03-19", spans: [], label: "Easter" },
      { date: "2027-03-20", spans: [], label: "Easter" },
      { date: "2027-04-20", spans: [], label: "Far off" },
    ];
    render(<Hours hours={{ ...shop, overrides }} at="2027-03-17T10:00Z" />);
    const [week, saturday, , today, easter, ...more] = rows();
    expect(week).toBe("Monday to Friday | 09:00 to 18:00");
    expect(saturday).toBe("Saturday | 10:00 to 16:00");
    expect(today).toMatch(/^\* Wed,? 17 MarStocktaking \| 09:00 to 13:00$/);
    expect(easter).toMatch(/^Fri,? 19\D+20 MarEaster \| Closed$/);
    expect(more).toEqual([]);
  });
});

it("says nothing on a server that doesn't know the time, and hydrates without a difference", async () => {
  const page = <Hours hours={shop} />;
  const html = renderToString(page);
  expect(html).toContain("Monday to Friday");
  expect(html).not.toMatch(/Open,|Closed,|Closes|aria-current/);
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);
  const onRecoverableError = vi.fn();
  const root = await act(async () => hydrateRoot(container, page, { onRecoverableError }));
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(status()).toHaveTextContent(/^(Open|Close)/);
  act(() => root.unmount());
  container.remove();
});

it("says it on a server that was given the time", () => {
  expect(renderToString(<Hours hours={shop} now="2027-03-15T10:00Z" />)).toContain(
    "Open, closes at 18:00",
  );
});

it("takes other words, props and refs", () => {
  const ref = createRef<HTMLDivElement>();
  const table = createRef<HTMLTableElement>();
  render(
    <OpeningHours
      ref={ref}
      hours={shop}
      at="2027-03-15T10:00Z"
      locale="de-DE"
      labels={{
        open: (time) => `Geöffnet bis ${time}`,
        range: (a, b) => `${a} bis ${b}`,
        hours: "Öffnungszeiten",
        closedDay: "Geschlossen",
        to: undefined,
      }}
      className="mine"
    >
      <OpeningHoursStatus variant="soft" id="status" />
      <OpeningHoursTable ref={table} />
    </OpeningHours>,
  );
  expect(ref.current).toHaveClass("mine");
  expect(table.current).toHaveAccessibleName("Öffnungszeiten");
  expect(document.getElementById("status")).toHaveTextContent(/^Geöffnet bis 18:00/);
  expect(rows()[0]).toMatch(/^\* Montag bis Freitag/);
});

it("asks for its root", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<OpeningHoursTable />)).toThrow("belongs inside an <OpeningHours>");
  vi.restoreAllMocks();
});

it("has no violations", async () => {
  const { container } = render(<Hours hours={bar} at="2027-03-20T01:00Z" />);
  await expectNoA11yViolations(container);
});
