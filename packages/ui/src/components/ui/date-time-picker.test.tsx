import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type FormEvent, type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  DateTimePicker,
  DateTimePickerContent,
  type DateTimePickerContentProps,
  DateTimePickerField,
  type DateTimePickerFieldProps,
  type DateTimePickerProps,
  DateTimePickerTrigger,
  type DateTimePickerTriggerProps,
} from "./date-time-picker.js";
import { Field, FieldError, FieldLabel, type FieldProps } from "./field.js";
import { Form } from "./form.js";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-10T12:07:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

interface SceneProps extends DateTimePickerProps {
  field?: FieldProps;
  parts?: DateTimePickerFieldProps;
  content?: DateTimePickerContentProps;
}

function Typed({ field, parts, content, ...props }: SceneProps) {
  return (
    <Field {...field}>
      <FieldLabel>Publish</FieldLabel>
      <DateTimePicker locale="en-GB" {...props}>
        <DateTimePickerField {...parts} />
        <DateTimePickerContent {...content} />
      </DateTimePicker>
      <FieldError />
    </Field>
  );
}

function Pressed({
  button,
  ...props
}: DateTimePickerProps & { button?: DateTimePickerTriggerProps }) {
  return (
    <Field>
      <FieldLabel>Publish</FieldLabel>
      <DateTimePicker locale="en-GB" {...props}>
        <DateTimePickerTrigger {...button} />
        <DateTimePickerContent />
      </DateTimePicker>
      <FieldError />
    </Field>
  );
}

function Inline({ content, ...props }: SceneProps) {
  return (
    <Field>
      <FieldLabel>Publish</FieldLabel>
      <DateTimePicker locale="en-GB" {...props}>
        <DateTimePickerContent {...(content as object)} inline />
      </DateTimePicker>
      <FieldError />
    </Field>
  );
}

function Sent({ children, errors }: { children: ReactNode; errors?: Record<string, string> }) {
  const [sent, setSent] = useState<string>();
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(JSON.stringify([...new FormData(event.currentTarget)]));
  };
  return (
    <Form onSubmit={send} errors={errors}>
      {children}
      <button type="submit">Save</button>
      <button type="reset">Reset</button>
      <output>{sent}</output>
    </Form>
  );
}

const texts = () =>
  screen.getAllByRole("spinbutton").map((input) => (input as HTMLInputElement).value || "-");
const part = (name: string) => screen.getByRole("spinbutton", { name });
const day = (name: RegExp) => screen.getByRole("button", { name });
const time = (name: string) => screen.getByRole("option", { name });
const off = () =>
  screen
    .getAllByRole("option")
    .filter((option) => option.getAttribute("aria-disabled") === "true")
    .map((option) => option.textContent?.trim());
const opener = () => screen.getByRole("button", { name: /^(Choose|Change) date and time/ });
const dialog = () => screen.findByRole("dialog", { name: "Choose date and time" });
const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
const user = () => userEvent.setup();
const zoneText = () => document.querySelector("[data-slot=date-time-picker-zone]")?.textContent;

describe("the panel", () => {
  it("gives a whole value after the day is pressed, and closes after the time", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Typed onValueChange={onValueChange} />);
    await at.click(opener());
    await dialog();
    await at.click(day(/24 December 2026/));
    expect(onValueChange).toHaveBeenLastCalledWith("2026-12-24T09:00");
    expect(texts()).toEqual(["24", "12", "2026", "09", "00"]);
    // Open still, for the time.
    expect(screen.getByRole("listbox", { name: "Times on 24 December 2026" })).toBeVisible();
    await expectNoA11yViolations(document.body);
    await at.click(time("14:30"));
    expect(onValueChange).toHaveBeenLastCalledWith("2026-12-24T14:30");
    expect(onValueChange).toHaveBeenCalledTimes(2);
    await closed();
  });

  it("begins today at the next step from now, and keeps the time for another day", async () => {
    const onValueChange = vi.fn();
    render(<Inline onValueChange={onValueChange} />);
    await userEvent.click(day(/10 December 2026/));
    const [first] = onValueChange.mock.lastCall ?? [];
    expect(first).toMatch(/^2026-12-10T\d\d:(00|15|30|45)$/);
    await userEvent.click(time("16:45"));
    await userEvent.click(day(/11 December 2026/));
    expect(onValueChange).toHaveBeenLastCalledWith("2026-12-11T16:45");
  });

  it("takes the time first as well, and is done when a chosen time is pressed again", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Typed onValueChange={onValueChange} />);
    await at.click(opener());
    await dialog();
    await at.click(time("14:30"));
    expect(onValueChange).not.toHaveBeenCalled();
    await at.click(day(/24 December 2026/));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("2026-12-24T14:30");
    await at.click(time("14:30"));
    await closed();
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it("switches off only the hours before min on min's day", async () => {
    render(
      <Inline
        min="2026-12-24T14:30"
        max="2026-12-28T10:00"
        defaultValue="2026-12-24T15:00"
        content={{ times: "columns" }}
        locale="en-GB"
      />,
    );
    expect(day(/23 December 2026/)).toHaveAttribute("aria-disabled", "true");
    expect(off()).toEqual(
      ["00", "01", "02", "03", "04", "05", "06", "07", "08", "09"].concat(["10", "11", "12", "13"]),
    );
    await userEvent.click(day(/25 December 2026/));
    expect(off()).toEqual([]);
    // The time is beyond the last one of that day, and gives way.
    await userEvent.click(day(/28 December 2026/));
    expect(screen.getByRole("option", { name: "10", selected: true })).toBeVisible();
  });

  it("begins the list of min's day at min", () => {
    render(<Inline min="2026-12-24T14:20" defaultValue="2026-12-24T15:00" />);
    expect(screen.getAllByRole("option")[0]).toHaveTextContent("14:30");
  });

  it("asks for a time together with its day", async () => {
    const isTimeDisabled = (at: string, date: string) => date === "2026-12-24" && at >= "13:00";
    const onValueChange = vi.fn();
    render(
      <Inline
        isTimeDisabled={isTimeDisabled}
        defaultValue="2026-12-25T15:00"
        onValueChange={onValueChange}
      />,
    );
    expect(off()).toEqual([]);
    await userEvent.click(day(/24 December 2026/));
    expect(onValueChange).toHaveBeenLastCalledWith("2026-12-24T12:45");
    expect(off()[0]).toBe("13:00");
    await userEvent.click(time("13:00"));
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it("waits with a day on which no time is free", async () => {
    const onValueChange = vi.fn();
    render(
      <Inline
        name="at"
        isTimeDisabled={(_, date) => date === "2026-12-24"}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(day(/24 December 2026/));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(day(/24 December 2026, selected/)).toBeVisible();
    await userEvent.click(day(/25 December 2026/));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("2026-12-25T09:00");
  });

  it("has columns below 15 minutes and with seconds, which stay open until Enter", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(
      <Typed
        granularity="second"
        defaultValue="2026-12-24T14:30:05"
        onValueChange={onValueChange}
      />,
    );
    expect(texts()).toEqual(["24", "12", "2026", "14", "30", "05"]);
    await at.click(opener());
    const panel = await dialog();
    const [hours] = within(panel).getAllByRole("listbox");
    await at.click(within(hours as HTMLElement).getByRole("option", { name: "16" }));
    expect(onValueChange).toHaveBeenLastCalledWith("2026-12-24T16:30:05");
    expect(screen.getByRole("dialog")).toBeVisible();
    await at.keyboard("{Enter}");
    await closed();
  });

  it("takes now, cut to the step, and empties", async () => {
    const onValueChange = vi.fn();
    render(<Inline timeZone="Europe/Berlin" onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Now" }));
    expect(onValueChange).toHaveBeenLastCalledWith("2026-12-10T12:00:00Z");
    expect(time("13:00")).toHaveAttribute("aria-selected", "true");
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole("button", { name: "Clear" })).toHaveFocus();
  });

  it("drops what wasn't applied", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Pressed needsConfirm defaultValue="2026-12-24T14:30" onValueChange={onValueChange} />);
    const trigger = screen.getByRole("combobox", { name: "Publish" });
    expect(trigger).toHaveTextContent("24 Dec 2026, 14:30");
    await at.click(trigger);
    await dialog();
    await at.click(day(/25 December 2026/));
    await at.click(screen.getByRole("button", { name: "Cancel" }));
    await closed();
    expect(onValueChange).not.toHaveBeenCalled();
    await at.click(trigger);
    await dialog();
    await at.click(day(/26 December 2026/));
    await at.click(time("15:00"));
    await at.click(screen.getByRole("button", { name: "Apply" }));
    await closed();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("2026-12-26T15:00");
  });

  it("changes nothing while it is read-only or disabled", async () => {
    const onValueChange = vi.fn();
    const props = { defaultValue: "2026-12-24T14:30", onValueChange };
    const { rerender } = render(<Inline {...props} readOnly />);
    const press = async () => {
      await userEvent.click(day(/25 December 2026/));
      await userEvent.click(time("15:00"), { pointerEventsCheck: 0 });
    };
    await press();
    expect(screen.getByRole("button", { name: "Now" })).toBeDisabled();
    rerender(<Inline {...props} disabled />);
    await press();
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("the field", () => {
  it("gives the typed date and time once they are whole", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Typed onValueChange={onValueChange} />);
    await at.click(part("day"));
    await at.keyboard("241220261430");
    expect(onValueChange).toHaveBeenLastCalledWith("2026-12-24T14:30");
    expect(opener()).toHaveAccessibleName(
      "Change date and time, Thursday, 24 December 2026 at 14:30",
    );
  });

  it.each([
    ["too early", { min: "2026-12-25T09:00" }, "Enter 25 December 2026 at 09:00 or later."],
    ["too late", { max: "2026-12-23" }, "Enter 23 December 2026 at 23:59 or earlier."],
    ["on a day that is taken", { isDateDisabled: ["2026-12-24"] }, "This date isn't available."],
    ["at a time that is taken", { isTimeDisabled: () => true }, "This time isn't available."],
  ])("says that a date is %s", async (_, props, message) => {
    const at = user();
    const onInvalid = vi.fn();
    render(<Typed {...props} field={{ validationMode: "onBlur" }} parts={{ onInvalid }} />);
    await at.click(part("day"));
    await at.keyboard("241220261430");
    await at.click(document.body);
    expect(await screen.findByText(message)).toBeVisible();
    expect(onInvalid).toHaveBeenCalledOnce();
  });

  it("says what is missing, and marks itself without a Field", async () => {
    const at = user();
    const { container } = render(
      <DateTimePicker locale="en-GB">
        <DateTimePickerField aria-label="Publish" />
        <DateTimePickerContent />
      </DateTimePicker>,
    );
    await at.click(part("day"));
    await at.keyboard("24122026");
    await at.click(document.body);
    await waitFor(() => expect(part("day")).toHaveAttribute("aria-invalid", "true"));
    expect(screen.getByRole("group", { name: "Publish" })).toHaveAttribute("data-invalid");
    await expectNoA11yViolations(container);
  });

  it("is emptied by its button", async () => {
    const onValueChange = vi.fn();
    render(
      <Typed
        defaultValue="2026-12-24T14:30"
        parts={{ clearable: true }}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null);
    expect(texts()).toEqual(["-", "-", "-", "-", "-"]);
    expect(part("day")).toHaveFocus();
  });

  it("writes in its language, with the user's own words", () => {
    render(
      <Typed
        locale="de-DE"
        defaultValue="2026-12-24T14:30"
        labels={{ change: (text) => `Ändern: ${text}` }}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Ändern: Donnerstag, 24. Dezember 2026 um 14:30" }),
    ).toBeVisible();
  });
});

describe("with a time zone", () => {
  const berlin = { timeZone: "Europe/Berlin" } as const;

  it("shows a moment on the clock there, names the zone, and gives moments", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Typed {...berlin} defaultValue="2026-12-24T14:30:00Z" onValueChange={onValueChange} />);
    expect(texts()).toEqual(["24", "12", "2026", "15", "30"]);
    expect(zoneText()).toBe("CET");
    await at.click(part("day"));
    await at.keyboard("01072027");
    expect(onValueChange).toHaveBeenLastCalledWith("2027-07-01T13:30:00Z");
    expect(zoneText()).toBe("CEST");
  });

  it("offers 02:30 twice when clocks go back, as two moments", async () => {
    const onValueChange = vi.fn();
    render(
      <Inline {...berlin} defaultValue="2026-10-25T08:00:00Z" onValueChange={onValueChange} />,
    );
    expect(screen.queryByRole("radio")).toBeNull();
    await userEvent.click(time("02:30"));
    expect(onValueChange).toHaveBeenLastCalledWith("2026-10-25T00:30:00Z");
    const later = screen.getByRole("radio", { name: "02:30 (GMT+1)" });
    expect(screen.getByRole("radio", { name: "02:30 (GMT+2)" })).toBeChecked();
    await userEvent.click(later);
    expect(onValueChange).toHaveBeenLastCalledWith("2026-10-25T01:30:00Z");
    expect(later).toBeChecked();
    // Another minute of the same hour stays the later one.
    await userEvent.click(time("02:45"));
    expect(onValueChange).toHaveBeenLastCalledWith("2026-10-25T01:45:00Z");
  });

  it("stays open for the choice between the two, and shows the offset in the field", async () => {
    const at = user();
    render(<Typed {...berlin} defaultValue="2026-10-25T08:00:00Z" />);
    await at.click(opener());
    await dialog();
    await at.click(time("02:30"));
    expect(zoneText()).toBe("GMT+2");
    await at.click(screen.getByRole("radio", { name: "02:30 (GMT+1)" }));
    expect(zoneText()).toBe("GMT+1");
    await at.click(screen.getByRole("button", { name: "Done" }));
    await closed();
  });

  it("moves a typed time that does not exist and says so", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Typed {...berlin} onValueChange={onValueChange} />);
    await at.click(part("day"));
    await at.keyboard("290320260230");
    expect(onValueChange).toHaveBeenLastCalledWith("2026-03-29T01:30:00Z");
    // It isn't changed under one's hands.
    expect(texts()).toEqual(["29", "03", "2026", "02", "30"]);
    await at.click(document.body);
    expect(texts()).toEqual(["29", "03", "2026", "03", "30"]);
    const said = "02:30 doesn't exist on this day, as the clocks go forward. It is 03:30 now.";
    expect(document.querySelector("p")).toHaveTextContent(said);
    await waitFor(() => expect(screen.getAllByText(said)).toHaveLength(2));
    await at.click(part("hour"));
    await at.keyboard("05");
    expect(document.querySelector("p")).toBeNull();
  });

  it("can't be given a time that does not exist in the panel", () => {
    render(<Inline {...berlin} defaultValue="2026-03-29T08:00:00Z" />);
    expect(off()).toEqual(["02:00", "02:15", "02:30", "02:45"]);
  });

  it("keeps the clock's time when the zone changes, or the moment", async () => {
    const at = user();
    const onValueChange = vi.fn();
    const onTimeZoneChange = vi.fn();
    const props = {
      defaultTimeZone: "Europe/Berlin",
      showTimeZoneSelect: true,
      defaultValue: "2026-12-24T14:30:00Z",
      onValueChange,
      onTimeZoneChange,
    };
    const choose = async () => {
      const select = screen.getByRole("combobox", { name: "Time zone" });
      await at.click(select);
      await at.keyboard("Tokyo");
      await at.click(await screen.findByRole("option", { name: /Tokyo/ }));
    };
    const { unmount } = render(<Inline {...props} />);
    await choose();
    expect(onTimeZoneChange).toHaveBeenCalledExactlyOnceWith("Asia/Tokyo");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("2026-12-24T06:30:00Z");
    expect(screen.getByRole("option", { name: "15:30", selected: true })).toBeInTheDocument();
    unmount();
    onValueChange.mockClear();
    render(<Inline {...props} keepWallTime={false} />);
    await choose();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("option", { name: "23:30", selected: true })).toBeInTheDocument();
  }, 20_000);

  it("refuses a value without a zone when it has one, and the other way round", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { rerender } = render(<Typed {...berlin} value="2026-12-24T14:30" />);
    expect(texts()).toEqual(["-", "-", "-", "-", "-"]);
    expect(error.mock.calls.flat().join()).toContain('can\'t take the value "2026-12-24T14:30"');
    error.mockClear();
    rerender(<Typed value="2026-12-24T14:30:00Z" min="2026-12-01" />);
    expect(texts()).toEqual(["-", "-", "-", "-", "-"]);
    expect(error.mock.calls.flat().join()).toContain("set `timeZone`");
  });
});

describe("in a form", () => {
  it("sends the moment and not what the clock shows, under the Field's name", async () => {
    const at = user();
    render(
      <Sent>
        <Typed
          field={{ name: "publish" }}
          timeZone="Europe/Berlin"
          defaultValue="2026-12-24T14:30:00Z"
        />
      </Sent>,
    );
    const save = screen.getByRole("button", { name: "Save" });
    await at.click(save);
    expect(document.querySelector("output")).toHaveTextContent(
      '[["publish","2026-12-24T14:30:00Z"]]',
    );
    await at.click(part("hour"));
    await at.keyboard("17");
    await at.click(save);
    expect(document.querySelector("output")).toHaveTextContent(
      '[["publish","2026-12-24T16:30:00Z"]]',
    );
    await at.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(texts()).toEqual(["24", "12", "2026", "15", "30"]));
  });

  it.each([
    ["field", Typed],
    ["button", Pressed],
    ["panel in the page", Inline],
  ])("refuses an empty value as a %s, and shows a server's error", async (_, Control) => {
    const at = user();
    const { rerender } = render(
      <Sent>
        <Control name="publish" required />
      </Sent>,
    );
    await at.click(screen.getByRole("button", { name: "Save" }));
    expect(document.querySelector("output")).toBeEmptyDOMElement();
    await waitFor(() =>
      expect(document.querySelector("[data-slot=field-error]")).toBeInTheDocument(),
    );
    rerender(
      <Sent>
        <Control name="publish" required value="2026-12-24T14:30" />
      </Sent>,
    );
    await at.click(screen.getByRole("button", { name: "Save" }));
    expect(document.querySelector("output")).toHaveTextContent('[["publish","2026-12-24T14:30"]]');
  });
});

it("is whole in the server's HTML", () => {
  const html = renderToString(
    <>
      <Typed timeZone="Europe/Berlin" defaultValue="2026-12-24T14:30:00Z" />
      <Inline defaultValue="2026-12-24T14:30" />
    </>,
  );
  expect(html).toContain('value="15"');
  expect(html).toContain("14:30");
});
