import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type FormEvent, type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { DatePresetOption } from "../../lib/date-periods.js";
import { addDays } from "../../lib/date-utils.js";
import {
  DatePicker,
  DatePickerCalendar,
  DatePickerContent,
  DatePickerField,
  type DatePickerFieldProps,
  DatePickerFooter,
  type DatePickerProps,
  DatePickerTrigger,
  type DatePickerTriggerProps,
} from "./date-picker.js";
import { DatePresets } from "./date-presets.js";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./dialog.js";
import { Field, FieldError, FieldLabel, type FieldProps } from "./field.js";
import { Form } from "./form.js";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-10T12:00:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
});

const settings = { locale: "en-GB", timeZone: "UTC" } as const;

function Typed({
  field,
  content,
  parts,
  ...props
}: DatePickerProps & { field?: FieldProps; content?: ReactNode; parts?: DatePickerFieldProps }) {
  return (
    <Field {...field}>
      <FieldLabel>Delivery</FieldLabel>
      <DatePicker {...settings} {...props}>
        <DatePickerField {...parts} />
        <DatePickerContent>{content}</DatePickerContent>
      </DatePicker>
      <FieldError />
    </Field>
  );
}

function Pressed({ button, ...props }: DatePickerProps & { button?: DatePickerTriggerProps }) {
  return (
    <Field>
      <FieldLabel>Delivery</FieldLabel>
      <DatePicker {...settings} {...props}>
        <DatePickerTrigger {...button} />
        <DatePickerContent />
      </DatePicker>
      <FieldError />
    </Field>
  );
}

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

const texts = () =>
  screen.getAllByRole("spinbutton").map((input) => (input as HTMLInputElement).value || "-");
const opener = () => screen.getByRole("button", { name: /^(Choose a|Change) date/ });
const dialog = () => screen.findByRole("dialog", { name: "Choose a date" });
const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
/** In the popup, as the button that opens it names the day too. */
const day = (name: RegExp) =>
  within(screen.getAllByRole("dialog").at(-1) as HTMLElement).getByRole("button", { name });
const user = () => userEvent.setup();

describe("with a field", () => {
  it("fills the field with the pressed day, closes, and gives the focus back to the button", async () => {
    const at = user();
    const onValueChange = vi.fn();
    const { container } = render(<Typed defaultValue="2026-12-24" onValueChange={onValueChange} />);
    expect(opener()).toHaveAccessibleName("Change date, Thursday, 24 December 2026");
    await at.click(opener());
    await dialog();
    // On the chosen day, so that the arrow keys go on from there.
    await waitFor(() => expect(day(/24 December 2026, selected/)).toHaveFocus());
    await expectNoA11yViolations(document.body);
    await at.keyboard("{ArrowRight}{Enter}");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("2026-12-25");
    await closed();
    expect(texts()).toEqual(["25", "12", "2026"]);
    await waitFor(() => expect(opener()).toHaveFocus());
    await expectNoA11yViolations(container);
  });

  it("keeps the chosen day when it is pressed again", async () => {
    const onValueChange = vi.fn();
    render(<Typed defaultValue="2026-12-24" onValueChange={onValueChange} />);
    await userEvent.click(opener());
    await dialog();
    await userEvent.click(day(/24 December/));
    await closed();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(texts()).toEqual(["24", "12", "2026"]);
  });

  it("opens with Alt and Down, and moves the open calendar to a typed date", async () => {
    const at = user();
    render(<Typed />);
    await at.click(screen.getByRole("spinbutton", { name: "day" }));
    await at.keyboard("{Alt>}{ArrowDown}{/Alt}");
    await dialog();
    await waitFor(() => expect(day(/10 December 2026, Today/)).toHaveFocus());
    // A press in the field leaves the calendar open.
    await at.click(screen.getByRole("spinbutton", { name: "day" }));
    await at.keyboard("3042027");
    expect(texts()).toEqual(["30", "4", "2027"].map((text) => text.padStart(2, "0")));
    expect(await screen.findByRole("grid", { name: "April 2027" })).toBeVisible();
    expect(day(/30 April 2027, selected/)).toBeVisible();
  });

  it("closes when the focus goes on from the field, and says then what is wrong", async () => {
    const at = user();
    render(
      <>
        <Typed min="2026-12-05" field={{ validationMode: "onBlur" }} />
        <button type="button">Next</button>
      </>,
    );
    await at.click(screen.getByRole("spinbutton", { name: "day" }));
    await at.keyboard("01122026");
    await at.click(opener());
    await dialog();
    await waitFor(() => expect(day(/10 December 2026, Today/)).toHaveFocus());
    // Looking into the calendar is not leaving the field.
    expect(screen.getByRole("group", { name: "Delivery" })).not.toHaveAttribute("data-invalid");
    await at.click(screen.getByRole("spinbutton", { name: "day" }));
    act(() => screen.getByRole("button", { name: "Next" }).focus());
    await closed();
    await waitFor(() =>
      expect(screen.getByRole("group", { name: "Delivery" })).toHaveAttribute("data-invalid"),
    );
  });

  it("keeps Tab inside the popup", async () => {
    const at = user();
    render(<Typed content={<DatePickerCalendar />} />);
    await at.click(opener());
    await dialog();
    await waitFor(() => expect(day(/10 December 2026, Today/)).toHaveFocus());
    await at.tab();
    expect(day(/Previous month/)).toHaveFocus();
    await at.tab({ shift: true });
    expect(day(/10 December 2026, Today/)).toHaveFocus();
  });

  it("says why a typed date can't be taken, and strikes it out in the calendar", async () => {
    const at = user();
    const christmas = [{ start: "2026-12-24", end: "2026-12-26" }];
    render(<Typed isDateDisabled={christmas} field={{ validationMode: "onBlur" }} />);
    await at.click(screen.getByRole("spinbutton", { name: "day" }));
    await at.keyboard("24122026");
    await at.click(document.body);
    expect(await screen.findByText("This date isn't available.")).toBeVisible();
    await at.click(opener());
    await dialog();
    expect(day(/24 December/)).toHaveAttribute("aria-disabled", "true");
  });

  it("is out of use with its Field", () => {
    render(<Typed field={{ disabled: true }} />);
    expect(opener()).toBeDisabled();
  });

  it("needs no Field", async () => {
    const alone = (disabled = false) => (
      <DatePicker {...settings} defaultValue="2026-12-24" disabled={disabled}>
        <DatePickerField aria-label="Delivery" />
        <DatePickerContent />
      </DatePicker>
    );
    expect(renderToString(alone())).toContain('data-slot="date-picker-button"');
    const { rerender } = render(alone());
    await userEvent.click(opener());
    await dialog();
    await userEvent.keyboard("{Escape}");
    rerender(alone(true));
    expect(opener()).toBeDisabled();
  });

  it("opens a calendar to look at when it is read-only", async () => {
    render(<Typed readOnly defaultValue="2026-12-24" />);
    await userEvent.click(opener());
    await dialog();
    await userEvent.click(day(/25 December/));
    expect(texts()).toEqual(["24", "12", "2026"]);
  });

  it("refuses several days, which nobody can type", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <DatePicker multiple>
          <DatePickerField />
        </DatePicker>,
      ),
    ).toThrow(/DatePickerTrigger/);
  });
});

describe("with a confirmation", () => {
  it("changes nothing before Apply, and drops the draft on Escape and Cancel", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Typed needsConfirm defaultValue="2026-12-24" onValueChange={onValueChange} />);
    for (const leave of [
      () => at.keyboard("{Escape}"),
      () => at.click(screen.getByRole("button", { name: "Cancel" })),
    ]) {
      await at.click(opener());
      await dialog();
      await at.click(day(/30 December/));
      expect(day(/30 December 2026, selected/)).toBeVisible();
      await leave();
      await closed();
      expect(onValueChange).not.toHaveBeenCalled();
    }
    await at.click(opener());
    await dialog();
    expect(day(/24 December 2026, selected/)).toBeVisible();
    await at.click(day(/30 December/));
    await at.click(screen.getByRole("button", { name: "Apply" }));
    await closed();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("2026-12-30");
    expect(texts()).toEqual(["30", "12", "2026"]);
  });
});

it("closes itself and not the dialog around it on Escape", async () => {
  const at = user();
  render(
    <Dialog>
      <DialogTrigger>Edit order</DialogTrigger>
      <DialogContent>
        <DialogTitle>Order</DialogTitle>
        <Typed />
      </DialogContent>
    </Dialog>,
  );
  await at.click(screen.getByRole("button", { name: "Edit order" }));
  await at.click(await screen.findByRole("button", { name: "Choose a date" }));
  await dialog();
  await at.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Choose a date" })).toBeNull());
  expect(screen.getByRole("dialog", { name: "Order" })).toBeVisible();
});

describe("in a form", () => {
  it("submits what was chosen, and goes back to its default and closes when the form resets", async () => {
    const at = user();
    render(
      <Sent>
        <Typed name="delivery" defaultValue="2026-12-24" />
      </Sent>,
    );
    await at.click(opener());
    await dialog();
    await at.click(day(/30 December/));
    await closed();
    await at.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText('[["delivery","2026-12-30"]]')).toBeVisible();
    await at.click(opener());
    await dialog();
    act(() => (document.querySelector("form") as HTMLFormElement).reset());
    await closed();
    expect(texts()).toEqual(["24", "12", "2026"]);
  });

  it("asks for a day on the button, and leads to it", async () => {
    const at = user();
    render(
      <Sent>
        <Pressed name="delivery" required />
      </Sent>,
    );
    await at.click(screen.getByRole("button", { name: "Save" }));
    const trigger = screen.getByRole("combobox", { name: "Delivery" });
    await waitFor(() => expect(trigger).toHaveAttribute("aria-invalid", "true"));
    expect(trigger).toHaveFocus();
    await at.click(trigger);
    await dialog();
    await at.click(day(/30 December/));
    await closed();
    await at.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText('[["delivery","2026-12-30"]]')).toBeVisible();
  });
});

describe("with a button", () => {
  it("shows the day, and is named by its Field or by itself", async () => {
    const { container, rerender } = render(<Pressed defaultValue="2026-12-24" />);
    expect(screen.getByRole("combobox", { name: "Delivery" })).toHaveTextContent("24 Dec 2026");
    await expectNoA11yViolations(container);
    rerender(
      <DatePicker {...settings}>
        <DatePickerTrigger placeholder="Any day" />
      </DatePicker>,
    );
    const alone = screen.getByRole("combobox", { name: "Choose a date" });
    expect(alone).toHaveAccessibleDescription("Any day");
  });

  it("stays open while several days are chosen, writes them out, and submits each", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(
      <Sent>
        <Pressed
          multiple
          name="off"
          defaultValue={["2026-12-04", "2026-12-07"]}
          onValueChange={onValueChange}
        />
      </Sent>,
    );
    const trigger = screen.getByRole("combobox", { name: "Delivery" });
    expect(trigger).toHaveTextContent("2 days: 4 Dec and 7 Dec");
    await at.click(trigger);
    await screen.findByRole("dialog", { name: "Choose dates" });
    await at.click(day(/ 9 December/));
    await at.click(day(/^Monday, 7 December/));
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(onValueChange.mock.calls).toEqual([
      [["2026-12-04", "2026-12-07", "2026-12-09"]],
      [["2026-12-04", "2026-12-09"]],
    ]);
    await at.keyboard("{Escape}");
    await closed();
    await at.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText('[["off","2026-12-04"],["off","2026-12-09"]]')).toBeVisible();
  });

  it("counts the days it has no room for", () => {
    const days = Array.from({ length: 8 }, (_, i) => `2026-12-0${i + 1}`);
    render(<Pressed multiple defaultValue={days} />);
    expect(screen.getByRole("combobox")).toHaveTextContent(
      "8 days: 1 Dec, 2 Dec, 3 Dec and 5 more",
    );
  });

  it("is emptied by its clear button", async () => {
    const onValueChange = vi.fn();
    render(
      <Pressed
        defaultValue="2026-12-24"
        onValueChange={onValueChange}
        button={{ clearable: true }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /^Clear/ }));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null);
    expect(screen.getByRole("combobox")).toHaveFocus();
  });

  it("opens a calendar to look at when it is read-only", async () => {
    render(<Pressed readOnly defaultValue="2026-12-24" />);
    await userEvent.click(screen.getByRole("combobox"));
    await dialog();
    await userEvent.click(day(/25 December/));
    expect(screen.getByRole("combobox", { hidden: true })).toHaveTextContent("24 Dec 2026");
  });
});

it("runs the page's own handlers beside its own", async () => {
  const onClick = vi.fn();
  const onFocusCapture = vi.fn();
  const { unmount } = render(<Pressed button={{ onClick }} />);
  await userEvent.click(screen.getByRole("combobox"));
  await dialog();
  expect(onClick).toHaveBeenCalledOnce();
  unmount();
  render(<Typed parts={{ onFocusCapture }} />);
  await userEvent.click(screen.getByRole("spinbutton", { name: "day" }));
  expect(onFocusCapture).toHaveBeenCalled();
});

it("closes when it is taken out of use", async () => {
  const { rerender } = render(<Typed defaultValue="2026-12-24" />);
  await userEvent.click(opener());
  await dialog();
  rerender(<Typed defaultValue="2026-12-24" disabled />);
  await closed();
});

describe("what stands beside the calendar", () => {
  const presets: DatePresetOption[] = [
    { id: "today", label: "Today", date: (today) => today },
    { id: "tomorrow", label: "Tomorrow", date: (today) => addDays(today, 1) },
  ];
  const content = (
    <>
      <DatePresets presets={presets} label="Ready days" />
      <DatePickerCalendar />
    </>
  );

  it("takes a preset by a press and closes, and stays open for the arrow keys", async () => {
    const at = user();
    render(<Typed content={content} />);
    await at.click(opener());
    await dialog();
    await at.click(screen.getByRole("radio", { name: "Today" }));
    await closed();
    expect(texts()).toEqual(["10", "12", "2026"]);
    await at.click(opener());
    await dialog();
    act(() => screen.getByRole("radio", { name: "Today" }).focus());
    await at.keyboard("{ArrowDown}");
    await waitFor(() => expect(texts()).toEqual(["11", "12", "2026"]));
    expect(screen.getByRole("dialog")).toBeVisible();
  });

  it("has a footer with today, where the limits allow it, and clear", async () => {
    const at = user();
    const footer = (
      <>
        <DatePickerCalendar />
        <DatePickerFooter />
      </>
    );
    const { rerender } = render(<Typed content={footer} />);
    await at.click(opener());
    await dialog();
    expect(screen.getByRole("button", { name: "Clear" })).toHaveAttribute("aria-disabled", "true");
    await at.click(screen.getByRole("button", { name: "Today" }));
    await closed();
    expect(texts()).toEqual(["10", "12", "2026"]);
    rerender(<Typed content={footer} min="2026-12-11" />);
    await at.click(opener());
    await dialog();
    expect(screen.getByRole("button", { name: "Today" })).toBeDisabled();
    await at.click(screen.getByRole("button", { name: "Clear" }));
    await closed();
    expect(texts()).toEqual(["-", "-", "-"]);
  });
});

it("adds today to several days, up to as many as are allowed", async () => {
  const onValueChange = vi.fn();
  const several = (maxSelected: number) => (
    <DatePicker
      {...settings}
      multiple
      defaultOpen
      maxSelected={maxSelected}
      defaultValue={["2026-12-04", "2026-12-24"]}
      onValueChange={onValueChange}
    >
      <DatePickerTrigger />
      <DatePickerContent>
        <DatePickerFooter showToday />
      </DatePickerContent>
    </DatePicker>
  );
  const { rerender } = render(several(2));
  await screen.findByRole("dialog");
  expect(screen.getByRole("button", { name: "Today" })).toBeDisabled();
  rerender(several(3));
  await userEvent.click(screen.getByRole("button", { name: "Today" }));
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith(["2026-12-04", "2026-12-10", "2026-12-24"]);
});

it("asks its owner before it opens and before it changes", async () => {
  const onOpenChange = vi.fn();
  const onValueChange = vi.fn();
  const { rerender } = render(
    <Typed open={false} value="2026-12-24" {...{ onOpenChange, onValueChange }} />,
  );
  await userEvent.click(opener());
  expect(onOpenChange).toHaveBeenCalledWith(
    true,
    expect.objectContaining({ event: expect.anything() }),
  );
  expect(screen.queryByRole("dialog")).toBeNull();
  rerender(<Typed open value="2026-12-24" {...{ onOpenChange, onValueChange }} />);
  await dialog();
  await userEvent.click(day(/25 December/));
  expect(onValueChange).toHaveBeenCalledWith("2026-12-25");
  expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
  expect(texts()).toEqual(["24", "12", "2026"]);
  expect(screen.getByRole("dialog")).toBeVisible();
});

it("is whole on a server", () => {
  const html = renderToString(<Typed defaultValue="2026-12-24" />);
  expect(html).toContain('value="24"');
  expect(html).toContain("Change date, Thursday");
});
