import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type FormEvent, type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover.js";
import { RangeCalendar, type RangeCalendarProps } from "./range-calendar.js";

const date = (iso: string) =>
  document.querySelector(`[data-date="${iso}"]:not([data-outside])`) as HTMLElement;
const cells = (attribute: string) =>
  [...document.querySelectorAll<HTMLElement>(`[${attribute}] [data-date]:not([data-outside])`)].map(
    (button) => button.dataset.date?.slice(5),
  );
const ends = () => cells("data-selected");
const grids = () => screen.getAllByRole("grid").map((grid) => grid.getAttribute("aria-label"));
const isOff = (iso: string) => date(iso).getAttribute("aria-disabled") === "true";

const stay = (props: RangeCalendarProps = {}) => (
  <RangeCalendar aria-label="Stay" locale="en-GB" today="2026-12-10" months={1} {...props} />
);

function Sent({ children }: { children: ReactNode }) {
  const [sent, setSent] = useState<string>();
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(JSON.stringify([...new FormData(event.currentTarget)]));
  };
  return (
    <Form onSubmit={send}>
      {children}
      <button type="submit">Save</button>
      <button type="reset">Reset</button>
      <output data-testid="sent">{sent}</output>
    </Form>
  );
}

describe("choosing", () => {
  it("speaks when the range is whole, and tells of the first day before", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onDraftChange = vi.fn();
    const { container } = render(stay({ onValueChange, onDraftChange }));
    await user.click(date("2026-12-24"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onDraftChange).toHaveBeenLastCalledWith({ start: "2026-12-24", end: null });
    expect(date("2026-12-24")).toHaveAccessibleName(/24 December 2026, start of range$/);
    await user.click(date("2026-12-28"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
      start: "2026-12-24",
      end: "2026-12-28",
    });
    expect(onDraftChange).toHaveBeenLastCalledWith(null);
    expect(ends()).toEqual(["12-24", "12-28"]);
    expect(cells("aria-selected=true")).toEqual(["12-24", "12-25", "12-26", "12-27", "12-28"]);
    expect(date("2026-12-28")).toHaveAccessibleName(/28 December 2026, end of range$/);
    await expectNoA11yViolations(container);
  });

  it("turns the ends round when the second day is earlier", async () => {
    const onValueChange = vi.fn();
    render(stay({ onValueChange }));
    await userEvent.click(date("2026-12-24"));
    await userEvent.click(date("2026-12-20"));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: "2026-12-20", end: "2026-12-24" });
  });

  it("begins a new range with the third press", async () => {
    render(stay({ defaultValue: { start: "2026-12-14", end: "2026-12-18" } }));
    await userEvent.click(date("2026-12-24"));
    expect(ends()).toEqual(["12-24"]);
    expect(cells("aria-selected=true")).toEqual(["12-24"]);
  });

  it("takes one day twice as a range, unless told otherwise", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(stay({ onValueChange }));
    await userEvent.dblClick(date("2026-12-24"));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: "2026-12-24", end: "2026-12-24" });
    expect(date("2026-12-24")).toHaveAccessibleName(/, start of range, end of range$/);
    onValueChange.mockClear();
    rerender(stay({ onValueChange, allowSingleDay: false }));
    await userEvent.dblClick(date("2026-12-22"));
    expect(onValueChange).not.toHaveBeenCalled();
    // The old one is back.
    expect(ends()).toEqual(["12-24"]);
  });

  it("shows under the mouse and with the keys what a press would choose", async () => {
    const user = userEvent.setup();
    render(stay());
    await user.click(date("2026-12-24"));
    await user.hover(date("2026-12-27"));
    expect(cells("data-preview")).toEqual(["12-25", "12-26", "12-27"]);
    expect(cells("aria-selected=true")).toEqual(["12-24"]);
    await user.unhover(date("2026-12-27"));
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(cells("data-preview")).toEqual(["12-22", "12-23"]);
    await user.keyboard("{Enter}");
    expect(ends()).toEqual(["12-22", "12-24"]);
  });

  it("completes a value of which the owner holds one end", async () => {
    const onValueChange = vi.fn();
    render(stay({ value: { start: "2026-12-10", end: null }, onValueChange }));
    expect(ends()).toEqual(["12-10"]);
    await userEvent.click(date("2026-12-14"));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: "2026-12-10", end: "2026-12-14" });
  });

  it("keeps the first day while going from December to February", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(stay({ onValueChange }));
    await user.click(date("2026-12-24"));
    await user.click(screen.getByRole("button", { name: "Next month" }));
    await user.click(screen.getByRole("button", { name: "Next month" }));
    await user.click(date("2027-02-03"));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: "2026-12-24", end: "2027-02-03" });
    // And stays there.
    expect(grids()).toEqual(["February 2027"]);
    expect(cells("data-range-middle")).toEqual(["02-01", "02-02"]);
  });
});

describe("giving up", () => {
  const before = { start: "2026-12-14", end: "2026-12-18" };

  it("brings the old range back on Escape", async () => {
    const user = userEvent.setup();
    const onDraftChange = vi.fn();
    render(stay({ defaultValue: before, onDraftChange }));
    await user.click(date("2026-12-24"));
    expect(screen.getByRole("grid")).toHaveAccessibleDescription("Escape gives up the first day.");
    await user.keyboard("{Escape}");
    expect(ends()).toEqual(["12-14", "12-18"]);
    expect(onDraftChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole("grid")).not.toHaveAccessibleDescription();
  });

  it("does so when the focus goes elsewhere, and not for a press inside", async () => {
    const user = userEvent.setup();
    render(
      <>
        {stay({ defaultValue: before, footer: <p>Check-in from 15:00</p> })}
        <button type="button">Elsewhere</button>
      </>,
    );
    await user.click(date("2026-12-24"));
    await user.click(screen.getByText("Check-in from 15:00"));
    await new Promise((done) => setTimeout(done, 5));
    expect(ends()).toEqual(["12-24"]);
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    await waitFor(() => expect(ends()).toEqual(["12-14", "12-18"]));
  });

  it("closes the popup around it only with the next Escape", async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger>Dates</PopoverTrigger>
        <PopoverContent>
          <PopoverTitle>Dates</PopoverTitle>
          {stay()}
        </PopoverContent>
      </Popover>,
    );
    await user.click(screen.getByRole("button", { name: "Dates" }));
    await user.click(await waitFor(() => date("2026-12-24")));
    await user.keyboard("{Escape}");
    expect(ends()).toEqual([]);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("ends a draft when another value comes from outside", async () => {
    const { rerender } = render(stay({ value: null }));
    await userEvent.click(date("2026-12-24"));
    rerender(stay({ value: before }));
    expect(ends()).toEqual(["12-14", "12-18"]);
  });

  it.each([
    ["another value", { value: before }],
    ["being disabled", { value: null, disabled: true }],
  ])("tells the owner that the draft is over after %s", async (_, props) => {
    const onDraftChange = vi.fn();
    const { rerender } = render(stay({ value: null, onDraftChange }));
    await userEvent.click(date("2026-12-24"));
    rerender(stay({ ...props, onDraftChange }));
    expect(onDraftChange.mock.calls).toEqual([[{ start: "2026-12-24", end: null }], [null]]);
    // And it doesn't come back.
    rerender(stay({ value: null, onDraftChange }));
    expect(ends()).toEqual([]);
  });
});

describe("limits", () => {
  it("don't have it count the days of centuries where none is off", async () => {
    const { rerender } = render(stay({ month: "2026-12" }));
    await userEvent.click(date("2026-12-24"));
    const steps = vi.spyOn(Date.prototype, "getUTCDate");
    rerender(stay({ month: "1500-01" }));
    expect(steps.mock.calls.length).toBeLessThan(10_000);
    steps.mockRestore();
    expect(isOff("1500-01-10")).toBe(false);
  });

  it("count minDays and maxDays with both ends, and say so", async () => {
    render(stay({ minDays: 3, maxDays: 5 }));
    expect(isOff("2026-12-17")).toBe(false);
    await userEvent.click(date("2026-12-16"));
    const free = ["12", "13", "14", "15", "16", "17", "18", "19", "20", "21"].filter(
      (day) => !isOff(`2026-12-${day}`),
    );
    expect(free).toEqual(["12", "13", "14", "16", "18", "19", "20"]);
    expect(date("2026-12-17")).toHaveAccessibleName(/, At least 3 days$/);
    expect(date("2026-12-21")).toHaveAccessibleName(/, At most 5 days$/);
    // A press on the first day again gives it up.
    await userEvent.click(date("2026-12-16"));
    expect(isOff("2026-12-17")).toBe(false);
  });

  it("stop at the next day that is off, unless told otherwise", async () => {
    const onValueChange = vi.fn();
    const props = { isDateDisabled: ["2026-12-20", "2026-12-12"], onValueChange };
    const { rerender } = render(stay(props));
    await userEvent.click(date("2026-12-16"));
    expect(["12", "13", "19", "20", "21", "30"].filter((day) => isOff(`2026-12-${day}`))).toEqual([
      "12",
      "20",
      "21",
      "30",
    ]);
    // Only what the app rules out is struck through.
    const struck = [...document.querySelectorAll(".line-through")].map((day) => day.textContent);
    expect(struck).toEqual(["12", "20"]);
    rerender(stay({ ...props, acrossDisabled: true }));
    await userEvent.click(date("2026-12-21"));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: "2026-12-16", end: "2026-12-21" });
  });

  it("let somebody leave on a day when nobody can arrive", async () => {
    const taken = ["2026-12-18", "2026-12-19"];
    const onValueChange = vi.fn();
    render(
      stay({
        isDateDisabled: (day, { anchor }) => taken.includes(day) && !(anchor && day > anchor),
        onValueChange,
      }),
    );
    expect(isOff("2026-12-18")).toBe(true);
    await userEvent.click(date("2026-12-16"));
    expect(isOff("2026-12-18")).toBe(false);
    expect(isOff("2026-12-19")).toBe(true);
    await userEvent.click(date("2026-12-18"));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: "2026-12-16", end: "2026-12-18" });
  });
});

it("says the first day and then the whole range", () => {
  vi.useFakeTimers();
  try {
    render(stay());
    const said = () => document.querySelector("[data-slot=announcer]")?.textContent;
    fireEvent.click(date("2026-12-24"));
    vi.advanceTimersByTime(600);
    expect(said()).toBe("Start 24 December 2026. Choose the last day.");
    fireEvent.click(date("2026-12-28"));
    vi.advanceTimersByTime(600);
    expect(said()).toBe("24 December 2026 to 28 December 2026, 5 days");
  } finally {
    vi.useRealTimers();
  }
});

it("writes the range below the months when asked", async () => {
  render(stay({ showSummary: true, defaultValue: { start: "2026-12-24", end: "2027-03-02" } }));
  const summary = document.querySelector("[data-slot=range-calendar-summary]");
  expect(summary).toHaveTextContent("24 Dec 2026 – 2 Mar 2027 69 days");
  await userEvent.click(date("2026-12-14"));
  expect(summary).toHaveTextContent(/^14 Dec 2026 –$/);
});

it("shows two months unless told otherwise, and no day twice", () => {
  render(stay({ months: undefined, defaultValue: { start: "2026-12-30", end: "2027-01-02" } }));
  expect(grids()).toEqual(["December 2026", "January 2027"]);
  const days = [...document.querySelectorAll<HTMLElement>("[data-date]")].map(
    (button) => button.dataset.date,
  );
  expect(new Set(days).size).toBe(days.length);
});

describe("in a form", () => {
  it("sends both ends under their names, and goes back with a reset", async () => {
    const user = userEvent.setup();
    render(
      <Sent>
        {stay({ names: ["from", "to"], defaultValue: { start: "2026-12-14", end: "2026-12-18" } })}
      </Sent>,
    );
    await user.click(date("2026-12-24"));
    await user.click(date("2026-12-28"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByTestId("sent")).toHaveTextContent(
      '[["from","2026-12-24"],["to","2026-12-28"]]',
    );
    await user.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(ends()).toEqual(["12-14", "12-18"]));
  });

  it("refuses a range outside its limits", async () => {
    render(
      <Sent>
        <Field>
          <FieldLabel>Stay</FieldLabel>
          {stay({ min: "2026-12-20", defaultValue: { start: "2026-12-14", end: "2026-12-22" } })}
          <FieldError />
        </Field>
      </Sent>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("These days aren't available. Choose others."),
    ).toBeInTheDocument();
  });
});

it("does nothing while it is read-only, and passes its ref to the frame", async () => {
  const onDraftChange = vi.fn();
  const ref = createRef<HTMLDivElement>();
  render(
    <RangeCalendar
      ref={ref}
      aria-label="Stay"
      today="2026-12-10"
      readOnly
      {...{ onDraftChange }}
    />,
  );
  await userEvent.click(date("2026-12-24"));
  expect(onDraftChange).not.toHaveBeenCalled();
  expect(ref.current).toHaveAttribute("data-slot", "range-calendar");
});

it("renders on a server with its range", () => {
  const value = { start: "2026-12-24", end: "2026-12-28" };
  expect(renderToString(stay({ value }))).toContain("28 December 2026, end of range");
});
