import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { dateRangePresets } from "../../lib/date-periods.js";
import {
  PeriodPicker,
  PeriodPickerContent,
  type PeriodPickerProps,
  PeriodPickerTrigger,
  type PeriodPickerTriggerProps,
} from "./period-picker.js";

const at = (day: string) => vi.setSystemTime(new Date(`${day}T12:00:00Z`));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  at("2026-12-24");
});
afterEach(() => {
  vi.useRealTimers();
});

const settings = { locale: "en-GB", timeZone: "UTC" } as const;
const presets = dateRangePresets.filter(({ id }) =>
  ["last-7-days", "last-30-days", "this-month", "last-month", "this-year"].includes(id),
);

function Picker({ trigger, ...props }: PeriodPickerProps & { trigger?: PeriodPickerTriggerProps }) {
  return (
    <PeriodPicker {...settings} presets={presets} {...props}>
      <PeriodPickerTrigger {...trigger} />
      <PeriodPickerContent />
    </PeriodPicker>
  );
}

const opener = () => screen.getByRole("combobox", { name: "Period", hidden: true });
const inPopup = () => within(screen.getByRole("dialog", { name: "Period" }));
// No longer than a second: people would notice.
const closed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), { timeout: 1000 });
const button = (name: string | RegExp) => inPopup().getByRole("button", { name });
const radio = (name: string) => inPopup().getByRole("radio", { name });
async function open() {
  await userEvent.click(opener());
  await screen.findByRole("dialog");
}
const press = (element: HTMLElement) => userEvent.click(element);

describe("the button", () => {
  it("says the period and compares 1 to 24 December with 1 to 24 November", async () => {
    const { container } = render(
      <Picker defaultValue={{ preset: "this-month", compare: "previous-period" }} />,
    );
    expect(opener()).toHaveTextContent("This month, 1–24 Dec 2026vs, compared with 1–24 Nov");
    await expectNoA11yViolations(container);
  });

  it("gives new dates tomorrow for the same value", () => {
    const value = { preset: "last-7-days" };
    const { unmount } = render(<Picker value={value} />);
    expect(opener()).toHaveTextContent("Last 7 days, 18–24 Dec 2026");
    unmount();
    at("2026-12-25");
    render(<Picker value={value} />);
    expect(opener()).toHaveTextContent("Last 7 days, 19–25 Dec 2026");
  });

  it("shows dates without a name, and leaves out dates a server can't know", () => {
    render(<Picker value={{ start: "2026-11-02", end: "2026-11-08" }} />);
    expect(opener()).toHaveTextContent(/^2–8 Nov 2026$/);
    const html = renderToString(<Picker />);
    expect(html).toContain("Last 30 days");
    expect(html).not.toContain("2026");
  });

  it("has dates that somebody picked in a server's HTML", () => {
    const html = renderToString(
      <Picker value={{ start: "2026-11-02", end: "2026-11-08", compare: "previous-period" }} />,
    );
    expect(html).toContain("2–8 Nov 2026");
    expect(html).toContain("26 Oct – 1 Nov");
  });

  it("asks for a period where it doesn't know the preset", () => {
    render(<Picker value={{ preset: "from-an-old-address" }} />);
    expect(opener()).toHaveTextContent("Choose a period");
  });

  it("is out of use when it is disabled, and closes then", async () => {
    const { rerender } = render(<Picker />);
    await open();
    rerender(<Picker disabled />);
    expect(opener()).toBeDisabled();
    await closed();
  });
});

describe("the popup", () => {
  it("applies everything once, and keeps the preset's name", async () => {
    const onValueChange = vi.fn();
    render(<Picker onValueChange={onValueChange} />);
    await open();
    expect(radio("Last 30 days")).toBeChecked();
    await press(radio("Last 7 days"));
    await press(inPopup().getByRole("switch", { name: "Compare" }));
    await press(radio("Same weekdays a year before"));
    await expectNoA11yViolations(document.body);
    expect(onValueChange).not.toHaveBeenCalled();
    await press(button("Apply"));
    await closed();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
      preset: "last-7-days",
      compare: "same-weekdays",
    });
  });

  it("drops the draft on Cancel", async () => {
    const onValueChange = vi.fn();
    render(<Picker onValueChange={onValueChange} />);
    await open();
    await press(radio("This month"));
    await press(button("Cancel"));
    await closed();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(opener()).toHaveTextContent("Last 30 days");
  });

  it("meets Mondays with Mondays for same weekdays, and marks them in the calendar", async () => {
    // Monday to Sunday.
    render(
      <Picker
        defaultValue={{ start: "2026-12-14", end: "2026-12-20", compare: "same-weekdays" }}
      />,
    );
    await open();
    expect(radio("Same weekdays a year before")).toHaveAccessibleDescription("15–21 Dec 2025");
    expect(new Date("2025-12-15").getUTCDay()).toBe(1);
    await press(radio("Period before"));
    expect(button(/^Monday, 7 December 2026/)).toHaveAccessibleName(/Comparison/);
    expect(button(/^Sunday, 6 December 2026/)).not.toHaveAccessibleName(/Comparison/);
  });

  it("says that a running period is partial", async () => {
    render(<Picker />);
    await open();
    expect(inPopup().getByText(/Still running/)).toBeVisible();
    await press(radio("Last month"));
    expect(inPopup().queryByText(/Still running/)).toBeNull();
    expect(inPopup().getByText("30 days")).toBeVisible();
  });

  it("keeps dates from the calendar as dates, also those of a preset", async () => {
    const onValueChange = vi.fn();
    render(<Picker onValueChange={onValueChange} />);
    await open();
    await press(button(/^Friday, 18 December/));
    expect(button("Apply")).toHaveAttribute("aria-disabled", "true");
    await press(button(/^Thursday, 24 December/));
    expect(radio("Custom")).toBeChecked();
    expect(radio("Last 7 days")).not.toBeChecked();
    // There are no numbers of tomorrow.
    expect(button(/^Friday, 25 December/)).toHaveAttribute("aria-disabled", "true");
    await press(button("Apply"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
      start: "2026-12-18",
      end: "2026-12-24",
    });
  });

  it("turns a comparison off that begins before there are numbers, with the reason", async () => {
    render(<Picker min="2026-06-01" defaultValue={{ preset: "last-7-days" }} />);
    await open();
    await press(inPopup().getByRole("switch"));
    expect(radio("Period before")).toBeChecked();
    expect(radio("Year before")).toHaveAttribute("aria-disabled", "true");
    expect(radio("Year before")).toHaveAccessibleDescription("Nothing before 1 June 2026.");
  });

  it("doesn't apply a comparison that went off with another period", async () => {
    const onValueChange = vi.fn();
    render(
      <Picker
        min="2026-06-01"
        defaultValue={{ preset: "last-7-days", compare: "previous-period" }}
        onValueChange={onValueChange}
      />,
    );
    await open();
    await press(radio("This year"));
    expect(radio("Period before")).toHaveAccessibleDescription("Nothing before 1 June 2026.");
    await press(button("Apply"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ preset: "this-year", compare: "none" });
    expect(opener()).not.toHaveTextContent("compared with");
  });

  it("shows another value that comes while it is open", async () => {
    const { rerender } = render(<Picker value={{ preset: "last-30-days" }} />);
    await open();
    await press(radio("This month"));
    rerender(<Picker value={{ preset: "last-month" }} />);
    expect(radio("Last month")).toBeChecked();
  });

  it("takes other dates to compare with, and says when they overlap", async () => {
    const onValueChange = vi.fn();
    render(<Picker compareOptions={["previous-period", "custom"]} onValueChange={onValueChange} />);
    await open();
    await press(inPopup().getByRole("switch"));
    await press(radio("Other dates"));
    expect(button("Apply")).toHaveAttribute("aria-disabled", "true");
    await press(inPopup().getAllByRole("spinbutton")[0] as HTMLElement);
    await userEvent.keyboard("0111202630112026");
    expect(inPopup().getByText("These dates overlap with the period.")).toBeVisible();
    await press(button("Apply"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
      preset: "last-30-days",
      compare: { start: "2026-11-01", end: "2026-11-30" },
    });
  });

  it("offers no step of more than 400 points, and gives the one that suits", async () => {
    const onValueChange = vi.fn();
    render(<Picker showBuckets onValueChange={onValueChange} compareOptions={[]} />);
    await open();
    const steps = () => within(inPopup().getByRole("group", { name: "Step" }));
    const names = () =>
      steps()
        .getAllByRole("button")
        .map((step) => step.textContent);
    // 30 days would be 720 hours.
    expect(names()).toEqual(["Day", "Week"]);
    expect(steps().getByRole("button", { pressed: true })).toHaveTextContent("Day");
    await press(radio("This year"));
    expect(steps().getByRole("button", { pressed: true })).toHaveTextContent("Week");
    await press(steps().getByRole("button", { name: "Month" }));
    await press(button("Apply"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
      preset: "this-year",
      bucket: "month",
    });
    await closed();
  });
});
