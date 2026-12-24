import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, forwardRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { YearCalendar, type YearCalendarProps, type YearCalendarSpan } from "./year-calendar.js";

/** The browser asks its own clock, and `now` is for the server's HTML. */
const setToday = (now: string) => vi.setSystemTime(new Date(now));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  setToday("2026-12-24T12:00Z");
});
afterEach(() => {
  vi.useRealTimers();
});

const Year = forwardRef<HTMLDivElement, YearCalendarProps>((props, ref) => (
  <YearCalendar
    ref={ref}
    aria-label="Days off"
    locale="en-GB"
    year={2026}
    now="2026-12-24T12:00Z"
    timeZone="UTC"
    {...props}
  />
));

const cell = (date: string) => {
  const day = document.querySelector<HTMLElement>(`[data-date="${date}"]`);
  if (!day) throw new Error(`${date} isn't drawn`);
  return day;
};
const name = (date: string) => cell(date).getAttribute("aria-label");
const focused = () => (document.activeElement as HTMLElement).dataset.date;
const months = () =>
  [...document.querySelectorAll("[data-slot=year-calendar-month-title]")].map(
    (title) => title.textContent,
  );
const stops = () => [...document.querySelectorAll("td[tabindex='0']")];
const selected = () =>
  [...document.querySelectorAll<HTMLElement>("[aria-selected=true]")].map(
    (day) => day.dataset.date,
  );
const shownYear = () => document.querySelector("[data-slot=year-calendar-year]")?.textContent;

const holiday = { tone: "brand", label: "public holiday" } as const;
const leave = { tone: "success", label: "leave" } as const;
const trip: YearCalendarSpan = { ...leave, start: "2026-01-30", end: "2026-02-02" };

function Beside() {
  const [text, setText] = useState("");
  return (
    <>
      <input aria-label="Note" value={text} onChange={(event) => setText(event.target.value)} />
      <Year legend selection="single" marks={() => ({ ...leave })} spans={[{ ...trip }]} />
    </>
  );
}

describe("the year", () => {
  it("has twelve tables named by their months, and every day once", () => {
    render(<Year />);
    const tables = screen.getAllByRole("table");
    expect(tables.map((table) => table.getAttribute("aria-label"))).toEqual(
      expect.arrayContaining(["January 2026", "December 2026"]),
    );
    expect(tables).toHaveLength(12);
    expect(document.querySelectorAll("[data-date]")).toHaveLength(365);
    for (const table of tables) expect(within(table).getAllByRole("row")).toHaveLength(7);
  });

  it("knows leap years, and the first weekday of the locale", () => {
    const { rerender } = render(<Year year={2028} />);
    expect(document.querySelectorAll("[data-date]")).toHaveLength(366);
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Monday");
    rerender(<Year year={2028} locale="en-US" />);
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Sunday");
  });

  it("starts at another month and names both years", async () => {
    const onYearChange = vi.fn();
    render(<Year year={2026} startMonth={9} onYearChange={onYearChange} />);
    expect(months().at(0)).toBe("September");
    expect(months().at(-1)).toBe("August");
    expect(shownYear()).toBe("2026–2027");
    expect(screen.getAllByRole("table").at(-1)).toHaveAccessibleName("August 2027");
    await userEvent.click(screen.getByRole("button", { name: "Next year" }));
    expect(onYearChange).toHaveBeenCalledExactlyOnceWith(2027);
  });

  it("shows the school year that today is in", () => {
    setToday("2026-03-02T12:00Z");
    render(<Year year={undefined} startMonth={9} />);
    expect(shownYear()).toBe("2025–2026");
  });

  it("goes on and back by a year, and stops at the limits", async () => {
    const onYearChange = vi.fn();
    render(<Year year={undefined} onYearChange={onYearChange} max="2027-03-10" min="2026-06-01" />);
    const next = screen.getByRole("button", { name: "Next year" });
    expect(screen.getByRole("button", { name: "Previous year" })).toHaveAttribute("aria-disabled");
    await userEvent.click(next);
    expect(shownYear()).toBe("2027");
    expect(next).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(next);
    expect(onYearChange.mock.calls).toEqual([[2027]]);
  });

  it("comes from a server without a year, and waits for today", () => {
    const html = renderToString(<YearCalendar aria-label="Days off" locale="en-GB" />);
    expect(html).toContain("January");
    expect(html).toContain("December");
    expect(html).not.toContain("data-date");
    expect(html).toContain('aria-busy="true"');
    expect(renderToString(<Year year={undefined} />)).toContain('data-date="2026-12-24"');
  });
});

describe("marks", () => {
  it("shows two kinds on one day, and says both", () => {
    render(
      <Year
        marks={(date) => (date === "2026-01-30" ? { ...holiday, name: "Founders' Day" } : null)}
        spans={[trip]}
      />,
    );
    expect(cell("2026-01-30").querySelectorAll("[data-slot=year-calendar-fill]")).toHaveLength(2);
    expect(name("2026-01-30")).toMatch(
      /^Friday,? 30 January, leave, public holiday: Founders' Day$/,
    );
  });

  it("draws the first of three kinds, and says all of them", () => {
    const sick = { tone: "error", label: "ill" } as const;
    render(<Year marks={(date) => (date === "2026-05-04" ? [holiday, leave, sick] : null)} />);
    const day = cell("2026-05-04");
    expect(day.querySelectorAll("[data-slot=year-calendar-fill]")).toHaveLength(1);
    expect(day.querySelectorAll("[data-slot=year-calendar-sign]")).toHaveLength(3);
    expect(name("2026-05-04")).toMatch(/, public holiday, leave, ill$/);
  });

  it("counts a day once for each kind", () => {
    render(
      <Year
        legend
        marks={(date) =>
          date === "2026-02-02"
            ? [leave, { ...holiday, name: "One" }, { ...holiday, name: "Two" }]
            : null
        }
        spans={[trip, { ...leave, start: "2026-02-01", end: "2026-02-03" }]}
      />,
    );
    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringMatching(/leave.*5/),
      expect.stringMatching(/public holiday.*1/),
    ]);
  });

  it("counts only the days of the year that is shown", () => {
    render(<Year legend spans={[{ ...leave, start: "2026-12-30", end: "2027-01-05" }]} />);
    expect(screen.getByRole("listitem")).toHaveTextContent(/2$/);
  });

  it("leaves the count out while it is loading", () => {
    render(<Year legend loading spans={[trip]} />);
    expect(screen.getByRole("listitem")).toHaveTextContent(/^leave$/);
    for (const table of screen.getAllByRole("table")) {
      expect(table).toHaveAttribute("aria-busy", "true");
    }
  });
});

describe("without a selection", () => {
  it("is read as text, with no stop for Tab but the years", async () => {
    render(<Year marks={(date) => (date === "2026-05-04" ? holiday : null)} />);
    expect(stops()).toHaveLength(0);
    expect(screen.queryByRole("grid")).toBeNull();
    expect(name("2026-05-05")).toBeNull();
    expect(name("2026-12-24")).toMatch(/^Thursday,? 24 December, Today$/);
    expect(cell("2026-12-24")).toHaveAttribute("aria-current", "date");
  });

  it("makes the days pressable with onDayPress, and the names of the months with onMonthPress", async () => {
    const onDayPress = vi.fn();
    const onMonthPress = vi.fn();
    render(<Year onDayPress={onDayPress} onMonthPress={onMonthPress} />);
    await userEvent.click(cell("2026-07-14"));
    expect(onDayPress).toHaveBeenCalledExactlyOnceWith("2026-07-14");
    await userEvent.click(screen.getByRole("button", { name: "July 2026" }));
    expect(onMonthPress).toHaveBeenCalledExactlyOnceWith("2026-07");
    expect(onDayPress).toHaveBeenCalledTimes(1);
  });
});

describe("the keys", () => {
  it("go on from January's end to February, with one stop in all", async () => {
    render(<Year selection="single" defaultValue="2026-01-31" />);
    expect(stops()).toEqual([cell("2026-01-31")]);
    act(() => cell("2026-01-31").focus());
    for (const [key, date] of [
      ["{ArrowRight}", "2026-02-01"],
      ["{ArrowDown}", "2026-02-08"],
      ["{PageUp}", "2026-01-08"],
      ["{End}", "2026-01-11"],
      ["{Home}", "2026-01-05"],
    ] as const) {
      await userEvent.keyboard(key);
      expect(focused()).toBe(date);
      expect(stops()).toEqual([cell(date)]);
    }
    expect(selected()).toEqual(["2026-01-31"]);
  });

  it("go into the next year and back", async () => {
    const onYearChange = vi.fn();
    render(
      <Year
        year={undefined}
        startMonth={4}
        selection="single"
        defaultValue="2026-12-24"
        onYearChange={onYearChange}
      />,
    );
    act(() => cell("2026-12-24").focus());
    await userEvent.keyboard("{Shift>}{PageDown}{/Shift}");
    expect(focused()).toBe("2027-12-24");
    expect(shownYear()).toBe("2027–2028");
    await userEvent.keyboard("{Shift>}{PageUp}{PageUp}{/Shift}");
    expect(focused()).toBe("2025-12-24");
    expect(onYearChange.mock.calls).toEqual([[2027], [2026], [2025]]);
  });

  it("choose with Enter and with Space", async () => {
    const onValueChange = vi.fn();
    render(<Year selection="single" onValueChange={onValueChange} />);
    act(() => cell("2026-12-24").focus());
    await userEvent.keyboard("{Enter}{ArrowRight} ");
    expect(onValueChange.mock.calls).toEqual([["2026-12-24"], ["2026-12-25"]]);
    expect(name("2026-12-25")).toMatch(/, selected$/);
  });
});

describe("a day", () => {
  it("can be ruled out, and is still reached", async () => {
    const onValueChange = vi.fn();
    render(
      <Year
        selection="single"
        isDateDisabled={(date) => date === "2026-12-25"}
        onValueChange={onValueChange}
      />,
    );
    act(() => cell("2026-12-24").focus());
    await userEvent.keyboard("{ArrowRight}{Enter}");
    expect(focused()).toBe("2026-12-25");
    expect(name("2026-12-25")).toMatch(/, unavailable$/);
    await userEvent.click(cell("2026-12-25"));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("brings its year along when it is set from outside", () => {
    const { rerender } = render(<Year year={undefined} selection="single" value="2026-05-01" />);
    rerender(<Year year={undefined} selection="single" value="2024-02-29" />);
    expect(shownYear()).toBe("2024");
    expect(selected()).toEqual(["2024-02-29"]);
  });

  it("does nothing while the calendar is disabled", async () => {
    const onDayPress = vi.fn();
    render(<Year disabled selection="single" onDayPress={onDayPress} />);
    fireEvent.click(cell("2026-07-14"));
    expect(onDayPress).not.toHaveBeenCalled();
    expect(stops()).toHaveLength(0);
    expect(screen.getAllByRole("grid")[0]).toHaveAttribute("aria-disabled", "true");
  });
});

describe("a range", () => {
  it("is told once, with the earlier day first, over two months", async () => {
    const onValueChange = vi.fn();
    render(<Year selection="range" onValueChange={onValueChange} />);
    await userEvent.click(cell("2026-02-02"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(name("2026-02-02")).toMatch(/, start of range$/);
    await userEvent.click(cell("2026-01-30"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith({
      start: "2026-01-30",
      end: "2026-02-02",
    });
    expect(selected()).toEqual(["2026-01-30", "2026-01-31", "2026-02-01", "2026-02-02"]);
    expect(name("2026-01-30")).toMatch(/, start of range$/);
    expect(name("2026-01-31")).toMatch(/, selected$/);
    expect(name("2026-02-02")).toMatch(/, end of range$/);
  });

  it("shows where it would go, and Escape takes the first day back", async () => {
    const onOuterKey = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a popup around it
      <div onKeyDown={onOuterKey}>
        <Year selection="range" />
      </div>,
    );
    act(() => cell("2026-03-10").focus());
    await userEvent.keyboard("{Enter}{ArrowRight}{ArrowRight}");
    expect(document.querySelectorAll("[data-slot=year-calendar-range]")).toHaveLength(3);
    // What isn't chosen isn't said to be.
    expect(selected()).toEqual(["2026-03-10"]);
    onOuterKey.mockClear();
    await userEvent.keyboard("{Escape}");
    expect(selected()).toEqual([]);
    expect(document.querySelector("[data-slot=year-calendar-range]")).toBeNull();
    expect(onOuterKey).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    expect(onOuterKey).toHaveBeenCalledTimes(1);
  });

  it("ends before a day that can't be chosen, or runs over it when that is allowed", async () => {
    const isDateDisabled = (date: string) => date === "2026-03-12";
    const { rerender } = render(<Year selection="range" isDateDisabled={isDateDisabled} />);
    expect(cell("2026-03-14")).not.toHaveAttribute("aria-disabled");
    await userEvent.click(cell("2026-03-10"));
    expect(cell("2026-03-11")).not.toHaveAttribute("aria-disabled");
    expect(cell("2026-03-14")).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(cell("2026-03-14"));
    expect(selected()).toEqual(["2026-03-10"]);
    rerender(<Year selection="range" isDateDisabled={isDateDisabled} acrossDisabled />);
    await userEvent.click(cell("2026-03-14"));
    expect(selected()).toHaveLength(5);
  });

  it("is given up when the focus leaves the calendar, and not on the way to another year", async () => {
    render(
      <>
        <Year year={undefined} selection="range" />
        <button type="button">Elsewhere</button>
      </>,
    );
    await userEvent.click(cell("2026-12-30"));
    await userEvent.click(screen.getByRole("button", { name: "Next year" }));
    await userEvent.click(screen.getByRole("button", { name: "Previous year" }));
    expect(selected()).toEqual(["2026-12-30"]);
    await userEvent.click(screen.getByRole("button", { name: "Elsewhere" }));
    expect(selected()).toEqual([]);
  });

  it("keeps its first day when somebody presses beside the days", async () => {
    render(<Year year={undefined} selection="range" />);
    await userEvent.click(cell("2026-12-30"));
    await userEvent.click(document.querySelector("[data-slot=year-calendar-gap]") as Element);
    expect(selected()).toEqual(["2026-12-30"]);
    // Safari gives a pressed button no focus by itself.
    const next = screen.getByRole("button", { name: "Next year" });
    fireEvent.mouseDown(next.firstElementChild as Element);
    expect(next).toHaveFocus();
    expect(selected()).toEqual(["2026-12-30"]);
  });

  it("is a choice of several days, and days that are only pressed are none", () => {
    const { rerender } = render(<Year selection="range" />);
    expect(screen.getAllByRole("grid")[0]).toHaveAttribute("aria-multiselectable", "true");
    expect(cell("2026-03-10")).toHaveAttribute("aria-selected", "false");
    rerender(<Year onDayPress={() => {}} />);
    expect(screen.getAllByRole("grid")[0]).not.toHaveAttribute("aria-multiselectable");
    expect(cell("2026-03-10")).not.toHaveAttribute("aria-selected");
  });

  it("says what comes next to screen readers", async () => {
    render(<Year selection="range" />);
    fireEvent.click(cell("2026-03-10"));
    expect(
      await screen.findByText("Start 10 March 2026. Choose the last day.", {}, { timeout: 3000 }),
    ).toBeInTheDocument();
  });
});

describe("the page around it", () => {
  it("draws no day again when somebody types beside 365 marked days", async () => {
    render(<Beside />);
    const seen: MutationRecord[] = [];
    const observer = new MutationObserver((records) => seen.push(...records));
    const calendar = screen.getByRole("group", { name: "Days off" });
    observer.observe(calendar, { attributes: true, childList: true, subtree: true });
    await userEvent.type(screen.getByRole("textbox"), "leave");
    expect(seen).toHaveLength(0);
    observer.disconnect();
  });

  it("draws two months again when the focus goes from one to the other", async () => {
    render(<Year selection="single" defaultValue="2026-01-31" />);
    act(() => cell("2026-01-31").focus());
    const seen = new Set<string | null | undefined>();
    const observer = new MutationObserver((records) => {
      for (const { target } of records) {
        const month = (target as Element).closest?.("[data-slot=year-calendar-month]");
        if (month) seen.add(month.firstElementChild?.textContent);
      }
    });
    observer.observe(document.body, { attributes: true, childList: true, subtree: true });
    await userEvent.keyboard("{ArrowRight}");
    await Promise.resolve();
    expect([...seen].sort()).toEqual(["February", "January"]);
    observer.disconnect();
  });

  it("scrolls to the present month only when it is asked to, and once", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    onTestFinished(() => {
      Reflect.deleteProperty(Element.prototype, "scrollIntoView");
    });
    const { unmount } = render(<Year />);
    expect(scrollIntoView).not.toHaveBeenCalled();
    unmount();
    const { rerender } = render(<Year scrollToToday />);
    rerender(<Year scrollToToday loading />);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect((scrollIntoView.mock.contexts[0] as Element).textContent).toMatch(/^December/);
  });

  it("gives the frame its ref, class and other props", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Year ref={ref} className="own" id="year" />);
    expect(ref.current).toHaveClass("own");
    expect(ref.current).toHaveAttribute("id", "year");
    expect(ref.current).toHaveAttribute("data-slot", "year-calendar");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <Year
        legend
        selection="range"
        defaultValue={{ start: "2026-01-30", end: "2026-02-02" }}
        spans={[trip]}
        onMonthPress={() => {}}
      />,
    );
    await expectNoA11yViolations(container);
  }, 60_000);
});
