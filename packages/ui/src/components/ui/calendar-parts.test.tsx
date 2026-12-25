import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type RefAttributes, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { CalendarSystem } from "./calendar-parts.js";
import {
  CalendarFrame,
  type CalendarFrameProps,
  CalendarLegend,
  type UseCalendarMonthsOptions,
  useCalendarMonths,
} from "./calendar-parts.js";

type DemoProps = UseCalendarMonthsOptions & {
  frame?: Partial<CalendarFrameProps> & RefAttributes<HTMLDivElement>;
};

function Demo({ frame, ...options }: DemoProps) {
  const calendar = useCalendarMonths({ locale: "en-GB", today: "2026-12-24", ...options });
  return <CalendarFrame aria-label="Calendar" {...frame} calendar={calendar} />;
}

/** The least that a calendar adds: it holds one day. */
function Picker({ defaultValue = null, ...options }: DemoProps & { defaultValue?: string | null }) {
  const [value, setValue] = useState(defaultValue);
  return (
    <Demo
      selected={value}
      dayState={(date) => ({ selected: date === value })}
      onDayPress={setValue}
      {...options}
    />
  );
}

/** Its month is set from outside, and later than the press. */
function Late(props: DemoProps) {
  const [month, setMonth] = useState("2026-12");
  return (
    <Demo {...props} month={month} onMonthChange={(next) => void setTimeout(setMonth, 20, next)} />
  );
}

function Outside() {
  const calendar = useCalendarMonths({ locale: "en-GB", today: "2026-12-24" });
  return (
    <>
      <button type="button" onClick={() => calendar.focusDay("2027-03-20")}>
        Go to spring
      </button>
      <CalendarFrame aria-label="Calendar" calendar={calendar} />
    </>
  );
}

const day = (name: string | RegExp) => screen.getByRole("button", { name });
const inTabOrder = () =>
  [...document.querySelectorAll<HTMLElement>("[data-slot=calendar-day][tabindex='0']")].map(
    (button) => button.dataset.date,
  );
const focused = () => (document.activeElement as HTMLElement).dataset.date;
const grids = () => screen.getAllByRole("grid").map((grid) => grid.getAttribute("aria-label"));

describe("the keys", () => {
  it("move by day, week, month and year, with one day in the tab order after each", async () => {
    render(<Picker defaultValue="2026-12-24" />);
    act(() => day(/^Thursday,? 24 December 2026/).focus());
    for (const [key, date] of [
      ["{ArrowRight}", "2026-12-25"],
      ["{ArrowLeft}{ArrowLeft}", "2026-12-23"],
      ["{ArrowDown}", "2026-12-30"],
      ["{ArrowDown}", "2027-01-06"],
      ["{ArrowUp}", "2026-12-30"],
      ["{Home}", "2026-12-28"],
      ["{End}", "2027-01-03"],
      ["{PageUp}", "2026-12-03"],
      ["{Shift>}{PageDown}{/Shift}", "2027-12-03"],
      ["{Shift>}{PageUp}{/Shift}", "2026-12-03"],
    ] as const) {
      await userEvent.keyboard(key);
      expect(focused(), key).toBe(date);
      expect(inTabOrder(), key).toEqual([date]);
    }
  });

  it("go from 31 January over 28 February to 31 March, and back", async () => {
    render(<Picker defaultValue="2027-01-31" />);
    act(() => day(/31 January/).focus());
    await userEvent.keyboard("{PageDown}");
    expect(focused()).toBe("2027-02-28");
    await userEvent.keyboard("{PageDown}");
    expect(focused()).toBe("2027-03-31");
    await userEvent.keyboard("{PageUp}{PageUp}");
    expect(focused()).toBe("2027-01-31");
  });

  it("stop at min and max", async () => {
    render(<Picker defaultValue="2026-12-24" min="2026-12-20" max="2027-01-10" />);
    act(() => day(/24 December/).focus());
    await userEvent.keyboard("{PageUp}");
    expect(focused()).toBe("2026-12-20");
    await userEvent.keyboard("{ArrowLeft}{ArrowUp}{Home}");
    expect(focused()).toBe("2026-12-20");
    await userEvent.keyboard("{PageDown}{PageDown}{ArrowRight}");
    expect(focused()).toBe("2027-01-10");
  });

  it("follow the reading direction", async () => {
    render(
      <div dir="rtl" style={{ direction: "rtl" }}>
        <Picker defaultValue="2026-12-24" />
      </div>,
    );
    act(() => day(/24 December/).focus());
    await userEvent.keyboard("{ArrowLeft}");
    expect(focused()).toBe("2026-12-25");
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(focused()).toBe("2026-12-23");
  });

  it("walk over a day that is off, which says so and can't be chosen", async () => {
    const onDayPress = vi.fn();
    render(
      <Demo
        selected="2026-12-24"
        isDateDisabled={["2026-12-25", "2026-12-26"]}
        getDayDescription={(date) => (date === "2026-12-26" ? "Boxing Day, closed" : undefined)}
        onDayPress={onDayPress}
      />,
    );
    act(() => day(/24 December/).focus());
    await userEvent.keyboard("{ArrowRight}");
    expect(day(/25 December 2026, unavailable$/)).toHaveFocus();
    expect(day(/25 December/)).toHaveAttribute("aria-disabled", "true");
    await userEvent.keyboard("{Enter}");
    expect(onDayPress).not.toHaveBeenCalled();
    await userEvent.keyboard("{ArrowRight}");
    expect(day(/26 December 2026, Boxing Day, closed$/)).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{Enter}");
    expect(onDayPress).toHaveBeenCalledExactlyOnceWith("2026-12-27", expect.anything());
  });

  it("take the focus along when the month is set from outside, and late", async () => {
    render(<Late selected="2026-12-31" />);
    act(() => day(/31 December/).focus());
    await userEvent.keyboard("{ArrowRight}");
    await vi.waitFor(() => expect(focused()).toBe("2027-01-01"));
  });
});

describe("the focus", () => {
  it("stays on the buttons after a day was pressed that changed nothing", async () => {
    render(<Picker defaultValue="2026-12-24" isDateDisabled={["2026-12-25"]} />);
    await userEvent.click(day(/25 December/));
    await userEvent.click(day(/25 December/));
    await userEvent.click(day("Next month"));
    await userEvent.click(day("Previous month"));
    expect(day("Previous month")).toHaveFocus();
  });

  it("isn't taken later by a day that the app didn't show", async () => {
    const { rerender } = render(<Demo month="2026-12" selected="2026-12-31" />);
    act(() => day(/31 December/).focus());
    await userEvent.keyboard("{ArrowRight}");
    await userEvent.click(day("Next month"));
    rerender(<Demo month="2027-01" selected="2026-12-31" />);
    expect(day("Next month")).toHaveFocus();
  });

  it("goes to a day from a button outside", async () => {
    render(<Outside />);
    await userEvent.click(day("Go to spring"));
    expect(focused()).toBe("2027-03-20");
  });
});

describe("the months", () => {
  it("are named, and moved by the buttons, which a live region says", async () => {
    const onMonthChange = vi.fn();
    render(<Demo onMonthChange={onMonthChange} />);
    const status = document.querySelector("[aria-live=polite]");
    expect(status).toBeEmptyDOMElement();
    await userEvent.click(day("Next month"));
    expect(grids()).toEqual(["January 2027"]);
    expect(status).toHaveTextContent("January 2027");
    expect(onMonthChange).toHaveBeenCalledExactlyOnceWith("2027-01", { reason: "next" });
    expect(day("Next month")).toHaveFocus();
    act(() => day(/^Friday,? 1 January/).focus());
    await userEvent.keyboard("{ArrowLeft}");
    expect(grids()).toEqual(["December 2026"]);
    expect(status).toBeEmptyDOMElement();
  });

  it("end at min and max with buttons that keep the focus", async () => {
    render(<Demo min="2026-11-10" max="2027-01-10" />);
    const next = day("Next month");
    await userEvent.click(next);
    expect(next).toHaveFocus();
    expect(next).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(next);
    expect(grids()).toEqual(["January 2027"]);
    await userEvent.click(day("Previous month"));
    await userEvent.click(day("Previous month"));
    expect(grids()).toEqual(["November 2026"]);
    expect(day("Previous month")).toHaveAttribute("aria-disabled", "true");
  });

  it("begin with the chosen day's, today's or the nearest that is allowed", () => {
    const { unmount } = render(<Demo selected="2024-02-29" />);
    expect(grids()).toEqual(["February 2024"]);
    unmount();
    const { unmount: next } = render(<Demo />);
    expect(grids()).toEqual(["December 2026"]);
    next();
    render(<Demo max="2020-06-15" />);
    expect(grids()).toEqual(["June 2020"]);
    expect(inTabOrder()).toEqual(["2020-06-01"]);
  });

  it("follow a chosen day that is set from outside", () => {
    const { rerender } = render(<Demo selected="2026-12-24" />);
    rerender(<Demo selected="2027-03-05" />);
    expect(grids()).toEqual(["March 2027"]);
    expect(inTabOrder()).toEqual(["2027-03-05"]);
  });

  it("show the days beside one month, and a press goes there", async () => {
    const onDayPress = vi.fn();
    render(<Demo onDayPress={onDayPress} />);
    const outside = day(/30 November 2026/);
    expect(outside).toHaveAttribute("tabindex", "-1");
    await userEvent.click(outside);
    expect(onDayPress).toHaveBeenCalledWith("2026-11-30", expect.anything());
    expect(grids()).toEqual(["November 2026"]);
    expect(focused()).toBe("2026-11-30");
  });

  it("show no day twice when there are two", async () => {
    render(<Demo months={2} />);
    expect(grids()).toEqual(["December 2026", "January 2027"]);
    const dates = [...document.querySelectorAll<HTMLElement>("[data-date]")].map(
      (button) => button.dataset.date,
    );
    expect(dates).toHaveLength(62);
    expect(new Set(dates).size).toBe(62);
    expect(inTabOrder()).toEqual(["2026-12-24"]);
    act(() => day(/24 December/).focus());
    // To the month beside it nothing moves, and past it one month goes.
    await userEvent.keyboard("{PageDown}");
    expect(grids()).toEqual(["December 2026", "January 2027"]);
    await userEvent.keyboard("{PageDown}");
    expect(grids()).toEqual(["January 2027", "February 2027"]);
    expect(focused()).toBe("2027-02-24");
  });

  it("are chosen from menus that hold what is allowed", async () => {
    render(
      <Demo min="2024-05-01" max="2026-12-31" selected="2026-12-24" frame={{ caption: "menus" }} />,
    );
    await userEvent.click(screen.getByRole("combobox", { name: "Choose a year" }));
    expect((await screen.findAllByRole("option")).map((option) => option.textContent)).toEqual([
      "2024",
      "2025",
      "2026",
    ]);
    await userEvent.click(screen.getByRole("option", { name: "2024" }));
    expect(grids()).toEqual(["December 2024"]);
    // The years go before the months come, or they would be counted too.
    await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
    await userEvent.click(screen.getByRole("combobox", { name: "Choose a month" }));
    const months = (await screen.findAllByRole("option")).map((option) => option.textContent);
    expect(months).toHaveLength(8);
    expect(months[0]).toBe("May");
    await userEvent.click(screen.getByRole("option", { name: "May" }));
    expect(grids()).toEqual(["May 2024"]);
  });

  it("come from another calendar", async () => {
    // Every month is a week: enough to see that nothing here counts on Gregorian ones.
    const start = Date.UTC(2026, 0, 5);
    const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
    const week = 7 * 86_400_000;
    const weeks: CalendarSystem = {
      id: "gregory",
      monthOf: (date) =>
        `2026-${String(Math.floor((Date.parse(date) - start) / week) + 1).padStart(2, "0")}`,
      daysOfMonth: (month) =>
        Array.from({ length: 7 }, (_, i) =>
          iso(start + (Number(month.slice(5)) - 1) * week + i * 86_400_000),
        ),
      addMonths: (date, months) => iso(Date.parse(date) + months * week),
      addYears: (date) => date,
    };
    render(<Demo system={weeks} selected="2026-01-14" />);
    expect(screen.getAllByRole("gridcell")).toHaveLength(7);
    expect(day(/14 January/)).toHaveTextContent("3");
    await userEvent.click(day("Next month"));
    expect(day(/19 January/)).toHaveTextContent("1");
  });
});

describe("a day", () => {
  it("says what it is", () => {
    render(
      <Demo
        dayState={(date) => ({
          selected: date === "2026-12-24",
          ...(date === "2026-12-28" && { rangeStart: true, label: "start of range" }),
          ...(date === "2026-12-29" && { marks: [{ tone: "chart-1", label: "events", count: 3 }] }),
        })}
      />,
    );
    const today = day(/^Thursday,? 24 December 2026, Today, selected$/);
    expect(today).toHaveAttribute("aria-current", "date");
    expect(today.parentElement).toHaveAttribute("aria-selected", "true");
    expect(day(/28 December 2026, start of range$/)).toBeInTheDocument();
    const marked = day(/29 December 2026, events: 3$/);
    expect(marked.querySelectorAll("[data-slot=calendar-mark]")).toHaveLength(3);
    expect(screen.getAllByRole("gridcell", { selected: true })).toHaveLength(2);
  });

  it("shows each kind of mark before it counts one of them", () => {
    const marks = [
      { tone: "chart-1", label: "events", count: 4 },
      { tone: "chart-2", label: "holiday" },
      { tone: "chart-3", label: "notes", count: 0 },
    ] as const;
    render(<Demo dayState={(date) => (date === "2026-12-29" ? { marks } : undefined)} />);
    const marked = day(/29 December 2026, events: 4, holiday, notes: 0$/);
    const tones = [...marked.querySelectorAll("[data-slot=calendar-mark]")].map(
      (mark) => /chart-\d/.exec(mark.className)?.[0],
    );
    expect(tones).toEqual(["chart-1", "chart-1", "chart-2"]);
  });

  it("has no band where a calendar only says that it is no end of a range", () => {
    render(<Demo dayState={(date) => ({ rangeEnd: date === "2026-12-24" })} />);
    const classes = (name: RegExp) => day(name).parentElement?.className;
    expect(classes(/24 December/)).toContain("before:absolute");
    expect(classes(/23 December/)).not.toContain("before:absolute");
  });

  it("is struck through when the app rules it out, and not beyond the limits", () => {
    render(<Demo min="2026-12-08" isDateDisabled={["2026-12-25", "2026-12-03"]} />);
    const isStruck = (name: RegExp) =>
      day(name)
        .querySelector("[data-slot=calendar-day-number]")
        ?.classList.contains("line-through");
    expect(isStruck(/25 December/)).toBe(true);
    expect(isStruck(/ 4 December/)).toBe(false);
    expect(isStruck(/ 3 December/)).toBe(false);
    expect(day(/ 4 December/)).toHaveAttribute("aria-disabled", "true");
  });

  it("carries something under its number", () => {
    render(<Demo frame={{ renderDay: (date, { outside }) => (outside ? null : date.slice(5)) }} />);
    expect(day(/24 December/)).toHaveTextContent("2412-24");
    expect(day(/30 November/)).toHaveTextContent(/^30$/);
  });

  it("tells which one the pointer or the focus is on, and not a finger's", async () => {
    const onDayHighlight = vi.fn();
    render(<Demo onDayHighlight={onDayHighlight} />);
    await userEvent.hover(day(/10 December/));
    expect(onDayHighlight).toHaveBeenLastCalledWith("2026-12-10");
    await userEvent.unhover(screen.getByRole("grid"));
    expect(onDayHighlight).toHaveBeenLastCalledWith(null);
    onDayHighlight.mockClear();
    await userEvent.pointer({ keys: "[TouchA]", target: day(/11 December/) });
    expect(onDayHighlight.mock.calls.filter(([date]) => date === "2026-12-12")).toEqual([]);
    act(() => day(/11 December/).focus());
    expect(onDayHighlight).toHaveBeenLastCalledWith("2026-12-11");
    act(() => day("Next month").focus());
    expect(onDayHighlight).toHaveBeenLastCalledWith(null);
  });

  it("isn't chosen while the calendar is read-only, and can't be reached while it is disabled", async () => {
    const onDayPress = vi.fn();
    const { rerender } = render(<Demo readOnly onDayPress={onDayPress} />);
    await userEvent.click(day(/10 December/));
    await userEvent.click(day("Next month"));
    expect(grids()).toEqual(["January 2027"]);
    expect(screen.getByRole("grid")).toHaveAttribute("aria-readonly", "true");
    rerender(<Demo disabled onDayPress={onDayPress} />);
    expect(day(/10 January/)).toBeDisabled();
    expect(day("Next month")).toBeDisabled();
    expect(onDayPress).not.toHaveBeenCalled();
  });
});

describe("the frame", () => {
  it("has whole names of weekdays, and numbers of weeks", () => {
    render(<Demo frame={{ showWeekNumbers: true }} />);
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Monday");
    const weeks = screen.getAllByRole("rowheader");
    expect(weeks.map((week) => week.textContent)).toEqual(["49", "50", "51", "52", "53"]);
    expect(weeks[3]).toHaveAccessibleName("Week 52");
  });

  it("counts weeks as Americans do when they start on Sunday", () => {
    render(<Demo locale="en-US" month="2027-01" frame={{ showWeekNumbers: true }} />);
    expect(screen.getAllByRole("rowheader")[0]).toHaveTextContent(/^1$/);
  });

  it("is drawn on a server without a clock, and taken over without a complaint", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => errors.mockRestore());
    const box = document.body.appendChild(document.createElement("div"));
    onTestFinished(() => box.remove());
    const page = <Demo today={undefined} />;
    box.innerHTML = renderToString(page);
    expect(box.querySelector("[data-date]")).toBeNull();
    expect(box.querySelectorAll("th")).toHaveLength(7);
    const root = await act(async () => hydrateRoot(box, page));
    onTestFinished(() => act(() => root.unmount()));
    expect(box.querySelector("[aria-current=date]")).not.toBeNull();
    expect(errors).not.toHaveBeenCalled();
  });

  it("passes the ref, the class and the props on", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Demo frame={{ ref, className: "gap-9", id: "own" }} />);
    expect(ref.current).toBe(screen.getByRole("group", { name: "Calendar" }));
    expect(ref.current).toHaveClass("gap-9");
    expect(ref.current).toHaveAttribute("id", "own");
  });

  it("has no accessibility violations, with a legend", async () => {
    const { container } = render(
      <Demo
        months={2}
        frame={{
          showWeekNumbers: true,
          footer: <CalendarLegend items={[{ tone: "chart-2", label: "Deliveries", count: 4 }]} />,
        }}
      />,
    );
    expect(within(screen.getByRole("list")).getByRole("listitem")).toHaveTextContent("Deliveries4");
    await expectNoA11yViolations(container);
  });
});
