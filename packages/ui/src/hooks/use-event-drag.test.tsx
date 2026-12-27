import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CalendarEvent } from "../lib/event-layout.js";
import {
  type EventDragItem,
  type UseEventDragOptions,
  type UseEventDragReturn,
  useEventDrag,
} from "./use-event-drag.js";

// Two columns of 100 px, a day each, a minute to a pixel. Scrolling, touch and the real focus are in
// e2e/items/use-event-drag.spec.ts.
const dates = ["2026-12-24", "2026-12-25"];
const lunch: CalendarEvent = {
  id: "lunch",
  title: "Team lunch",
  start: "2026-12-24T12:00",
  end: "2026-12-24T13:00",
};
const fixed: CalendarEvent = {
  id: "fixed",
  title: "Dentist",
  start: "2026-12-24T09:00",
  end: "2026-12-24T09:30",
  readOnly: true,
};
const errand: EventDragItem = { id: "errand", title: "Post the parcel", duration: 30 };

let drag: UseEventDragReturn;
const onPress = vi.fn();

type GridProps = Partial<UseEventDragOptions> & {
  still?: boolean;
  /** The grid isn't there yet. */
  late?: boolean;
  start?: CalendarEvent[];
};

function Grid({
  onCommit,
  still = false,
  late = false,
  start = [lunch, fixed],
  ...options
}: GridProps) {
  const [events, setEvents] = useState(start);
  const gridRef = useRef<HTMLDivElement>(null);
  drag = useEventDrag({
    events,
    gridRef,
    timeZone: "Europe/Berlin",
    locale: "en-GB",
    onCommit: still
      ? undefined
      : (event, change, details) => {
          const answer = onCommit?.(event, change, details);
          setEvents((now) =>
            now.map((other) => (other.id === event.id ? { ...other, ...change } : other)),
          );
          return answer;
        },
    ...options,
  });
  if (late) return drag.region;
  return (
    <>
      <button type="button" {...drag.getSourceProps(errand)}>
        Post the parcel
      </button>
      <div ref={gridRef} data-testid="grid" data-box="100 0 200 1440">
        {dates.map((date, i) => (
          <div
            key={date}
            data-testid={date}
            data-box={`${100 + i * 100} 0 100 1440`}
            {...drag.getSlotProps({ date, startMinute: 0, endMinute: 1440 })}
          >
            {drag.events
              .filter((event) => event.start.startsWith(date))
              .map((event) => (
                <button
                  key={event.id}
                  type="button"
                  onClick={onPress}
                  {...drag.getEventProps(event)}
                >
                  {event.title}
                  <span data-testid={`${event.id}-end`} {...drag.getHandleProps(event, "end")} />
                </button>
              ))}
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setEvents([])}>
        Clear
      </button>
      {drag.region}
    </>
  );
}

const at = (id: string) => {
  const event = drag.events.find((event) => event.id === id);
  return event && `${event.start}/${event.end}`;
};
const element = (name = "Team lunch") => screen.getByRole("button", { name });
const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: 1 };
const move = (clientX: number, clientY: number, more = {}) =>
  fireEvent.pointerMove(window, { ...mouse, clientX, clientY, ...more });
const press = (what: Element, clientX: number, clientY: number, more = {}) =>
  fireEvent.pointerDown(what, { ...mouse, clientX, clientY, ...more });
const letGo = (more = {}) => fireEvent.pointerUp(window, { ...mouse, buttons: 0, ...more });
const key = (name: string, more = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key: name, ...more });
const heard = () => {
  // Twice as long, since the same words again come a little later.
  act(() => vi.advanceTimersByTime(200));
  return screen.getByRole("status").textContent;
};

beforeEach(() => {
  vi.useFakeTimers();
  onPress.mockClear();
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    const [x, y, width, height] = (this.dataset.box ?? "0 0 0 0").split(" ").map(Number);
    return new DOMRect(x, y, width, height);
  });
  Object.defineProperty(window, "innerHeight", { value: 1440, configurable: true });
});
afterEach(() => {
  // What eats the click after a drag goes away by itself.
  if (vi.isFakeTimers()) act(() => vi.runOnlyPendingTimers());
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("with a mouse", () => {
  it("leaves a press that moves less than 4 px a click", () => {
    const onCommit = vi.fn();
    render(<Grid onCommit={onCommit} />);
    press(element(), 110, 730);
    move(112, 732);
    expect(drag.status).toBe("idle");
    letGo();
    fireEvent.click(element());
    expect(onPress).toHaveBeenCalledOnce();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("moves an event by steps of a quarter of an hour, and says so once at the end", () => {
    const onCommit = vi.fn();
    render(<Grid onCommit={onCommit} />);
    press(element(), 110, 730);
    move(210, 798);
    expect(at("lunch")).toBe("2026-12-25T13:15/2026-12-25T14:15");
    expect(element()).toHaveAttribute("data-dragging");
    expect(drag.preview).toMatchObject({ from: lunch, reason: "move", allowed: true });
    expect(onCommit).not.toHaveBeenCalled();
    letGo();
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit.mock.calls[0]?.[1]).toEqual({
      start: "2026-12-25T13:15",
      end: "2026-12-25T14:15",
      resourceId: undefined,
    });
    expect(onCommit.mock.calls[0]?.[2]).toMatchObject({ reason: "move" });
    expect(element()).not.toHaveAttribute("data-dragging");
    // The click that belongs to it opens nothing.
    fireEvent.click(element());
    expect(onPress).not.toHaveBeenCalled();
    expect(heard()).toBe("Team lunch, moved to Friday 25 December, 13:15 to 14:15");
  });

  it("stretches an event by its edge, to one step at the least", () => {
    const onCommit = vi.fn();
    render(<Grid onCommit={onCommit} />);
    press(screen.getByTestId("lunch-end"), 110, 780);
    move(110, 600);
    expect(at("lunch")).toBe("2026-12-24T12:00/2026-12-24T12:15");
    move(110, 850);
    letGo();
    expect(onCommit.mock.calls[0]?.[1]).toMatchObject({ end: "2026-12-24T14:15" });
    expect(onCommit.mock.calls[0]?.[2]).toMatchObject({ reason: "resize" });
  });

  it("eats no later click when the button is let go outside the window after Escape", () => {
    render(<Grid onCommit={vi.fn()} />);
    press(element(), 110, 730);
    move(210, 798);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(drag.status).toBe("idle");
    // Nobody hears the button come up. The next press is one of its own.
    press(element(), 110, 730);
    letGo();
    fireEvent.click(element());
    expect(onPress).toHaveBeenCalledOnce();
  });

  it("puts an event back on Escape, pointercancel, and where it began", () => {
    const onCommit = vi.fn();
    render(<Grid onCommit={onCommit} />);
    const ends = [
      () => fireEvent.keyDown(window, { key: "Escape" }),
      () => fireEvent.pointerCancel(window, mouse),
      () => {
        move(110, 731);
        letGo();
      },
    ];
    for (const end of ends) {
      press(element(), 110, 730);
      move(110, 800);
      expect(drag.status).toBe("dragging");
      end();
      expect(at("lunch")).toBe("2026-12-24T12:00/2026-12-24T13:00");
      expect(drag.status).toBe("idle");
      letGo();
    }
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("calls off when the event goes away", () => {
    render(<Grid />);
    press(element(), 110, 730);
    move(110, 800);
    fireEvent.click(element("Clear"));
    expect(drag.preview).toBeNull();
    expect(drag.events).toEqual([]);
  });

  it("marks a place that is refused, and leaves the event where it was", () => {
    const onCommit = vi.fn();
    render(<Grid onCommit={onCommit} canDrop={() => "The office is closed"} />);
    press(element(), 110, 730);
    move(210, 730);
    expect(element()).toHaveAttribute("data-refused");
    letGo();
    expect(onCommit).not.toHaveBeenCalled();
    expect(at("lunch")).toBe("2026-12-24T12:00/2026-12-24T13:00");
    expect(heard()).toBe("The office is closed: Friday 25 December, 12:00 to 13:00");
  });

  it("asks once more when it is let go: somebody else may have been quicker", () => {
    const onCommit = vi.fn();
    let isTaken = false;
    render(<Grid {...{ onCommit }} canDrop={() => !isTaken || "Taken by now"} />);
    press(element(), 110, 730);
    move(110, 790);
    expect(drag.preview?.allowed).toBe(true);
    isTaken = true;
    letGo();
    expect(onCommit).not.toHaveBeenCalled();
    expect(drag.status).toBe("idle");
    expect(heard()).toMatch(/^Taken by now: Thursday/);
  });

  it("marks the place as soon as somebody else is in it, under a hand that holds still", () => {
    const canDrop: UseEventDragOptions["canDrop"] = (event, { events }) =>
      !events.some(({ id, start }) => id !== event.id && start === event.start);
    const { rerender } = render(<Grid {...{ canDrop }} events={[lunch]} />);
    press(element(), 110, 730);
    move(110, 790);
    expect(element()).not.toHaveAttribute("data-refused");
    const other = { ...fixed, start: "2026-12-24T13:00", end: "2026-12-24T13:30" };
    rerender(<Grid {...{ canDrop }} events={[lunch, other]} />);
    expect(element()).toHaveAttribute("data-refused");
    rerender(<Grid {...{ canDrop }} events={[lunch]} />);
    expect(element()).not.toHaveAttribute("data-refused");
  });

  it("draws a new event in an empty place, and not on one that is there", () => {
    const onCreate = vi.fn();
    render(<Grid onCreate={onCreate} />);
    press(element("Dentist"), 110, 545);
    move(110, 700);
    expect(drag.preview).toBeNull();
    letGo();
    press(screen.getByTestId("2026-12-25"), 210, 605);
    move(210, 640);
    expect(drag.events).toHaveLength(3);
    expect(screen.getByText("New event")).toHaveAttribute("data-dragging");
    letGo();
    expect(onCreate.mock.calls[0]?.[0]).toMatchObject({
      start: "2026-12-25T09:00:00Z",
      end: "2026-12-25T09:45:00Z",
    });
    expect(drag.events).toHaveLength(2);
  });

  it("brings something in from outside, with its length", () => {
    const onPlace = vi.fn();
    render(<Grid onPlace={onPlace} />);
    const source = element("Post the parcel");
    press(source, 10, 10);
    move(60, 60);
    expect(source.style.transform).toBe("translate(50px, 50px)");
    expect(drag.preview).toBeNull();
    move(150, 604);
    expect(at("errand")).toBe("2026-12-24T09:00:00Z/2026-12-24T09:30:00Z");
    expect(source.style.transform).toBe("");
    letGo();
    expect(onPlace).toHaveBeenCalledOnce();
    expect(onPlace.mock.calls[0]?.[0]).toBe(errand);
    press(source, 10, 10);
    move(60, 60);
    letGo();
    expect(onPlace).toHaveBeenCalledOnce();
    expect(source.style.transform).toBe("");
  });
});

describe("with a finger", () => {
  const finger = { pointerType: "touch" };

  it("leaves the page to a finger that moves at once", () => {
    render(<Grid />);
    press(element(), 110, 730, finger);
    move(110, 750, finger);
    act(() => vi.advanceTimersByTime(400));
    move(110, 850, finger);
    expect(drag.status).toBe("idle");
  });

  it("takes hold after a rest", () => {
    const onCommit = vi.fn();
    render(<Grid onCommit={onCommit} />);
    press(element(), 110, 730, finger);
    act(() => vi.advanceTimersByTime(249));
    expect(drag.status).toBe("idle");
    act(() => vi.advanceTimersByTime(1));
    expect(drag.status).toBe("dragging");
    move(110, 760, finger);
    letGo(finger);
    expect(onCommit.mock.calls[0]?.[1]).toMatchObject({ start: "2026-12-24T12:30" });
  });

  it("keeps the page still while it drags, also in a grid that has come later", () => {
    const { rerender } = render(<Grid late />);
    rerender(<Grid />);
    /** Whether the browser is kept from scrolling. */
    const isHeld = () => !fireEvent.touchMove(screen.getByTestId("grid"));
    press(element(), 110, 730, finger);
    expect(isHeld()).toBe(false);
    act(() => vi.advanceTimersByTime(250));
    expect(isHeld()).toBe(true);
    letGo(finger);
    expect(isHeld()).toBe(false);
  });
});

describe("with the keys", () => {
  it("moves and stretches an event, says each step and keeps the focus", () => {
    const onCommit = vi.fn();
    render(<Grid onCommit={onCommit} />);
    element().focus();
    expect(element()).toHaveAccessibleDescription("Press Space to move it.");
    key(" ");
    expect(heard()).toMatch(/^Team lunch, picked up/);
    key("ArrowDown");
    expect(heard()).toBe("Thursday 24 December, 12:15 to 13:15");
    key("ArrowRight");
    expect(heard()).toBe("Friday 25 December, 12:15 to 13:15");
    expect(element()).toHaveFocus();
    key("ArrowRight");
    expect(heard()).toBe("Can't go further");
    key("ArrowDown", { shiftKey: true });
    expect(heard()).toBe("Friday 25 December, 12:15 to 13:30");
    key("Enter");
    expect(onCommit).toHaveBeenCalledOnce();
    expect(onCommit.mock.calls[0]?.[1]).toMatchObject({
      start: "2026-12-25T12:15",
      end: "2026-12-25T13:30",
    });
    expect(element()).toHaveFocus();
    expect(onPress).not.toHaveBeenCalled();
  });

  it("puts it back on Escape and on Tab, with the focus on it", () => {
    render(<Grid />);
    for (const name of ["Escape", "Tab"]) {
      element().focus();
      key(" ");
      key("ArrowRight");
      key(name);
      expect(at("lunch")).toBe("2026-12-24T12:00/2026-12-24T13:00");
      expect(element()).toHaveFocus();
      expect(heard()).toBe("Team lunch, put back");
    }
  });

  it("follows the direction of reading", () => {
    render(
      <div dir="rtl" style={{ direction: "rtl" }}>
        <Grid />
      </div>,
    );
    element().focus();
    key(" ");
    key("ArrowLeft");
    expect(at("lunch")).toBe("2026-12-25T12:00/2026-12-25T13:00");
  });

  it("holds on to an event over a place that refuses it", () => {
    render(<Grid canDrop={(event) => !event.start.startsWith("2026-12-25")} />);
    element().focus();
    key(" ");
    key("ArrowRight");
    expect(heard()).toBe("Not possible: Friday 25 December, 12:00 to 13:00");
    key("Enter");
    expect(drag.status).toBe("dragging");
    key("ArrowLeft");
    key("Enter");
    expect(drag.status).toBe("idle");
  });

  it("asks once more at the end, and stays there to go on", () => {
    const onCommit = vi.fn();
    let isTaken = false;
    render(<Grid {...{ onCommit }} canDrop={() => !isTaken || "Taken by now"} />);
    act(() => element().focus());
    key(" ");
    key("ArrowDown");
    isTaken = true;
    key("Enter");
    expect(onCommit).not.toHaveBeenCalled();
    expect(element()).toHaveAttribute("data-refused");
    expect(heard()).toMatch(/^Taken by now: Thursday/);
    isTaken = false;
    key("ArrowDown");
    key("Enter");
    expect(onCommit).toHaveBeenCalledOnce();
  });

  it("brings an item in, and gives the focus back to it", () => {
    vi.setSystemTime("2026-12-25T10:00:00Z");
    const onPlace = vi.fn();
    render(<Grid onPlace={onPlace} />);
    const source = element("Post the parcel");
    source.focus();
    key(" ");
    expect(at("errand")).toBe("2026-12-25T08:00:00Z/2026-12-25T08:30:00Z");
    expect(document.activeElement).toHaveAttribute("data-event-id", "errand");
    key("ArrowDown");
    key(" ");
    expect(onPlace.mock.calls[0]?.[1]).toMatchObject({ start: "2026-12-25T08:15:00Z" });
    expect(source).toHaveFocus();
  });

  it("draws a new event from a slot", () => {
    const onCreate = vi.fn();
    render(<Grid onCreate={onCreate} />);
    act(() => drag.startCreate({ date: "2026-12-25", startMinute: 0, endMinute: 1440 }, 600));
    key("ArrowDown", { shiftKey: true });
    key("Enter");
    expect(onCreate.mock.calls[0]?.[0]).toMatchObject({
      start: "2026-12-25T09:00:00Z",
      end: "2026-12-25T09:30:00Z",
    });
  });
});

describe("a promise", () => {
  const moveIt = () => {
    press(element(), 110, 730);
    move(110, 790);
    letGo();
  };

  it("keeps the event in its new place, dimmed and still, until it is through", async () => {
    let finish = () => {};
    const saved = new Promise<void>((resolve) => {
      finish = resolve;
    });
    render(<Pending saved={saved} />);
    const second = element();
    press(second, 110, 730);
    move(110, 790);
    letGo();
    expect(at("lunch")).toBe("2026-12-24T13:00/2026-12-24T14:00");
    expect(drag.status).toBe("pending");
    expect(second).toHaveAttribute("data-pending");
    press(second, 110, 790);
    move(110, 850);
    expect(drag.status).toBe("pending");
    letGo();
    await act(async () => finish());
    expect(drag.status).toBe("idle");
  });

  it("tells canDrop of it in both places, as nobody knows yet which it will be", () => {
    const canDrop = vi.fn(() => true);
    const dinner = { ...lunch, id: "dinner", title: "Dinner", start: "2026-12-24T19:00" };
    const events = [lunch, { ...dinner, end: "2026-12-24T20:00" }];
    render(<Grid {...{ canDrop, events }} onCommit={() => new Promise(() => {})} />);
    moveIt();
    press(element("Dinner"), 110, 1150);
    move(110, 1090);
    const [, details] = canDrop.mock.lastCall as unknown as [unknown, { events: CalendarEvent[] }];
    expect(details.events.map(({ id, start }) => `${id} ${start.slice(11)}`)).toEqual([
      "lunch 12:00",
      "dinner 19:00",
      "lunch 13:00",
    ]);
  });

  it("puts the event back when it fails, says so and hands the error on", async () => {
    const heardOf = vi.fn();
    const others = process.listeners("unhandledRejection");
    process.removeAllListeners("unhandledRejection");
    process.on("unhandledRejection", heardOf);
    const error = new Error("Offline");
    render(<Pending saved={Promise.reject(error)} />);
    moveIt();
    vi.useRealTimers();
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(at("lunch")).toBe("2026-12-24T12:00/2026-12-24T13:00");
    expect(await screen.findByText("Team lunch couldn't be saved and was put back")).toBeVisible();
    expect(heardOf).toHaveBeenCalledWith(error, expect.anything());
    process.removeAllListeners("unhandledRejection");
    for (const other of others) process.on("unhandledRejection", other);
  });

  it("goes back when the owner takes it back", () => {
    render(<Grid onCreate={(_change, { revert }) => revert()} />);
    act(() => drag.startCreate({ date: "2026-12-25", startMinute: 0, endMinute: 1440 }, 600));
    key("Enter");
    expect(drag.status).toBe("idle");
    expect(heard()).toBe("New event couldn't be saved and was put back");
  });
});

/** Its data stays as it was: only the promise holds the event in its new place. */
function Pending({ saved }: { saved: Promise<void> }) {
  const gridRef = useRef<HTMLDivElement>(null);
  drag = useEventDrag({
    events: [lunch],
    gridRef,
    timeZone: "Europe/Berlin",
    locale: "en-GB",
    onCommit: () => saved,
  });
  return (
    <div ref={gridRef} data-box="100 0 100 1440">
      <div
        data-box="100 0 100 1440"
        {...drag.getSlotProps({ date: "2026-12-24", startMinute: 0, endMinute: 1440 })}
      />
      {drag.events.map((event) => (
        <button key={event.id} type="button" {...drag.getEventProps(event)}>
          {event.title}
        </button>
      ))}
      {drag.region}
    </div>
  );
}

it("moves nothing that is read-only, or that nobody takes over", () => {
  const { rerender } = render(<Grid />);
  expect(screen.getByTestId("fixed-end")).not.toBeVisible();
  expect(screen.getByTestId("lunch-end")).toBeVisible();
  element("Dentist").focus();
  key(" ");
  expect(drag.status).toBe("idle");
  expect(element("Dentist")).not.toHaveAccessibleDescription();
  rerender(<Grid still />);
  expect(screen.getByTestId("lunch-end")).not.toBeVisible();
  press(element(), 110, 730);
  move(110, 800);
  expect(drag.status).toBe("idle");
});

/** A row of hours on the day on which the clocks go back: it has two slots, and 02:00 is in both. */
function Night({ onCommit }: Pick<UseEventDragOptions, "onCommit">) {
  const gridRef = useRef<HTMLDivElement>(null);
  const first = { id: "tour", title: "Tour", start: "2026-10-25T00:00:00Z" };
  const tour = { ...first, end: "2026-10-25T00:30:00Z" };
  const row = { date: "2026-10-25", orientation: "horizontal" } as const;
  drag = useEventDrag({
    ...{ events: [tour], gridRef, onCommit },
    ...{ timeZone: "Europe/Berlin", locale: "en-GB", snapMinutes: 60 },
  });
  return (
    <div ref={gridRef}>
      <div {...drag.getSlotProps({ ...row, startMinute: 0, endMinute: 180, offset: 120 })} />
      <div {...drag.getSlotProps({ ...row, startMinute: 120, endMinute: 1440, offset: 60 })} />
      <button type="button" {...drag.getEventProps(tour)}>
        Tour
      </button>
      {drag.region}
    </div>
  );
}

it("moves an event from one of two equal hours to the other", () => {
  const onCommit = vi.fn();
  render(<Night onCommit={onCommit} />);
  element("Tour").focus();
  key(" ");
  key("ArrowRight");
  key("Enter");
  expect(onCommit).toHaveBeenCalledOnce();
  expect(onCommit.mock.calls[0]?.[1]).toMatchObject({ start: "2026-10-25T01:00:00Z" });
});
