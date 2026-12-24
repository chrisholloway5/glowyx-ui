import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type FormEvent, type ReactNode, type RefAttributes, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  WeekCalendar,
  type WeekCalendarProps,
  WeekPicker,
  WeekPickerContent,
  type WeekPickerProps,
  WeekPickerTrigger,
} from "./week-picker.js";

const Weeks = (props: WeekCalendarProps & RefAttributes<HTMLDivElement>) => (
  <WeekCalendar aria-label="Week" locale="en-GB" today="2026-12-24" {...props} />
);
const Picker = (props: WeekPickerProps) => (
  <WeekPicker locale="en-GB" today="2026-12-24" {...props} />
);
const week = (name: string | RegExp) => screen.getByRole("button", { name });
const month = () => screen.getByRole("grid").getAttribute("aria-label");
const chosen = () =>
  screen
    .getAllByRole("row", { selected: true })
    .map((row) => within(row).getByRole("button").getAttribute("aria-label"));
const focused = () => document.activeElement?.getAttribute("aria-label");

afterEach(() => {
  vi.restoreAllMocks();
});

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
      <output>{sent}</output>
    </Form>
  );
}

describe("WeekCalendar", () => {
  it("gives 2026-W53 for the week of 1 January 2027, and keeps the page", async () => {
    const onValueChange = vi.fn();
    const onMonthChange = vi.fn();
    render(<Weeks defaultMonth="2027-01" {...{ onValueChange, onMonthChange }} />);
    await userEvent.click(week(/^Week 53, 28 December 2026 – 3 January 2027$/));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("2026-W53");
    expect(month()).toBe("January 2027");
    expect(onMonthChange).not.toHaveBeenCalled();
    expect(chosen()).toEqual(["Week 53, 28 December 2026 – 3 January 2027, selected"]);
    expect(focused()).toMatch(/^Week 53/);
    // From December it is the same week, and December stays.
    await userEvent.click(week("Previous month"));
    expect(chosen()).toHaveLength(1);
    expect(month()).toBe("December 2026");
  });

  it("shows Monday first for ISO weeks in American English", () => {
    render(<Weeks locale="en-US" />);
    const heads = screen.getAllByRole("columnheader").map((head) => head.textContent);
    expect(heads).toEqual(["Week", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  });

  it("names a row by its number, its days and what is about it", async () => {
    const getWeekDescription = vi.fn(({ week }) => (week === 51 ? "32 h booked" : undefined));
    const { container } = render(<Weeks {...{ getWeekDescription }} defaultValue="2026-W51" />);
    expect(week("Week 52, 21–27 December 2026, this week")).toHaveTextContent("52");
    expect(week("Week 51, 14–20 December 2026, selected, 32 h booked")).toBeVisible();
    expect(screen.getByText("32 h booked")).toBeInTheDocument();
    expect(getWeekDescription).toHaveBeenCalledWith({
      start: "2026-12-14",
      end: "2026-12-20",
      week: 51,
      year: 2026,
    });
    await expectNoA11yViolations(container);
  });

  it("gives a range for the locale's weeks, without numbers", async () => {
    const onValueChange = vi.fn();
    render(<Weeks numbering="locale" locale="en-US" onValueChange={onValueChange} />);
    expect(screen.getAllByRole("columnheader")[0]).toHaveTextContent("Sun");
    await userEvent.click(week("December 20–26, 2026, this week"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
      start: "2026-12-20",
      end: "2026-12-26",
    });
  });

  it("begins a week on Saturday in Egypt, and on the day a provider names", () => {
    const { rerender } = render(
      <Weeks
        numbering="locale"
        locale="ar-EG-u-nu-latn"
        value={{ start: "2026-12-24", end: null }}
      />,
    );
    expect(
      document.querySelector("[data-selected] [data-slot=week-calendar-day]"),
    ).toHaveTextContent("19");
    rerender(
      <DateSettingsProvider weekStartsOn={3}>
        <Weeks numbering="locale" />
        <Weeks />
      </DateSettingsProvider>,
    );
    const firsts = screen.getAllByRole("grid").map((grid) => {
      return within(grid).getAllByRole("columnheader").at(-1)?.getAttribute("aria-label");
    });
    expect(firsts).toEqual(["Tuesday", "Sunday"]);
  });

  it("moves by weeks, to the ends of the month and by months and years", async () => {
    render(<Weeks defaultValue="2026-W52" />);
    expect(screen.getAllByRole("button").filter((one) => one.tabIndex === 0)).toHaveLength(3);
    act(() => week(/^Week 52/).focus());
    for (const [key, name, shown] of [
      ["{ArrowDown}", "Week 53", "December 2026"],
      ["{ArrowDown}", "Week 1,", "January 2027"],
      ["{ArrowUp}", "Week 53", "January 2027"],
      ["{ArrowLeft}", "Week 52", "December 2026"],
      ["{ArrowRight}", "Week 53", "December 2026"],
      ["{Home}", "Week 49", "December 2026"],
      ["{End}", "Week 53", "December 2026"],
      ["{PageUp}", "Week 48", "November 2026"],
      ["{Shift>}{PageDown}{/Shift}", "Week 47", "November 2027"],
    ] as const) {
      await userEvent.keyboard(key);
      expect(focused(), key).toContain(name);
      expect(month(), key).toBe(shown);
    }
    await userEvent.keyboard("{Enter}");
    expect(chosen()[0]).toMatch(/^Week 47, 22–28 November 2027/);
  });

  it("stops at the weeks of min and max, which can be chosen in part unless one says no", async () => {
    const onValueChange = vi.fn();
    const limits = { min: "2026-12-16", max: "2026-12-29", onValueChange };
    const { rerender } = render(<Weeks {...limits} />);
    act(() => week(/^Week 52/).focus());
    await userEvent.keyboard("{PageUp}{ArrowUp}");
    expect(focused()).toMatch(/^Week 51/);
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("2026-W51");
    await userEvent.keyboard("{PageDown}{ArrowDown}");
    expect(focused()).toMatch(/^Week 53/);

    rerender(<Weeks {...limits} allowPartial={false} />);
    await userEvent.click(week(/^Week 53.*unavailable$/));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(week(/^Week 53/)).toHaveAttribute("aria-disabled", "true");
  });

  it("takes a week out by a second press, unless it is required", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Weeks defaultValue="2026-W52" onValueChange={onValueChange} />);
    await userEvent.click(week(/^Week 52/));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    rerender(<Weeks key="b" defaultValue="2026-W52" required onValueChange={onValueChange} />);
    await userEvent.click(week(/^Week 52/));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("goes to a value from outside, and keeps it when nobody changes it", async () => {
    const { rerender } = render(<Weeks value="2026-W52" />);
    rerender(<Weeks value="2026-W53" />);
    // Four of its seven days are in December.
    expect(month()).toBe("December 2026");
    rerender(<Weeks value="2027-W20" />);
    expect(month()).toBe("May 2027");
    await userEvent.click(week(/^Week 19/));
    expect(chosen()[0]).toMatch(/^Week 20/);
  });

  it("refuses a week 53 in a year without one", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Weeks value="2027-W53" />);
    expect(screen.queryAllByRole("row", { selected: true })).toEqual([]);
    expect(error).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("2027-W53"));
  });

  it("refuses a day in place of an ISO week, which would be sent as it is", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <Sent>
        <Weeks name="week" value="2026-12-24" />
        <Weeks numbering="locale" names={["a", "b"]} value={{ start: "soon", end: "later" }} />
      </Sent>,
    );
    expect(screen.queryAllByRole("row", { selected: true })).toEqual([]);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("2026-12-24"));
    await userEvent.click(week("Save"));
    expect(document.querySelector("output")).toHaveTextContent("[]");
  });

  it("chooses nothing while it is read-only or disabled", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Weeks readOnly onValueChange={onValueChange} />);
    await userEvent.click(week(/^Week 51/));
    expect(week(/^Week 51/)).toHaveFocus();
    expect(screen.getByRole("grid")).toHaveAttribute("aria-readonly", "true");
    rerender(<Weeks disabled onValueChange={onValueChange} />);
    expect(week(/^Week 51/)).toBeDisabled();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("draws the frame on a server, and the weeks with a value", () => {
    const box = document.createElement("div");
    box.innerHTML = renderToString(<WeekCalendar />);
    expect(box.querySelector("[role=grid]")).toHaveAttribute("aria-busy", "true");
    box.innerHTML = renderToString(<WeekCalendar defaultValue="2026-W52" />);
    expect(box.querySelectorAll("[data-slot=week-calendar-week]")).toHaveLength(5);
  });
});

describe("WeekPicker", () => {
  it("opens at the chosen week, takes another one and closes", async () => {
    const onValueChange = vi.fn();
    const ref = createRef<HTMLDivElement>();
    render(
      <WeekPicker
        ref={ref}
        locale="en-GB"
        defaultValue="2026-W52"
        onValueChange={onValueChange}
        className="w-60"
      />,
    );
    expect(ref.current).toHaveClass("w-60");
    const trigger = week("Week 52, 21–27 December 2026");
    await userEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Choose a week" })).toBeInTheDocument();
    await vi.waitFor(() => expect(focused()).toMatch(/^Week 52.*selected$/));
    await userEvent.keyboard("{ArrowUp}{Enter}");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("2026-W51");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger).toHaveTextContent("Week 51, 14–20 December 2026");
    expect(trigger).toHaveFocus();
  });

  it("keeps the week that is pressed again", async () => {
    const onValueChange = vi.fn();
    render(<Picker defaultValue="2026-W52" defaultOpen onValueChange={onValueChange} />);
    await userEvent.click(week(/^Week 52.*selected$/));
    expect(onValueChange).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("is named by its Field, checked, sent and reset with the form", async () => {
    const user = userEvent.setup();
    render(
      <Sent>
        <Field name="week">
          <FieldLabel>Week of the report</FieldLabel>
          <Picker required />
          <FieldError />
        </Field>
      </Sent>,
    );
    const trigger = week("Week of the report Choose a week");
    await user.click(week("Save"));
    await vi.waitFor(() => expect(trigger).toHaveFocus());
    expect(trigger).toHaveAttribute("data-invalid");
    expect(trigger).toHaveAccessibleDescription();
    await user.click(trigger);
    await user.click(week(/^Week 50/));
    await vi.waitFor(() => expect(trigger).toHaveFocus());
    await user.click(week("Save"));
    expect(screen.getByRole("status")).toHaveTextContent('[["week","2026-W50"]]');
    await user.click(week("Reset"));
    await vi.waitFor(() => expect(trigger).toHaveTextContent("Choose a week"));
  });

  it("sends the two ends of the locale's weeks under two names", async () => {
    render(
      <Sent>
        <WeekPicker
          numbering="locale"
          locale="en-US"
          names={["from", "to"]}
          defaultValue={{ start: "2026-12-20", end: "2026-12-26" }}
        >
          <WeekPickerTrigger aria-label="Payroll week" />
          <WeekPickerContent />
        </WeekPicker>
      </Sent>,
    );
    expect(week("Payroll week, December 20–26, 2026")).toBeInTheDocument();
    await userEvent.click(week("Save"));
    expect(screen.getByRole("status")).toHaveTextContent(
      '[["from","2026-12-20"],["to","2026-12-26"]]',
    );
  });

  it("sends the week that is shown when its end is missing", async () => {
    render(
      <Sent>
        <Picker
          {...{ numbering: "locale", names: ["from", "to"], required: true }}
          defaultValue={{ start: "2026-12-21", end: null }}
        />
      </Sent>,
    );
    await userEvent.click(week("Save"));
    expect(screen.getByRole("status")).toHaveTextContent(
      '[["from","2026-12-21"],["to","2026-12-27"]]',
    );
  });

  it("opens nothing while it is read-only or disabled", async () => {
    const { rerender } = render(<Picker readOnly defaultValue="2026-W52" />);
    await userEvent.click(week(/^Week 52/));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(week(/^Week 52/)).toHaveFocus();
    rerender(<Picker disabled defaultValue="2026-W52" />);
    expect(week(/^Week 52/)).toBeDisabled();
  });

  it("speaks other words", async () => {
    const labels = {
      chooseWeek: "Woche wählen",
      week: (number: number) => `KW ${number}`,
      selected: "gewählt",
      weekColumn: "KW",
    };
    render(<Picker locale="de" defaultOpen defaultValue="2026-W52" labels={labels} />);
    expect(screen.getByRole("dialog", { name: "Woche wählen" })).toBeInTheDocument();
    expect(chosen()[0]).toMatch(/^KW 52, 21\.–27\. Dezember 2026, .*gewählt$/);
  });
});
