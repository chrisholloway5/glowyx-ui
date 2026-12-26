import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { CalendarEvent } from "../../lib/event-layout.js";
import { EventCalendar, type EventCalendarProps } from "./event-calendar.js";
import { EventCalendarMore } from "./event-calendar-parts.js";

const events: CalendarEvent[] = [
  { id: "fair", title: "Book fair", start: "2026-12-23", end: "2026-12-25" },
  { id: "lunch", title: "Team lunch", start: "2026-12-24T12:00", end: "2026-12-24T13:00" },
];

function Frame(props: Partial<EventCalendarProps>) {
  return (
    <EventCalendar events={events} defaultDate="2026-12-24" locale="en-GB" {...props}>
      <EventCalendarMore
        date="2026-12-24"
        text="1 more"
        label="1 more, Thursday 24 December"
        events={events}
      />
    </EventCalendar>
  );
}
const count = () => screen.getByRole("button", { name: "1 more, Thursday 24 December" });

it("lists the events of a day under its name, long ones as bars", async () => {
  render(<Frame />);
  expect(count()).toHaveTextContent("1 more");
  await userEvent.click(count());
  const list = await screen.findByRole("dialog", { name: /^Thursday,? 24 December$/ });
  const items = within(list).getAllByRole("listitem");
  expect(items.map((item) => item.querySelector("[data-layout]"))).toMatchObject([
    { dataset: { layout: "line" } },
    { dataset: { layout: "dot" } },
  ]);
  // Without onEventPress there is nothing to press.
  expect(within(list).queryByRole("button", { name: /^Team lunch/ })).toBeNull();
  await expectNoA11yViolations(document.body);
});

it("closes on a press and hands on the count to stand beside, as the list is gone", async () => {
  const onEventPress = vi.fn();
  render(<Frame onEventPress={onEventPress} view="month" />);
  await userEvent.click(count());
  await userEvent.click(await screen.findByRole("button", { name: /^Team lunch/ }));
  expect(onEventPress).toHaveBeenCalledTimes(1);
  expect(onEventPress).toHaveBeenCalledWith(
    events[1],
    expect.objectContaining({ element: count(), view: "month" }),
  );
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("offers nothing to move, as the days are below the list", async () => {
  render(<Frame onEventChange={vi.fn()} />);
  await userEvent.click(count());
  const list = await screen.findByRole("dialog");
  expect(within(list).queryByRole("button", { name: /^Team lunch/ })).toBeNull();
});
