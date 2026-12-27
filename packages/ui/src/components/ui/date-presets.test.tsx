import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, forwardRef, type ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import { type DatePresetOption, dateRangePresets } from "../../lib/date-periods.js";
import { DatePresetsLinkContext } from "../../lib/date-presets-link.js";
import { addDays, addMonths } from "../../lib/date-utils.js";
import { DatePresets, type DatePresetsProps } from "./date-presets.js";
import { Field, FieldLabel } from "./field.js";

/** A Thursday. */
const NOW = Date.parse("2026-12-24T12:00:00Z");
const only = (...ids: string[]) => dateRangePresets.filter(({ id }) => ids.includes(id));
const radio = (name: string) => screen.getByRole("radio", { name });
const marked = () =>
  screen
    .getAllByRole("radio")
    .filter((item) => item.getAttribute("aria-checked") === "true")
    .map((item) => item.textContent);

function setTime(now = NOW) {
  // Only the clock: user-event waits with real timers.
  vi.useFakeTimers({ now, toFake: ["Date"] });
}

const Presets = forwardRef<HTMLDivElement, DatePresetsProps>(function Presets(props, ref) {
  return <DatePresets ref={ref} locale="en-GB" timeZone="Europe/Berlin" {...props} />;
});

/** What a press on each gives, as "first last". */
async function rangesOf(names: string[], props: DatePresetsProps = {}) {
  const ranges: string[] = [];
  const presets = dateRangePresets.filter(({ label }) => names.includes(label));
  const { unmount } = render(
    <Presets
      presets={presets}
      {...props}
      onValueChange={({ start, end }) => ranges.push(`${start} ${end}`)}
    />,
  );
  for (const name of names) await userEvent.click(radio(name));
  unmount();
  return ranges;
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("DatePresets", () => {
  it("is one group of radios with a name, and says the dates of each", async () => {
    setTime();
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <Presets ref={ref} presets={only("today", "last-7-days")} className="w-40" />,
    );
    const group = screen.getByRole("radiogroup", { name: "Period" });
    expect(group).toBe(ref.current);
    expect(group).toHaveClass("w-40");
    expect(radio("Today")).toHaveAttribute("aria-description", "24 December 2026");
    expect(radio("Last 7 days")).toHaveAttribute("aria-description", "18–24 December 2026");
    expect(marked()).toEqual([]);
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });

  it("takes another name", () => {
    render(
      <>
        <h2 id="title">Report</h2>
        <DatePresets aria-labelledby="title" />
        <DatePresets label="Zeitraum" />
      </>,
    );
    expect(screen.getByRole("radiogroup", { name: "Report" })).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Zeitraum" })).toBeInTheDocument();
  });

  it("counts today in the last 7 days, and leaves it out when told", async () => {
    setTime();
    expect(await rangesOf(["Last 7 days"])).toEqual(["2026-12-18 2026-12-24"]);
    expect(await rangesOf(["Last 7 days"], { completeDays: true })).toEqual([
      "2026-12-17 2026-12-23",
    ]);
  });

  it("starts this week on the locale's first day", async () => {
    setTime();
    expect(await rangesOf(["This week"])).toEqual(["2026-12-21 2026-12-27"]);
    expect(await rangesOf(["This week"], { locale: "en-US" })).toEqual(["2026-12-20 2026-12-26"]);
    expect(await rangesOf(["This week"], { weekStartsOn: 6 })).toEqual(["2026-12-19 2026-12-25"]);
  });

  it("asks what today is in the zone", async () => {
    setTime(Date.parse("2026-12-24T23:30:00Z"));
    expect(await rangesOf(["Today"])).toEqual(["2026-12-25 2026-12-25"]);
    expect(await rangesOf(["Today"], { timeZone: "America/New_York" })).toEqual([
      "2026-12-24 2026-12-24",
    ]);
  });

  it("marks the preset that equals the range", async () => {
    setTime();
    const { rerender } = render(<Presets value={{ start: "2026-12-18", end: "2026-12-24" }} />);
    expect(marked()).toEqual(["Last 7 days"]);
    rerender(<Presets value={{ start: "2026-12-18", end: "2026-12-23" }} />);
    expect(marked()).toEqual([]);
    // Controlled: a press alone changes nothing.
    await userEvent.click(radio("Today"));
    expect(marked()).toEqual([]);
  });

  it("marks the one that was pressed when two have the same dates", async () => {
    setTime(Date.parse("2026-06-30T12:00:00Z"));
    const spy = vi.fn();
    render(
      <Presets defaultValue={{ start: "2026-06-01", end: "2026-06-30" }} onValueChange={spy} />,
    );
    expect(marked()).toEqual(["Last 30 days"]);
    await userEvent.click(radio("This month"));
    expect(marked()).toEqual(["This month"]);
    expect(spy).toHaveBeenCalledWith(
      { start: "2026-06-01", end: "2026-06-30" },
      expect.objectContaining({ id: "this-month" }),
    );
  });

  it("marks the one that was saved when two have the same dates", () => {
    setTime(Date.parse("2026-06-30T12:00:00Z"));
    const value = { start: "2026-06-01", end: "2026-06-30" };
    const { rerender } = render(<Presets value={value} preset="this-month" />);
    expect(marked()).toEqual(["This month"]);
    rerender(<Presets value={value} preset="yesterday" />);
    expect(marked()).toEqual(["Last 30 days"]);
  });

  it("marks another saved one with the same dates, whatever was pressed before", async () => {
    setTime(Date.parse("2026-06-30T12:00:00Z"));
    const value = { start: "2026-06-01", end: "2026-06-30" };
    const { rerender } = render(<Presets value={value} preset="last-30-days" />);
    await userEvent.click(radio("This month"));
    // The owner has the last word, as with any value that is controlled.
    expect(marked()).toEqual(["Last 30 days"]);
    rerender(<Presets value={value} preset="this-month" />);
    expect(marked()).toEqual(["This month"]);
    rerender(<Presets value={value} preset="last-30-days" />);
    expect(marked()).toEqual(["Last 30 days"]);
  });

  it("marks Custom while no preset fits, and when it is pressed", async () => {
    setTime();
    const onCustom = vi.fn();
    const props = { custom: true, onCustom, onValueChange: vi.fn() };
    const week = { start: "2026-12-18", end: "2026-12-24" };
    const { rerender } = render(<Presets {...props} value={null} />);
    expect(marked()).toEqual([]);
    rerender(<Presets {...props} value={{ start: "2026-12-01", end: "2026-12-03" }} />);
    expect(marked()).toEqual(["Custom"]);
    rerender(<Presets {...props} value={week} />);
    expect(marked()).toEqual(["Last 7 days"]);
    await userEvent.click(radio("Custom"));
    expect(marked()).toEqual(["Custom"]);
    expect(onCustom).toHaveBeenCalledTimes(1);
    expect(props.onValueChange).not.toHaveBeenCalled();
    // Until other dates are picked, which may be those of a preset.
    rerender(<Presets {...props} value={{ start: "2026-12-24", end: "2026-12-24" }} />);
    expect(marked()).toEqual(["Today"]);
  });

  it("cuts a range to min and max and disables an empty one", async () => {
    setTime();
    const props = { min: "2026-12-20", max: "2026-12-24" };
    expect(await rangesOf(["Last 7 days", "This month"], props)).toEqual([
      "2026-12-20 2026-12-24",
      // The same dates again, so the mark goes there.
      "2026-12-20 2026-12-24",
    ]);
    render(<Presets {...props} />);
    expect(radio("Last month")).toHaveAttribute("aria-disabled", "true");
    expect(radio("Today")).not.toHaveAttribute("aria-disabled", "true");
  });

  it("gives new dates after midnight", async () => {
    vi.useFakeTimers({ now: Date.parse("2026-12-24T22:59:00Z"), shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const spy = vi.fn();
    render(<Presets presets={only("today", "last-7-days")} onValueChange={spy} />);
    await user.click(radio("Today"));
    act(() => vi.advanceTimersByTime(2 * 60_000));
    // Yesterday's dates are no longer those of today.
    expect(marked()).toEqual([]);
    await user.click(radio("Today"));
    expect(spy.mock.calls.map(([{ start }]) => start)).toEqual(["2026-12-24", "2026-12-25"]);
  });

  it("takes own presets, also of single days and without an end", async () => {
    setTime();
    const presets: DatePresetOption[] = [
      { id: "tomorrow", label: "Tomorrow", date: (today) => addDays(today, 1) },
      { id: "since", label: "Since 2020", range: () => ({ start: "2020-01-01", end: null }) },
      // The id of one of ours, with a meaning of its own.
      {
        id: "this-year",
        label: "Season",
        range: (today) => ({ start: addMonths(today, -2), end: today }),
      },
    ];
    expect(await rangesOf(["Tomorrow", "Since 2020", "Season"], { presets })).toEqual([
      "2026-12-25 2026-12-25",
      "2020-01-01 null",
      "2026-10-24 2026-12-24",
    ]);
  });

  it("is one tab stop, and the arrow keys choose and pass by what is off", async () => {
    setTime();
    const presets = only("today", "yesterday", "last-7-days");
    render(<Presets presets={presets} min="2026-12-24" />);
    await userEvent.tab();
    expect(radio("Today")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(radio("Last 7 days")).toHaveFocus();
    expect(marked()).toEqual(["Last 7 days"]);
  });

  it("can be disabled and read-only", async () => {
    setTime();
    const spy = vi.fn();
    const value = { start: "2026-12-24", end: "2026-12-24" };
    const { rerender } = render(<Presets disabled value={value} onValueChange={spy} />);
    expect(marked()).toEqual(["Today"]);
    await userEvent.click(radio("Yesterday"));
    rerender(<Presets readOnly value={value} onValueChange={spy} />);
    await userEvent.click(radio("Yesterday"));
    expect(spy).not.toHaveBeenCalled();
  });

  it("gives each choice an id of its own", () => {
    const { container } = render(<Presets />);
    const ids = [...container.querySelectorAll("input")].map(({ id }) => id);
    expect(ids.length).toBeGreaterThan(3);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("leaves the Field and the form around it alone", async () => {
    setTime();
    render(
      <form data-testid="form">
        <Field name="period">
          <FieldLabel>Dates</FieldLabel>
          <Presets />
        </Field>
        <button type="reset">Reset</button>
      </form>,
    );
    expect(screen.getByRole("radiogroup", { name: "Period" })).toBeInTheDocument();
    await userEvent.click(radio("Yesterday"));
    expect([...new FormData(screen.getByTestId<HTMLFormElement>("form"))]).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(marked()).toEqual([]));
  });

  it("is wired by the picker around it, and a prop of its own wins", async () => {
    setTime();
    const link = {
      value: { start: "2026-12-24", end: "2026-12-24" },
      onValueChange: vi.fn(),
      onCustom: vi.fn(),
      min: "2026-12-22",
    };
    const { rerender } = render(
      <DatePresetsLinkContext.Provider value={link}>
        <Presets custom />
      </DatePresetsLinkContext.Provider>,
    );
    expect(marked()).toEqual(["Today"]);
    await userEvent.click(radio("Last 7 days"));
    expect(link.onValueChange).toHaveBeenCalledWith(
      { start: "2026-12-22", end: "2026-12-24" },
      expect.objectContaining({ id: "last-7-days" }),
    );
    await userEvent.click(radio("Custom"));
    expect(link.onCustom).toHaveBeenCalledTimes(1);
    rerender(
      <DatePresetsLinkContext.Provider value={link}>
        <Presets min="2026-01-01" value={null} />
      </DatePresetsLinkContext.Provider>,
    );
    expect(marked()).toEqual([]);
    expect(radio("Last month")).not.toHaveAttribute("aria-disabled", "true");
  });

  it("still tells the picker around it when it has handlers of its own", async () => {
    setTime();
    const link = { value: null, onValueChange: vi.fn(), onCustom: vi.fn() };
    const own = { onValueChange: vi.fn(), onCustom: vi.fn() };
    render(
      <DatePresetsLinkContext.Provider value={link}>
        <Presets custom {...own} />
      </DatePresetsLinkContext.Provider>,
    );
    await userEvent.click(radio("Today"));
    await userEvent.click(radio("Custom"));
    for (const { onValueChange, onCustom } of [link, own]) {
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onCustom).toHaveBeenCalledTimes(1);
    }
  });
});

describe("on a server", () => {
  const value = { start: "2026-12-24", end: "2026-12-24" };
  const hydrate = async (element: ReactElement) => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(element);
    const before = marked();
    const root = await act(async () => hydrateRoot(box, element));
    const after = marked();
    act(() => root.unmount());
    box.remove();
    expect(errors).not.toHaveBeenCalled();
    return [before, after];
  };

  it("draws every row, and marks one when the page is hydrated", async () => {
    setTime();
    expect(await hydrate(<Presets custom value={value} />)).toEqual([[], ["Today"]]);
  });

  it("marks it at once when it is given the time", async () => {
    setTime();
    const element = (
      <DateSettingsProvider now={NOW}>
        <Presets value={value} />
      </DateSettingsProvider>
    );
    expect(await hydrate(element)).toEqual([["Today"], ["Today"]]);
  });
});
