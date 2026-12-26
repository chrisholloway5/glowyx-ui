import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useEventDrag } from "../../hooks/use-event-drag.js";
import { type CalendarEvent, eventsOnDay } from "../../lib/event-layout.js";
import {
  EventCalendar,
  EventCalendarContent,
  EventCalendarEvent,
  EventCalendarHeader,
  EventCalendarLegend,
  EventCalendarNav,
  type EventCalendarProps,
  type EventCalendarSpan,
  EventCalendarTitle,
  EventCalendarViews,
  type UseEventCalendarReturn,
  useEventCalendar,
} from "./event-calendar.js";

const lunch: CalendarEvent = {
  id: "lunch",
  title: "Team lunch",
  start: "2026-12-24T11:00:00Z",
  end: "2026-12-24T12:00:00Z",
  calendarId: "work",
};
const holiday: CalendarEvent = {
  id: "holiday",
  title: "Office closed",
  start: "2026-12-25",
  end: "2026-12-28",
  calendarId: "days",
};
const events = [lunch, holiday];
const calendars = [
  { id: "work", label: "Work", tone: "chart-2" as const },
  { id: "days", label: "Holidays" },
];

let calendar: UseEventCalendarReturn;

/** All events of the days that are shown, below each other. */
function Plain({ span, day }: { span?: EventCalendarSpan; day?: string }) {
  calendar = useEventCalendar(span);
  const drag = useEventDrag(calendar.dragOptions);
  const shown = day ? eventsOnDay(drag.events, day, calendar.settings.timeZone) : drag.events;
  return (
    <div>
      {shown.map((event) => (
        <EventCalendarEvent key={event.id} event={event} {...drag.getEventProps(event)} />
      ))}
      {drag.region}
    </div>
  );
}

type FrameProps = Partial<EventCalendarProps> & { span?: EventCalendarSpan; day?: string };

function Frame({ span, day, ...props }: FrameProps) {
  return (
    <EventCalendar
      events={events}
      defaultDate="2026-12-24"
      timeZone="Europe/Berlin"
      locale="en-GB"
      views={["month", "week", "day", "agenda"]}
      {...props}
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
        <EventCalendarViews />
      </EventCalendarHeader>
      <EventCalendarLegend />
      <EventCalendarContent>
        <Plain {...(span && { span })} {...(day && { day })} />
      </EventCalendarContent>
      <EventCalendarContent view="day">
        <p>One day</p>
      </EventCalendarContent>
    </EventCalendar>
  );
}

const title = () => screen.getByRole("heading").textContent;
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));

describe("the days", () => {
  it("names the section by the days that are shown, and the arrows by the view", async () => {
    render(<Frame />);
    expect(screen.getByRole("region", { name: "December 2026" })).toBeInTheDocument();
    await press("Next month");
    expect(title()).toBe("January 2027");
    await press("Previous month");
    await press("Week");
    expect(title()).toBe("21–27 December 2026");
    await press("Next week");
    expect(title()).toBe("28 December 2026 – 3 January 2027");
    await press("Day");
    // Some engines write a comma behind the weekday.
    expect(title()).toMatch(/^Thursday,? 31 December 2026$/);
    expect(screen.getByText("One day")).toBeInTheDocument();
    await press("Previous day");
    await press("Agenda");
    expect(screen.getByRole("button", { name: "Next 30 days" })).toBeInTheDocument();
  });

  it("asks for every day that can be seen, once per change", async () => {
    const onRangeChange = vi.fn();
    const { rerender } = render(<Frame onRangeChange={onRangeChange} />);
    expect(onRangeChange.mock.calls).toEqual([
      [{ start: "2026-11-30", end: "2027-01-03" }, { view: "month" }],
    ]);
    // Another function is no other range.
    rerender(<Frame onRangeChange={(...args) => onRangeChange(...args)} />);
    expect(onRangeChange).toHaveBeenCalledTimes(1);
    await press("Week");
    expect(onRangeChange).toHaveBeenLastCalledWith(
      { start: "2026-12-21", end: "2026-12-27" },
      { view: "week" },
    );
    expect(onRangeChange).toHaveBeenCalledTimes(2);
  });

  it("takes the days from a view that shows others, and never asks for its own first", async () => {
    const onRangeChange = vi.fn();
    render(
      <Frame defaultView="week" span={{ unit: "day", count: 3 }} onRangeChange={onRangeChange} />,
    );
    expect(onRangeChange.mock.calls.map(([range]) => range)).toEqual([
      { start: "2026-12-24", end: "2026-12-26" },
    ]);
    expect(title()).toBe("24–26 December 2026");
    await press("Next 3 days");
    expect(title()).toBe("27–29 December 2026");
  });

  it("starts weeks where the locale does, and takes the days of a view of one's own", () => {
    const { unmount } = render(<Frame locale="en-US" defaultView="week" />);
    expect(calendar.range).toEqual({ start: "2026-12-20", end: "2026-12-26" });
    unmount();
    render(<Frame views={[{ value: "pair", label: "Two weeks", unit: "week", count: 2 }]} />);
    expect(calendar.range).toEqual({ start: "2026-12-21", end: "2027-01-03" });
    // One view leaves nothing to choose.
    expect(screen.queryByRole("group", { name: "View" })).not.toBeInTheDocument();
  });

  it("keeps its day when the view changes", async () => {
    render(<Frame />);
    fireEvent.click(document.body);
    calendar.setDate("2026-12-02");
    await press("Week");
    expect(title()).toBe("30 November – 6 December 2026");
  });

  it("opens a day in the day view, and only shows it when there is none", async () => {
    const onViewChange = vi.fn();
    const { rerender } = render(<Frame onViewChange={onViewChange} views={["month"]} />);
    calendar.openDay("2026-12-02");
    expect(onViewChange).not.toHaveBeenCalled();
    rerender(<Frame onViewChange={onViewChange} />);
    calendar.openDay("2026-12-03");
    await screen.findByText(/^Thursday,? 3 December 2026$/);
    expect(onViewChange).toHaveBeenCalledWith("day");
  });

  it("lets its owner hold the day and the view", async () => {
    const onDateChange = vi.fn();
    const onViewChange = vi.fn();
    render(
      <Frame
        date="2026-12-24"
        view="month"
        onDateChange={onDateChange}
        onViewChange={onViewChange}
      />,
    );
    await press("Next month");
    await press("Week");
    expect(onDateChange).toHaveBeenCalledWith("2027-01-24");
    expect(onViewChange).toHaveBeenCalledWith("week");
    expect(title()).toBe("December 2026");
  });

  it("goes to today, in its time zone, and starts there", async () => {
    vi.useFakeTimers({ now: Date.parse("2026-12-31T23:30:00Z"), toFake: ["Date"] });
    try {
      render(<Frame defaultDate={undefined} />);
      expect(title()).toBe("January 2027");
      await press("Next month");
      await press("Today");
      expect(calendar.date).toBe("2027-01-01");
    } finally {
      vi.useRealTimers();
    }
  });

  it("draws the day on a server when it is told the time, and an empty title when not", () => {
    const told = renderToString(<Frame defaultDate={undefined} now="2026-12-24T10:00:00Z" />);
    expect(told).toContain("December 2026");
    const untold = renderToString(<Frame defaultDate={undefined} />);
    expect(untold).not.toMatch(/\b20\d\d<\/h2>/);
  });
});

describe("the letters", () => {
  it("change the view and go to today while the focus is inside", async () => {
    render(<Frame />);
    await userEvent.keyboard("w");
    expect(title()).toBe("December 2026");
    screen.getByRole("button", { name: "Next month" }).focus();
    await userEvent.keyboard("w");
    expect(title()).toBe("21–27 December 2026");
    await userEvent.keyboard("{Control>}m{/Control}");
    expect(title()).toBe("21–27 December 2026");
    calendar.setDate("2020-01-01");
    await userEvent.keyboard("t");
    expect(calendar.date).toBe(calendar.today);
  });

  it("can be switched off, and leave a field alone", async () => {
    const { rerender } = render(<Frame shortcuts={false} />);
    screen.getByRole("button", { name: "Next month" }).focus();
    await userEvent.keyboard("w");
    expect(title()).toBe("December 2026");
    rerender(<Frame renderEvent={() => <input aria-label="Note" />} />);
    await userEvent.type(screen.getAllByLabelText("Note")[0] as HTMLElement, "w");
    expect(title()).toBe("December 2026");
  });
});

describe("the events", () => {
  it("are named by title, day, time and calendar", () => {
    render(<Frame calendars={calendars} onEventPress={vi.fn()} />);
    expect(
      screen.getByRole("button", {
        name: "Team lunch, Thursday 24 December, 12:00 to 13:00, Work",
      }),
    ).toHaveAttribute("data-tone", "chart-2");
    expect(
      screen.getByRole("button", {
        name: "Office closed, Friday 25 December to Monday 28 December, Holidays",
      }),
    ).toHaveAttribute("data-tone", "brand");
  });

  it("are given with their element when they are pressed", async () => {
    const onEventPress = vi.fn();
    render(<Frame onEventPress={onEventPress} />);
    const button = screen.getByRole("button", { name: /^Team lunch/ });
    await userEvent.click(button);
    expect(onEventPress).toHaveBeenCalledWith(
      lunch,
      expect.objectContaining({ element: button, view: "month" }),
    );
  });

  it("are texts when they can be neither pressed nor moved", () => {
    render(<Frame />);
    expect(screen.queryByRole("button", { name: /Team lunch/ })).not.toBeInTheDocument();
    expect(screen.getByText("Team lunch, Thursday 24 December, 12:00 to 13:00")).toBeVisible();
  });

  it("stay on their day in every time zone when they are all day", () => {
    for (const timeZone of ["Pacific/Kiritimati", "Pacific/Pago_Pago"]) {
      const { unmount } = render(<Frame timeZone={timeZone} day="2026-12-25" />);
      expect(screen.getByText(/^Office closed, Friday 25 December/)).toBeInTheDocument();
      unmount();
    }
    render(<Frame timeZone="Pacific/Kiritimati" day="2026-12-25" />);
    // The moment is on another day there.
    expect(screen.getByText(/^Team lunch, Friday 25 December, 01:00/)).toBeInTheDocument();
  });

  it("can only be read without onEventChange, with editable off, and where canEdit says no", () => {
    const { rerender } = render(<Frame />);
    expect(calendar.canEdit(lunch)).toBe(false);
    rerender(<Frame onEventChange={vi.fn()} />);
    expect(calendar.canEdit(lunch)).toBe(true);
    expect(calendar.canEdit({ ...lunch, readOnly: true })).toBe(false);
    rerender(<Frame onEventChange={vi.fn()} canEdit={({ id }) => id !== "lunch"} />);
    expect(calendar.canEdit(lunch)).toBe(false);
    expect(calendar.canEdit(holiday)).toBe(true);
    rerender(<Frame onEventChange={vi.fn()} onEventCreate={vi.fn()} editable={false} />);
    expect(calendar.canEdit(holiday)).toBe(false);
    expect(calendar.dragOptions.onCreate).toBeUndefined();
  });

  it("can be drawn by the app", () => {
    render(
      <Frame
        onEventPress={vi.fn()}
        renderEvent={({ title }, { view, compact, time }) => `${title} ${view} ${compact} ${time}`}
      />,
    );
    expect(screen.getByRole("button", { name: /^Team lunch/ })).toHaveTextContent(
      "Team lunch month false 12:00",
    );
  });

  it("hide with their calendar, in every view", async () => {
    const onHiddenCalendarsChange = vi.fn();
    render(<Frame calendars={calendars} onHiddenCalendarsChange={onHiddenCalendarsChange} />);
    const legend = within(screen.getByRole("list", { name: "Calendars" }));
    await userEvent.click(legend.getByRole("checkbox", { name: "Work" }));
    expect(onHiddenCalendarsChange).toHaveBeenCalledWith(["work"]);
    expect(screen.queryByText(/^Team lunch/)).not.toBeInTheDocument();
    await press("Week");
    expect(screen.queryByText(/^Team lunch/)).not.toBeInTheDocument();
    expect(screen.getByText(/^Office closed, /)).toBeInTheDocument();
    await userEvent.click(legend.getByRole("checkbox", { name: "Work" }));
    expect(screen.getByText(/^Team lunch, /)).toBeInTheDocument();
  });

  it("stay to be read while others load", () => {
    render(<Frame loading />);
    expect(screen.getByRole("progressbar", { name: "Loading events" })).toBeInTheDocument();
    expect(screen.getByText(/^Team lunch, /).closest("[aria-busy]")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("have a guest while something is on its way in", () => {
    const { rerender } = render(<Frame />);
    const guest = { id: "new", title: "Call the bank", start: "2026-12-24", end: "2026-12-24" };
    calendar.setGuest(guest);
    rerender(<Frame />);
    expect(screen.getByText(/^Call the bank, /)).toBeInTheDocument();
  });

  it("warn when two have one id", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Frame events={[lunch, { ...lunch, start: "2026-12-31T11:00:00Z" }]} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('have the id "lunch"'));
    warn.mockRestore();
  });
});

describe("canDrop", () => {
  const later = { start: "2026-12-26T11:00:00Z", end: "2026-12-26T12:00:00Z" };
  const details = { reason: "move", event: new Event("pointerup"), revert: vi.fn() } as const;
  /** What the app is told of what has its time by now. */
  const booked = (canDrop: ReturnType<typeof vi.fn>) => {
    const slot = { date: "2026-12-26" };
    calendar.dragOptions.canDrop?.(lunch, { reason: "move", slot, from: lunch, events: [] });
    const told = canDrop.mock.lastCall?.[1].events as CalendarEvent[];
    return told.map(({ id, start }) => `${id} ${start.slice(8, 10)}`);
  };

  it("hears of every event, also of those in a calendar that is off", () => {
    const canDrop = vi.fn(() => true);
    render(<Frame {...{ canDrop }} onEventChange={vi.fn()} defaultHiddenCalendars={["work"]} />);
    expect(booked(canDrop)).toEqual(["lunch 24", "holiday 25"]);
  });

  it("hears of one that is being saved in both places, until that is over", async () => {
    const canDrop = vi.fn(() => true);
    let end = (_: "resolve" | "reject") => {};
    const onEventChange = () =>
      new Promise<void>((resolve, reject) => {
        end = (how) => (how === "resolve" ? resolve() : reject(new Error("Taken")));
      });
    render(<Frame {...{ canDrop, onEventChange }} />);
    const save = () => calendar.dragOptions.onCommit?.(lunch, later, details) as Promise<void>;
    const all = ["lunch 24", "holiday 25"];
    save();
    expect(booked(canDrop)).toEqual([...all, "lunch 26"]);
    await act(async () => end("resolve"));
    expect(booked(canDrop)).toEqual(all);
    const second = save();
    end("reject");
    // Whoever has asked for it still hears of the error.
    await expect(second).rejects.toThrow("Taken");
    expect(booked(canDrop)).toEqual(all);
  });

  it("frees the place when the app takes it back, and holds none that was saved at once", () => {
    const canDrop = vi.fn(() => true);
    let revert = () => {};
    render(
      <Frame
        {...{ canDrop }}
        onEventChange={vi.fn()}
        onEventCreate={(_change, more) => {
          revert = more.revert;
          return new Promise(() => {});
        }}
      />,
    );
    const { onCommit, onCreate } = calendar.dragOptions;
    onCommit?.(lunch, later, details);
    expect(booked(canDrop)).toHaveLength(2);
    onCreate?.(later, { ...details, reason: "create" });
    expect(booked(canDrop)).toHaveLength(3);
    revert();
    expect(details.revert).toHaveBeenCalledOnce();
    expect(booked(canDrop)).toHaveLength(2);
  });
});

it("writes other words, and those a DateSettingsProvider has", async () => {
  render(
    <Frame
      labels={{
        today: "Heute",
        previousMonth: "Voriger Monat",
        views: { month: "Monat" },
        next: () => "Weiter",
      }}
    />,
  );
  for (const name of ["Heute", "Voriger Monat", "Monat", "Weiter", "Week"]) {
    expect(screen.getByRole("button", { name })).toBeInTheDocument();
  }
});

it("says where its parts belong when they stand alone", () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<EventCalendarTitle />)).toThrow("inside an EventCalendar");
  error.mockRestore();
});
