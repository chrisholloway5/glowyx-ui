import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { CalendarEvent } from "../../lib/event-layout.js";
import {
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarNav,
  type EventCalendarProps,
  EventCalendarTitle,
} from "./event-calendar.js";
import { EventCalendarMonth, type EventCalendarMonthProps } from "./event-calendar-month.js";

const lunch: CalendarEvent = {
  id: "lunch",
  title: "Team lunch",
  start: "2026-12-24T12:00",
  end: "2026-12-24T13:00",
};
const fair: CalendarEvent = {
  id: "fair",
  title: "Book fair",
  start: "2026-12-23",
  end: "2026-12-26",
};
const trip: CalendarEvent = {
  id: "trip",
  title: "Long trip",
  start: "2026-12-10",
  end: "2026-12-29",
};
const hour = (id: string, date: string, from = 9): CalendarEvent => ({
  id,
  title: `Event ${id}`,
  start: `${date}T${String(from).padStart(2, "0")}:00`,
  end: `${date}T${String(from + 1).padStart(2, "0")}:00`,
});

type FrameProps = Partial<EventCalendarProps> & { month?: EventCalendarMonthProps };

function Frame({ month, ...props }: FrameProps) {
  return (
    <EventCalendar
      events={[lunch]}
      defaultDate="2026-12-24"
      timeZone="Europe/Berlin"
      locale="en-GB"
      views={["month"]}
      {...props}
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <EventCalendarMonth density="comfortable" maxLanes={4} {...month} />
      </EventCalendarContent>
    </EventCalendar>
  );
}

const grid = () => screen.getByRole("grid");
const cells = () => within(grid()).getAllByRole("gridcell");
const days = () => cells().map(({ dataset }) => dataset.date);
const cellOf = (date: string) =>
  grid().querySelector<HTMLElement>(`[data-date="${date}"]`) as HTMLElement;
/** Some engines write a comma behind the weekday. */
const sourceOf = (name: string) =>
  name.replace(/(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day /g, "$1day,? ");
const named = (name: string) => new RegExp(`^${sourceOf(name)}$`);
/** A day is named by its events too, after their number. */
const begins = (name: string) => new RegExp(`^${sourceOf(name)}(?!\\w)`);
const pieces = (id: string) => [...grid().querySelectorAll<HTMLElement>(`[data-event-id="${id}"]`)];
const itemOf = (piece: HTMLElement | undefined) =>
  piece?.closest<HTMLElement>("[data-slot=event-calendar-month-item]");
const placeOf = (piece: HTMLElement | undefined) => {
  const { lane, first, last } = itemOf(piece)?.dataset ?? {};
  return {
    date: piece?.closest<HTMLElement>("[role=gridcell]")?.dataset.date,
    lane: Number(lane),
    days: Number(last) - Number(first) + 1,
  };
};
const press = (keys: string) => userEvent.keyboard(keys);
const focused = () => (document.activeElement as HTMLElement | null)?.dataset;
const said = () =>
  screen
    .getAllByRole("status")
    .map(({ textContent }) => textContent)
    .join(" ");

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-22T09:30:00Z"), toFake: ["Date"] });
  // jsdom has no layout, and a press asks what is under it.
  Object.assign(document, { elementFromPoint: () => null });
});
afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(document, "elementFromPoint");
});

describe("the days", () => {
  it("are the four to six weeks of the month, or always six", () => {
    const { rerender } = render(<Frame />);
    expect(days()).toHaveLength(35);
    expect(days()[0]).toBe("2026-11-30");
    expect(days().at(-1)).toBe("2027-01-03");
    expect(within(grid()).getAllByRole("columnheader")[0]).toHaveAccessibleName("Monday");
    expect(grid()).toHaveAccessibleName("December 2026");

    rerender(<Frame key="february" defaultDate="2027-02-10" />);
    expect([days().length, days()[0]]).toEqual([28, "2027-02-01"]);
    rerender(<Frame key="february" month={{ weeks: 6 }} />);
    expect([days().length, days().at(-1)]).toEqual([42, "2027-03-14"]);
    rerender(<Frame key="august" defaultDate="2026-08-10" />);
    expect([days().length, days()[0]]).toEqual([42, "2026-07-27"]);
    rerender(<Frame key="sunday" locale="en-US" />);
    expect(days()[0]).toBe("2026-11-29");
  });

  it("begin with the week of the day when a number of weeks is given", async () => {
    const onRangeChange = vi.fn();
    render(<Frame month={{ weeks: 2 }} onRangeChange={onRangeChange} />);
    expect([days().length, days()[0]]).toEqual([14, "2026-12-21"]);
    expect(screen.getByRole("heading")).toHaveTextContent("21 December 2026 – 3 January 2027");
    await userEvent.click(screen.getByRole("button", { name: "Next 2 weeks" }));
    expect(days()[0]).toBe("2027-01-04");
    expect(onRangeChange.mock.calls.map(([range]) => range)).toEqual([
      { start: "2026-12-21", end: "2027-01-03" },
      { start: "2027-01-04", end: "2027-01-17" },
    ]);
  });

  it("leave out the weekend, and a week that would have none of the month's own", () => {
    const onRangeChange = vi.fn();
    const { rerender } = render(
      <Frame month={{ weekends: false }} onRangeChange={onRangeChange} />,
    );
    expect(days()).toHaveLength(25);
    expect(within(grid()).getAllByRole("columnheader")).toHaveLength(5);
    expect(days()).not.toContain("2026-12-26");
    expect(onRangeChange).toHaveBeenCalledWith(
      { start: "2026-11-30", end: "2027-01-01" },
      { view: "month" },
    );
    // The first of August is a Saturday.
    rerender(<Frame key="a" defaultDate="2026-08-10" month={{ weekends: false }} />);
    expect([days().length, days()[0]]).toEqual([25, "2026-08-03"]);
    // Friday and Saturday.
    rerender(<Frame key="b" locale="ar-EG" month={{ weekends: false }} />);
    expect(days().slice(0, 6)).toEqual([
      ...["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-06"],
    ]);
  });

  it("have the number of their week, counted as people do there", () => {
    const { rerender } = render(<Frame month={{ showWeekNumbers: true }} />);
    const numbers = () =>
      within(grid())
        .getAllByRole("rowheader")
        .map((head) => head.textContent);
    expect(numbers()).toEqual(["49", "50", "51", "52", "53"]);
    expect(within(grid()).getByRole("rowheader", { name: "Week 53" })).toBeInTheDocument();
    rerender(<Frame locale="en-US" month={{ showWeekNumbers: true }} />);
    // There the first of January is always in week 1.
    expect(numbers()).toEqual(["49", "50", "51", "52", "1"]);
  });

  it("have plain numbers in every language, and letters for long names where it is narrow", () => {
    const { rerender } = render(<Frame locale="ja-JP" />);
    const number = () =>
      cellOf("2026-12-24").querySelector("[data-slot=event-calendar-month-number]")?.textContent;
    expect(number()).toBe("24");
    rerender(<Frame locale="ar-EG" />);
    expect(number()).toBe("٢٤");
    const heads = () =>
      within(grid())
        .getAllByRole("columnheader")
        .map(({ textContent }) => textContent?.length ?? 0);
    expect(Math.max(...heads())).toBeGreaterThan(4);
    rerender(<Frame locale="ar-EG" month={{ density: "compact" }} />);
    expect(Math.max(...heads())).toBe(1);
    expect(within(grid()).getAllByRole("columnheader")[0]).toHaveAccessibleName("السبت");
  });

  it("say what is on them, and which one is today", () => {
    render(<Frame events={[lunch, fair, hour("a", "2026-12-24")]} />);
    const busy = cellOf("2026-12-24");
    expect(busy).toHaveAccessibleName(begins("Thursday 24 December, 3 events"));
    // What is in it follows, also a bar that begins in another cell.
    expect(busy).toHaveAccessibleName(/Book fair, day 2 of 4.*Event a, .*Team lunch, /);
    expect(cellOf("2026-12-25")).toHaveAccessibleName(begins("Friday 25 December, 1 event"));
    const today = cellOf("2026-12-22");
    expect(today).toHaveAccessibleName(named("Tuesday 22 December, today, no events"));
    expect(today).toHaveAttribute("aria-current", "date");
  });

  it("wait for the day on a server that doesn't know it, and are there when it is told", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(<Frame defaultDate={undefined} />);
    expect(container.querySelector("[data-slot=event-calendar-month]")).toBeEmptyDOMElement();
    container.innerHTML = renderToString(<Frame month={{ density: "auto", maxLanes: "auto" }} />);
    // Both forms: the width chooses before anything runs.
    expect(container.querySelectorAll("[role=gridcell]")).toHaveLength(35);
    expect(container.querySelector("[data-slot=event-calendar-month-lanes]")).not.toBeNull();
    expect(container.querySelector("[data-slot=event-calendar-month-list]")).not.toBeNull();
  });

  it("come alive without a word of complaint, in one form", async () => {
    const all = <Frame events={[lunch, fair]} month={{ density: "auto", maxLanes: "auto" }} />;
    const box = document.body.appendChild(document.createElement("div"));
    onTestFinished(() => box.remove());
    box.innerHTML = renderToString(all);
    const onRecoverableError = vi.fn();
    const root = await act(async () => hydrateRoot(box, all, { onRecoverableError }));
    expect(onRecoverableError).not.toHaveBeenCalled();
    // Nothing has a width here, as in a closed tab.
    expect(box.querySelector("[data-slot=event-calendar-month-list]")).toBeNull();
    await act(async () => root.unmount());
  });
});

describe("the events", () => {
  it("are a bar over whole days, and a dot with a time for one of some hours", () => {
    render(<Frame events={[lunch, fair]} />);
    const [bar] = pieces("fair");
    expect(bar).toHaveAttribute("data-layout", "line");
    expect(placeOf(bar)).toEqual({ date: "2026-12-23", lane: 0, days: 4 });
    const [dot] = pieces("lunch");
    expect(dot).toHaveAttribute("data-layout", "dot");
    expect(dot).toHaveTextContent("12:00Team lunch");
    expect(placeOf(dot)).toEqual({ date: "2026-12-24", lane: 1, days: 1 });
    // Whoever reads a later day hears of it too.
    expect(within(cellOf("2026-12-24")).getByText("Book fair, day 2 of 4")).toBeInTheDocument();
    expect(within(cellOf("2026-12-26")).getByText("Book fair, day 4 of 4")).toBeInTheDocument();
  });

  it("keep one lane through a week, and show their title again in the next with marks", () => {
    render(<Frame events={[trip, hour("a", "2026-12-14"), hour("b", "2026-12-21")]} />);
    const [first, second, third, fourth] = pieces("trip");
    expect([first, second, third, fourth].map(placeOf)).toEqual([
      { date: "2026-12-10", lane: 0, days: 4 },
      { date: "2026-12-14", lane: 0, days: 7 },
      { date: "2026-12-21", lane: 0, days: 7 },
      { date: "2026-12-28", lane: 0, days: 2 },
    ]);
    const marks = (piece: HTMLElement | undefined) => {
      const { startsBefore, endsAfter } = itemOf(piece)?.dataset ?? {};
      return [startsBefore, endsAfter];
    };
    expect(marks(first)).toEqual([undefined, ""]);
    expect(marks(second)).toEqual(["", ""]);
    expect(marks(fourth)).toEqual(["", undefined]);
    expect(second).toHaveTextContent("Long trip");
  });

  it("stand on their first day when they end in the night, and on both when a day long", () => {
    const night = { ...lunch, id: "night", start: "2026-12-21T23:00", end: "2026-12-22T01:00" };
    const shift = { ...lunch, id: "shift", start: "2026-12-28T08:00", end: "2026-12-29T09:00" };
    render(<Frame events={[night, shift]} />);
    expect(pieces("night").map(placeOf)).toEqual([{ date: "2026-12-21", lane: 0, days: 1 }]);
    expect(cellOf("2026-12-22")).toHaveAccessibleName(/no events$/);
    expect(pieces("shift").map(placeOf)).toEqual([{ date: "2026-12-28", lane: 0, days: 2 }]);
    expect(pieces("shift")[0]).toHaveAttribute("data-layout", "line");
    expect(cellOf("2026-12-29")).toHaveAccessibleName(/, 1 event/);
  });

  it("are drawn up to Friday, with the mark, when the weekend is hidden", () => {
    const long = { ...fair, start: "2026-12-18", end: "2026-12-21" };
    const free = { ...fair, id: "free", start: "2026-12-19", end: "2026-12-20" };
    render(<Frame events={[long, free]} month={{ weekends: false }} />);
    const [friday, monday] = pieces("fair");
    expect(placeOf(friday)).toEqual({ date: "2026-12-18", lane: 0, days: 1 });
    expect(itemOf(friday)).toHaveAttribute("data-ends-after");
    expect(placeOf(monday)).toEqual({ date: "2026-12-21", lane: 0, days: 1 });
    expect(itemOf(monday)).toHaveAttribute("data-starts-before");
    expect(pieces("free")).toHaveLength(0);
  });

  it("follow the clock of the calendar's zone, also on the days of 23 and of 25 hours", () => {
    const at = (id: string, start: string, end: string) => ({ id, title: id, start, end });
    const events = [
      // Midnight there, and still the day before in London.
      at("spring", "2026-03-28T23:00:00Z", "2026-03-29T01:30:00Z"),
      at("after", "2026-03-29T22:00:00Z", "2026-03-29T23:00:00Z"),
    ];
    const { rerender } = render(<Frame events={events} defaultDate="2026-03-10" />);
    expect(placeOf(pieces("spring")[0]).date).toBe("2026-03-29");
    expect(placeOf(pieces("after")[0]).date).toBe("2026-03-30");
    rerender(<Frame events={events} defaultDate="2026-03-10" timeZone="Europe/London" />);
    expect(placeOf(pieces("spring")[0]).date).toBe("2026-03-28");
    // From midnight to midnight, one hour longer than others.
    const whole = at("whole", "2026-10-24T22:00:00Z", "2026-10-25T23:00:00Z");
    rerender(<Frame key="october" events={[whole]} defaultDate="2026-10-10" />);
    expect(pieces("whole").map(placeOf)).toEqual([{ date: "2026-10-25", lane: 0, days: 1 }]);
  });

  it("are counted where there is no room, and all of the day listed behind the count", async () => {
    const onEventPress = vi.fn();
    const events = [fair, lunch, hour("a", "2026-12-24"), hour("b", "2026-12-24", 15)];
    render(<Frame events={events} month={{ maxLanes: 3 }} onEventPress={onEventPress} />);
    // One place is left for two of them, and neither has it.
    const count = screen.getByRole("button", { name: named("2 more, Thursday 24 December") });
    expect(itemOf(count)?.dataset.lane).toBe("2");
    expect(pieces("a")).toHaveLength(1);
    expect(pieces("lunch")).toHaveLength(0);
    await userEvent.click(count);
    const list = await screen.findByRole("dialog", { name: named("Thursday 24 December") });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((item) => item.querySelector("[data-slot=event-calendar-event-title]")?.textContent),
    ).toEqual(["Book fair", "Event a", "Team lunch", "Event b"]);
    await userEvent.click(within(list).getByRole("button", { name: /^Team lunch/ }));
    expect(onEventPress).toHaveBeenCalledWith(lunch, expect.objectContaining({ element: count }));
  });

  it("can have a list of your own behind the count", async () => {
    const renderMore = vi.fn((date: string, events: readonly CalendarEvent[]) => (
      <p>
        {date}: {events.map(({ id }) => id).join()}
      </p>
    ));
    const events = ["a", "b", "c"].map((id) => hour(id, "2026-12-24"));
    render(<Frame events={events} month={{ maxLanes: 2, renderMore }} />);
    await userEvent.click(screen.getByRole("button", { name: /^2 more/ }));
    expect(await screen.findByText("2026-12-24: a,b,c")).toBeInTheDocument();
  });

  it("don't take the page with them when one can't be read", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Frame events={[lunch, { ...fair, id: "bad", start: "tomorrow" }]} />);
    expect(pieces("lunch")).toHaveLength(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("bad"));
    warn.mockRestore();
  });
});

describe("the keyboard", () => {
  it("goes by days and weeks, to the ends of a week and on to other months", async () => {
    render(<Frame />);
    await userEvent.click(screen.getByRole("button", { name: "Next month" }));
    await userEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(cells().filter(({ tabIndex }) => tabIndex === 0)).toEqual([cellOf("2026-12-24")]);
    act(() => cellOf("2026-12-24").focus());
    await press("{ArrowRight}");
    expect(focused()?.date).toBe("2026-12-25");
    await press("{ArrowUp}");
    expect(focused()?.date).toBe("2026-12-18");
    await press("{Home}");
    expect(focused()?.date).toBe("2026-12-14");
    await press("{End}{ArrowRight}");
    expect(focused()?.date).toBe("2026-12-21");
    await press("{ArrowDown}{End}");
    // It stands beside this month, and this month stays.
    expect(focused()?.date).toBe("2027-01-03");
    expect(grid()).toHaveAccessibleName("December 2026");
    await press("{ArrowRight}");
    expect(focused()?.date).toBe("2027-01-04");
    expect(grid()).toHaveAccessibleName("January 2027");
    await press("{PageUp}");
    expect(focused()?.date).toBe("2026-12-04");
    expect(grid()).toHaveAccessibleName("December 2026");
    await press("{PageDown}{PageDown}");
    expect(focused()?.date).toBe("2027-02-04");
    // Those belong to the browser.
    await press("{Control>}{ArrowLeft}{/Control}");
    expect(focused()?.date).toBe("2027-02-04");
  });

  it("goes the other way in a page from right to left, and past a hidden weekend", async () => {
    const { container } = render(
      <div dir="rtl">
        <Frame month={{ weekends: false }} />
      </div>,
    );
    (container.firstChild as HTMLElement).style.direction = "rtl";
    act(() => cellOf("2026-12-24").focus());
    await press("{ArrowLeft}");
    expect(focused()?.date).toBe("2026-12-25");
    await press("{ArrowLeft}");
    expect(focused()?.date).toBe("2026-12-28");
    await press("{ArrowRight}");
    expect(focused()?.date).toBe("2026-12-25");
  });

  it("goes into the events of a day and comes back, on each day of a long one", async () => {
    const onEventPress = vi.fn();
    const more = ["a", "b", "c"].map((id) => hour(id, "2026-12-24"));
    render(
      <Frame
        events={[fair, ...more]}
        month={{ maxLanes: 3 }}
        views={["month", "day"]}
        onEventPress={onEventPress}
      />,
    );
    act(() => cellOf("2026-12-24").focus());
    await press("{Enter}");
    expect(focused()?.eventId).toBe("fair");
    await press("{ArrowDown}");
    expect(focused()?.eventId).toBe("a");
    await press("{ArrowDown}");
    expect(document.activeElement).toHaveAccessibleName(named("2 more, Thursday 24 December"));
    await press("{ArrowDown}{ArrowUp}{ArrowUp}{ArrowUp}");
    // Above them is the number, which opens the day.
    expect(document.activeElement).toHaveAccessibleName(named("Thursday 24 December, 4 events"));
    await press("{ArrowDown}{Enter}");
    expect(onEventPress).toHaveBeenCalledWith(fair, expect.anything());
    await press("{Escape}");
    expect(focused()?.date).toBe("2026-12-24");
    // The bar stands in the cell of its first day.
    await press("{ArrowRight}{Enter}");
    expect(focused()?.eventId).toBe("fair");
    await press("{Escape}");
    expect(focused()?.date).toBe("2026-12-25");
    // Nothing of a grid is in the way of the Tab key but one stop.
    expect(grid().querySelectorAll("button:not([tabindex='-1'])")).toHaveLength(0);
  });

  it("reaches events that nobody can press or move", async () => {
    render(<Frame />);
    act(() => cellOf("2026-12-24").focus());
    await press("{Enter}");
    expect(document.activeElement).toHaveTextContent("Team lunch");
    await press("{Escape}");
    expect(focused()?.date).toBe("2026-12-24");
    await press("{ArrowRight}{Enter}");
    // An empty day has nothing to go into.
    expect(focused()?.date).toBe("2026-12-25");
  });

  it("moves an event by days and keeps its time", async () => {
    const onEventChange = vi.fn();
    render(<Frame onEventChange={onEventChange} />);
    act(() => cellOf("2026-12-24").focus());
    await press("{Enter} {ArrowRight}{ArrowDown}");
    expect(pieces("lunch").map(placeOf)).toEqual([{ date: "2027-01-01", lane: 0, days: 1 }]);
    expect(focused()?.eventId).toBe("lunch");
    // An outline stays where it was.
    expect(cellOf("2026-12-24").querySelector("[data-slot=event-calendar-origin]")).not.toBeNull();
    await press("{Enter}");
    expect(onEventChange).toHaveBeenCalledWith(
      lunch,
      expect.objectContaining({ start: "2027-01-01T12:00", end: "2027-01-01T13:00" }),
      expect.objectContaining({ reason: "move" }),
    );
    await waitFor(() => expect(said()).toContain("Team lunch, moved to"));
  });

  it("keeps the focus on the day when the event goes behind a count", async () => {
    const full = ["a", "b"].map((id) => hour(id, "2026-12-25"));
    let open: () => void = () => {};
    render(
      <Frame
        events={[lunch, ...full]}
        month={{ maxLanes: 2 }}
        onEventChange={() =>
          new Promise<void>((resolve) => {
            open = resolve;
          })
        }
      />,
    );
    act(() => cellOf("2026-12-24").focus());
    await press("{Enter} {ArrowRight}{Enter}");
    expect(pieces("lunch")).toHaveLength(0);
    expect(focused()?.date).toBe("2026-12-25");
    await act(async () => open());
  });

  it("draws a new event with C, over as many days as one likes", async () => {
    const onEventCreate = vi.fn();
    render(<Frame onEventCreate={onEventCreate} />);
    act(() => cellOf("2026-12-15").focus());
    await press("{Control>}c{/Control}");
    expect(screen.queryByText("New event")).toBeNull();
    await press("c{Shift>}{ArrowRight}{/Shift}");
    expect(screen.getAllByText("New event").length).toBeGreaterThan(0);
    await press("{Enter}");
    expect(onEventCreate).toHaveBeenCalledWith(
      expect.objectContaining({ start: "2026-12-15", end: "2026-12-16" }),
      expect.objectContaining({ reason: "create" }),
    );
    expect(focused()?.date).toBe("2026-12-15");
  });
});

describe("a press", () => {
  it("on the number opens the day, or does what you say", async () => {
    const onViewChange = vi.fn();
    const onDayPress = vi.fn();
    const { rerender } = render(<Frame views={["month", "day"]} onViewChange={onViewChange} />);
    const open = () => screen.getByRole("button", { name: named("Friday 25 December, no events") });
    await userEvent.click(open());
    expect(onViewChange).toHaveBeenCalledWith("day");
    rerender(<Frame key="own" month={{ onDayPress }} />);
    await userEvent.click(open());
    expect(onDayPress).toHaveBeenCalledWith(
      "2026-12-25",
      expect.objectContaining({ element: open(), event: expect.any(MouseEvent) }),
    );
    // Without a view of one day the number is a number.
    rerender(<Frame key="none" />);
    expect(screen.queryByRole("button", { name: /no events$/ })).toBeNull();
  });

  it("on an empty place makes an event of the day, and one on an event doesn't", async () => {
    const onEventCreate = vi.fn();
    const onEventPress = vi.fn();
    render(<Frame onEventCreate={onEventCreate} onEventPress={onEventPress} />);
    await userEvent.click(cellOf("2026-12-25"));
    expect(onEventCreate).toHaveBeenCalledWith(
      expect.objectContaining({ start: "2026-12-25", end: "2026-12-25" }),
      expect.objectContaining({ reason: "create" }),
    );
    await userEvent.click(screen.getByRole("button", { name: /^Team lunch/ }));
    expect(onEventPress).toHaveBeenCalledTimes(1);
    expect(onEventCreate).toHaveBeenCalledTimes(1);
  });

  it("makes nothing in the list behind a count", async () => {
    const onEventCreate = vi.fn();
    const events = ["a", "b", "c"].map((id) => hour(id, "2026-12-24"));
    render(<Frame events={events} month={{ maxLanes: 1 }} onEventCreate={onEventCreate} />);
    await userEvent.click(screen.getByRole("button", { name: /^3 more/ }));
    const list = await screen.findByRole("dialog");
    fireEvent.click(within(list).getByRole("heading"));
    fireEvent.keyDown(within(list).getByRole("heading"), { key: "c", code: "KeyC" });
    expect(onEventCreate).not.toHaveBeenCalled();
    expect(screen.queryByText("New event")).toBeNull();
  });
});

describe("the compact form", () => {
  const compact = { density: "compact" } as const;

  it("has a dot for up to three events, and the day's list below", async () => {
    const more = ["a", "b", "c"].map((id) => hour(id, "2026-12-24", 15));
    render(<Frame events={[fair, lunch, ...more]} month={compact} onEventPress={vi.fn()} />);
    const dots = (date: string) =>
      cellOf(date).querySelectorAll("[data-slot=event-calendar-month-dot]").length;
    expect(["2026-12-22", "2026-12-23", "2026-12-24"].map(dots)).toEqual([0, 1, 3]);
    expect(pieces("lunch")).toHaveLength(0);
    expect(cellOf("2026-12-24")).toHaveAttribute("aria-selected", "true");
    const below = screen.getByRole("group", { name: named("Thursday 24 December") });
    const rows = within(below).getAllByRole("listitem");
    expect(rows).toHaveLength(5);
    expect(rows[0]).toHaveTextContent("day 2 of 4");
    expect(rows[1]).toHaveTextContent("12:00");
    expect(within(below).getByRole("button", { name: /^Team lunch/ })).toBeInTheDocument();

    await userEvent.click(cellOf("2026-12-22"));
    expect(screen.getByRole("group", { name: named("Tuesday 22 December") })).toHaveTextContent(
      "Nothing planned",
    );
    // Another month comes with its day.
    await userEvent.click(cellOf("2027-01-02"));
    expect(grid()).toHaveAccessibleName("January 2027");
    expect(cellOf("2027-01-02")).toHaveAttribute("aria-selected", "true");
  });

  it("keeps its weeks when a day of the second one is chosen", async () => {
    render(<Frame month={{ ...compact, weeks: 2 }} />);
    await userEvent.click(cellOf("2026-12-30"));
    expect(days()[0]).toBe("2026-12-21");
    expect(cellOf("2026-12-30")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("group", { name: named("Wednesday 30 December") })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next 2 weeks" }));
    expect(cellOf("2027-01-07")).toHaveAttribute("aria-selected", "true");
  });

  it("goes into the list with Enter and comes back with Escape", async () => {
    render(<Frame events={[fair, lunch]} month={compact} onEventPress={vi.fn()} />);
    act(() => cellOf("2026-12-23").focus());
    await press("{ArrowRight}");
    expect(screen.getByRole("group", { name: named("Thursday 24 December") })).toBeInTheDocument();
    await press("{Enter}");
    expect(focused()?.eventId).toBe("fair");
    await press("{ArrowDown}");
    expect(focused()?.eventId).toBe("lunch");
    await press("{Escape}");
    expect(focused()?.date).toBe("2026-12-24");
    // A list without anything to press is read as one.
    await press("{ArrowDown}{Enter}");
    expect(document.activeElement).toHaveAccessibleName(named("Thursday 31 December"));
    await press("{Escape}");
    expect(focused()?.date).toBe("2026-12-31");
  });

  it("moves an event of the list, marks the day it would come to, and stays", async () => {
    const onEventChange = vi.fn();
    const { rerender } = render(<Frame month={compact} onEventChange={onEventChange} />);
    act(() => cellOf("2026-12-24").focus());
    await press("{Enter} {ArrowRight}");
    expect(focused()?.eventId).toBe("lunch");
    expect(cellOf("2026-12-25")).toHaveAttribute("data-target");
    expect(cellOf("2026-12-24")).not.toHaveAttribute("data-target");
    await press("{Enter}");
    expect(onEventChange).toHaveBeenCalledWith(
      lunch,
      expect.objectContaining({ start: "2026-12-25T12:00" }),
      expect.anything(),
    );
    expect(cellOf("2026-12-25")).not.toHaveAttribute("data-target");
    const moved = { ...lunch, start: "2026-12-25T12:00", end: "2026-12-25T13:00" };
    rerender(<Frame events={[moved]} month={compact} onEventChange={onEventChange} />);
    // The next one can be moved from the same day.
    expect(screen.getByText("Nothing planned")).toBeInTheDocument();
    expect(focused()?.date).toBe("2026-12-24");
  });

  it("has a button for a new event, as a press on a day only chooses it", async () => {
    const onEventCreate = vi.fn();
    const onDayPress = vi.fn();
    render(<Frame month={{ ...compact, onDayPress }} onEventCreate={onEventCreate} />);
    await userEvent.click(cellOf("2026-12-25"));
    expect(onEventCreate).not.toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole("button", { name: named("New event, Friday 25 December") }),
    );
    expect(onEventCreate).toHaveBeenCalledWith(
      expect.objectContaining({ start: "2026-12-25", end: "2026-12-25" }),
      expect.anything(),
    );
    await userEvent.click(screen.getByRole("button", { name: named("Friday 25 December") }));
    expect(onDayPress).toHaveBeenCalledWith("2026-12-25", expect.anything());
  });
});

it("takes other words", () => {
  const labels = {
    events: (count: number) => `${count} Termine`,
    today: (day: string) => `${day}, heute`,
    more: (count: number) => `${count} weitere`,
    dayOf: (day: number, days: number) => `Tag ${day} von ${days}`,
  };
  const events = [fair, ...["a", "b", "c"].map((id) => hour(id, "2026-12-24"))];
  render(<Frame locale="de-DE" events={events} month={{ labels, maxLanes: 2 }} />);
  expect(cellOf("2026-12-22")).toHaveAccessibleName("Dienstag, 22. Dezember, heute, 0 Termine");
  expect(screen.getByRole("button", { name: /^3 weitere, Donnerstag/ })).toBeInTheDocument();
  expect(screen.getByText("Book fair, Tag 2 von 4")).toBeInTheDocument();
  expect(cellOf("2026-12-24")).toHaveAccessibleName(/^Donnerstag, 24. Dezember, 4 Termine/);
});

it("hands on its ref, its class and what else it is given", () => {
  const ref = createRef<HTMLDivElement>();
  render(
    <Frame month={{ ref, className: "h-full", id: "own", style: { color: "red" } } as never} />,
  );
  expect(ref.current).toHaveAttribute("data-slot", "event-calendar-month");
  expect(ref.current).toHaveClass("h-full");
  expect(ref.current).toHaveAttribute("id", "own");
  expect(ref.current).toHaveStyle({ color: "rgb(255, 0, 0)" });
});

it("has nothing for axe to complain about, in both forms", async () => {
  const props = {
    events: [fair, lunch, trip, ...["a", "b", "c"].map((id) => hour(id, "2026-12-24"))],
    onEventPress: vi.fn(),
    onEventChange: vi.fn(),
    onEventCreate: vi.fn(),
    views: ["month", "day"],
  };
  const { container, rerender } = render(<Frame {...props} month={{ showWeekNumbers: true }} />);
  await expectNoA11yViolations(container);
  rerender(<Frame {...props} month={{ density: "compact", showWeekNumbers: true }} />);
  await expectNoA11yViolations(container);
});
