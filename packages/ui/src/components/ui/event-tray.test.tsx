import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useRef, useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { useEventCalendarDrag } from "../../hooks/use-event-calendar-drag.js";
import type { EventDragItem } from "../../lib/event-drag-math.js";
import type { CalendarEvent } from "../../lib/event-layout.js";
import { isResourceFree } from "../../lib/resource-schedule.js";
import {
  EventCalendar,
  EventCalendarContent,
  EventCalendarEvent,
  EventCalendarHeader,
  type EventCalendarProps,
  EventCalendarTitle,
  useEventCalendar,
} from "./event-calendar.js";
import { EventCalendarAgenda } from "./event-calendar-agenda.js";
import { EventTray, type EventTrayProps } from "./event-tray.js";
import { ResourceScheduler } from "./resource-scheduler.js";

const gate: EventDragItem = { id: "gate", title: "Paint the gate", duration: 90 };
const call: EventDragItem = { id: "call", title: "Call the bank", duration: 15, tone: "warning" };
const fair: EventDragItem = { id: "fair", title: "Craft fair", duration: { days: 2 } };
const lunch: CalendarEvent = {
  ...{ id: "lunch", title: "Team lunch" },
  ...{ start: "2026-12-24T12:00", end: "2026-12-24T13:00" },
};
const dentist = { ...lunch, id: "dentist", title: "Dentist", readOnly: true };

// Two days of 100 px each, a minute to a pixel, and the list of 100 px at the start of them.
const days = ["2026-12-24", "2026-12-25"];
function Days() {
  const root = useRef<HTMLDivElement>(null);
  const drag = useEventCalendarDrag(useEventCalendar(), root);
  return (
    <div ref={root} data-box="100 0 200 1440" {...drag.rootProps}>
      {days.map((date, i) => (
        <div
          key={date}
          data-box={`${100 + i * 100} 0 100 1440`}
          {...drag.getSlotProps({ date, startMinute: 0, endMinute: 1440 })}
        >
          {[...drag.resting, ...(drag.lifted ? [drag.lifted] : [])]
            .filter(({ start }) => start.startsWith(date))
            .map((event) => (
              <EventCalendarEvent key={event.id} event={event} {...drag.getEventProps(event)} />
            ))}
        </div>
      ))}
      {drag.region}
    </div>
  );
}

const onEventPlace = vi.fn();
type FrameProps = Partial<EventTrayProps> & { calendar?: Partial<EventCalendarProps> };
/** Holds the items and the events as an app does. */
function Frame({ calendar, items: first = [gate, call, fair], ...tray }: FrameProps) {
  const [items, setItems] = useState(first);
  const [events, setEvents] = useState(calendar?.events ?? [lunch, dentist]);
  const { onEventUnplace, children = <Days /> } = tray;
  return (
    <EventCalendar
      defaultDate="2026-12-24"
      aria-label="Planner"
      locale="en-GB"
      timeZone="Europe/London"
      onEventChange={() => {}}
      onEventPlace={(item, change, details) => {
        const answer = onEventPlace(item, change, details);
        const put = () => {
          setItems((all) => all.filter(({ id }) => id !== item.id));
          setEvents((all) => [...all, { id: item.id, title: item.title, ...change }]);
        };
        if (!answer) return put();
        return answer.then(put);
      }}
      {...calendar}
      events={events}
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
      </EventCalendarHeader>
      <EventTray
        {...tray}
        items={items}
        onEventUnplace={
          onEventUnplace &&
          ((event, details) => {
            const answer = onEventUnplace(event, details) as Promise<void> | undefined;
            const take = () => {
              setEvents((all) => all.filter(({ id }) => id !== event.id));
              setItems((all) => [...all, details.item]);
            };
            return answer ? answer.then(take) : take();
          })
        }
      >
        <EventCalendarContent>{children}</EventCalendarContent>
      </EventTray>
    </EventCalendar>
  );
}

const list = (name = /^To plan/) => screen.getByRole("region", { name });
const card = (name: string) => within(list()).getByRole("button", { name: new RegExp(`^${name}`) });
const titles = () => [...document.querySelectorAll("li [data-slot=event-tray-title]")].map(textOf);
const textOf = ({ textContent }: Element) => textContent;
/** What stands in the grid under an id. */
const inGrid = (id: string) =>
  document.querySelector<HTMLElement>(`[data-slot=event-calendar-content] [data-event-id=${id}]`);
const said = () => screen.getAllByRole("status").map(textOf).join(" ");
const hears = (text: string) => waitFor(() => expect(said()).toContain(text));

const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: 1 };
const press = (what: Element, clientX: number, clientY: number) =>
  fireEvent.pointerDown(what, { ...mouse, clientX, clientY });
const move = (clientX: number, clientY: number) =>
  fireEvent.pointerMove(window, { ...mouse, clientX, clientY });
const letGo = (clientX: number, clientY: number) =>
  fireEvent.pointerUp(window, { ...mouse, buttons: 0, clientX, clientY });

/** Hears the errors that nobody has caught, in place of the test's own ears. */
function hearErrors() {
  const heard = vi.fn();
  const others = process.listeners("unhandledRejection");
  process.removeAllListeners("unhandledRejection");
  process.on("unhandledRejection", heard);
  onTestFinished(() => {
    process.removeAllListeners("unhandledRejection");
    for (const other of others) process.on("unhandledRejection", other);
  });
  return heard;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-24T08:10:00Z") });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    const { slot = "", box } = this.dataset;
    const own = { "event-calendar-content": "100 0 200 1440", "event-tray-list": "0 0 100 1440" };
    const [x, y, width, height] = (box ?? own[slot as keyof typeof own] ?? "0 0 0 0")
      .split(" ")
      .map(Number);
    return new DOMRect(x, y, width, height);
  });
  Object.defineProperty(window, "innerHeight", { value: 1440, configurable: true });
  // jsdom lays nothing out, so nothing is at a point of it. The nearest day counts then.
  Object.assign(document, { elementFromPoint: () => null });
});
afterEach(() => {
  Reflect.deleteProperty(document, "elementFromPoint");
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe("the list", () => {
  it("says what it is, how many there are and how long each takes", () => {
    render(<Frame />);
    expect(list()).toHaveAccessibleName("To plan, 3 items");
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("To plan");
    expect(within(list()).getAllByRole("listitem")).toHaveLength(3);
    expect(card("Paint")).toHaveAccessibleName("Paint the gate, 1 hour 30 minutes");
    expect(card("Craft")).toHaveAccessibleName("Craft fair, 2 days");
    expect(card("Paint")).toHaveTextContent(/1 hr/);
  });

  it("hands ref, class and other props to the element round it and the calendar", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <EventCalendar events={[]}>
        <EventTray ref={ref} items={[]} className="mt-4" data-testid="round" side="strip">
          <p>Inside</p>
        </EventTray>
      </EventCalendar>,
    );
    expect(ref.current).toBe(screen.getByTestId("round"));
    expect(ref.current).toHaveClass("mt-4");
    expect(ref.current).toHaveAttribute("data-side", "strip");
    // A strip comes after what it belongs to, for the keys and for a screen reader too.
    expect(ref.current?.lastElementChild).toHaveAttribute("data-slot", "event-tray-list");
    expect(ref.current).toContainElement(screen.getByText("Inside"));
  });

  it("is compact in a small calendar, unless it is told otherwise", () => {
    const round = () => document.querySelector("[data-slot=event-tray]");
    const { unmount } = render(<Frame calendar={{ size: "sm" }} />);
    expect(round()).toHaveAttribute("data-density", "compact");
    unmount();
    render(<Frame calendar={{ size: "sm" }} density="comfortable" />);
    expect(round()).toHaveAttribute("data-density", "comfortable");
  });

  it("says that nothing is left", () => {
    render(<Frame items={[]} />);
    expect(list()).toHaveAccessibleName("To plan, 0 items");
    expect(within(list()).getByRole("listitem")).toHaveTextContent("Everything is planned");
  });

  it("speaks the app's words, and English where one is missing", () => {
    render(
      <Frame
        items={[gate]}
        label="Te plannen"
        labels={{
          count: (n) => `${n} stuks`,
          plan: (title) => `Plan in: ${title}`,
          empty: undefined,
        }}
      />,
    );
    const region = list(/^Te plannen/);
    expect(region).toHaveAccessibleName("Te plannen, 1 stuks");
    expect(
      within(region).getByRole("button", { name: "Plan in: Paint the gate" }),
    ).toBeInTheDocument();
  });

  it("shows items that are drawn by the app", () => {
    render(<Frame items={[gate]} renderItem={({ title }) => <em>{title}!</em>} />);
    expect(card("Paint")).toHaveAccessibleName("Paint the gate!");
  });

  it("is only to read where nothing can be done, and can be scrolled by the keys", async () => {
    render(<Frame calendar={{ onEventPlace: undefined }} />);
    expect(within(list()).queryByRole("button")).toBeNull();
    expect(titles()).toEqual(["Paint the gate", "Call the bank", "Craft fair"]);
    await userEvent.tab();
    expect(screen.getByRole("list")).toHaveFocus();
  });

  it("folds, and tells the app", async () => {
    const onOpenChange = vi.fn();
    render(<Frame collapsible onOpenChange={onOpenChange} />);
    const fold = screen.getByRole("button", { name: "To plan, 3 items" });
    expect(fold).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(fold.getAttribute("aria-controls") ?? "")).toBe(
      screen.getByRole("list"),
    );
    await userEvent.click(fold);
    expect(fold).toHaveAttribute("aria-expanded", "false");
    expect(fold).not.toHaveAttribute("aria-controls");
    expect(screen.queryByRole("list")).toBeNull();
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("stays as the app says, and never folded where nobody could unfold it", async () => {
    const { unmount } = render(<Frame collapsible open={false} />);
    await userEvent.click(screen.getByRole("button", { name: "To plan, 3 items" }));
    expect(screen.queryByRole("list")).toBeNull();
    unmount();
    render(<Frame defaultOpen={false} />);
    expect(screen.getByRole("list")).toBeInTheDocument();
  });

  it("has no faults that a machine can find", async () => {
    const { container } = render(<Frame collapsible onEventUnplace={() => {}} />);
    await expectNoA11yViolations(container);
    await userEvent.click(card("Paint"));
    await expectNoA11yViolations(await screen.findByRole("dialog"));
  });

  it("is taken over from the server as it is", () => {
    const wrong = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = <Frame collapsible />;
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = renderToString(page);
    expect(host).toHaveTextContent("Paint the gate");
    let root: Root | undefined;
    act(() => {
      root = hydrateRoot(host, page);
    });
    expect(wrong).not.toHaveBeenCalled();
    act(() => root?.unmount());
    host.remove();
  });
});

describe("by dragging", () => {
  it("shows an item in the grid as long as it is, and hands it over with its times", async () => {
    render(<Frame />);
    press(card("Paint"), 20, 20);
    move(60, 200);
    move(250, 600);
    const guest = inGrid("gate");
    expect(guest).toHaveAttribute("data-dragging");
    expect(guest?.closest("[data-event-slot]")).toBe(
      document.querySelectorAll("[data-event-slot]")[1],
    );
    expect(onEventPlace).not.toHaveBeenCalled();
    letGo(250, 600);
    const [item, change, details] = onEventPlace.mock.calls[0] ?? [];
    expect(item).toBe(gate);
    expect(Date.parse(change.end) - Date.parse(change.start)).toBe(90 * 60_000);
    expect(change.start).toMatch(/^2026-12-25T/);
    expect(details.reason).toBe("place");
    expect(titles()).toEqual(["Call the bank", "Craft fair"]);
    expect(inGrid("gate")).not.toHaveAttribute("data-dragging");
    // The press that began the drag asks for nothing.
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("draws no other item while one is on its way", () => {
    const renderItem = vi.fn((item: EventDragItem) => item.title);
    render(<Frame renderItem={renderItem} />);
    press(card("Paint"), 20, 20);
    move(60, 200);
    renderItem.mockClear();
    move(250, 600);
    move(150, 700);
    expect(inGrid("gate")).toHaveAttribute("data-dragging");
    expect(renderItem.mock.calls.map(([item]) => item.id)).not.toContain("call");
    letGo(150, 700);
    expect(onEventPlace).toHaveBeenCalledOnce();
  });

  it("leaves everything as it was when it is let go beside the days", () => {
    render(<Frame />);
    press(card("Paint"), 20, 20);
    move(60, 200);
    letGo(60, 200);
    expect(onEventPlace).not.toHaveBeenCalled();
    expect(titles()).toHaveLength(3);
    expect(inGrid("gate")).toBeNull();
  });

  it("marks a place that the calendar refuses", async () => {
    render(<Frame calendar={{ canDrop: () => "Closed then" }} />);
    press(card("Paint"), 20, 20);
    move(60, 200);
    move(250, 600);
    expect(inGrid("gate")).toHaveAttribute("data-refused");
    letGo(250, 600);
    expect(onEventPlace).not.toHaveBeenCalled();
    expect(titles()).toHaveLength(3);
    await hears("Closed then");
  });
});

describe("by the keys alone", () => {
  it("goes into the grid, is moved there and put down, and the focus goes to the next", async () => {
    render(<Frame />);
    act(() => card("Paint").focus());
    await userEvent.keyboard(" ");
    await waitFor(() => expect(inGrid("gate")).toHaveFocus());
    await userEvent.keyboard("{ArrowRight}{ArrowDown}{Enter}");
    expect(onEventPlace).toHaveBeenCalledOnce();
    expect(onEventPlace.mock.calls[0]?.[1].start).toMatch(/^2026-12-25T/);
    await waitFor(() => expect(card("Call")).toHaveFocus());
    // Until the last has gone. Then it is on the list.
    await userEvent.keyboard(" ");
    await waitFor(() => expect(inGrid("call")).toHaveFocus());
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(card("Craft")).toHaveFocus());
  });

  it("comes back with Escape, and with it the focus", async () => {
    render(<Frame />);
    act(() => card("Call").focus());
    await userEvent.keyboard(" ");
    await waitFor(() => expect(inGrid("call")).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(card("Call")).toHaveFocus());
    expect(inGrid("call")).toBeNull();
    expect(onEventPlace).not.toHaveBeenCalled();
  });

  it("asks for a time where the view has nowhere to move it", async () => {
    render(
      <Frame items={[gate]}>
        <EventCalendarAgenda />
      </Frame>,
    );
    act(() => card("Paint").focus());
    await userEvent.keyboard(" ");
    expect(await screen.findByRole("dialog", { name: "Plan Paint the gate" })).toBeVisible();
  });
});

describe("with a day and a time", () => {
  const put = () => screen.getByRole("button", { name: "Put in calendar" });
  /** What stands beside that button. */
  const when = () => document.querySelector("[data-slot=event-tray-when]");
  const open = async (name: string) => {
    await userEvent.click(screen.getByRole("button", { name: `Plan ${name}` }));
    return screen.findByRole("dialog", { name: `Plan ${name}` });
  };

  it("offers the first gap that is long enough", async () => {
    render(<Frame items={[{ ...gate, duration: 240 }, call]} />);
    await open("Paint the gate");
    // From nine there are three hours until lunch, which ends at one.
    expect(when()).toHaveTextContent("Thursday 24 December, 13:00 to 17:00");
    await userEvent.click(put());
    expect(onEventPlace).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: "gate" }),
      { start: "2026-12-24T13:00:00Z", end: "2026-12-24T17:00:00Z", resourceId: undefined },
      expect.objectContaining({ reason: "place", event: expect.any(Event) }),
    );
    await hears("Paint the gate, added on Thursday 24 December, 13:00 to 17:00");
    await waitFor(() => expect(card("Call")).toHaveFocus());
  });

  it("keeps the time on another day, and takes another time there", async () => {
    render(<Frame />);
    const dialog = await open("Paint the gate");
    await userEvent.click(within(dialog).getByRole("button", { name: /29 December/ }));
    expect(when()).toHaveTextContent("Tuesday 29 December, 09:00 to 10:30");
    const times = within(dialog).getByRole("listbox", { name: "Times on 29 December 2026" });
    await userEvent.click(within(times).getByRole("option", { name: "14:15" }));
    expect(when()).toHaveTextContent("Tuesday 29 December, 14:15 to 15:45");
    await userEvent.click(put());
    expect(onEventPlace.mock.calls[0]?.[1]).toMatchObject({ start: "2026-12-29T14:15:00Z" });
  });

  it("opens with a press on the item too, and gives the focus back", async () => {
    render(<Frame />);
    await userEvent.click(card("Paint"));
    expect(await screen.findByRole("dialog")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(card("Paint")).toHaveFocus());
  });

  it("asks only for a day when it takes whole days", async () => {
    render(<Frame items={[fair]} />);
    const dialog = await open("Craft fair");
    expect(within(dialog).queryByRole("listbox")).toBeNull();
    await userEvent.click(within(dialog).getByRole("button", { name: /29 December/ }));
    await userEvent.click(put());
    expect(onEventPlace.mock.calls[0]?.[1]).toMatchObject({
      start: "2026-12-29",
      end: "2026-12-30",
    });
    // Nothing is left to have the focus but the list itself.
    await waitFor(() => expect(list()).toHaveFocus());
  });

  it("turns the calendar to where the item is now", async () => {
    render(<Frame items={[fair]} calendar={{ views: ["week"] }} />);
    const title = () => document.querySelector("[data-slot=event-calendar-title]")?.textContent;
    const before = title();
    const dialog = await open("Craft fair");
    await userEvent.click(within(dialog).getByRole("button", { name: /29 December/ }));
    await userEvent.click(put());
    expect(title()).not.toBe(before);
  });

  it("says why a time isn't possible, and doesn't take it", async () => {
    const canDrop = vi.fn(() => "Closed on Thursdays" as const);
    render(<Frame calendar={{ canDrop }} />);
    await open("Paint the gate");
    expect(when()).toHaveTextContent("Closed on Thursdays");
    expect(canDrop).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "gate", start: "2026-12-24T09:00:00Z" }),
      expect.objectContaining({ reason: "place", slot: { date: "2026-12-24" } }),
    );
    expect(put()).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(put());
    expect(onEventPlace).not.toHaveBeenCalled();
  });

  describe("beside rows of people or things", () => {
    const vans = [
      { id: "v1", label: "Van 1" },
      { id: "cold", label: "Cooled", children: [{ id: "v2", label: "Van 2" }] },
    ];
    const tour = (id: string, resourceId: string, from: string, to: string): CalendarEvent => ({
      ...{ id, resourceId, title: "Tour", start: `2026-12-24T${from}`, end: `2026-12-24T${to}` },
    });
    const events = [tour("a", "v1", "09:00", "10:00"), tour("b", "v2", "09:00", "14:00")];
    const calendar: Partial<EventCalendarProps> = {
      ...{ events, views: ["resources"] },
      canDrop: (event, { events }) =>
        isResourceFree(event, events, { timeZone: "Europe/London" }) || "Out then",
    };
    const children = <ResourceScheduler resources={vans} scale="hour" labels={{ row: "Van" }} />;
    const van = () => screen.getByRole("combobox", { name: "Van" });

    it("asks for the row, and offers the first gap in it", async () => {
      render(<Frame items={[gate]} {...{ calendar, children }} />);
      await open("Paint the gate");
      expect(van()).toHaveValue("v1");
      expect(within(van()).getByRole("group", { name: "Cooled" })).toBeInTheDocument();
      expect(when()).toHaveTextContent("Thursday 24 December, 10:00 to 11:30");
      await userEvent.selectOptions(van(), "Van 2");
      expect(when()).toHaveTextContent("Thursday 24 December, 14:00 to 15:30");
      await userEvent.click(put());
      expect(onEventPlace.mock.calls[0]?.[1]).toEqual({
        ...{ start: "2026-12-24T14:00:00Z", end: "2026-12-24T15:30:00Z", resourceId: "v2" },
      });
      await hears("Paint the gate, added on Thursday 24 December, 14:00 to 15:30, Van 2");
    });

    it("keeps a time that somebody has chosen, and says when the row isn't free then", async () => {
      render(<Frame items={[{ ...gate, resourceId: "v2" }]} {...{ calendar, children }} />);
      const dialog = await open("Paint the gate");
      expect(van()).toHaveValue("v2");
      const times = within(dialog).getByRole("listbox", { name: "Times on 24 December 2026" });
      await userEvent.click(within(times).getByRole("option", { name: "12:15" }));
      expect(when()).toHaveTextContent("Out then");
      await userEvent.selectOptions(van(), "Van 1");
      expect(when()).toHaveTextContent("Thursday 24 December, 12:15 to 13:45");
    });

    it("says the row aloud while an item is moved with the keys", async () => {
      render(<Frame items={[gate]} {...{ calendar, children }} />);
      act(() => card("Paint").focus());
      await userEvent.keyboard(" {ArrowRight}");
      await hears("10:45, Van 1");
    });
  });

  it("has words for a refusal without a reason", async () => {
    render(<Frame calendar={{ canDrop: () => false }} />);
    await open("Paint the gate");
    expect(when()).toHaveTextContent("Not possible then");
  });

  it("leaves a press to the app that asks for it", async () => {
    const onItemPress = vi.fn();
    render(<Frame onItemPress={onItemPress} />);
    await userEvent.click(card("Paint"));
    expect(onItemPress).toHaveBeenCalledExactlyOnceWith(gate, {
      element: card("Paint"),
      event: expect.any(Event),
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(await open("Paint the gate")).toBeVisible();
  });

  it("can be pressed too where nothing can be planned", async () => {
    const onItemPress = vi.fn();
    render(<Frame onItemPress={onItemPress} calendar={{ onEventPlace: undefined }} />);
    expect(screen.queryByRole("button", { name: /^Plan/ })).toBeNull();
    await userEvent.click(card("Paint"));
    expect(onItemPress).toHaveBeenCalledOnce();
  });
});

describe("a server that takes its time", () => {
  const planIt = async () => {
    await userEvent.click(card("Paint"));
    await userEvent.click(await screen.findByRole("button", { name: "Put in calendar" }));
  };

  it("holds the item in both places until it is saved", async () => {
    let done = () => {};
    onEventPlace.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        done = resolve;
      }),
    );
    render(<Frame />);
    await planIt();
    expect(card("Paint")).toHaveAttribute("data-pending");
    expect(inGrid("gate")).toHaveAttribute("data-pending");
    expect(screen.queryByRole("button", { name: "Plan Paint the gate" })).toBeNull();
    // Another can go meanwhile.
    press(card("Call"), 20, 80);
    move(60, 200);
    move(250, 600);
    letGo(250, 600);
    expect(inGrid("call")).not.toHaveAttribute("data-pending");
    expect(inGrid("gate")).toHaveAttribute("data-pending");
    await act(async () => done());
    expect(inGrid("gate")).not.toHaveAttribute("data-pending");
    expect(titles()).toEqual(["Craft fair"]);
  });

  it("puts it back when that fails, says so and hands the error on", async () => {
    const heard = hearErrors();
    const error = new Error("Offline");
    onEventPlace.mockImplementationOnce(() => Promise.reject(error));
    render(<Frame />);
    await planIt();
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(inGrid("gate")).toBeNull();
    expect(card("Paint")).not.toHaveAttribute("data-pending");
    await hears("Paint the gate couldn't be saved and was put back");
    expect(heard).toHaveBeenCalledExactlyOnceWith(error, expect.anything());
  });

  it("goes back when the app takes it back", async () => {
    onEventPlace.mockImplementationOnce((_item, _change, { revert }) => {
      revert();
      return new Promise(() => {});
    });
    render(<Frame />);
    await planIt();
    expect(inGrid("gate")).toBeNull();
    await hears("Paint the gate couldn't be saved");
  });

  it("can't be put down again before it is saved", async () => {
    onEventPlace.mockReturnValueOnce(new Promise(() => {}));
    render(<Frame />);
    await planIt();
    press(card("Paint"), 20, 20);
    move(60, 200);
    move(250, 600);
    letGo(250, 600);
    act(() => card("Paint").focus());
    await userEvent.keyboard(" {Enter}");
    expect(onEventPlace).toHaveBeenCalledOnce();
  });

  it("does the same after a drag", async () => {
    onEventPlace.mockReturnValueOnce(new Promise(() => {}));
    render(<Frame />);
    press(card("Paint"), 20, 20);
    move(60, 200);
    move(250, 600);
    letGo(250, 600);
    expect(inGrid("gate")).toHaveAttribute("data-pending");
    expect(card("Paint")).toHaveAttribute("data-pending");
  });
});

describe("back into the list", () => {
  const onEventUnplace = vi.fn();

  it("takes an event that is let go over it, as long as it was", async () => {
    render(<Frame items={[]} onEventUnplace={onEventUnplace} />);
    press(inGrid("lunch") as HTMLElement, 110, 730);
    move(150, 730);
    move(60, 300);
    expect(list()).toHaveAttribute("data-over");
    // It is among the items already, and the text for an empty list has gone.
    expect(titles()).toEqual(["Team lunch"]);
    expect(within(list()).queryByText("Everything is planned")).toBeNull();
    letGo(60, 300);
    expect(onEventUnplace).toHaveBeenCalledExactlyOnceWith(lunch, {
      item: expect.objectContaining({ id: "lunch", title: "Team lunch", duration: 60 }),
      event: expect.any(Event),
    });
    expect(list()).not.toHaveAttribute("data-over");
    expect(card("Team lunch")).toHaveAccessibleName("Team lunch, 1 hour");
    expect(inGrid("lunch")).toBeNull();
    await hears("Team lunch, taken out of the calendar");
  });

  it("takes it with Delete, and the focus goes with it", async () => {
    render(<Frame items={[call]} onEventUnplace={onEventUnplace} />);
    const event = inGrid("lunch") as HTMLElement;
    expect(event).toHaveAccessibleDescription(/Press Delete to take it out of the calendar\.$/);
    act(() => event.focus());
    await userEvent.keyboard("{Delete}");
    expect(onEventUnplace).toHaveBeenCalledOnce();
    await waitFor(() => expect(card("Team lunch")).toHaveFocus());
  });

  it("lets go of the focus when somebody goes on before it is saved", async () => {
    let done = () => {};
    onEventUnplace.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        done = resolve;
      }),
    );
    render(<Frame items={[call]} onEventUnplace={onEventUnplace} />);
    act(() => inGrid("lunch")?.focus());
    await userEvent.keyboard("{Delete}{ArrowDown}");
    expect(said()).not.toContain("taken out");
    await act(async () => done());
    expect(card("Team lunch")).toBeVisible();
    expect(card("Team lunch")).not.toHaveFocus();
    await hears("Team lunch, taken out of the calendar");
  });

  it("says that it didn't work, and hands the error on", async () => {
    const heard = hearErrors();
    const error = new Error("Offline");
    onEventUnplace.mockImplementationOnce(() => Promise.reject(error));
    render(<Frame items={[call]} onEventUnplace={onEventUnplace} />);
    act(() => inGrid("lunch")?.focus());
    await userEvent.keyboard("{Delete}");
    await hears("Team lunch couldn't be saved and was put back");
    expect(inGrid("lunch")).toHaveFocus();
    expect(titles()).toEqual(["Call the bank"]);
    expect(heard).toHaveBeenCalledExactlyOnceWith(error, expect.anything());
  });

  it("takes an event once, which stands dimmed in the calendar until that is through", async () => {
    let done = () => {};
    onEventUnplace.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        done = resolve;
      }),
    );
    render(<Frame items={[call]} onEventUnplace={onEventUnplace} />);
    act(() => inGrid("lunch")?.focus());
    await userEvent.keyboard("{Delete}{Delete}{Backspace}");
    expect(inGrid("lunch")).toHaveAttribute("data-pending");
    press(inGrid("lunch") as HTMLElement, 110, 730);
    move(150, 730);
    move(60, 300);
    letGo(60, 300);
    expect(onEventUnplace).toHaveBeenCalledOnce();
    await act(async () => done());
    expect(titles()).toEqual(["Call the bank", "Team lunch"]);
  });

  it("can take an event again after it didn't work", async () => {
    hearErrors();
    onEventUnplace.mockImplementationOnce(() => Promise.reject(new Error("Offline")));
    render(<Frame items={[call]} onEventUnplace={onEventUnplace} />);
    act(() => inGrid("lunch")?.focus());
    await userEvent.keyboard("{Delete}");
    await waitFor(() => expect(inGrid("lunch")).not.toHaveAttribute("data-pending"));
    await hears("Team lunch couldn't be saved and was put back");
    await userEvent.keyboard("{Delete}");
    expect(onEventUnplace).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(card("Team lunch")).toHaveFocus());
  });

  it("leaves one that can't be moved where it is", () => {
    render(<Frame items={[]} onEventUnplace={onEventUnplace} />);
    press(inGrid("dentist") as HTMLElement, 110, 730);
    move(150, 730);
    move(60, 300);
    expect(list()).not.toHaveAttribute("data-over");
    letGo(60, 300);
    expect(onEventUnplace).not.toHaveBeenCalled();
  });

  it("takes nothing unless the app wants it", () => {
    render(<Frame items={[]} />);
    expect(inGrid("lunch")).not.toHaveAccessibleDescription(/Delete/);
    press(inGrid("lunch") as HTMLElement, 110, 730);
    move(150, 730);
    move(60, 300);
    expect(list()).not.toHaveAttribute("data-over");
    letGo(60, 300);
    expect(inGrid("lunch")).toBeInTheDocument();
  });
});
