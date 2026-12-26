import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { frames } from "../../../test/frames.js";
import { dateRangePresets } from "../../lib/date-periods.js";
import type { DateRange } from "../../lib/date-utils.js";
import {
  DateRangePicker,
  DateRangePickerCalendar,
  DateRangePickerContent,
  type DateRangePickerContentProps,
  DateRangePickerField,
  DateRangePickerFooter,
  type DateRangePickerProps,
  DateRangePickerTrigger,
} from "./date-range-picker.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-10T12:00:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
});

const settings = { locale: "en-GB", timeZone: "UTC" } as const;
const christmas: DateRange = { start: "2026-12-24", end: "2026-12-28" };

type Props = DateRangePickerProps & Pick<DateRangePickerContentProps, "presets">;

function Typed({ presets, content, ...props }: Props & { content?: ReactNode }) {
  return (
    <Field validationMode="onBlur">
      <FieldLabel>Stay</FieldLabel>
      <DateRangePicker {...settings} {...props}>
        <DateRangePickerField />
        <DateRangePickerContent presets={presets}>{content}</DateRangePickerContent>
      </DateRangePicker>
      <FieldError />
    </Field>
  );
}

function Pressed({ presets, ...props }: Props) {
  return (
    <Field>
      <FieldLabel>Stay</FieldLabel>
      <DateRangePicker {...settings} {...props}>
        <DateRangePickerTrigger clearable />
        <DateRangePickerContent presets={presets} />
      </DateRangePicker>
    </Field>
  );
}

const texts = () =>
  screen
    .getAllByRole("spinbutton")
    .map((input) => (input as HTMLInputElement).value || "-")
    .join(" ");
const opener = () => screen.getByRole("button", { name: /^(Choose|Change) dates/ });
const popup = () => screen.findByRole("dialog", { name: /^(Choose|Change) dates/ });
const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
const inPopup = () => within(screen.getByRole("dialog"));
const day = (name: string) => inPopup().getByRole("button", { name: new RegExp(`^\\w+, ${name}`) });
const button = (name: string | RegExp) => inPopup().getByRole("button", { name });
const user = () => userEvent.setup();

describe("with a field", () => {
  it("fills both ends with two presses, tells it once, and closes", async () => {
    const at = user();
    const onValueChange = vi.fn();
    const { container } = render(<Typed onValueChange={onValueChange} />);
    await expectNoA11yViolations(container);
    await at.click(opener());
    await popup();
    await expectNoA11yViolations(document.body);
    await at.click(day("24 December"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeVisible();
    await at.click(day("28 December"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(christmas);
    await closed();
    expect(texts()).toBe("24 12 2026 28 12 2026");
    expect(opener()).toHaveAccessibleName("Change dates, 24–28 December 2026");
    await waitFor(() => expect(opener()).toHaveFocus());
  });

  it("needs no Field", async () => {
    const alone = (disabled = false) => (
      <DateRangePicker {...settings} defaultValue={christmas} disabled={disabled}>
        <DateRangePickerField aria-label="Stay" />
        <DateRangePickerContent />
      </DateRangePicker>
    );
    expect(renderToString(alone())).toContain('data-slot="date-range-picker-button"');
    const { rerender } = render(alone());
    await userEvent.click(opener());
    await popup();
    await userEvent.keyboard("{Escape}");
    rerender(alone(true));
    expect(opener()).toBeDisabled();
  });

  it("is out of use with its Field", () => {
    render(
      <Field disabled>
        <FieldLabel>Stay</FieldLabel>
        <DateRangePicker {...settings}>
          <DateRangePickerField />
        </DateRangePicker>
      </Field>,
    );
    expect(opener()).toBeDisabled();
  });

  it("drops half a range when it closes", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Typed defaultValue={christmas} onValueChange={onValueChange} />);
    await at.click(opener());
    await popup();
    await at.click(day("30 December"));
    await at.keyboard("{Escape}");
    await closed();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(texts()).toBe("24 12 2026 28 12 2026");
  });

  it("changes only the end that was pressed in the field", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Typed defaultValue={christmas} onValueChange={onValueChange} />);
    await at.click(opener());
    await popup();
    const end = within(screen.getByRole("group", { name: "End date" }));
    await at.click(end.getByRole("spinbutton", { name: /day/ }));
    // The old end is still to be seen.
    expect(day("28 December")).toHaveAccessibleName(/End date/);
    await at.click(day("30 December"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ ...christmas, end: "2026-12-30" });
  });

  it("chooses the end that Alt and Down was pressed in", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Typed defaultValue={christmas} onValueChange={onValueChange} />);
    const start = within(screen.getByRole("group", { name: "Start date" }));
    await at.click(start.getByRole("spinbutton", { name: /day/ }));
    await at.keyboard("{Alt>}{ArrowDown}{/Alt}");
    await popup();
    await at.click(day("22 December"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ ...christmas, start: "2026-12-22" });
  });

  it("marks an end before the start and doesn't swap them", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Typed onValueChange={onValueChange} />);
    await at.click(screen.getAllByRole("spinbutton")[0] as HTMLElement);
    await at.keyboard("2812202624122026");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
      start: "2026-12-28",
      end: "2026-12-24",
    });
    await at.click(document.body);
    expect(await screen.findByText("The end is before the start.")).toBeVisible();
    expect(texts()).toBe("28 12 2026 24 12 2026");
  });

  it("fills both ends from one pasted range, also while the calendar is open", async () => {
    const at = user();
    render(<Typed />);
    await at.click(opener());
    await popup();
    // The calendar takes the focus once it is drawn.
    await frames();
    await at.click(screen.getAllByRole("spinbutton")[0] as HTMLElement);
    await at.paste("24/12/2027 - 28/12/2027");
    expect(texts()).toBe("24 12 2027 28 12 2027");
    expect(await screen.findByRole("grid", { name: "December 2027" })).toBeVisible();
  });

  it("keeps a locked start while the end is chosen", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Typed locked="start" defaultValue={christmas} onValueChange={onValueChange} />);
    await at.click(opener());
    await popup();
    expect(day("23 December")).toHaveAttribute("aria-disabled", "true");
    await at.click(day("30 December"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ ...christmas, end: "2026-12-30" });
  });

  it("changes nothing when it is read-only", async () => {
    const at = user();
    render(<Typed readOnly defaultValue={christmas} presets />);
    await at.click(opener());
    await popup();
    await at.click(day("30 December"));
    expect(button("Apply")).toHaveAttribute("aria-disabled", "true");
    expect(button("End date, 28 Dec 2026")).toBeDisabled();
  });
});

describe("with presets", () => {
  const presets = dateRangePresets.filter(({ id }) => /^last-(7|30)-days$/.test(id));

  it("applies once, and drops the draft on cancel", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Pressed presets={presets} onValueChange={onValueChange} />);
    await at.click(screen.getByRole("combobox"));
    await popup();
    expect(button("Apply")).toHaveAttribute("aria-disabled", "false");
    await at.click(screen.getByRole("radio", { name: "Last 7 days" }));
    expect(button("Start date, 4 Dec 2026")).toBeVisible();
    expect(inPopup().getByText("7 days")).toBeVisible();
    await expectNoA11yViolations(document.body);
    await at.click(button("Cancel"));
    await closed();
    expect(onValueChange).not.toHaveBeenCalled();

    await at.click(screen.getByRole("combobox"));
    await popup();
    await at.click(screen.getByRole("radio", { name: "Last 7 days" }));
    // One end more, by its button in the footer.
    await at.click(button("End date, 10 Dec 2026"));
    await at.click(day("12 December"));
    await at.click(button("Apply"));
    await closed();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
      start: "2026-12-04",
      end: "2026-12-12",
    });
    expect(screen.getByRole("combobox", { name: "Stay" })).toHaveTextContent("4–12 Dec 2026");
  });

  it("leads the calendar to the preset, the first month of a short one", async () => {
    const at = user();
    render(<Pressed presets={presets} defaultValue={{ start: "2025-01-02", end: "2025-01-05" }} />);
    await at.click(screen.getByRole("combobox"));
    await popup();
    expect(screen.getAllByRole("grid")[0]).toHaveAccessibleName("January 2025");
    await at.click(screen.getByRole("radio", { name: "Last 7 days" }));
    expect(screen.getAllByRole("grid")[0]).toHaveAccessibleName("December 2026");
  });

  it("can't apply half a range", async () => {
    const at = user();
    render(<Pressed presets={presets} />);
    await at.click(screen.getByRole("combobox"));
    await popup();
    await at.click(day("24 December"));
    expect(button("End date, No date")).toHaveAttribute("aria-pressed", "true");
    expect(button("Apply")).toHaveAttribute("aria-disabled", "true");
    await at.click(button("Clear"));
    expect(button("Apply")).toHaveAttribute("aria-disabled", "false");
  });
});

describe("with one end open", () => {
  it("applies a start alone, and takes an end away", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Pressed allowOpen onValueChange={onValueChange} />);
    await at.click(screen.getByRole("combobox"));
    await popup();
    await at.click(day("24 December"));
    await at.click(button("Apply"));
    await closed();
    expect(onValueChange).toHaveBeenLastCalledWith({ start: "2026-12-24", end: null });
    expect(screen.getByRole("combobox")).toHaveTextContent("24 Dec 2026 –");
    await at.click(screen.getByRole("combobox"));
    await popup();
    await at.click(day("28 December"));
    await at.click(button("No end date"));
    expect(button("End date, No date")).toBeVisible();
    await at.click(button("End date, No date"));
    await at.click(day("28 December"));
    await at.click(button("Apply"));
    expect(onValueChange).toHaveBeenLastCalledWith(christmas);
  });

  it("starts with the end where that was asked for", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(<Pressed allowOpen onValueChange={onValueChange} />);
    await at.click(screen.getByRole("combobox"));
    await popup();
    await at.click(button("End date, No date"));
    await at.click(day("28 December"));
    await at.click(button("Apply"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ start: null, end: "2026-12-28" });
  });
});

describe("with times", () => {
  it("keeps the times of the value, and gives a new range the usual ones", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(
      <Typed
        granularity="minute"
        defaultTimes={["22:00", "06:00"]}
        onValueChange={onValueChange}
      />,
    );
    await at.click(opener());
    await popup();
    await at.click(day("24 December"));
    await at.click(day("24 December"));
    // From 22:00 to 06:00 of the same day.
    expect(inPopup().getByRole("alert")).toHaveTextContent("The end is before the start.");
    expect(button("Apply")).toHaveAttribute("aria-disabled", "true");
    await at.click(button("End date, 24 Dec 2026"));
    await at.click(day("25 December"));
    expect(inPopup().getByText("2 days")).toBeVisible();
    const end = within(inPopup().getByRole("group", { name: "End time" }));
    await at.click(end.getByRole("spinbutton", { name: /hour/ }));
    await at.keyboard("0730");
    await expectNoA11yViolations(document.body);
    await at.click(button("Apply"));
    await closed();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
      start: "2026-12-24T22:00",
      end: "2026-12-25T07:30",
    });
  });
});

describe("with times and limits", () => {
  it("takes a time at once where nothing has to be applied", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(
      <Typed
        granularity="minute"
        needsConfirm={false}
        defaultValue={{ start: "2026-12-24T22:00", end: "2026-12-25T06:00" }}
        onValueChange={onValueChange}
      />,
    );
    await at.click(opener());
    await popup();
    const end = within(inPopup().getByRole("group", { name: "End time" }));
    await at.click(end.getByRole("spinbutton", { name: /hour/ }));
    await at.keyboard("0730");
    expect(onValueChange).toHaveBeenLastCalledWith({
      start: "2026-12-24T22:00",
      end: "2026-12-25T07:30",
    });
    expect(screen.getByRole("dialog")).toBeVisible();
  });

  it("begins a range on the first day at the first minute allowed", async () => {
    const at = user();
    const onValueChange = vi.fn();
    render(
      <Typed
        granularity="minute"
        min="2026-12-10T14:00"
        max="2026-12-12T18:00"
        onValueChange={onValueChange}
      />,
    );
    await at.click(opener());
    await popup();
    await at.click(day("10 December"));
    await at.click(day("12 December"));
    expect(inPopup().queryByRole("alert")).toBeNull();
    await at.click(button("Apply"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
      start: "2026-12-10T14:00",
      end: "2026-12-12T18:00",
    });
  });
});

it("submits both names, and goes back to its default when the form resets", async () => {
  const at = user();
  const onSubmit = vi.fn();
  render(
    <Form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(Object.fromEntries(new FormData(event.currentTarget as HTMLFormElement)));
      }}
    >
      <Pressed names={["from", "to"]} defaultValue={christmas} />
      <button type="submit">Save</button>
    </Form>,
  );
  await at.click(screen.getByRole("combobox"));
  await popup();
  await at.click(day("29 December"));
  await at.click(day("30 December"));
  await closed();
  await at.click(screen.getByRole("button", { name: "Save" }));
  expect(onSubmit).toHaveBeenLastCalledWith({ from: "2026-12-29", to: "2026-12-30" });
  act(() => (document.querySelector("form") as HTMLFormElement).reset());
  await waitFor(() => expect(screen.getByRole("combobox")).toHaveTextContent("24–28 Dec 2026"));
});

it("takes an arrangement of one's own", async () => {
  const at = user();
  const onValueChange = vi.fn();
  render(
    <Typed
      defaultValue={christmas}
      onValueChange={onValueChange}
      content={
        <>
          <DateRangePickerCalendar caption="menus" />
          <DateRangePickerFooter />
        </>
      }
    />,
  );
  await at.click(opener());
  await popup();
  await at.click(button("Clear"));
  await closed();
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null);
});

it("is whole on a server", () => {
  const html = renderToString(<Typed defaultValue={christmas} />);
  expect(html).toContain('value="24"');
  expect(html).toContain("Change dates, 24–28 December 2026");
});
