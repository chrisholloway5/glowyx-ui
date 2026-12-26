import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, useMemo, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  EventCalendar,
  EventCalendarContent,
  EventCalendarEvent,
  type EventCalendarProps,
  useEventCalendar,
} from "../components/ui/event-calendar.js";
import type { CalendarEvent } from "../lib/event-layout.js";
import {
  type UseEventCalendarDragReturn,
  useEventCalendarDrag,
} from "./use-event-calendar-drag.js";
import {
  asGuest,
  type EventCalendarGuest,
  guestOf,
  useEventCalendarOutlet,
} from "./use-event-calendar-outlet.js";

// Two days of 100 px each, a minute to a pixel, and a list of 100 px beside them, at the start.
const days = ["2026-12-24", "2026-12-25"];
const lunch: CalendarEvent = {
  id: "lunch",
  title: "Team lunch",
  start: "2026-12-24T12:00",
  end: "2026-12-24T13:00",
};
const fixed = { ...lunch, id: "fixed", title: "Dentist", readOnly: true };

let drag: UseEventCalendarDragReturn<unknown>;
const onOver = vi.fn();
const onTake = vi.fn();

function Days() {
  const root = useRef<HTMLDivElement>(null);
  drag = useEventCalendarDrag(useEventCalendar(), root);
  return (
    <div ref={root} data-testid="grid" data-box="100 0 200 1440" {...drag.rootProps}>
      {days.map((date, i) => (
        <div
          key={date}
          data-box={`${100 + i * 100} 0 100 1440`}
          {...drag.getSlotProps({ date, startMinute: 0, endMinute: 1440 })}
        >
          {[...drag.resting, ...(drag.lifted ? [drag.lifted] : [])]
            .filter(({ start }) => start.startsWith(date))
            .map((event) =>
              drag.hasLeft(event) && event !== drag.lifted ? (
                <i key="from">left</i>
              ) : (
                <EventCalendarEvent key={event.id} event={event} {...drag.getEventProps(event)}>
                  <span data-testid={`${event.id}-end`} {...drag.getHandleProps(event, "end")} />
                </EventCalendarEvent>
              ),
            )}
        </div>
      ))}
      {drag.region}
    </div>
  );
}

function List({ takes = true, accepts = true }: { takes?: boolean; accepts?: boolean }) {
  const { contentRef } = useEventCalendar();
  const ref = useRef<HTMLDivElement>(null);
  const outlet = useMemo(
    () => ({
      ref,
      onOver,
      onTake,
      accepts: () => accepts,
      leaving: [],
      hint: "Press Delete to take it out.",
    }),
    [accepts],
  );
  useEventCalendarOutlet(contentRef, takes ? outlet : null);
  return <div ref={ref} data-box="0 0 100 1440" />;
}

/** Hands a guest to the calendar, as the list does. */
let bring: (guest: CalendarEvent | null) => void;
function Bringer() {
  bring = useEventCalendar().setGuest;
  return null;
}

const onEventChange = vi.fn();
function Frame({ children = <List />, ...props }: Partial<EventCalendarProps>) {
  return (
    <EventCalendar
      events={[lunch, fixed]}
      defaultDate="2026-12-24"
      locale="en-GB"
      timeZone="Europe/Berlin"
      onEventChange={onEventChange}
      {...props}
    >
      {children as ReactNode}
      <EventCalendarContent>
        <Days />
      </EventCalendarContent>
    </EventCalendar>
  );
}

const element = (name = /^Team lunch/) => screen.getByRole("button", { name });
/** Nobody can move it, so it is a text. */
const dentist = () => document.querySelector("[data-event-id=fixed]") as HTMLElement;
const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: 1 };
const press = (what: Element, clientX: number, clientY: number, more = {}) =>
  fireEvent.pointerDown(what, { ...mouse, clientX, clientY, ...more });
const move = (clientX: number, clientY: number, more = {}) =>
  fireEvent.pointerMove(window, { ...mouse, clientX, clientY, ...more });
const letGo = (clientX: number, clientY: number, more = {}) =>
  fireEvent.pointerUp(window, { ...mouse, buttons: 0, clientX, clientY, ...more });
/** What the announcers say, all of them together. */
const heard = () => {
  act(() => vi.advanceTimersByTime(300));
  return screen.getAllByRole("status").map(({ textContent }) => textContent);
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    const content = this.dataset.slot === "event-calendar-content" ? "100 0 200 1440" : "0 0 0 0";
    const [x, y, width, height] = (this.dataset.box ?? content).split(" ").map(Number);
    return new DOMRect(x, y, width, height);
  });
  Object.defineProperty(window, "innerHeight", { value: 1440, configurable: true });
});
afterEach(() => {
  act(() => vi.runOnlyPendingTimers());
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe("a list that takes events", () => {
  it("gets one that is let go over it, and the calendar changes nothing", () => {
    render(<Frame />);
    press(element(), 110, 730);
    move(150, 730);
    expect(drag.lifted).toMatchObject({ id: "lunch" });
    move(60, 700);
    expect(onOver).toHaveBeenLastCalledWith(lunch, 60, 700);
    // It isn't in the grid while it is there: only its old place is.
    expect(drag.lifted).toBeNull();
    expect(screen.getByText("left")).toBeInTheDocument();
    letGo(60, 700);
    expect(onTake).toHaveBeenCalledExactlyOnceWith(lunch, expect.any(PointerEvent));
    expect(onOver).toHaveBeenLastCalledWith(null, 0, 0);
    expect(onEventChange).not.toHaveBeenCalled();
    expect(drag.status).toBe("idle");
    expect(element()).toBeInTheDocument();
    // The list says what has become of it. It wasn't put back.
    expect(heard().join("")).toBe("");
  });

  it("lets it go back into the grid", () => {
    render(<Frame />);
    press(element(), 110, 730);
    move(60, 700);
    move(60, 700);
    expect(drag.lifted).toBeNull();
    move(210, 730);
    expect(onOver).toHaveBeenLastCalledWith(null, 0, 0);
    expect(drag.lifted).toMatchObject({ start: "2026-12-25T12:00" });
    letGo(210, 730);
    expect(onTake).not.toHaveBeenCalled();
    expect(onEventChange).toHaveBeenCalledOnce();
  });

  it("is left alone when the drag is called off over it", () => {
    render(<Frame />);
    const hold = () => {
      press(element(), 110, 730);
      move(150, 730);
      move(60, 700);
      expect(onOver).toHaveBeenLastCalledWith(lunch, 60, 700);
    };
    hold();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onOver).toHaveBeenLastCalledWith(null, 0, 0);
    move(70, 700);
    letGo(70, 700);
    hold();
    fireEvent.pointerCancel(window, mouse);
    expect(onOver).toHaveBeenLastCalledWith(null, 0, 0);
    hold();
    // The button came up where nobody heard it.
    move(60, 700, { buttons: 0 });
    expect(drag.status).toBe("idle");
    expect(onTake).not.toHaveBeenCalled();
    expect(onEventChange).not.toHaveBeenCalled();
    expect(heard().join("")).toBe("Team lunch, put back");
  });

  it("takes neither an edge that is pulled, nor what can't be moved, nor what it doesn't want", () => {
    const { rerender } = render(<Frame />);
    press(screen.getByTestId("lunch-end"), 110, 775);
    move(110, 850);
    move(60, 850);
    letGo(60, 850);
    expect(onEventChange).toHaveBeenCalledOnce();
    press(dentist(), 110, 730);
    move(60, 700);
    letGo(60, 700);
    rerender(
      <Frame>
        <List accepts={false} />
      </Frame>,
    );
    press(element(), 110, 730);
    move(150, 730);
    move(60, 700);
    letGo(60, 700);
    expect(onOver).not.toHaveBeenCalled();
    expect(onTake).not.toHaveBeenCalled();
  });

  it("hears of nothing after a press that was a click", () => {
    render(<Frame />);
    press(element(), 110, 730);
    letGo(110, 730);
    move(60, 700);
    letGo(60, 700);
    expect(onOver).not.toHaveBeenCalled();
    expect(onTake).not.toHaveBeenCalled();
  });

  it("gets an event by a key, which the event's note tells of", () => {
    const { rerender } = render(<Frame />);
    expect(element()).toHaveAccessibleDescription(
      "Press Space to move it. Press Delete to take it out.",
    );
    expect(dentist()).not.toHaveAccessibleDescription();
    act(() => element().focus());
    fireEvent.keyDown(element(), { key: "Delete", ctrlKey: true });
    fireEvent.keyDown(element(), { key: "x" });
    expect(onTake).not.toHaveBeenCalled();
    fireEvent.keyDown(element(), { key: "Delete" });
    fireEvent.keyDown(element(), { key: "Backspace" });
    expect(onTake.mock.calls.map(([event]) => event)).toEqual([lunch, lunch]);
    rerender(
      <Frame>
        <List takes={false} />
      </Frame>,
    );
    expect(element()).toHaveAccessibleDescription("Press Space to move it.");
    fireEvent.keyDown(element(), { key: "Delete" });
    expect(onTake).toHaveBeenCalledTimes(2);
  });
});

describe("what a list brings", () => {
  const errand = {
    ...{ id: "errand", title: "Post the parcel" },
    ...{ start: "2026-12-25T10:00", end: "2026-12-25T10:30" },
  };
  const idle: EventCalendarGuest = { refused: false, pending: false, others: [] };
  const show = (guest: Partial<EventCalendarGuest>) =>
    act(() => bring(asGuest(errand, { ...idle, ...guest })));

  it("is drawn as an event on its way, over the others", () => {
    render(
      <Frame>
        <Bringer />
      </Frame>,
    );
    show({});
    expect(drag.lifted).toMatchObject(errand);
    expect(drag.resting).toEqual([lunch, fixed]);
    expect(drag.refused).toBe(false);
    const guest = element(/^Post the parcel/);
    expect(guest).toHaveAttribute("data-dragging");
    expect(guest).not.toHaveAttribute("data-refused");
    // It isn't the app's yet, so nobody can take hold of it here.
    expect(guest).not.toHaveAccessibleDescription();
    show({ refused: true });
    expect(drag.refused).toBe(true);
    expect(element(/^Post the parcel/)).toHaveAttribute("data-refused");
  });

  it("stands among the others while it is saved, and with it what is saved still", () => {
    render(
      <Frame>
        <Bringer />
      </Frame>,
    );
    const other = { ...errand, id: "other", title: "Call the bank" };
    show({ pending: true, others: [other, lunch] });
    expect(drag.lifted).toBeNull();
    // One that the app has in its data already isn't drawn twice.
    expect(drag.resting.map(({ id }) => id)).toEqual(["lunch", "fixed", "errand", "other"]);
    expect(drag.resting.map(drag.isSaving)).toEqual([false, false, true, true]);
    expect(element(/^Post the parcel/)).toHaveAttribute("data-pending");
    expect(element(/^Call the bank/)).toHaveAttribute("data-pending");
    act(() => bring(null));
    expect(drag.resting).toEqual([lunch, fixed]);
  });

  it("is told by the very object that was handed over", () => {
    const guest = asGuest(errand, idle);
    expect(guest).toEqual(errand);
    expect(guestOf(guest)).toBe(idle);
    expect(guestOf(errand)).toBeUndefined();
  });
});
