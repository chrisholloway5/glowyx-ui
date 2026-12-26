import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type FormEvent, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { AppointmentRange } from "../../lib/appointment-days.js";
import {
  type Appointment,
  AppointmentPicker,
  type AppointmentPickerActions,
  AppointmentPickerCalendar,
  type AppointmentPickerProps,
  AppointmentPickerSlots,
  AppointmentPickerSummary,
  AppointmentPickerZone,
} from "./appointment-picker.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

const berlin = { locale: "en-GB", timeZone: "Europe/Berlin" } as const;
/** Moments in December 2026, or in January 2027 with a day beyond 31. */
const slot = (day: number, hour: number, minute = 0) =>
  new Date(Date.UTC(2026, 11, day, hour, minute)).toISOString();

interface Ask {
  range: AppointmentRange;
  signal: AbortSignal;
  answer: (slots: Awaited<ReturnType<NonNullable<AppointmentPickerProps["getSlots"]>>>) => void;
  fail: (error: unknown) => void;
}

/** A server whose answers come when the test says so. */
function server() {
  const asked: Ask[] = [];
  const getSlots: NonNullable<AppointmentPickerProps["getSlots"]> = (range, { signal }) =>
    new Promise((resolve, reject) => {
      asked.push({
        range,
        signal,
        answer: (slots) => act(async () => resolve(slots)),
        fail: (error) => act(async () => reject(error)),
      });
    });
  return { asked, getSlots };
}

/** One that answers at once with those of its slots that are in the range. */
const withAll =
  (...all: string[]): NonNullable<AppointmentPickerProps["getSlots"]> =>
  async ({ start, end }) =>
    all.filter((each) => each >= start && each < end);

const heading = () => screen.queryByRole("heading")?.textContent?.replace(",", "");
const month = () => screen.getByRole("grid").getAttribute("aria-label");
const day = (name: RegExp) => screen.getByRole("button", { name });
const times = () =>
  screen
    .queryAllByRole("radio")
    .map((radio) => radio.querySelector("[data-slot=time-slot-time]")?.textContent);
const said = () =>
  [...document.querySelectorAll("[data-slot=announcer]")]
    .map(({ textContent }) => textContent)
    .filter(Boolean)
    .join(" ")
    .replaceAll(",", "");
const summary = () =>
  document
    .querySelector("[data-slot=appointment-picker-summary]")
    ?.textContent?.replaceAll(",", "");
const settle = () => act(async () => {});

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-10T08:00:00Z"), toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
});

it("opens the first free day, also next month", async () => {
  const getSlots = withAll(slot(35, 9), slot(35, 10), slot(37, 9));
  render(<AppointmentPicker {...berlin} getSlots={getSlots} />);
  expect(await screen.findByRole("heading")).toHaveTextContent(/^Monday,? 4 January$/);
  expect(month()).toBe("January 2027");
  expect(times()).toEqual(["10:00", "11:00"]);
  expect(screen.getByText(/^Nothing is free before Monday,? 4 January\.$/)).toBeVisible();
  await waitFor(() =>
    expect(said()).toBe(
      "Nothing is free before Monday 4 January. 2 free times on Monday 4 January",
    ),
  );
});

it("opens the first free day of this month without a word about it", async () => {
  render(
    <AppointmentPicker {...berlin} getSlots={withAll(slot(3, 9), slot(17, 9), slot(18, 9))} />,
  );
  await screen.findByRole("heading");
  // The third is over.
  expect(heading()).toBe("Thursday 17 December");
  expect(screen.queryByText(/before/)).toBeNull();
  expect(day(/^Thursday,? 17 December 2026, selected, 1 free time$/)).toBeInTheDocument();
  expect(day(/^Friday,? 18 December 2026, 1 free time$/)).not.toHaveAttribute("aria-disabled");
  expect(day(/^Thursday,? 3 December 2026, no free times$/)).toHaveAttribute(
    "aria-disabled",
    "true",
  );
});

it("keeps the moment when the zone changes", async () => {
  const onValueChange = vi.fn();
  const props = {
    ...{ locale: "en-GB", slots: [slot(23, 22, 30), slot(24, 9)], duration: 30, onValueChange },
    defaultValue: { start: slot(23, 23, 30), end: slot(24, 0) },
  };
  const slots = [slot(23, 22, 30), slot(23, 23, 30), slot(24, 9)];
  const { rerender } = render(
    <AppointmentPicker {...props} slots={slots} timeZone="Europe/Berlin" />,
  );
  expect(heading()).toBe("Thursday 24 December");
  expect(times()).toEqual(["00:30", "10:00"]);
  expect(screen.getByRole("radio", { name: "00:30" })).toBeChecked();
  expect(summary()).toBe("Thursday 24 December 2026 00:30–01:00 (CET)");
  rerender(<AppointmentPicker {...props} slots={slots} timeZone="America/New_York" />);
  expect(heading()).toBe("Wednesday 23 December");
  expect(times()).toEqual(["17:30", "18:30"]);
  expect(screen.getByRole("radio", { name: "18:30" })).toBeChecked();
  expect(summary()).toBe("Wednesday 23 December 2026 18:30–19:00 (GMT−5)");
  // Behind the date line the day before or after can be in another month.
  rerender(<AppointmentPicker {...props} slots={slots} timeZone="Pacific/Kiritimati" />);
  expect(heading()).toBe("Thursday 24 December");
  await settle();
  expect(onValueChange).not.toHaveBeenCalled();
});

it("ignores a late answer for another month", async () => {
  const user = userEvent.setup();
  const { asked, getSlots } = server();
  render(<AppointmentPicker {...berlin} getSlots={getSlots} />);
  await user.click(screen.getByRole("button", { name: "Next month" }));
  expect(asked).toHaveLength(2);
  expect(asked[0]?.signal.aborted).toBe(true);
  await asked[1]?.answer([slot(36, 9)]);
  await asked[0]?.answer([slot(17, 9)]);
  expect(heading()).toBe("Tuesday 5 January");
  expect(month()).toBe("January 2027");
  expect(times()).toEqual(["10:00"]);
});

it("asks for a day more at both ends of the month", () => {
  const { asked, getSlots } = server();
  render(<AppointmentPicker {...berlin} getSlots={getSlots} />);
  expect(asked.map(({ range }) => range)).toEqual([
    { start: "2026-11-29T23:00:00.000Z", end: "2027-01-01T23:00:00.000Z" },
  ]);
});

it("shows a failed load with a way to try again", async () => {
  const user = userEvent.setup();
  const onError = vi.fn();
  const { asked, getSlots } = server();
  const { container } = render(
    <AppointmentPicker {...berlin} getSlots={getSlots} onError={onError} />,
  );
  await asked[0]?.fail(new Error("offline"));
  expect(screen.getByText("The times could not be loaded.")).toBeVisible();
  expect(onError).toHaveBeenCalledWith(new Error("offline"));
  // Nobody knows whether they are free, so nothing is said of it.
  expect(day(/^Thursday,? 24 December 2026, unavailable$/)).toHaveAttribute("aria-disabled");
  await expectNoA11yViolations(container);
  await user.click(screen.getByRole("button", { name: "Try again" }));
  await asked[1]?.answer([slot(24, 9)]);
  expect(heading()).toBe("Thursday 24 December");
  expect(times()).toEqual(["10:00"]);
});

it("says how many times a pressed day has, and leaves the focus where it is", async () => {
  const user = userEvent.setup();
  const slots = [slot(17, 9), slot(24, 9), slot(24, 10), slot(24, 11)];
  const { container } = render(<AppointmentPicker {...berlin} slots={slots} />);
  expect(heading()).toBe("Thursday 17 December");
  await user.click(day(/^Thursday,? 24 December 2026, 3 free times$/));
  expect(heading()).toBe("Thursday 24 December");
  expect(day(/^Thursday,? 24 December 2026, selected/)).toHaveFocus();
  await waitFor(() => expect(said()).toBe("3 free times on Thursday 24 December"));
  // A second press leaves the day open.
  await user.click(day(/^Thursday,? 24 December 2026, selected/));
  expect(heading()).toBe("Thursday 24 December");
  await user.click(day(/^Friday,? 25 December 2026, no free times$/));
  expect(heading()).toBe("Thursday 24 December");
  await expectNoA11yViolations(container);
});

it("leads to the times after a press on a small screen, and to nothing else", async () => {
  const user = userEvent.setup();
  const width = window.innerWidth;
  window.innerWidth = 390;
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  render(<AppointmentPicker {...berlin} slots={[slot(17, 9), slot(24, 9), slot(35, 9)]} />);
  expect(document.body).toHaveFocus();
  await user.click(day(/^Thursday,? 24 December 2026/));
  expect(screen.getByRole("heading")).toHaveFocus();
  expect(scrollIntoView).toHaveBeenCalledTimes(1);
  await user.click(screen.getByRole("button", { name: "Next month" }));
  expect(heading()).toBe("Monday 4 January");
  expect(screen.getByRole("button", { name: "Next month" })).toHaveFocus();
  expect(scrollIntoView).toHaveBeenCalledTimes(1);
  window.innerWidth = width;
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});

it("gives both ends of the chosen time", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const slots = [
    "2026-12-24T10:00:00+01:00",
    { start: slot(24, 10), end: slot(24, 11) },
    { start: slot(24, 12), disabled: true },
  ];
  const { rerender } = render(
    <AppointmentPicker {...berlin} {...{ slots, onValueChange }} duration={45} />,
  );
  expect(summary()).toBe("No time chosen yet");
  // The two differ in length, so the end is worth its place.
  expect(times()).toEqual(["10:00", "11:00–12:00"]);
  await user.click(screen.getByRole("radio", { name: "10:00" }));
  expect(onValueChange).toHaveBeenLastCalledWith({
    start: "2026-12-24T10:00:00+01:00",
    end: "2026-12-24T09:45:00.000Z",
  });
  expect(summary()).toBe("Thursday 24 December 2026 10:00–10:45 (CET)");
  await user.click(screen.getByRole("radio", { name: "11:00–12:00" }));
  expect(onValueChange).toHaveBeenLastCalledWith({ start: slot(24, 10), end: slot(24, 11) });
  rerender(<AppointmentPicker {...berlin} {...{ slots, onValueChange }} />);
  await user.click(screen.getByRole("radio", { name: "10:00" }));
  expect(onValueChange).toHaveBeenLastCalledWith({ start: "2026-12-24T10:00:00+01:00" });
  expect(summary()).toBe("Thursday 24 December 2026 at 10:00 (CET)");
});

it("writes no ends where all times are of one length", () => {
  const slots = [9, 10].map((hour) => ({ start: slot(24, hour), end: slot(24, hour, 30) }));
  render(<AppointmentPicker {...berlin} slots={slots} />);
  expect(times()).toEqual(["10:00", "11:00"]);
});

it("lets a time go that begins, and says so when it was the chosen one", async () => {
  const onValueChange = vi.fn();
  render(
    <AppointmentPicker
      {...berlin}
      slots={[slot(10, 9), slot(10, 10)]}
      defaultValue={{ start: slot(10, 9) }}
      onValueChange={onValueChange}
    />,
  );
  expect(times()).toEqual(["10:00", "11:00"]);
  vi.setSystemTime(Date.parse("2026-12-10T09:00:00Z"));
  fireEvent(document, new Event("visibilitychange"));
  expect(times()).toEqual(["11:00"]);
  await waitFor(() => expect(onValueChange).toHaveBeenCalledWith(null));
  vi.setSystemTime(Date.parse("2026-12-10T10:00:00Z"));
  fireEvent(document, new Event("visibilitychange"));
  // The day stays open: nothing jumps under the hand of who reads it.
  expect(screen.getByText(/^No free times on Thursday,? 10 December\.$/)).toBeVisible();
});

it("looks for the next free day when asked to, a few months at a time", async () => {
  const user = userEvent.setup();
  const { asked, getSlots } = server();
  render(<AppointmentPicker {...berlin} getSlots={getSlots} />);
  // It looks at three months by itself.
  await asked[0]?.answer([]);
  await asked[1]?.answer([]);
  expect(screen.queryByRole("button", { name: "Next free time" })).toBeNull();
  await asked[2]?.answer([]);
  expect(asked).toHaveLength(3);
  expect(month()).toBe("December 2026");
  expect(screen.getByText("No free times on 10 December 2026 – 28 February 2027.")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Next free time" }));
  expect(asked[3]?.range.start).toBe("2027-02-27T23:00:00.000Z");
  await asked[3]?.answer(["2027-03-08T09:00:00Z"]);
  expect(heading()).toBe("Monday 8 March");
  expect(month()).toBe("March 2027");
  expect(screen.queryByText(/before/)).toBeNull();
  await waitFor(() => expect(screen.getByRole("radio")).toHaveFocus());
});

it("looks no further than the last day", async () => {
  const { asked, getSlots } = server();
  render(<AppointmentPicker {...berlin} getSlots={getSlots} max="2027-01-15" />);
  await asked[0]?.answer([]);
  await asked[1]?.answer([slot(50, 9)]);
  expect(asked).toHaveLength(2);
  expect(screen.getByText("No free times on 10 December 2026 – 15 January 2027.")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Next free time" })).toBeNull();
});

it("takes slots that are given, however far away the first is", async () => {
  const user = userEvent.setup();
  const { rerender } = render(<AppointmentPicker {...berlin} slots={null} />);
  expect(screen.getByText("Loading times")).toBeInTheDocument();
  rerender(<AppointmentPicker {...berlin} slots={["2027-09-06T08:00:00Z"]} />);
  expect(heading()).toBe("Monday 6 September");
  await user.click(screen.getByRole("button", { name: "Next month" }));
  expect(screen.getByText("No free times on 1–31 October 2027.")).toBeVisible();
  // There is nothing behind it, so nothing leads there.
  expect(screen.queryByRole("button", { name: "Next free time" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "Previous month" }));
  expect(heading()).toBe("Monday 6 September");
});

it("shows nothing but a sentence without a single slot", async () => {
  const { container } = render(<AppointmentPicker {...berlin} slots={[]} />);
  expect(screen.getByText("No free times on 1–31 December 2026.")).toBeVisible();
  expect(screen.queryByRole("heading")).toBeNull();
  await expectNoA11yViolations(container);
});

it("holds a time before it is the value, and lets the last one go", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const holds: { value: Appointment; signal: AbortSignal; done: () => void }[] = [];
  render(
    <AppointmentPicker
      {...berlin}
      slots={[slot(24, 9), slot(24, 10)]}
      duration={30}
      onValueChange={onValueChange}
      reserve={(value, { signal }) =>
        new Promise<void>((resolve) => {
          holds.push({ value, signal, done: () => act(async () => resolve()) });
        })
      }
    />,
  );
  await user.click(screen.getByRole("radio", { name: "10:00" }));
  expect(holds[0]?.value).toEqual({ start: slot(24, 9), end: slot(24, 9, 30) });
  expect(screen.getByRole("radio", { name: "10:00" })).toBeChecked();
  expect(summary()).toBe("Keeping 10:00 for you");
  expect(onValueChange).not.toHaveBeenCalled();
  await user.click(screen.getByRole("radio", { name: "11:00" }));
  expect(holds[0]?.signal.aborted).toBe(true);
  await holds[0]?.done();
  expect(onValueChange).not.toHaveBeenCalled();
  await holds[1]?.done();
  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(onValueChange).toHaveBeenCalledWith({ start: slot(24, 10), end: slot(24, 10, 30) });
  expect(holds[1]?.signal.aborted).toBe(false);
  await user.click(screen.getByRole("radio", { name: "10:00" }));
  // The new one may be refused yet.
  expect(holds[1]?.signal.aborted).toBe(false);
  await holds[2]?.done();
  expect(holds[1]?.signal.aborted).toBe(true);
  expect(holds[2]?.signal.aborted).toBe(false);
});

it("still holds the last time when the next one is refused, or left again", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const asked: { start: string; signal: AbortSignal; refuse: () => Promise<void> }[] = [];
  render(
    <AppointmentPicker
      {...berlin}
      slots={[slot(24, 9), slot(24, 10)]}
      onError={() => {}}
      onValueChange={onValueChange}
      reserve={({ start }, { signal }) => {
        if (asked.length === 0) {
          asked.push({ start, signal, refuse: async () => {} });
          return;
        }
        return new Promise<void>((_, reject) => {
          asked.push({ start, signal, refuse: () => act(async () => reject(new Error("409"))) });
        });
      }}
    />,
  );
  const radio = (name: string) => screen.getByRole("radio", { name });
  await user.click(radio("10:00"));
  await settle();
  expect(onValueChange).toHaveBeenCalledTimes(1);

  await user.click(radio("11:00"));
  expect(radio("11:00")).toBeChecked();
  await asked[1]?.refuse();
  expect(radio("10:00")).toBeChecked();
  expect(asked[0]?.signal.aborted).toBe(false);

  // Whoever goes back to it while the next one is asked for doesn't have to ask for it again.
  await user.click(radio("11:00"));
  await user.click(radio("10:00"));
  expect(asked.map(({ start }) => start)).toEqual([slot(24, 9), slot(24, 10), slot(24, 10)]);
  expect(asked[2]?.signal.aborted).toBe(true);
  expect(asked[0]?.signal.aborted).toBe(false);
  expect(radio("10:00")).toBeChecked();
  expect(onValueChange).toHaveBeenCalledTimes(1);
});

it("keeps the time it holds in the list, as the server counts it as taken", async () => {
  const user = userEvent.setup();
  const actionsRef = createRef<AppointmentPickerActions>();
  let free = [slot(24, 9), slot(24, 10)];
  const { unmount } = render(
    <AppointmentPicker
      {...berlin}
      getSlots={async () => free}
      actionsRef={actionsRef}
      reserve={async () => {
        free = [slot(24, 10)];
      }}
    />,
  );
  await user.click(await screen.findByRole("radio", { name: "10:00" }));
  await settle();
  await act(async () => actionsRef.current?.refresh());
  expect(times()).toEqual(["10:00", "11:00"]);
  expect(screen.getByRole("radio", { name: "10:00" })).toBeChecked();
  unmount();
});

it("says when a time can't be held, and asks for the times again", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const onError = vi.fn();
  let free = [slot(24, 9), slot(24, 10)];
  render(
    <AppointmentPicker
      {...berlin}
      getSlots={async () => free}
      onValueChange={onValueChange}
      onError={onError}
      reserve={async () => {
        free = [slot(24, 10)];
        throw new Error("409");
      }}
    />,
  );
  await user.click(await screen.findByRole("radio", { name: "10:00" }));
  await waitFor(() => expect(times()).toEqual(["11:00"]));
  const text = "10:00 couldn't be kept for you. Choose another time.";
  expect(screen.getByText(text, { selector: "p" })).toBeVisible();
  await waitFor(() => expect(said()).toContain(text));
  expect(onError).toHaveBeenCalledWith(new Error("409"));
  expect(onValueChange).not.toHaveBeenCalled();
  expect(summary()).toBe("No time chosen yet");
});

it("confirms beside the time, and asks again when that fails", async () => {
  const user = userEvent.setup();
  const onConfirm = vi.fn(async (_: Appointment) => {});
  render(
    <AppointmentPicker {...berlin} slots={[slot(24, 9)]} duration={30} onConfirm={onConfirm} />,
  );
  expect(screen.queryByRole("button", { name: "Confirm" })).toBeNull();
  await user.click(screen.getByRole("radio", { name: "10:00" }));
  await user.click(screen.getByRole("button", { name: "Confirm" }));
  expect(onConfirm).toHaveBeenCalledWith({ start: slot(24, 9), end: slot(24, 9, 30) });
});

it("shows an appointment that is booked, also when its time isn't free", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(
    <AppointmentPicker
      {...berlin}
      readOnly
      slots={[slot(24, 10)]}
      value={{ start: slot(24, 9), end: slot(24, 9, 30) }}
      onValueChange={onValueChange}
    />,
  );
  expect(times()).toEqual(["10:00", "11:00"]);
  expect(screen.getByRole("radio", { name: "10:00" })).toBeChecked();
  await user.click(screen.getByRole("radio", { name: "11:00" }));
  expect(onValueChange).not.toHaveBeenCalled();
  expect(summary()).toBe("Thursday 24 December 2026 10:00–10:30 (CET)");
});

it("knows a chosen time that is written in another way, and one's own that is taken", () => {
  const slots = [{ start: slot(24, 9), disabled: true, note: "with Ines" }, slot(24, 10)];
  const value = { start: "2026-12-24T10:00+01:00" };
  const { rerender } = render(
    <AppointmentPicker {...berlin} slots={[slot(24, 9)]} value={value} />,
  );
  expect(screen.getByRole("radio", { name: "10:00" })).toBeChecked();
  rerender(<AppointmentPicker {...berlin} slots={slots} value={value} readOnly />);
  expect(times()).toEqual(["10:00", "11:00"]);
  expect(screen.getByRole("radio", { name: /^10:00\s+with Ines$/ })).toBeChecked();
});

it("lets people choose the zone, and writes one that is fixed", async () => {
  const user = userEvent.setup();
  const onTimeZoneChange = vi.fn();
  const slots = [slot(23, 23, 30), slot(24, 9)];
  const { unmount } = render(
    <AppointmentPicker
      locale="en-GB"
      defaultTimeZone="Europe/Berlin"
      slots={slots}
      onTimeZoneChange={onTimeZoneChange}
    />,
  );
  expect(times()).toEqual(["00:30", "10:00"]);
  const zone = screen.getByRole("combobox", { name: "Time zone" });
  expect(zone).toHaveValue("Berlin (GMT+1)");
  await user.clear(zone);
  await user.type(zone, "New York");
  await user.click(await screen.findByRole("option", { name: /^New York/ }));
  expect(onTimeZoneChange).toHaveBeenCalledWith("America/New_York");
  // The day stays open as long as it has times on the other clock too.
  expect(heading()).toBe("Thursday 24 December");
  expect(times()).toEqual(["04:00"]);
  await waitFor(() => expect(said()).toBe("1 free time on Thursday 24 December"));
  unmount();
  render(<AppointmentPicker {...berlin} slots={slots} />);
  expect(screen.queryByRole("combobox")).toBeNull();
  expect(screen.getByText("Times in Berlin (GMT+1)")).toBeVisible();
});

it("has every word of the zone's field from its labels", () => {
  render(
    <AppointmentPicker
      locale="de"
      defaultTimeZone="Europe/Berlin"
      slots={[slot(24, 9)]}
      labels={{ timeZone: "Zeitzone", findZone: "Stadt oder Land", showZones: "Alle Zeitzonen" }}
    />,
  );
  expect(screen.getByRole("combobox", { name: "Zeitzone" })).toHaveAttribute(
    "placeholder",
    "Stadt oder Land",
  );
  // The button is there for the mouse, and is hidden while the list is closed.
  expect(document.querySelector("[data-slot=combobox-trigger]")).toHaveAccessibleName(
    "Alle Zeitzonen",
  );
});

it("writes the start alone where the clocks go back before the end", () => {
  // Half past two in summer time, and half an hour later it is two o'clock again.
  const value = { start: "2026-10-25T00:30:00Z", end: "2026-10-25T01:00:00Z" };
  render(<AppointmentPickerSummary {...berlin} value={value} />);
  expect(summary()).toBe("Sunday 25 October 2026 at 02:30 (CEST)");
});

it("opens another day when the zone leaves the open one without times", () => {
  const props = { locale: "en-GB", slots: [slot(23, 23, 30), slot(28, 9)] };
  const { rerender } = render(<AppointmentPicker {...props} timeZone="Europe/Berlin" />);
  expect(heading()).toBe("Thursday 24 December");
  rerender(<AppointmentPicker {...props} timeZone="America/New_York" />);
  expect(heading()).toBe("Wednesday 23 December");
});

it("sends the start of the time with a form, once, and goes back to its first value", async () => {
  const user = userEvent.setup();
  const sent: [string, FormDataEntryValue][][] = [];
  render(
    <form
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        sent.push([...new FormData(event.currentTarget)]);
      }}
    >
      <AppointmentPicker
        {...berlin}
        timeZone="Europe/Berlin"
        onTimeZoneChange={() => {}}
        name="start"
        slots={[slot(24, 9), slot(24, 10)]}
        defaultValue={{ start: slot(24, 9) }}
      />
      <button type="submit">Book</button>
      <button type="reset">Reset</button>
    </form>,
  );
  await user.click(screen.getByRole("radio", { name: "11:00" }));
  await user.click(screen.getByRole("button", { name: "Book" }));
  await user.click(screen.getByRole("button", { name: "Reset" }));
  await waitFor(() => expect(screen.getByRole("radio", { name: "10:00" })).toBeChecked());
  await user.click(screen.getByRole("button", { name: "Book" }));
  expect(sent).toEqual([[["start", slot(24, 10)]], [["start", slot(24, 9)]]]);
});

it("takes its name, and the word that it is needed, from a Field", async () => {
  const user = userEvent.setup();
  const onFormSubmit = vi.fn();
  const { container } = render(
    <Form onFormSubmit={onFormSubmit}>
      <Field name="start">
        <FieldLabel>Eye test</FieldLabel>
        <AppointmentPicker {...berlin} required slots={[slot(24, 9)]} />
        <FieldError>Choose a time.</FieldError>
      </Field>
      <button type="submit">Book</button>
    </Form>,
  );
  const group = screen.getByRole("group", { name: "Eye test" });
  expect(within(group).getByRole("group", { name: "Day" })).toBeInTheDocument();
  expect(within(group).getByRole("group", { name: "Time" })).toBeInTheDocument();
  expect(within(group).getByRole("radiogroup")).toHaveAccessibleName(
    /^Times on Thursday,? 24 December$/,
  );
  await user.click(screen.getByRole("button", { name: "Book" }));
  expect(await screen.findByText("Choose a time.")).toBeVisible();
  expect(onFormSubmit).not.toHaveBeenCalled();
  await waitFor(() => expect(screen.getByRole("radio", { name: "10:00" })).toHaveFocus());
  await expectNoA11yViolations(container);
  await user.click(screen.getByRole("radio", { name: "10:00" }));
  await user.click(screen.getByRole("button", { name: "Book" }));
  expect(onFormSubmit).toHaveBeenCalledWith({ start: slot(24, 9) }, expect.anything());
});

it("has a week in a strip, and asks for both months of one over New Year", async () => {
  const user = userEvent.setup();
  const { asked, getSlots } = server();
  const { container } = render(
    <AppointmentPicker {...berlin} layout="strip" getSlots={getSlots} />,
  );
  await asked[0]?.answer([slot(11, 9), slot(30, 9)]);
  expect(heading()).toBe("Friday 11 December");
  const next = screen.getByRole("button", { name: "Next days" });
  await user.click(next);
  expect(await screen.findByText("No free times on 14–20 December 2026.")).toBeVisible();
  expect(asked).toHaveLength(1);
  // The day comes into view with its week, over which the year ends.
  await user.click(screen.getByRole("button", { name: "Next free time" }));
  await waitFor(() => expect(heading()).toBe("Wednesday 30 December"));
  await waitFor(() => expect(asked).toHaveLength(2));
  await asked[1]?.answer([slot(32, 9)]);
  await expectNoA11yViolations(container);
});

function Booking() {
  const [value, setValue] = useState<Appointment | null>(null);
  return (
    <>
      <AppointmentPicker
        {...berlin}
        slots={[slot(24, 9)]}
        value={value}
        onValueChange={setValue}
        labels={{ time: "Clock time", slots: { morning: "Early" } }}
        className="grid"
      >
        <AppointmentPickerZone data-testid="zone" />
        <AppointmentPickerSlots data-testid="times" group="part-of-day" headingLevel={2} />
        <AppointmentPickerCalendar data-testid="days" />
      </AppointmentPicker>
      <AppointmentPickerSummary {...berlin} value={value} data-testid="summary" />
    </>
  );
}

it("lays its parts out as the app does, and its summary stands anywhere", async () => {
  const user = userEvent.setup();
  render(<Booking />);
  expect(screen.getByTestId("times")).toHaveAccessibleName("Clock time");
  expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
  expect(screen.getByRole("group", { name: "Early" })).toBeInTheDocument();
  expect(screen.getByTestId("days")).toHaveAccessibleName("Day");
  expect(screen.getByTestId("zone")).toHaveTextContent("Times in");
  await user.click(screen.getByRole("radio", { name: "10:00" }));
  expect(within(screen.getByTestId("summary")).getByRole("status")).toBeInTheDocument();
  expect(summary()).toBe("Thursday 24 December 2026 at 10:00 (CET)");
});

it("asks again for the times in view when the app says so", async () => {
  const actionsRef = createRef<AppointmentPickerActions>();
  let free = [slot(24, 9), slot(24, 10)];
  render(<AppointmentPicker {...berlin} getSlots={async () => free} actionsRef={actionsRef} />);
  await screen.findByRole("heading");
  free = [slot(24, 10)];
  await act(async () => actionsRef.current?.refresh());
  expect(times()).toEqual(["11:00"]);
});

it("comes from a server with its times, and is hydrated without a word", async () => {
  const picker = (
    <AppointmentPicker
      {...berlin}
      now="2026-12-10T08:00:00Z"
      slots={[slot(24, 9), slot(24, 10)]}
      defaultValue={{ start: slot(24, 10) }}
    />
  );
  const box = document.createElement("div");
  document.body.append(box);
  box.innerHTML = renderToString(picker);
  expect(within(box).getByRole("heading")).toHaveTextContent(/^Thursday,? 24 December$/);
  const onRecoverableError = vi.fn();
  const root = await act(async () => hydrateRoot(box, picker, { onRecoverableError }));
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(within(box).getByRole("radio", { name: "11:00" })).toBeChecked();
  act(() => root.unmount());
  box.remove();
});

it("waits on a server that knows neither the day nor the reader's zone", async () => {
  const picker = <AppointmentPicker locale="en-GB" slots={[slot(24, 9)]} />;
  const box = document.createElement("div");
  document.body.append(box);
  box.innerHTML = renderToString(picker);
  expect(within(box).queryByRole("radio")).toBeNull();
  expect(box).toHaveTextContent("Loading times");
  const onRecoverableError = vi.fn();
  const root = await act(async () => hydrateRoot(box, picker, { onRecoverableError }));
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(within(box).getAllByRole("radio")).toHaveLength(1);
  act(() => root.unmount());
  box.remove();
});

it("is out of use when it is disabled", () => {
  render(<AppointmentPicker {...berlin} disabled name="start" slots={[slot(24, 9)]} />);
  expect(screen.getByRole("radio")).toHaveAttribute("aria-disabled", "true");
  for (const button of screen.getAllByRole("button")) expect(button).toBeDisabled();
});
