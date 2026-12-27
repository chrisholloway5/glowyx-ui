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
  EventCalendarViews,
} from "./event-calendar.js";
import {
  EventCalendarDay,
  EventCalendarWeek,
  type EventCalendarWeekProps,
} from "./event-calendar-week.js";

const lunch: CalendarEvent = {
  id: "lunch",
  title: "Team lunch",
  start: "2026-12-24T12:00",
  end: "2026-12-24T13:00",
};
const night: CalendarEvent = {
  id: "night",
  title: "Night shift",
  start: "2026-12-24T22:00",
  end: "2026-12-25T02:00",
};
const closed: CalendarEvent = {
  id: "closed",
  title: "Office closed",
  start: "2026-12-25",
  end: "2026-12-26",
};

type FrameProps = Partial<EventCalendarProps> & { week?: EventCalendarWeekProps };

function Frame({ week, ...props }: FrameProps) {
  return (
    <EventCalendar
      events={[lunch]}
      defaultDate="2026-12-24"
      timeZone="Europe/Berlin"
      locale="en-GB"
      views={["week"]}
      {...props}
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
        <EventCalendarViews />
      </EventCalendarHeader>
      <EventCalendarContent>
        <EventCalendarWeek {...week} />
      </EventCalendarContent>
    </EventCalendar>
  );
}

const grid = () => screen.getByRole("grid");
const days = () =>
  [...grid().querySelectorAll<HTMLElement>("[data-slot=time-grid-column]")].map(
    ({ dataset }) => dataset.columnId,
  );
/** Some engines write a comma behind the weekday. */
const sourceOf = (name: string) =>
  name
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day /g, "$1day,? ");
const named = (name: string) => new RegExp(`^${sourceOf(name)}$`);
/** A slot with events in it is named by them too. */
const slot = (name: string) =>
  screen.getByRole("gridcell", { name: new RegExp(`^${sourceOf(name)}(?= |$)`) });
const event = (name: string) => screen.getByRole("button", { name: named(name) });
const pieces = (id: string) =>
  [...grid().querySelectorAll<HTMLElement>(`[data-event-id="${id}"]`)].map(
    (piece) => piece.closest("[data-slot=time-grid-item],[data-slot=time-grid-bar]") as HTMLElement,
  );
const dayOf = (piece: HTMLElement | undefined) =>
  piece?.closest<HTMLElement>("[data-slot=time-grid-column]")?.dataset.columnId;
const said = () =>
  screen
    .getAllByRole("status")
    .map(({ textContent }) => textContent)
    .join(" ");

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-22T09:30:00Z"), toFake: ["Date"] });
  // jsdom has no layout. The grid asks what is under a pointer that goes along.
  Object.assign(document, { elementFromPoint: () => null });
});
afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(document, "elementFromPoint");
});

describe("the days", () => {
  it("are seven from the locale's first day, and three from the day itself", () => {
    const { rerender } = render(<Frame />);
    expect(days()).toEqual([
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
      "2026-12-27",
    ]);
    rerender(<Frame locale="en-US" />);
    expect(days()[0]).toBe("2026-12-20");
    rerender(<Frame weekStartsOn={3} />);
    expect(days()[0]).toBe("2026-12-23");
    rerender(<Frame week={{ days: 3 }} />);
    expect(days()).toEqual(["2026-12-24", "2026-12-25", "2026-12-26"]);
    expect(screen.getByRole("heading")).toHaveTextContent("24–26 December 2026");
  });

  it("leave out the weekend of the locale, or one's own, when they are work days", () => {
    const onRangeChange = vi.fn();
    const { rerender } = render(<Frame week={{ days: "work" }} onRangeChange={onRangeChange} />);
    expect(days()).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25"]);
    expect(onRangeChange.mock.calls.map(([range]) => range)).toEqual([
      { start: "2026-12-21", end: "2026-12-25" },
    ]);
    // In Egypt a week starts on Saturday, and that and Friday are the days off.
    rerender(<Frame locale="ar-EG" week={{ days: "work" }} />);
    expect([days()[0], days().at(-1)]).toEqual(["2026-12-20", "2026-12-24"]);
    rerender(<Frame weekend={[3]} week={{ days: "work" }} />);
    expect(days()).toHaveLength(6);
    expect(days()).not.toContain("2026-12-23");
    // Nothing would be left.
    rerender(<Frame weekend={[0, 1, 2, 3, 4, 5, 6]} week={{ days: "work" }} />);
    expect(days()).toHaveLength(7);
  });

  it("go on by as many as are shown", async () => {
    render(<Frame week={{ days: 3 }} />);
    await userEvent.click(screen.getByRole("button", { name: "Next 3 days" }));
    expect(days()).toEqual(["2026-12-27", "2026-12-28", "2026-12-29"]);
  });

  it("are one in EventCalendarDay", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <EventCalendar events={[lunch]} date="2026-12-24" locale="en-GB" views={["day"]}>
        <EventCalendarContent>
          <EventCalendarDay ref={ref} id="day" className="h-80" />
        </EventCalendarContent>
      </EventCalendar>,
    );
    expect(days()).toEqual(["2026-12-24"]);
    expect(ref.current).toHaveAttribute("id", "day");
    expect(ref.current).toHaveClass("h-80");
    expect(ref.current).toHaveAttribute("data-slot", "event-calendar-week");
  });

  it("have heads that open them, where there is a view of one day", async () => {
    const onDateChange = vi.fn();
    const onViewChange = vi.fn();
    const { rerender } = render(<Frame />);
    const heads = () => screen.getAllByRole("columnheader");
    expect(heads()[1]).toHaveAccessibleName(named("Tuesday 22 December, today"));
    expect(heads()[1]).toHaveAttribute("aria-current", "date");
    expect(within(grid()).queryByRole("button", { name: /25 December$/ })).toBeNull();

    rerender(
      <Frame
        views={["week", "day"]}
        defaultView="week"
        onDateChange={onDateChange}
        onViewChange={onViewChange}
      />,
    );
    const friday = within(heads()[4] as HTMLElement).getByRole("button");
    expect(heads()[4]).toHaveAccessibleName(named("Friday 25 December"));
    // The seven are one stop for Tab, and the arrows go through them.
    const inside = heads().map((head) => within(head).getByRole("button"));
    expect(inside.filter(({ tabIndex }) => tabIndex === 0)).toHaveLength(1);
    act(() => friday.focus());
    await userEvent.keyboard("{ArrowRight}");
    expect(within(heads()[5] as HTMLElement).getByRole("button")).toHaveFocus();
    await userEvent.click(friday);
    expect(onDateChange).toHaveBeenCalledWith("2026-12-25");
    expect(onViewChange).toHaveBeenCalledWith("day");
  });
});

describe("the days with other hours", () => {
  it("have an hour less in spring, hatched, and an event over it is as high as on the wall", () => {
    const shift = {
      ...{ id: "shift", title: "Shift" },
      // 01:30 to 03:30 by the clock, and an hour long.
      ...{ start: "2026-03-29T00:30:00Z", end: "2026-03-29T01:30:00Z" },
    };
    render(<Frame defaultDate="2026-03-29" events={[shift]} />);
    expect(days().at(-1)).toBe("2026-03-29");
    expect(slot("Sunday 29 March, 02:00, doesn’t exist, as the clocks go forward")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(slot("Saturday 28 March, 02:00")).not.toHaveAttribute("aria-disabled");
    const [piece] = pieces("shift");
    expect(dayOf(piece)).toBe("2026-03-29");
    expect(piece?.style.height).toBe("calc(var(--glowyx-time-grid-hour) * 2)");
    expect(screen.getByText(named("Shift, Sunday 29 March, 01:30 to 03:30"))).toBeInTheDocument();
  });

  it("have one more in autumn, and an event in it stands at its time", () => {
    const shift = {
      ...{ id: "shift", title: "Shift" },
      // The second 02:30.
      ...{ start: "2026-10-25T01:30:00Z", end: "2026-10-25T02:30:00Z" },
    };
    render(<Frame defaultDate="2026-10-25" events={[shift]} />);
    expect(screen.getByText(named("Shift, Sunday 25 October, 02:30 to 03:30"))).toBeInTheDocument();
    expect(slot("Sunday 25 October, 02:30, comes twice, in GMT+2 and GMT+1")).toContainElement(
      pieces("shift")[0] as HTMLElement,
    );
  });

  it("are counted in the calendar's zone and not in the reader's", () => {
    const call = {
      ...{ id: "call", title: "Call" },
      ...{ start: "2026-12-24T16:00:00Z", end: "2026-12-24T17:00:00Z" },
    };
    const { rerender } = render(<Frame events={[call, closed]} timeZone="Asia/Tokyo" />);
    expect(dayOf(pieces("call")[0])).toBe("2026-12-25");
    expect(screen.getByText(named("Call, Friday 25 December, 01:00 to 02:00"))).toBeInTheDocument();
    rerender(<Frame events={[call, closed]} timeZone="America/Los_Angeles" />);
    expect(dayOf(pieces("call")[0])).toBe("2026-12-24");
    // What is all day stays on its day.
    expect(
      screen.getByText(named("Office closed, Friday 25 December to Saturday 26 December")),
    ).toBeInTheDocument();
  });
});

describe("the events", () => {
  it("are cut at midnight, marked there, and move as one", async () => {
    const onEventChange = vi.fn();
    render(<Frame events={[night]} onEventChange={onEventChange} />);
    const [evening, morning] = pieces("night");
    expect(pieces("night").map(dayOf)).toEqual(["2026-12-24", "2026-12-25"]);
    expect(evening?.style.height).toBe("calc(var(--glowyx-time-grid-hour) * 2)");
    expect(morning?.style.height).toBe("calc(var(--glowyx-time-grid-hour) * 2)");
    const place = (piece: HTMLElement | undefined) =>
      piece?.querySelector("[data-slot=event-calendar-week-event]");
    expect(place(evening)).toHaveAttribute("data-ends-after");
    expect(place(evening)).not.toHaveAttribute("data-starts-before");
    expect(place(morning)).toHaveAttribute("data-starts-before");
    const name = named("Night shift, Thursday 24 December, 22:00 to Friday 25 December, 02:00");
    const both = screen.getAllByRole("button", { name });
    expect(both).toHaveLength(2);

    act(() => both[1]?.focus());
    await userEvent.keyboard(" {ArrowDown}{ArrowLeft}{Enter}");
    expect(onEventChange).toHaveBeenCalledTimes(1);
    expect(onEventChange.mock.calls[0]?.[1]).toMatchObject({
      start: "2026-12-23T22:15",
      end: "2026-12-24T02:15",
    });
  });

  it("stand above the hours when they last three weeks", () => {
    const trip = { id: "trip", title: "Trip", start: "2026-12-10T08:00", end: "2026-12-31T18:00" };
    render(<Frame events={[trip, closed]} />);
    const [bar] = pieces("trip");
    expect(bar).toHaveAttribute("data-slot", "time-grid-bar");
    expect(bar?.style.width).toContain("700%");
    expect(pieces("trip")).toHaveLength(1);
    expect(pieces("closed")[0]?.style.width).toContain("200%");
    // In the first day of the week, as its days before aren't shown.
    expect(slot("Monday 21 December, All day")).toContainElement(bar as HTMLElement);
  });

  it("share the width when they overlap", () => {
    const call = { ...lunch, id: "call", title: "Call" };
    render(<Frame events={[lunch, call]} />);
    const widths = [...pieces("lunch"), ...pieces("call")].map((piece) => piece?.style.width);
    expect(widths).toEqual(["calc(50% - 0.25rem)", "calc(50% - 0.25rem)"]);
  });

  it("never cover each other when they are short, also at the edge of the hours", () => {
    const at = (id: string, start: string, end: string) => ({
      ...{ id, title: id, start: `2026-12-24T${start}`, end: `2026-12-24T${end}` },
    });
    const short = [
      at("a", "07:00", "08:05"),
      at("b", "08:15", "08:20"),
      at("c", "17:50", "18:30"),
      at("d", "17:30", "17:45"),
    ];
    render(<Frame events={short} week={{ startHour: 8, endHour: 18 }} />);
    const boxOf = (id: string) => {
      const [piece] = pieces(id);
      const top = Number(/\* ([\d.]+)\)/.exec(piece?.style.top ?? "")?.[1]);
      const height = Number(/\* ([\d.]+)\)/.exec(piece?.style.height ?? "")?.[1]);
      const row = piece?.closest("[data-slot=time-grid-slot]")?.getAttribute("data-grid-cell");
      const start = Number(row?.split(":")[0]) / 2 + top;
      return { start, end: start + height, width: piece?.style.width };
    };
    // Half an hour is the least that a finger finds.
    expect(boxOf("a")).toMatchObject({ start: 0, end: 0.5 });
    expect(boxOf("b")).toMatchObject({ start: 0.25, end: 0.75 });
    expect(boxOf("c")).toMatchObject({ start: 9.5, end: 10 });
    expect(boxOf("d")).toMatchObject({ start: 9.5, end: 10 });
    for (const id of ["a", "b", "c", "d"]) {
      expect(boxOf(id).width).toBe("calc(50% - 0.25rem)");
    }
  });

  it("are left out alone when one can't be read", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Frame events={[{ ...lunch, id: "odd", start: "soon" }, lunch]} />);
    expect(pieces("lunch")).toHaveLength(1);
    expect(pieces("odd")).toHaveLength(0);
    warn.mockRestore();
  });

  it("outside the hours have a strip, and a count that widens the hours when there are more", async () => {
    const early = (id: string, start: string) => ({
      ...{ id, title: `Early ${id}` },
      ...{ start: `2026-12-24T${start}`, end: `2026-12-24T07:30` },
    });
    const late = {
      ...{ id: "late", title: "Late show" },
      ...{ start: "2026-12-23T20:00", end: "2026-12-23T21:00" },
    };
    const onEventPress = vi.fn();
    render(
      <Frame
        events={[early("one", "06:00"), early("two", "06:45"), late]}
        week={{ startHour: 8, endHour: 18 }}
        onEventPress={onEventPress}
      />,
    );
    // One stands there itself.
    expect(pieces("late")[0]).toHaveAttribute("data-outside", "after");
    expect(pieces("one")).toHaveLength(0);
    expect(slot("Thursday 24 December, 08:00")).toBeInTheDocument();
    const count = screen.getByRole("button", { name: named("2 earlier, Thursday 24 December") });
    await userEvent.click(count);
    expect(slot("Thursday 24 December, 06:00")).toBeInTheDocument();
    expect(screen.queryByRole("gridcell", { name: /05:30$/ })).toBeNull();
    expect(event("Early one, Thursday 24 December, 06:00 to 07:30")).toHaveFocus();
    // Another week has the hours it was given.
    await userEvent.click(screen.getByRole("button", { name: "Next week" }));
    expect(screen.queryByRole("gridcell", { name: /07:30$/ })).toBeNull();
  });

  it("of whole days wait behind a count when there are too many", async () => {
    const all = ["Fair", "Trip", "Leave", "Move"].map((title) => ({
      ...{ id: title, title, start: "2026-12-24", end: "2026-12-24" },
    }));
    const onEventPress = vi.fn();
    render(<Frame events={all} week={{ maxAllDay: 2 }} onEventPress={onEventPress} />);
    const count = screen.getByRole("button", { name: named("3 more, Thursday 24 December") });
    expect(count).toHaveTextContent("3 more");
    await userEvent.click(count);
    const list = await screen.findByRole("dialog", { name: named("Thursday 24 December") });
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
    await userEvent.click(within(list).getByRole("button", { name: /^Move/ }));
    expect(onEventPress).toHaveBeenCalledWith(
      expect.objectContaining({ id: "Move" }),
      expect.objectContaining({ element: count }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("the keyboard", () => {
  it("draws an event, makes it longer and hands it over", async () => {
    const onEventCreate = vi.fn();
    render(<Frame events={[]} onEventCreate={onEventCreate} />);
    act(() => slot("Thursday 24 December, 10:00").focus());
    await userEvent.keyboard("{Enter}");
    expect(onEventCreate).not.toHaveBeenCalled();
    expect(event("New event, Thursday 24 December, 10:00 to 10:15")).toHaveFocus();
    await userEvent.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}");
    expect(event("New event, Thursday 24 December, 10:00 to 10:45")).toHaveTextContent(
      "10:00 – 10:45",
    );
    await userEvent.keyboard("{Enter}");
    expect(onEventCreate).toHaveBeenCalledTimes(1);
    expect(onEventCreate.mock.calls[0]?.[0]).toMatchObject({
      start: "2026-12-24T09:00:00Z",
      end: "2026-12-24T09:45:00Z",
    });
  });

  it("writes the times of what is on its way by the clock of the reader", async () => {
    const late = { ...lunch, start: "2026-12-24T09:00", end: "2026-12-24T11:45" };
    render(<Frame locale="en-US" events={[late]} onEventChange={vi.fn()} />);
    const times = () =>
      grid()
        .querySelector("[data-slot=event-calendar-week-times]")
        ?.textContent.replace(/\s/g, " ");
    act(() => screen.getByRole("button", { name: /^Team lunch/ }).focus());
    expect(times()).toBeUndefined();
    await userEvent.keyboard(" ");
    expect(times()).toBe("9:00–11:45 AM");
    await userEvent.keyboard("{ArrowDown}");
    expect(times()).toBe("9:15 AM – 12:00 PM");
  });

  it("makes an event of whole days, and one with hours of it again", async () => {
    const onEventChange = vi.fn();
    const { rerender } = render(
      <Frame
        events={[{ ...lunch, start: "2026-12-24T09:00", end: "2026-12-24T11:00" }]}
        week={{ startHour: 9 }}
        onEventChange={onEventChange}
      />,
    );
    act(() => event("Team lunch, Thursday 24 December, 09:00 to 11:00").focus());
    await userEvent.keyboard(" {ArrowUp}");
    // It stands in the row above, and an outline where it was.
    expect(pieces("lunch")[0]).toHaveAttribute("data-slot", "time-grid-bar");
    expect(grid().querySelectorAll("[data-slot=event-calendar-origin]")).toHaveLength(1);
    await userEvent.keyboard("{Enter}");
    expect(onEventChange.mock.calls[0]?.[1]).toMatchObject({
      start: "2026-12-24",
      end: "2026-12-24",
    });

    rerender(
      <Frame
        events={[{ ...lunch, start: "2026-12-24", end: "2026-12-24" }]}
        week={{ startHour: 9 }}
        onEventChange={onEventChange}
      />,
    );
    act(() => event("Team lunch, Thursday 24 December, all day").focus());
    await userEvent.keyboard(" {ArrowDown}{Enter}");
    expect(onEventChange.mock.calls[1]?.[1]).toMatchObject({
      start: "2026-12-24T08:00:00Z",
      end: "2026-12-24T09:00:00Z",
    });
  });

  it("puts an event back with Escape, and the focus on it", async () => {
    const onEventChange = vi.fn();
    render(<Frame onEventChange={onEventChange} />);
    act(() => event("Team lunch, Thursday 24 December, 12:00 to 13:00").focus());
    await userEvent.keyboard(" {ArrowRight}{ArrowDown}");
    expect(event("Team lunch, Friday 25 December, 12:15 to 13:15")).toHaveFocus();
    expect(dayOf(pieces("lunch")[0])).toBe("2026-12-25");
    await userEvent.keyboard("{Escape}");
    expect(event("Team lunch, Thursday 24 December, 12:00 to 13:00")).toHaveFocus();
    expect(onEventChange).not.toHaveBeenCalled();
  });
});

describe("a press", () => {
  it("on a free slot makes an event as long as the slot", async () => {
    const onEventCreate = vi.fn();
    render(<Frame events={[]} onEventCreate={onEventCreate} />);
    await userEvent.click(slot("Thursday 24 December, 10:30"));
    await userEvent.click(slot("Friday 25 December, All day"));
    expect(onEventCreate.mock.calls.map(([change]) => change)).toMatchObject([
      { start: "2026-12-24T09:30:00Z", end: "2026-12-24T10:00:00Z" },
      { start: "2026-12-25", end: "2026-12-25" },
    ]);
  });

  it("shows the new event while it is saved, and takes it away when that fails", async () => {
    // The error goes on to whoever listens for those that nobody has caught.
    const heard = vi.fn();
    const others = process.listeners("unhandledRejection");
    process.removeAllListeners("unhandledRejection");
    process.on("unhandledRejection", heard);
    onTestFinished(() => {
      process.removeAllListeners("unhandledRejection");
      for (const other of others) process.on("unhandledRejection", other);
    });
    let fail: (error: Error) => void = () => {};
    const saving = () =>
      new Promise<void>((_, reject) => {
        fail = reject;
      });
    render(<Frame events={[]} onEventCreate={saving} />);
    await userEvent.click(slot("Thursday 24 December, 10:30"));
    // The same words are read out a moment later.
    const drawn = () =>
      screen.queryByText(named("New event, Thursday 24 December, 10:30 to 11:00"), {
        selector: "[data-event-id] *",
      });
    expect(drawn()?.closest("[data-event-id]")).toHaveAttribute("data-pending");
    await act(async () => {
      fail(new Error("offline"));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(drawn()).toBeNull();
    await waitFor(() => expect(said()).toContain("New event couldn't be saved"));
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("does nothing where canDrop refuses it, and says why", async () => {
    const onEventCreate = vi.fn();
    render(<Frame events={[]} onEventCreate={onEventCreate} canDrop={() => "Closed then"} />);
    await userEvent.click(slot("Thursday 24 December, 10:30"));
    expect(onEventCreate).not.toHaveBeenCalled();
    await waitFor(() => expect(said()).toContain("Closed then"));
  });

  it("does nothing in a calendar that is only to read", async () => {
    const onEventCreate = vi.fn();
    render(<Frame onEventCreate={onEventCreate} onEventChange={vi.fn()} editable={false} />);
    await userEvent.click(slot("Thursday 24 December, 10:30"));
    act(() => slot("Thursday 24 December, 10:30").focus());
    await userEvent.keyboard("{Enter}");
    expect(onEventCreate).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /^Team lunch/ })).toBeNull();
  });
});

describe("two time zones", () => {
  const hours = () =>
    [...grid().querySelectorAll("[data-slot=event-calendar-week-zones]")].map((hour) =>
      [...hour.children].map(({ textContent }) => textContent),
    );

  it("stand beside each other, and the grid is named with both", () => {
    render(<Frame timeZone="Europe/London" week={{ days: 1, secondTimeZone: "Asia/Tokyo" }} />);
    expect(hours()[9]).toEqual(["18:00", "09:00"]);
    // From here on it is the day after there.
    expect(hours()[15]).toEqual(["00:00+1", "15:00"]);
    expect(grid()).toHaveAccessibleName(/24 December 2026.*Japan Standard Time/);
    expect(document.querySelector("[data-slot=event-calendar-week-note]")).toBeNull();
  });

  it("have a note when the clocks of one change in these days", () => {
    render(
      <Frame
        defaultDate="2026-10-25"
        timeZone="Europe/London"
        week={{ secondTimeZone: "Asia/Tokyo" }}
      />,
    );
    // Those of Monday, when it was still summer time in London.
    expect(hours()[9]).toEqual(["17:00", "09:00"]);
    expect(document.querySelector("[data-slot=event-calendar-week-note]")).toHaveTextContent(
      /Japan Standard Time.*Monday,? 19 October/,
    );
  });
});

it("draws times behind the events, and says them with their day", () => {
  render(
    <Frame
      week={{
        background: [
          { start: "2026-12-25", end: "2026-12-26", label: "Holiday" },
          { start: "2026-12-24T12:00", end: "2026-12-24T14:00", label: "Away" },
        ],
      }}
    />,
  );
  const heads = screen.getAllByRole("columnheader");
  expect(heads[3]).toHaveAccessibleName(named("Thursday 24 December, Away, 12:00 to 14:00"));
  expect(heads[4]).toHaveAccessibleName(named("Friday 25 December, Holiday"));
  expect(heads[5]).toHaveAccessibleName(named("Saturday 26 December, Holiday"));
  expect(heads[4]).toHaveTextContent("Holiday");
  expect(document.querySelectorAll("[data-slot=event-calendar-week-background]")).toHaveLength(3);
});

it("writes other words", async () => {
  const all = ["a", "b", "c"].map((id) => ({
    ...{ id, title: id, start: "2026-12-24", end: "2026-12-24" },
  }));
  render(
    <Frame
      events={all}
      week={{
        maxAllDay: 1,
        labels: { allDay: "Ganztägig", more: (count) => `${count} weitere` },
      }}
    />,
  );
  expect(screen.getByRole("button", { name: /^3 weitere/ })).toBeInTheDocument();
  expect(slot("Friday 25 December, Ganztägig")).toBeInTheDocument();
});

it("keeps its place on a server that isn't told the day, and draws it when it is", async () => {
  const untold = renderToString(<Frame defaultDate={undefined} />);
  expect(untold).toContain('data-slot="event-calendar-week"');
  expect(untold).not.toContain("columnheader");

  const page = <Frame now="2026-12-22T09:30:00Z" onEventChange={() => {}} />;
  const told = renderToString(page);
  expect(told).toContain("Team lunch");
  const box = document.createElement("div");
  document.body.append(box);
  box.innerHTML = told;
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  const onRecoverableError = vi.fn();
  const root = await act(async () => hydrateRoot(box, page, { onRecoverableError }));
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(errors).not.toHaveBeenCalled();
  errors.mockRestore();
  act(() => root.unmount());
  box.remove();
});

it("takes the props of its element, and tells its owner of keys", () => {
  const ref = createRef<HTMLDivElement>();
  const onKeyDownCapture = vi.fn();
  render(
    <EventCalendar events={[]} defaultDate="2026-12-24" locale="en-GB" views={["week"]}>
      <EventCalendarContent>
        <EventCalendarWeek
          ref={ref}
          data-testid="week"
          className="max-h-96"
          onKeyDownCapture={onKeyDownCapture}
        />
      </EventCalendarContent>
    </EventCalendar>,
  );
  expect(ref.current).toBe(screen.getByTestId("week"));
  expect(ref.current).toHaveClass("max-h-96");
  fireEvent.keyDown(screen.getAllByRole("gridcell")[0] as HTMLElement, { key: "ArrowDown" });
  expect(onKeyDownCapture).toHaveBeenCalledTimes(1);
});

it("has no accessibility violations", async () => {
  const { container } = render(
    <Frame
      events={[lunch, night, closed, { ...lunch, id: "second", title: "Call" }]}
      views={["week", "day"]}
      onEventChange={() => {}}
      onEventCreate={() => {}}
      week={{ startHour: 8, endHour: 20, secondTimeZone: "Asia/Tokyo" }}
    />,
  );
  await expectNoA11yViolations(container);
});
