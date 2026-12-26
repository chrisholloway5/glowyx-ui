import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, forwardRef, type ReactNode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { addDays } from "../../lib/date-utils.js";
import type { CalendarEvent } from "../../lib/event-layout.js";
import {
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarNav,
  type EventCalendarProps,
  EventCalendarTitle,
} from "./event-calendar.js";
import { EventCalendarAgenda, type EventCalendarAgendaProps } from "./event-calendar-agenda.js";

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
const closed: CalendarEvent = {
  id: "closed",
  title: "Office closed",
  start: "2026-12-24",
  end: "2026-12-24",
};
const hour = (id: string, date: string, from = 9): CalendarEvent => ({
  id,
  title: `Event ${id}`,
  start: `${date}T${String(from).padStart(2, "0")}:00`,
  end: `${date}T${String(from + 1).padStart(2, "0")}:00`,
});

const dates = { locale: "en-GB", timeZone: "Europe/Berlin" } as const;
type FrameProps = Partial<EventCalendarProps> & { agenda?: EventCalendarAgendaProps };

/** A calendar with the agenda in it. */
function Frame({ agenda, ...props }: FrameProps) {
  return (
    <EventCalendar
      events={[lunch, fair]}
      defaultDate="2026-12-24"
      {...dates}
      views={["agenda"]}
      {...props}
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <EventCalendarAgenda {...agenda} />
      </EventCalendarContent>
    </EventCalendar>
  );
}

const RouterLink = forwardRef<HTMLAnchorElement, { to: string; children?: ReactNode }>(
  function RouterLink({ to, children, ...props }, ref) {
    return (
      <a ref={ref} href={`/app${to}`} data-router="" {...props}>
        {children}
      </a>
    );
  },
);

/** An agenda alone that gets a week more with each press. */
function Growing({ fail = 0, every = 3 }: { fail?: number; every?: number }) {
  const [span, setSpan] = useState(7);
  const [from, setFrom] = useState("2026-12-24");
  const [left, setLeft] = useState(fail);
  const events = Array.from({ length: 40 }, (_, i) =>
    hour(String(i), addDays("2026-12-15", i * every)),
  );
  return (
    <EventCalendarAgenda
      events={events}
      from={from}
      span={span}
      {...dates}
      onReachEnd={async () => {
        setLeft(left - 1);
        if (left > 0) throw new Error("offline");
        setSpan(span + 7);
      }}
      onShowEarlier={() => {
        setFrom("2026-12-17");
        setSpan(span + 7);
      }}
    />
  );
}

const root = () => document.querySelector("[data-slot=event-calendar-agenda]") as HTMLElement;
const plain = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim();
/** What one can see of a part, without what only screen readers hear. */
function seen(element: Element | null): string {
  if (!element) return "";
  const copy = element.cloneNode(true) as Element;
  for (const hidden of copy.querySelectorAll(".sr-only")) hidden.remove();
  return plain(copy.textContent);
}
const groups = () => [
  ...document.querySelectorAll<HTMLElement>("[data-slot=event-calendar-agenda-group]"),
];
const datesShown = () => groups().map(({ dataset }) => dataset.date);
const groupOf = (date: string) =>
  document.querySelector(`[data-slot=event-calendar-agenda-group][data-date="${date}"]`);
const rows = (within: Element | null = root()) => [
  ...(within?.querySelectorAll<HTMLElement>("[data-slot=event-calendar-agenda-item]") ?? []),
];
const partOf = (row: Element | null | undefined, part: string) =>
  row?.querySelector(`[data-slot=event-calendar-agenda-${part}]`) ?? null;
const timesOf = (within?: Element | null) => rows(within).map((row) => seen(partOf(row, "time")));
const titlesOf = (within?: Element | null) => rows(within).map((row) => seen(partOf(row, "title")));
/** Some engines write a comma behind the weekday. */
const named = (name: string) =>
  new RegExp(`^${name.replace(/(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day /g, "$1day,? ")}$`);
const said = () =>
  screen
    .getAllByRole("status")
    .map(({ textContent }) => textContent)
    .join(" ");

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-22T09:30:00Z"), toFake: ["Date"] });
});
afterEach(() => vi.useRealTimers());

describe("the days", () => {
  it("have a heading and a list each, named by it", () => {
    render(<Frame events={[lunch, closed, hour("a", "2026-12-28")]} />);
    const headings = screen.getAllByRole("heading", { level: 3 });
    expect(headings).toHaveLength(2);
    expect(headings[0]).toHaveAccessibleName(named("Thursday 24 December 2026"));
    expect(seen(headings[0] ?? null)).toBe("24 Thursday December");
    const list = screen.getByRole("list", { name: named("Thursday 24 December 2026") });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(titlesOf(list)).toEqual(["Office closed", "Team lunch"]);
    expect(timesOf(list)).toEqual(["all day", "12:00 – 13:00"]);
    expect(datesShown()).toEqual(["2026-12-24", "2026-12-28"]);
  });

  it("begin with the calendar's day and go on for thirty, or as long as they are told", () => {
    const onRangeChange = vi.fn();
    const props = { onRangeChange, events: [lunch, hour("last", "2027-01-22")] };
    const { rerender } = render(<Frame {...props} />);
    expect(onRangeChange).toHaveBeenLastCalledWith(
      { start: "2026-12-24", end: "2027-01-22" },
      { view: "agenda" },
    );
    expect(datesShown()).toEqual(["2026-12-24", "2027-01-22"]);
    // In January the year is another one.
    expect(seen(screen.getAllByRole("heading", { level: 3 })[1] ?? null)).toBe(
      "22 Friday January 2027",
    );

    rerender(<Frame {...props} agenda={{ span: 7 }} />);
    expect(onRangeChange).toHaveBeenLastCalledWith(
      { start: "2026-12-24", end: "2026-12-30" },
      { view: "agenda" },
    );
    expect(screen.getByRole("button", { name: "Next 7 days" })).toBeVisible();
    rerender(<Frame {...props} agenda={{ span: "week" }} />);
    expect(onRangeChange).toHaveBeenLastCalledWith(
      { start: "2026-12-21", end: "2026-12-27" },
      { view: "agenda" },
    );
    rerender(<Frame {...props} agenda={{ span: "month" }} />);
    // The month alone, and none of the days that a grid shows around it.
    expect(onRangeChange).toHaveBeenLastCalledWith(
      { start: "2026-12-01", end: "2026-12-31" },
      { view: "agenda" },
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("December 2026");
  });

  it("are those of the view it stands in, when nobody says which", () => {
    const events = [hour("a", "2026-12-20"), hour("b", "2026-12-21"), hour("c", "2026-12-27")];
    render(<Frame events={events} views={["week"]} />);
    expect(datesShown()).toEqual(["2026-12-21", "2026-12-22", "2026-12-27"]);
  });

  it("have today among them also without events, and tomorrow by its name", () => {
    render(<Frame defaultDate="2026-12-21" events={[hour("a", "2026-12-23"), lunch]} />);
    expect(datesShown()).toEqual(["2026-12-22", "2026-12-23", "2026-12-24"]);
    const [today, tomorrow, other] = screen.getAllByRole("heading", { level: 3 });
    expect(today).toHaveAttribute("aria-current", "date");
    expect(tomorrow).not.toHaveAttribute("aria-current");
    expect(today).toHaveAccessibleName(named("Today Tuesday 22 December 2026"));
    expect([today, tomorrow, other].map((each) => seen(each ?? null))).toEqual([
      "22 Today Tuesday",
      "23 Tomorrow Wednesday",
      "24 Thursday December",
    ]);
    expect(groupOf("2026-12-22")).toHaveTextContent(/Nothing planned$/);
    // A list without anything in it says nothing.
    expect(groupOf("2026-12-22")?.querySelector("ul")).toBeNull();
  });

  it("are all there when the empty ones are wanted too", () => {
    render(<Frame agenda={{ span: 7, showEmptyDays: true }} />);
    expect(datesShown()).toHaveLength(7);
    expect(screen.getAllByText("Nothing planned")).toHaveLength(4);
  });

  it("turn at midnight", () => {
    vi.useFakeTimers({ now: Date.parse("2026-12-23T22:59:30Z") });
    render(<Frame defaultDate="2026-12-23" />);
    expect(groupOf("2026-12-23")).toHaveTextContent("Today");
    act(() => vi.advanceTimersByTime(31_000));
    expect(groupOf("2026-12-23")).toHaveTextContent("Yesterday");
    expect(groupOf("2026-12-24")).toHaveTextContent("Today");
  });
});

describe("the events", () => {
  it("of several days stand under each of them, and tell which it is", () => {
    render(<Frame defaultDate="2026-12-23" events={[fair]} />);
    expect(timesOf()).toEqual(["day 1 of 4", "day 2 of 4", "day 3 of 4", "day 4 of 4"]);
    expect(rows()[1]).toHaveTextContent(
      /Book fair, Wednesday,? 23 December to Saturday,? 26 December, day 2 of 4/,
    );
  });

  it("say since when, on the first day, and until when", () => {
    const talks = { ...fair, id: "talks", start: "2026-12-22T18:00", end: "2026-12-25T12:00" };
    const night = { ...lunch, id: "night", start: "2026-12-23T21:00", end: "2026-12-24T02:45" };
    render(<Frame events={[fair, talks, night]} />);
    expect(timesOf(groupOf("2026-12-24"))).toEqual([
      "since 22 December",
      "since 23 December",
      "until 02:45",
    ]);
    expect(timesOf(groupOf("2026-12-25"))).toEqual(["until 12:00 day 4 of 4", "day 3 of 4"]);
  });

  it("of a day and longer say when they begin", () => {
    const talks = { ...fair, start: "2026-12-24T18:00", end: "2026-12-26T00:00" };
    render(<Frame events={[talks]} />);
    expect(timesOf()).toEqual(["18:00 day 1 of 2", "day 2 of 2"]);
  });

  it("stand there once with their whole span", () => {
    const works = { ...fair, id: "works", start: "2026-12-14", end: "2027-01-03" };
    render(<Frame events={[fair, works, closed]} agenda={{ repeatLong: false }} />);
    expect(rows()).toHaveLength(3);
    expect(timesOf()).toEqual(["14 Dec 2026 – 3 Jan 2027", "23–26 Dec", "all day"]);
  });

  it("over midnight stand under the day they begin on, with both times", () => {
    const night = { ...lunch, start: "2026-12-24T21:00", end: "2026-12-25T02:45" };
    render(<Frame events={[night]} />);
    expect(datesShown()).toEqual(["2026-12-24"]);
    expect(timesOf()).toEqual(["21:00 – 02:45"]);
  });

  it("have their times by the clock and the zone of the calendar", () => {
    const call = { ...lunch, start: "2026-12-24T23:30:00Z", end: "2026-12-25T00:30:00Z" };
    const reminder = { ...lunch, id: "r", start: "2026-12-24T08:00", end: "2026-12-24T08:00" };
    const { rerender } = render(<Frame events={[lunch, call, reminder]} locale="en-US" />);
    expect(timesOf(groupOf("2026-12-24"))).toEqual(["8:00 AM", "12:00–1:00 PM"]);
    expect(timesOf(groupOf("2026-12-25"))).toEqual(["12:30–1:30 AM"]);
    rerender(<Frame events={[lunch, call, reminder]} locale="en-US" timeZone="America/New_York" />);
    expect(timesOf(groupOf("2026-12-24"))).toEqual(["8:00 AM", "12:00–1:00 PM", "6:30–7:30 PM"]);
  });

  it("are only to read until something happens with a press", async () => {
    const { rerender } = render(<Frame />);
    expect(within(root()).queryByRole("button")).toBeNull();
    const onEventPress = vi.fn();
    rerender(<Frame onEventPress={onEventPress} />);
    const button = screen.getByRole("button", {
      name: named("Team lunch, Thursday 24 December, 12:00 to 13:00"),
    });
    await userEvent.click(button);
    expect(onEventPress).toHaveBeenCalledExactlyOnceWith(lunch, {
      element: button,
      event: expect.any(Event),
      view: "agenda",
    });
    button.focus();
    await userEvent.keyboard("{Enter} ");
    expect(onEventPress).toHaveBeenCalledTimes(3);
  });

  it("are links when they have an address, by a router's own too", () => {
    const hrefFor = ({ id }: CalendarEvent) => (id === "lunch" ? `/events/${id}` : undefined);
    const { rerender } = render(<Frame events={[lunch, closed]} agenda={{ hrefFor }} />);
    const link = screen.getByRole("link", { name: /^Team lunch, / });
    expect(link).toHaveAttribute("href", "/events/lunch");
    expect(screen.getAllByRole("link")).toHaveLength(1);
    rerender(
      <Frame
        events={[lunch]}
        agenda={{ hrefFor, renderLink: ({ href }) => <RouterLink to={href} /> }}
      />,
    );
    expect(screen.getByRole("link", { name: /^Team lunch, / })).toHaveAttribute("data-router");
    expect(screen.getByRole("link")).toHaveAttribute("href", "/app/events/lunch");
  });

  it("have the colour and the name of their calendar", () => {
    const calendars = [
      { id: "work", label: "Work", tone: "success" as const },
      { id: "own", label: "Own", tone: "chart-3" as const },
    ];
    const events = [
      { ...lunch, calendarId: "work" },
      { ...closed, calendarId: "own" },
    ];
    render(<Frame events={events} calendars={calendars} />);
    expect(rows().map(({ dataset }) => dataset.tone)).toEqual(["chart-3", "success"]);
    expect(rows()[1]).toHaveTextContent(/13:00, Work/);
  });

  it("draw what the app gives: the inside, more below it, and the end of the row", async () => {
    const join = vi.fn();
    const onEventPress = vi.fn();
    const renderEvent = vi.fn(({ title }: CalendarEvent) => <em>{title}!</em>);
    const { rerender } = render(<Frame events={[lunch]} renderEvent={renderEvent} />);
    expect(titlesOf()).toEqual(["Team lunch!"]);
    expect(renderEvent).toHaveBeenLastCalledWith(lunch, {
      ...{ view: "agenda", compact: false, time: "12:00" },
    });
    rerender(
      <Frame
        events={[lunch]}
        renderEvent={renderEvent}
        onEventPress={onEventPress}
        agenda={{
          renderEvent: ({ title }) => <u>{title}</u>,
          renderDetails: () => "Canteen, second floor",
          renderEnd: () => (
            <button type="button" onClick={join}>
              Join
            </button>
          ),
        }}
      />,
    );
    expect(titlesOf()).toEqual(["Team lunch"]);
    expect(seen(partOf(rows()[0], "details"))).toBe("Canteen, second floor");
    // Beside the event's own button and not in it.
    await userEvent.click(screen.getByRole("button", { name: "Join" }));
    expect(join).toHaveBeenCalledOnce();
    expect(onEventPress).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Join" }).closest("li")).toBe(rows()[0]);
  });

  it("with one id and one name stay two, and a title in another script keeps its order", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const arabic = { ...lunch, id: "ar", title: "رحلة إلى الجبال!" };
    render(<Frame events={[lunch, { ...lunch }, arabic, { ...lunch, id: "none", title: "" }]} />);
    expect(rows()).toHaveLength(4);
    expect(screen.getByText(arabic.title).tagName).toBe("BDI");
    vi.restoreAllMocks();
  });

  it("with one id that is a small number are no strangers to React either", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Frame events={["1", "1", "2"].map((id) => ({ ...lunch, id }))} />);
    expect(rows()).toHaveLength(3);
    expect(error).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});

describe("now", () => {
  const events = [hour("one", "2026-12-24", 9), hour("two", "2026-12-24", 11), lunch];
  const lineAt = () =>
    [...(groupOf("2026-12-24")?.querySelectorAll("li") ?? [])].findIndex(
      ({ dataset }) => dataset.slot === "event-calendar-agenda-now",
    );

  it("mutes what is over, and has its line between past and next", () => {
    vi.useFakeTimers({ now: Date.parse("2026-12-24T10:30:00Z") });
    render(<Frame events={[...events, closed]} />);
    expect(rows().map(({ dataset }) => dataset.state)).toEqual(["now", "over", "now", "next"]);
    expect(rows()[1]).toHaveTextContent(/10:00, over/);
    expect(rows()[2]).toHaveTextContent(/12:00, now/);
    // What is all day is no news.
    expect(rows()[0]).not.toHaveTextContent(/now/);
    expect(lineAt()).toBe(3);
    const line = root().querySelector("[data-slot=event-calendar-agenda-now]");
    expect(line).toHaveTextContent("11:30");
    expect(line).toHaveAttribute("aria-hidden", "true");
    act(() => vi.advanceTimersByTime(31 * 60_000));
    expect(rows().map(({ dataset }) => dataset.state)).toEqual(["now", "over", "over", "now"]);
    expect(lineAt()).toBe(4);
  });

  it("has no line on a day without a past", () => {
    vi.useFakeTimers({ now: Date.parse("2026-12-24T07:30:00Z") });
    render(<Frame events={events} />);
    expect(lineAt()).toBe(-1);
  });
});

describe("weeks", () => {
  it("stand under one heading each, with the day beside the first event of it", () => {
    const events = [lunch, closed, hour("a", "2026-12-26"), hour("b", "2026-12-29")];
    render(<Frame events={events} defaultDate="2026-12-22" agenda={{ group: "week" }} />);
    const headings = screen.getAllByRole("heading", { level: 3 });
    expect(headings.map((each) => seen(each))).toEqual([
      "21–27 December Week 52",
      "28 December 2026 – 3 January 2027 Week 53",
    ]);
    expect(headings[0]).toHaveAttribute("aria-current", "date");
    const list = screen.getByRole("list", { name: /^21–27 December/ });
    // Today is in it as well, with nothing on it.
    const days = [...list.querySelectorAll("li")].map((row) => seen(partOf(row, "date")));
    expect(days).toEqual(["Tue 22", "Thu 24", "", "Sat 26"]);
    expect(list.querySelector("li")).toHaveTextContent(/Nothing planned$/);
  });

  it("begin where the language or the app has them begin", () => {
    const sunday = hour("a", "2026-12-27");
    const agenda = { group: "week" } as const;
    const { rerender } = render(<Frame events={[lunch, sunday]} agenda={agenda} />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(1);
    rerender(<Frame events={[lunch, sunday]} agenda={agenda} locale="en-US" />);
    expect(screen.getAllByRole("heading", { level: 3 }).map((each) => seen(each))).toEqual([
      "December 20–26 Week 52",
      "December 27, 2026 – January 2, 2027 Week 1",
    ]);
  });
});

describe("a few only", () => {
  it("are the next ones that aren't over, each once", () => {
    vi.useFakeTimers({ now: Date.parse("2026-12-24T11:30:00Z") });
    const events = [
      hour("over", "2026-12-24", 9),
      fair,
      lunch,
      ...["25", "26", "27", "28"].map((day) => hour(day, `2026-12-${day}`)),
    ];
    render(<Frame events={events} agenda={{ limit: 4, density: "compact" }} />);
    expect(titlesOf()).toEqual(["Book fair", "Team lunch", "Event 25", "Event 26"]);
    expect(root()).toHaveAttribute("data-density", "compact");
  });
});

describe("nothing", () => {
  it("is one sentence with room for a button", () => {
    const { rerender } = render(<Frame events={[]} />);
    expect(root()).toHaveTextContent("Nothing planned");
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
    const agenda = {
      emptyText: "No dates yet.",
      emptyAction: <button type="button">Add a date</button>,
    };
    rerender(<Frame events={[]} agenda={agenda} />);
    expect(root()).toHaveTextContent("No dates yet.");
    expect(screen.getByRole("button", { name: "Add a date" })).toBeVisible();
    // Also today, which is empty like the rest, and with a place for each day.
    rerender(<Frame events={[]} date="2026-12-22" agenda={{ ...agenda, showEmptyDays: true }} />);
    expect(root()).toHaveTextContent("No dates yet.");
  });

  it("is a sketch while events load, and what is there stays", () => {
    const { rerender } = render(<Frame events={[]} loading />);
    expect(root().querySelectorAll("[data-slot=skeleton]").length).toBeGreaterThan(4);
    expect(root()).not.toHaveTextContent("Nothing planned");
    rerender(<Frame events={[lunch]} loading />);
    expect(root().querySelector("[data-slot=skeleton]")).toBeNull();
    expect(titlesOf()).toEqual(["Team lunch"]);
  });
});

describe("later and earlier", () => {
  it("come with a button, are counted, and the reader stays where they are", async () => {
    const user = userEvent.setup();
    render(<Growing />);
    const before = rows().length;
    expect(root()).toHaveTextContent("Up to 30 December");
    const first = groups()[0];
    await user.click(screen.getByRole("button", { name: "Show later events" }));
    await waitFor(() => expect(rows().length).toBeGreaterThan(before));
    expect(root()).toHaveTextContent("Up to 6 January");
    await waitFor(() => expect(said()).toMatch(/^\s*[23] more events\s*$/));
    await user.click(await screen.findByRole("button", { name: "Show earlier events" }));
    await waitFor(() => expect(root()).toHaveTextContent("From 17 December"));
    // The same element: what holds its place on the page.
    expect(groups().indexOf(first as HTMLElement)).toBeGreaterThan(0);
  });

  it("may be none, which is said too", async () => {
    const user = userEvent.setup();
    render(<Growing every={24} />);
    await user.click(screen.getByRole("button", { name: "Show later events" }));
    await waitFor(() => expect(said()).toMatch(/No more events/));
    expect(root()).toHaveTextContent("Up to 6 January");
  });

  it("may fail, and can be asked for again", async () => {
    const user = userEvent.setup();
    render(<Growing fail={1} />);
    await user.click(screen.getByRole("button", { name: "Show later events" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That didn't load.");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(root()).toHaveTextContent("Up to 6 January"));
  });

  it("have no button without a way to load them", () => {
    render(<Frame onEventPress={() => {}} />);
    expect(screen.queryByRole("button", { name: /Show/ })).toBeNull();
  });
});

describe("alone", () => {
  it("has its own events and begins today", () => {
    render(<EventCalendarAgenda events={[lunch, hour("old", "2026-12-21")]} {...dates} />);
    expect(datesShown()).toEqual(["2026-12-22", "2026-12-24"]);
    // The calendar around it is the same element, which has no name and is no place of the page.
    expect(document.querySelector("[data-slot=event-calendar]")).toBeNull();
    expect(root()).not.toHaveAttribute("aria-labelledby");
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("can have a name, and says that its events are on their way", () => {
    render(<EventCalendarAgenda events={[]} aria-label="Dates" loading {...dates} />);
    expect(screen.getByRole("region", { name: "Dates" })).toBe(root());
    expect(root()).toHaveAttribute("aria-busy", "true");
    expect(said()).toContain("Loading events");
  });

  it("takes a day, a press, calendars, another language and words", async () => {
    const onEventPress = vi.fn();
    const ref = createRef<HTMLElement>();
    render(
      <EventCalendarAgenda
        ref={ref}
        events={[{ ...lunch, calendarId: "a" }, fair]}
        calendars={[{ id: "a", label: "Arbeit", tone: "info" }]}
        from="2026-12-24"
        span="week"
        locale="de"
        timeZone="Europe/Berlin"
        headingLevel={2}
        onEventPress={onEventPress}
        className="own"
        id="dates"
        labels={{
          since: (date) => `seit ${date}`,
          dayOf: (day, days) => `Tag ${day} von ${days}`,
          allDay: "ganztägig",
          range: (start, end) => `${start} bis ${end}`,
        }}
      />,
    );
    expect(ref.current).toBe(root());
    expect(root()).toHaveClass("own");
    expect(root()).toHaveAttribute("id", "dates");
    // The week of the day, from Monday.
    expect(datesShown()[0]).toBe("2026-12-22");
    expect(screen.getAllByRole("heading", { level: 2 })[0]).toHaveTextContent("Heute");
    expect(timesOf(groupOf("2026-12-24"))).toEqual(["Tag 2 von 4", "12:00 – 13:00"]);
    await userEvent.click(
      screen.getByRole("button", { name: /Team lunch.*12:00 bis 13:00, Arbeit/ }),
    );
    expect(onEventPress).toHaveBeenCalledOnce();
    // Its letters go nowhere: there is one view.
    await userEvent.keyboard("t");
    expect(datesShown()[0]).toBe("2026-12-22");
  });

  it("knows the type of what the events carry", () => {
    interface Room {
      room: string;
    }
    const events: CalendarEvent<Room>[] = [{ ...lunch, data: { room: "Blue room" } }];
    render(
      <EventCalendarAgenda
        events={events}
        from="2026-12-24"
        {...dates}
        renderDetails={({ data }) => data?.room}
      />,
    );
    expect(root()).toHaveTextContent("Blue room");
  });
});

describe("from a server", () => {
  it("has the days of a known date, and a sketch without one", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(<Frame />);
    expect(container).toHaveTextContent("Team lunch");
    expect(container).toHaveTextContent("Thursday");
    container.innerHTML = renderToString(<EventCalendarAgenda events={[lunch]} {...dates} />);
    expect(container.querySelector("[data-slot=skeleton]")).not.toBeNull();
    container.innerHTML = renderToString(
      <EventCalendarAgenda events={[lunch]} {...dates} now="2026-12-24T09:00:00Z" />,
    );
    expect(container).toHaveTextContent("Today");
    expect(container).toHaveTextContent("Team lunch");
  });

  it("comes alive without a word of complaint", async () => {
    const all = <Frame />;
    const box = document.body.appendChild(document.createElement("div"));
    onTestFinished(() => box.remove());
    box.innerHTML = renderToString(all);
    const onRecoverableError = vi.fn();
    const root = await act(async () => hydrateRoot(box, all, { onRecoverableError }));
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => root.unmount());
  });
});

it("has no accessibility violations, in any form", async () => {
  vi.useFakeTimers({ now: Date.parse("2026-12-24T11:30:00Z"), toFake: ["Date"] });
  const events = [lunch, fair, hour("one", "2026-12-24", 9), hour("two", "2026-12-29")];
  const { container, rerender } = render(
    <Frame events={events} onEventPress={() => {}} agenda={{ onReachEnd: () => {} }} />,
  );
  await expectNoA11yViolations(container);
  rerender(<Frame events={events} agenda={{ group: "week", hrefFor: ({ id }) => `/${id}` }} />);
  await expectNoA11yViolations(container);
  rerender(<Frame events={[]} loading />);
  await expectNoA11yViolations(container);
  rerender(<Frame events={[]} />);
  await expectNoA11yViolations(container);
});
