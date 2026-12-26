import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  EventCalendar,
  EventCalendarEvent,
  type EventCalendarProps,
  useEventCalendar,
} from "../components/ui/event-calendar.js";
import type { CalendarEvent } from "../lib/event-layout.js";
import {
  laneOver,
  type UseEventCalendarDragReturn,
  useEventCalendarDrag,
} from "./use-event-calendar-drag.js";

const lunch: CalendarEvent = {
  id: "lunch",
  title: "Team lunch",
  start: "2026-12-24T12:00",
  end: "2026-12-24T13:00",
};
const days = ["2026-12-23", "2026-12-24", "2026-12-25"];

let drag: UseEventCalendarDragReturn<unknown>;

/** Three days. An event is drawn on the day it begins. */
function Days() {
  const root = useRef<HTMLDivElement>(null);
  const calendar = useEventCalendar();
  drag = useEventCalendarDrag(calendar, root, 30);
  return (
    <div ref={root} {...drag.rootProps}>
      {days.map((date) => (
        <div key={date} {...drag.getSlotProps({ date, startMinute: 0, endMinute: 1440 })}>
          {[...drag.resting, ...(drag.lifted ? [drag.lifted] : [])]
            .filter(({ start }) => start.startsWith(date))
            .map((event) =>
              drag.hasLeft(event) && event !== drag.lifted ? (
                <i key="from">left</i>
              ) : (
                <EventCalendarEvent key={event.id} event={event} {...drag.getEventProps(event)} />
              ),
            )}
        </div>
      ))}
      {drag.region}
    </div>
  );
}
function Frame(props: Partial<EventCalendarProps>) {
  return (
    <EventCalendar
      events={[lunch]}
      defaultDate="2026-12-24"
      locale="en-GB"
      timeZone="Europe/Berlin"
      {...props}
    >
      <Days />
    </EventCalendar>
  );
}
const event = () => screen.getByRole("button", { name: /^Team lunch/ });
const slot = { date: "2026-12-24", startMinute: 600, endMinute: 660 };

it("keeps the old place of what is on its way, and hands on the new one", async () => {
  render(<Frame onEventChange={vi.fn()} />);
  expect(drag.lifted).toBeNull();
  act(() => event().focus());
  await userEvent.keyboard(" {ArrowRight}");
  expect(drag.resting).toEqual([lunch]);
  expect(drag.lifted).toMatchObject({ id: "lunch", start: "2026-12-25T12:00" });
  expect(drag.hasLeft(lunch)).toBe(true);
  expect(screen.getByText("left")).toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  expect(drag.lifted).toBeNull();
  expect(event()).toHaveFocus();
});

it("leaves the focus to somebody who has taken it when an event is put back", async () => {
  render(
    <>
      <Frame onEventChange={vi.fn()} />
      <input aria-label="Outside" />
    </>,
  );
  act(() => event().focus());
  await userEvent.keyboard(" {ArrowRight}");
  await userEvent.click(screen.getByLabelText("Outside"));
  expect(drag.lifted).toBeNull();
  expect(screen.getByLabelText("Outside")).toHaveFocus();
});

describe("a press on a slot", () => {
  const press = () => act(() => drag.press(slot, new MouseEvent("mouseup")));

  it("makes an event as long as the slot", () => {
    const onEventCreate = vi.fn();
    render(<Frame events={[]} onEventCreate={onEventCreate} />);
    press();
    expect(onEventCreate).toHaveBeenCalledWith(
      expect.objectContaining({ start: "2026-12-24T09:00:00Z", end: "2026-12-24T10:00:00Z" }),
      expect.objectContaining({ reason: "create" }),
    );
    // Without a promise there is nothing to wait for.
    expect(drag.events).toEqual([]);
  });

  it("shows it until the promise is through, and no longer when the app takes it back", async () => {
    let done: () => void = () => {};
    let undo: () => void = () => {};
    render(
      <Frame
        events={[]}
        onEventCreate={(_change, { revert }) => {
          undo = revert;
          return new Promise<void>((resolve) => {
            done = resolve;
          });
        }}
      />,
    );
    press();
    expect(drag.events).toHaveLength(1);
    expect(drag.isSaving(drag.events[0] as CalendarEvent)).toBe(true);
    await act(async () => done());
    expect(drag.events).toHaveLength(0);
    press();
    act(() => undo());
    expect(drag.events).toHaveLength(0);
  });

  it("makes nothing where it is refused, or when nobody can make events", () => {
    const onEventCreate = vi.fn();
    const { rerender } = render(
      <Frame events={[]} onEventCreate={onEventCreate} canDrop={() => false} />,
    );
    press();
    rerender(<Frame events={[]} onEventCreate={onEventCreate} editable={false} />);
    press();
    expect(onEventCreate).not.toHaveBeenCalled();
  });
});

it("finds a lane over others that is free on its days, or lies on the last one", () => {
  const lanes = [[{ column: 0, span: 2 }], [{ column: 3, span: 2 }]];
  expect(laneOver(lanes, { column: 2, span: 1 })).toBe(0);
  expect(laneOver(lanes, { column: 1, span: 2 })).toBe(1);
  expect(laneOver(lanes, { column: 1, span: 3 })).toBe(1);
  expect(laneOver([], { column: 1, span: 3 })).toBe(0);
});
