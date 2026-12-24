import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import {
  TimePicker,
  TimePickerColumns,
  TimePickerContent,
  TimePickerField,
  TimePickerList,
  type TimePickerProps,
  TimePickerTrigger,
} from "./time-picker.js";

const now = "2026-12-24T09:50:00Z";
vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });

const Picker = ({ children, ...props }: TimePickerProps) => (
  <TimePicker locale="en-GB" timeZone="UTC" now={now} {...props}>
    {children ?? (
      <>
        <TimePickerField />
        <TimePickerContent />
      </>
    )}
  </TimePicker>
);
/** The times in the page, without a popup around them. */
const Times = (props: TimePickerProps) => (
  <Picker {...props}>{props.children ?? <TimePickerList />}</Picker>
);
const Columns = (props: TimePickerProps) => (
  <Times {...props}>
    <TimePickerColumns />
  </Times>
);
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const option = (name: string | RegExp) => screen.getByRole("option", { name });
const times = () => screen.getAllByRole("option").map((one) => (one as HTMLElement).dataset.value);
const active = () => document.activeElement?.textContent;
const column = (name: string) => within(screen.getByRole("listbox", { name }));

describe("the list", () => {
  it("opens at the chosen time, and closes on a pick", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Picker defaultValue="14:30" onValueChange={onValueChange} />);
    await user.click(button("Change time, 14:30"));
    await waitFor(() => expect(option("14:30")).toHaveFocus());
    expect(option("14:30")).toHaveAttribute("aria-selected", "true");
    await user.click(option("15:15"));
    expect(onValueChange.mock.calls).toEqual([["15:15"]]);
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(button("Change time, 15:15")).toHaveFocus();
  });

  it("opens at the next time from now when none is chosen", async () => {
    const user = userEvent.setup();
    render(<Picker />);
    await user.click(button("Choose a time"));
    await waitFor(() => expect(option("10:00")).toHaveFocus());
    expect(document.querySelector("[data-slot=time-picker-now]")?.closest("[role=option]")).toBe(
      option("10:00"),
    );
  });

  it("goes to 14:00 when 14 is typed", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Times onValueChange={onValueChange} />);
    act(() => option("09:00").focus());
    await user.keyboard("14");
    expect(option("14:00")).toHaveFocus();
    await user.keyboard("30{Enter}");
    expect(onValueChange.mock.calls).toEqual([["14:30"]]);
    await user.keyboard("{Home}8{ArrowDown} ");
    expect(onValueChange).toHaveBeenLastCalledWith("08:15");
  });

  it("lists a night in its order, and stops at the limits", () => {
    const { rerender } = render(<Times min="22:00" max="01:00" step={60} />);
    expect(times()).toEqual(["22:00", "23:00", "00:00", "01:00"]);
    rerender(<Times min="08:10" max="09:00" />);
    expect(times()).toEqual(["08:15", "08:30", "08:45", "09:00"]);
    rerender(<Times min="23:20" />);
    expect(times()).toEqual(["23:30", "23:45"]);
    rerender(<Times />);
    expect(times()).toHaveLength(96);
  });

  it("says so when the limits leave nothing", async () => {
    const user = userEvent.setup();
    render(<Picker min="23:50" />);
    await user.click(button("Choose a time"));
    expect(await screen.findByText("No times available.")).toBeVisible();
  });

  it("writes how long it is from a start, also past midnight", () => {
    const list = (max?: string) => (
      <Times step={30} max={max}>
        <TimePickerList durationFrom="22:40" />
      </Times>
    );
    const { rerender } = render(list());
    expect(times().slice(0, 4)).toEqual(["23:10", "23:40", "00:10", "00:40"]);
    expect(times()).toHaveLength(47);
    expect(option("00:10, 1 hr 30 mins")).toHaveTextContent("00:10 1 hr 30 mins");
    rerender(list("00:15"));
    expect(times()).toEqual(["23:10", "23:40", "00:10"]);
  });

  it("begins at the first time allowed when the start lies before it", () => {
    const list = (min: string, max?: string) => (
      <Times step={30} min={min} max={max}>
        <TimePickerList durationFrom="09:00" />
      </Times>
    );
    const { rerender } = render(list("10:00", "11:00"));
    expect(times()).toEqual(["10:00", "10:30", "11:00"]);
    expect(option("10:00, 1 hr")).toBeVisible();
    rerender(list("22:30", "00:00"));
    expect(times()).toEqual(["22:30", "23:00", "23:30", "00:00"]);
  });

  it("opens at the next time that isn't ruled out", async () => {
    const user = userEvent.setup();
    render(<Picker isTimeDisabled={(time) => time < "11:00"} />);
    await user.click(button("Choose a time"));
    await waitFor(() => expect(option("11:00")).toHaveFocus());
  });

  it("switches off what is ruled out, and says what is said of a time", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Times
        min="12:00"
        max="13:00"
        isTimeDisabled={(time) => time === "12:30"}
        onValueChange={onValueChange}
      >
        <TimePickerList
          getTimeDescription={(time) => (time === "12:15" ? "2 tables" : undefined)}
        />
      </Times>,
    );
    expect(option("12:15, 2 tables")).toBeVisible();
    expect(option("12:30")).toHaveAttribute("aria-disabled", "true");
    await user.click(option("12:30"));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("warns of a list that is too long", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Times step={1} min="08:00" max="14:00" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("361 times"));
    warn.mockRestore();
  });

  it("has no faults for axe", async () => {
    const { container } = render(<Times value="09:15" min="09:00" max="11:00" />);
    await expectNoA11yViolations(container);
  });
});

describe("the field", () => {
  const part = (name: string) => screen.getByRole("spinbutton", { name }) as HTMLInputElement;

  it("keeps a typed time between two steps, and marks none in the list", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Picker onValueChange={onValueChange} />);
    await user.click(part("hour"));
    await user.keyboard("1407");
    expect(onValueChange).toHaveBeenLastCalledWith("14:07");
    await user.click(button("Change time, 14:07"));
    await waitFor(() => expect(option("14:00")).toHaveFocus());
    expect(screen.queryByRole("option", { selected: true })).toBeNull();
  });

  it("goes on taking keys while the list is open", async () => {
    const user = userEvent.setup();
    render(<Picker defaultValue="09:00" />);
    await user.click(part("hour"));
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    await waitFor(() => expect(option("09:00")).toHaveFocus());
    await user.click(part("hour"));
    await user.keyboard("1630");
    expect(option("16:30")).toHaveAttribute("aria-selected", "true");
  });

  it("says why a typed time can't be taken", async () => {
    const user = userEvent.setup();
    const onInvalid = vi.fn();
    render(
      <Field validationMode="onBlur">
        <FieldLabel>Table for</FieldLabel>
        <Picker min="12:00" max="22:00" isTimeDisabled={(time) => time < "18:00" && time > "14:00"}>
          <TimePickerField strictStep onInvalid={onInvalid} />
        </Picker>
        <FieldError />
      </Field>,
    );
    for (const [keys, reason, text] of [
      ["1500", "unavailable", "This time isn't available."],
      ["1100", "too-early", "Enter 12:00 or later."],
      ["1810", "step", "Enter a time in steps of 15 minutes."],
    ] as const) {
      await user.click(part("hour"));
      await user.keyboard(keys);
      await user.click(document.body);
      expect(await screen.findByText(text)).toBeVisible();
      expect(onInvalid).toHaveBeenLastCalledWith(reason);
    }
  });
});

describe("the columns", () => {
  it("give a time after one press on an hour", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Columns step={5} onValueChange={onValueChange} />);
    await user.click(column("hour").getByRole("option", { name: "14" }));
    expect(onValueChange.mock.calls).toEqual([["14:00"]]);
    await user.click(column("minute").getByRole("option", { name: "25" }));
    expect(onValueChange).toHaveBeenLastCalledWith("14:25");
  });

  it("wait for the hour when the minute comes first", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Columns step={5} onValueChange={onValueChange} />);
    await user.click(column("minute").getByRole("option", { name: "40" }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(column("minute").getByRole("option", { selected: true })).toHaveTextContent("40");
    await user.click(column("hour").getByRole("option", { name: "08" }));
    expect(onValueChange.mock.calls).toEqual([["08:40"]]);
  });

  it("move a minute that isn't free to the nearest that is", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Columns
        step={10}
        min="08:30"
        max="17:20"
        defaultValue="12:50"
        isTimeDisabled={(time) => time.startsWith("13")}
        onValueChange={onValueChange}
      />,
    );
    expect(column("hour").getByRole("option", { name: "13" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await user.click(column("hour").getByRole("option", { name: "17" }));
    expect(onValueChange).toHaveBeenLastCalledWith("17:20");
    await user.click(column("hour").getByRole("option", { name: "08" }));
    expect(onValueChange).toHaveBeenLastCalledWith("08:30");
  });

  it("choose with up and down, and change places with left and right", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Columns step={5} defaultValue="09:07" onValueChange={onValueChange} />);
    act(() => column("hour").getByRole("option", { name: "09" }).focus());
    await user.keyboard("{ArrowDown}");
    // The minute between two steps stays.
    expect(onValueChange).toHaveBeenLastCalledWith("10:07");
    await user.keyboard("{ArrowRight}");
    expect(active()).toBe("05");
    await user.keyboard("{ArrowDown}");
    expect(onValueChange).toHaveBeenLastCalledWith("10:10");
    await user.keyboard("{ArrowLeft}");
    expect(active()).toBe("10");
  });

  it("leave the browser's own keys alone, and hold nothing when they are read-only", async () => {
    const user = userEvent.setup();
    render(<Columns step={5} readOnly />);
    act(() => column("hour").getByRole("option", { name: "09" }).focus());
    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
    expect(active()).toBe("09");
    await user.click(column("minute").getByRole("option", { name: "40" }));
    expect(screen.queryByRole("option", { selected: true })).toBeNull();
  });

  it("have AM and PM on a clock to 12", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Columns locale="en-US" step={5} max="20:00" onValueChange={onValueChange} />);
    const hours = () =>
      column("hour")
        .getAllByRole("option")
        .map((one) => one.textContent);
    expect(hours().slice(0, 2)).toEqual(["12", "01"]);
    await user.click(column("AM/PM").getByRole("option", { name: "PM" }));
    await user.click(column("hour").getByRole("option", { name: "12" }));
    expect(onValueChange).toHaveBeenLastCalledWith("12:00");
    await user.click(column("AM/PM").getByRole("option", { name: "AM" }));
    expect(onValueChange).toHaveBeenLastCalledWith("00:00");
    await user.click(column("hour").getByRole("option", { name: "10" }));
    // 22:00 is too late, and 20:00 is the nearest hour of the evening.
    await user.click(column("AM/PM").getByRole("option", { name: "PM" }));
    expect(onValueChange).toHaveBeenLastCalledWith("20:00");
  });

  it("go to the second", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Columns granularity="second" step={1} onValueChange={onValueChange} />);
    await user.click(column("hour").getByRole("option", { name: "07" }));
    await user.click(column("second").getByRole("option", { name: "42" }));
    expect(onValueChange.mock.calls).toEqual([["07:00:00"], ["07:00:42"]]);
  });

  it("stay open until Enter, and come by themselves with small steps", async () => {
    const user = userEvent.setup();
    const { baseElement } = render(<Picker step={5} defaultValue="09:00" />);
    await user.click(button("Change time, 09:00"));
    await waitFor(() => expect(active()).toBe("09"));
    await expectNoA11yViolations(baseElement);
    await user.click(column("hour").getByRole("option", { name: "11" }));
    expect(screen.getByRole("dialog", { name: "Choose a time" })).toBeVisible();
    await user.keyboard("{ArrowRight}{ArrowDown}{Enter}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(button("Change time, 11:05")).toHaveFocus();
  });
});

describe("the trigger", () => {
  it("is one control of its form: sent, emptied and reset", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <form>
        <Field name="start">
          <FieldLabel>Starts at</FieldLabel>
          <Picker defaultValue="09:30" locale="en-US">
            <TimePickerTrigger clearable />
            <TimePickerContent />
          </Picker>
        </Field>
        <button type="reset">Again</button>
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    const trigger = screen.getByRole("combobox", { name: "Starts at" });
    expect(trigger).toHaveTextContent("9:30 AM");
    expect(new FormData(form).get("start")).toBe("09:30");
    await user.click(button("Clear Starts at"));
    expect(trigger).not.toHaveTextContent("9:30");
    expect(new FormData(form).get("start")).toBeNull();
    await user.click(button("Again"));
    await waitFor(() => expect(trigger).toHaveTextContent("9:30 AM"));
  });

  it("opens nothing when it is read-only, and is off when it is disabled", async () => {
    const user = userEvent.setup();
    const trigger = (props: TimePickerProps) => (
      <Picker defaultValue="09:30" {...props}>
        <TimePickerTrigger aria-label="Time" />
        <TimePickerContent />
      </Picker>
    );
    const { rerender } = render(trigger({ readOnly: true }));
    await user.click(screen.getByRole("combobox"));
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(trigger({ disabled: true }));
    expect(screen.getByRole("combobox")).toBeDisabled();
  });
});
