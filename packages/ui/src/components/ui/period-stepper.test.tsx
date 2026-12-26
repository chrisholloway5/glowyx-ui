import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import {
  type ComponentPropsWithoutRef,
  createRef,
  forwardRef,
  type ReactElement,
  StrictMode,
  useState,
} from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { PeriodUnit } from "../../lib/date-periods.js";
import {
  PeriodStepper,
  PeriodStepperLabel,
  PeriodStepperNext,
  PeriodStepperPrevious,
  type PeriodStepperProps,
  PeriodStepperRow,
  PeriodStepperToday,
  PeriodStepperUnits,
} from "./period-stepper.js";
import { PeriodStepperPicker, type PeriodStepperPickerProps } from "./period-stepper-picker.js";

const at = (moment: string) => vi.setSystemTime(new Date(moment));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  at("2026-12-24T12:00:00Z");
});
afterEach(() => {
  vi.useRealTimers();
});

const settings = { locale: "en-GB", timeZone: "UTC" } as const;
const Stepper = (props: PeriodStepperProps) => <PeriodStepper {...settings} {...props} />;

/** A stepper with a picker in place of the label. */
function Picking({ picker, ...props }: PeriodStepperProps & { picker?: PeriodStepperPickerProps }) {
  return (
    <Stepper {...props}>
      <PeriodStepperRow>
        <PeriodStepperPrevious />
        <PeriodStepperPicker {...picker} />
        <PeriodStepperNext />
      </PeriodStepperRow>
      <PeriodStepperToday />
    </Stepper>
  );
}

/** A router's link. */
const RouterLink = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<"a">>(function RouterLink(
  { children, ...props },
  ref,
) {
  return (
    <a ref={ref} data-router="" {...props}>
      {children}
    </a>
  );
});

/** As a router does it: the address has the value, and changes a moment later. */
function Late({ asked }: { asked: string[] }) {
  const [value, setValue] = useState("2026-12");
  const onValueChange = (next: string) => {
    asked.push(next);
    setTimeout(() => setValue(next), 200);
  };
  return <Stepper value={value} onValueChange={onValueChange} />;
}

const group = () => screen.getByRole("group", { name: "Period" });
const label = () => group().querySelector("[data-slot=period-stepper-text]");
const previous = () => screen.getByRole("button", { name: /^Previous/ });
const next = () => screen.getByRole("button", { name: /^Next/ });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const press = (element: HTMLElement) => userEvent.click(element);
const dates = (start: string, end: string) => expect.objectContaining({ start, end });
/** It can still have the focus, unlike with `disabled`. */
const isOff = (element: HTMLElement) => element.getAttribute("aria-disabled") === "true";

describe("the period", () => {
  it("is the present one when nobody says another", async () => {
    const { container } = render(<Stepper />);
    expect(label()).toHaveTextContent(/^December 2026$/);
    expect(previous()).toHaveAccessibleName("Previous month, November 2026");
    expect(next()).toHaveAccessibleName("Next month, January 2027");
    await expectNoA11yViolations(container);
  });

  it.each<[PeriodUnit, string, string, string]>([
    ["day", "Thu, 24 December 2026", "Wed, 23 December 2026", "Fri, 25 December 2026"],
    [
      "week",
      "Week 52, 21–27 Dec 2026",
      "Week 51, 14–20 Dec 2026",
      "Week 53, 28 Dec 2026 – 3 Jan 2027",
    ],
    ["month", "December 2026", "November 2026", "January 2027"],
    ["quarter", "Q4 2026", "Q3 2026", "Q1 2027"],
    ["year", "2026", "2025", "2027"],
  ])("is written as a %s", (unit, now, before, after) => {
    render(<Stepper unit={unit} />);
    expect(label()).toHaveTextContent(now);
    expect(previous()).toHaveAccessibleName(`Previous ${unit}, ${before}`);
    expect(next()).toHaveAccessibleName(`Next ${unit}, ${after}`);
  });

  it("steps over New Year in weeks and quarters, and gives the dates along", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Stepper key="week" unit="week" defaultValue="2026-W52" onValueChange={onValueChange} />,
    );
    await press(next());
    expect(onValueChange).toHaveBeenLastCalledWith("2026-W53", {
      start: "2026-12-28",
      end: "2027-01-03",
      reason: "next",
      event: expect.any(Event),
    });
    await press(next());
    expect(onValueChange).toHaveBeenLastCalledWith("2027-W01", dates("2027-01-04", "2027-01-10"));
    await press(previous());
    await press(previous());
    expect(label()).toHaveTextContent("Week 52, 21–27 Dec 2026");

    rerender(
      <Stepper key="quarter" unit="quarter" defaultValue="2026-Q4" onValueChange={onValueChange} />,
    );
    await press(next());
    expect(onValueChange).toHaveBeenLastCalledWith("2027-Q1", dates("2027-01-01", "2027-03-31"));
  });

  it("begins its year where the books do", async () => {
    const onValueChange = vi.fn();
    render(
      <Stepper
        unit="quarter"
        fiscalYearStart={4}
        defaultValue="2026-Q4"
        onValueChange={onValueChange}
      />,
    );
    expect(label()).toHaveTextContent("Q4 2026/27");
    await press(next());
    expect(onValueChange).toHaveBeenCalledWith("2027-Q1", dates("2027-04-01", "2027-06-30"));
  });

  it("counts weeks from Monday in every language, unless it is told another day", () => {
    const { rerender } = render(<Stepper unit="week" locale="en-US" value="2026-W52" />);
    expect(label()).toHaveTextContent("Week 52, Dec 21–27, 2026");
    rerender(
      <Stepper unit="week" locale="en-US" value="2026-W52" weekStartsOn={0} minimalDays={1} />,
    );
    expect(label()).toHaveTextContent("Week 52, Dec 20–26, 2026");
  });

  it("takes a day for the period that it is in", async () => {
    const onValueChange = vi.fn();
    render(<Stepper unit="week" value="2026-12-24" onValueChange={onValueChange} />);
    expect(label()).toHaveTextContent("Week 52");
    await press(previous());
    expect(onValueChange).toHaveBeenCalledWith("2026-W51", dates("2026-12-14", "2026-12-20"));
  });

  it("shows the present one, and says so, for a value that is none", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Stepper value="2025-W53" unit="week" />);
    expect(label()).toHaveTextContent("Week 52, 21–27 Dec 2026");
    expect(error).toHaveBeenCalledWith(expect.stringContaining('"2025-W53"'));
    error.mockRestore();
  });

  it("does what its owner says, and nothing else", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Stepper value="2026-05" onValueChange={onValueChange} />);
    await press(next());
    expect(onValueChange).toHaveBeenCalledWith("2026-06", dates("2026-06-01", "2026-06-30"));
    expect(label()).toHaveTextContent("May 2026");
    rerender(<Stepper value="2026-09" onValueChange={onValueChange} />);
    expect(label()).toHaveTextContent("September 2026");
  });

  it("stays where it is at midnight", () => {
    at("2026-12-31T23:59:00Z");
    const { rerender } = render(<Stepper />);
    act(() => {
      at("2027-01-01T00:01:00Z");
      window.dispatchEvent(new Event("focus"));
    });
    rerender(<Stepper />);
    expect(label()).toHaveTextContent("December 2026");
    expect(button("This month")).toBeEnabled();
  });

  it("writes it in another language, in your words and in your own way", () => {
    const { rerender } = render(
      <Stepper
        locale="de-DE"
        labels={{
          period: "Zeitraum",
          previous: () => "Voriger Monat",
          next: () => "Nächster Monat",
          thisPeriod: () => "Dieser Monat",
        }}
      />,
    );
    expect(screen.getByRole("group", { name: "Zeitraum" })).toHaveTextContent("Dezember 2026");
    expect(button("Voriger Monat, November 2026")).toBeVisible();
    expect(button("Dieser Monat")).toBeVisible();
    rerender(<Stepper unit="week" format={(value, { start }) => `${value} from ${start}`} />);
    expect(label()).toHaveTextContent("2026-W52 from 2026-12-21");
    expect(next()).toHaveAccessibleName("Next week, 2026-W53 from 2026-12-28");
  });

  it("marks the present one as so far, and no other", async () => {
    render(<Stepper showPartial />);
    expect(label()).toHaveTextContent("December 2026 so far");
    expect(previous()).toHaveAccessibleName("Previous month, November 2026");
    await press(previous());
    expect(label()).toHaveTextContent(/^November 2026$/);
  });

  it("holds the place of the longest one beside it, for nobody to hear", () => {
    render(<Stepper value="2026-05" />);
    const widest = group().querySelector("[data-slot=period-stepper-widest]");
    expect(widest).toHaveAttribute("aria-hidden", "true");
    expect(widest?.textContent).toContain("September 2026");
    // Not all twelve: what is much shorter can't be the widest.
    expect(widest?.textContent).not.toContain("May");
  });
});

describe("the limits", () => {
  it("switch an arrow off without taking the focus away", async () => {
    const onValueChange = vi.fn();
    render(<Stepper defaultValue="2026-11" max="2026-12-24" onValueChange={onValueChange} />);
    next().focus();
    await userEvent.keyboard("{Enter}");
    expect(label()).toHaveTextContent("December 2026");
    expect(next()).toHaveFocus();
    expect(isOff(next())).toBe(true);
    expect(next()).toHaveAccessibleName("Next month");
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(isOff(previous())).toBe(false);
  });

  it("are today with one word", async () => {
    render(<Stepper unit="day" max="today" min="2026-12-23" />);
    expect(isOff(next())).toBe(true);
    await press(previous());
    expect(label()).toHaveTextContent("Wed, 23 December 2026");
    expect(isOff(previous())).toBe(true);
    expect(isOff(next())).toBe(false);
  });

  it("let somebody back who is beyond them", async () => {
    render(<Stepper defaultValue="2027-06" max="today" />);
    expect(isOff(next())).toBe(true);
    await press(previous());
    expect(label()).toHaveTextContent("May 2027");
  });

  it("end with the calendar", () => {
    render(<Stepper defaultValue="9999-12" />);
    expect(isOff(next())).toBe(true);
    expect(isOff(previous())).toBe(false);
  });
});

describe("today", () => {
  it("goes back to the present, and keeps the focus there without a Tab stop", async () => {
    const onValueChange = vi.fn();
    render(<Stepper defaultValue="2026-09" onValueChange={onValueChange} />);
    await press(button("This month"));
    expect(onValueChange).toHaveBeenCalledWith("2026-12", dates("2026-12-01", "2026-12-31"));
    expect(isOff(button("This month"))).toBe(true);
    expect(button("This month")).toHaveAttribute("tabindex", "-1");
    expect(button("This month")).toHaveFocus();
    await press(previous());
    expect(isOff(button("This month"))).toBe(false);
    expect(button("This month")).not.toHaveAttribute("tabindex", "-1");
  });

  it.each<[PeriodUnit, string]>([
    ["day", "Today"],
    ["week", "This week"],
    ["quarter", "This quarter"],
    ["year", "This year"],
  ])("has the name of the %s", (unit, name) => {
    render(<Stepper unit={unit} />);
    expect(button(name)).toBeVisible();
  });

  it("isn't offered where it can't be chosen", () => {
    render(<Stepper defaultValue="2026-05" max="2026-10" />);
    expect(screen.queryByRole("button", { name: "This month" })).toBeNull();
  });
});

describe("another unit", () => {
  const units = ["day", "week", "month"] as const;

  it("keeps the day, also over a shorter month", async () => {
    const onValueChange = vi.fn();
    const onUnitChange = vi.fn();
    render(
      <Stepper
        units={units}
        defaultUnit="day"
        defaultValue="2026-03-31"
        onValueChange={onValueChange}
        onUnitChange={onUnitChange}
      />,
    );
    expect(button("Day")).toHaveAttribute("aria-pressed", "true");
    await press(button("Month"));
    expect(onUnitChange).toHaveBeenCalledWith("month");
    expect(onValueChange).toHaveBeenLastCalledWith("2026-03", dates("2026-03-01", "2026-03-31"));
    await press(previous());
    await press(button("Day"));
    expect(label()).toHaveTextContent("Sat, 28 February 2026");
    await press(button("Month"));
    await press(next());
    await press(button("Day"));
    expect(label()).toHaveTextContent("Sat, 28 March 2026");
  });

  it("goes on from one start: 31 March, February, and 31 March again", async () => {
    render(<Stepper units={units} defaultUnit="day" defaultValue="2026-03-31" />);
    await press(button("Month"));
    await press(previous());
    await press(next());
    await press(button("Day"));
    expect(label()).toHaveTextContent("Tue, 31 March 2026");
  });

  it("is that of today when it is inside, and of the first day otherwise", async () => {
    const { rerender } = render(<Stepper key="now" units={units} defaultValue="2026-12" />);
    await press(button("Week"));
    expect(label()).toHaveTextContent("Week 52, 21–27 Dec 2026");
    rerender(<Stepper key="then" units={units} defaultValue="2026-10" />);
    await press(button("Week"));
    expect(label()).toHaveTextContent("Week 40, 28 Sept – 4 Oct 2026");
  });

  it("forgets the day when somebody goes to the present", async () => {
    render(<Stepper units={units} defaultUnit="day" defaultValue="2026-03-31" />);
    await press(button("Month"));
    await press(button("This month"));
    await press(button("Day"));
    expect(label()).toHaveTextContent("Thu, 24 December 2026");
  });

  it("stays within the limits, and one is always chosen", async () => {
    const onUnitChange = vi.fn();
    render(
      <Stepper units={units} defaultValue="2026-12" min="2026-12-26" onUnitChange={onUnitChange} />,
    );
    await press(button("Month"));
    expect(onUnitChange).not.toHaveBeenCalled();
    expect(button("Month")).toHaveAttribute("aria-pressed", "true");
    await press(button("Day"));
    expect(label()).toHaveTextContent("Sat, 26 December 2026");
  });

  it("can be its owner's, whose value may come later", () => {
    const { rerender } = render(<Stepper unit="day" value="2026-12-24" />);
    rerender(<Stepper unit="month" value="2026-12-24" />);
    expect(label()).toHaveTextContent("December 2026");
  });
});

describe("quick presses", () => {
  const presses = (times: number, element: HTMLElement) => {
    for (let i = 0; i < times; i += 1) fireEvent.click(element);
  };

  it("all count, and the end is told once, after a pause", () => {
    vi.useFakeTimers();
    at("2026-12-24T12:00:00Z");
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(<Stepper onValueChange={onValueChange} onValueCommitted={onValueCommitted} />);
    presses(4, previous());
    expect(onValueChange).toHaveBeenCalledTimes(4);
    expect(label()).toHaveTextContent("August 2026");
    act(() => vi.advanceTimersByTime(299));
    expect(onValueCommitted).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onValueCommitted).toHaveBeenCalledTimes(1);
    expect(onValueCommitted).toHaveBeenCalledWith("2026-08", {
      start: "2026-08-01",
      end: "2026-08-31",
    });
  });

  it("go on from each other while the owner is still on the way", () => {
    vi.useFakeTimers();
    at("2026-12-24T12:00:00Z");
    const asked: string[] = [];
    render(<Late asked={asked} />);
    presses(2, previous());
    act(() => vi.advanceTimersByTime(100));
    presses(1, previous());
    act(() => vi.advanceTimersByTime(150));
    expect(label()).toHaveTextContent("October 2026");
    // The third one isn't there yet, and one goes back already.
    presses(1, next());
    expect(asked).toEqual(["2026-11", "2026-10", "2026-09", "2026-10"]);
    act(() => vi.advanceTimersByTime(500));
    expect(label()).toHaveTextContent("October 2026");
  });

  it("begin again from what is shown when the owner has refused", () => {
    vi.useFakeTimers();
    at("2026-12-24T12:00:00Z");
    const onValueChange = vi.fn();
    render(<Stepper value="2026-12" onValueChange={onValueChange} />);
    presses(1, previous());
    act(() => vi.advanceTimersByTime(2000));
    presses(1, previous());
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["2026-11", "2026-11"]);
  });

  it("stop at the limit, whatever is shown", () => {
    const onValueChange = vi.fn();
    render(<Stepper value="2026-10" max="2026-12" onValueChange={onValueChange} />);
    presses(5, next());
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["2026-11", "2026-12"]);
  });
});

describe("links", () => {
  const hrefFor = (value: string) => `#archive-${value}`;
  const link = (name: string) => screen.getByRole("link", { name });

  it("lead to each period", async () => {
    const { container } = render(
      <Stepper value="2026-11" max="today" hrefFor={hrefFor} units={["month", "year"]} />,
    );
    expect(link("Previous month, October 2026")).toHaveAttribute("href", "#archive-2026-10");
    expect(link("Next month, December 2026")).toHaveAttribute("href", "#archive-2026-12");
    expect(link("This month")).toHaveAttribute("href", "#archive-2026-12");
    expect(link("Year")).toHaveAttribute("href", "#archive-2026");
    expect(link("Month")).toHaveAttribute("aria-current", "true");
    expect(link("Year")).not.toHaveAttribute("aria-current");
    expect(screen.queryByRole("button")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("are right in a server's HTML", () => {
    const html = renderToString(<Stepper value="2026-11" hrefFor={hrefFor} />);
    expect(html).toContain('href="#archive-2026-10"');
    expect(html).toContain('href="#archive-2026-12"');
  });

  it("have no address at the limit and in the present, but keep the focus", async () => {
    const onValueChange = vi.fn();
    render(
      <Stepper
        defaultValue="2026-11"
        max="today"
        hrefFor={hrefFor}
        onValueChange={onValueChange}
      />,
    );
    await press(link("Next month, December 2026"));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(link("Next month")).toHaveFocus();
    for (const name of ["Next month", "This month"]) {
      expect(link(name)).not.toHaveAttribute("href");
      expect(link(name)).toHaveAttribute("aria-disabled", "true");
      await press(link(name));
    }
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("tell of a press, which can keep the browser on the page", () => {
    const onValueChange = vi.fn();
    render(<Stepper value="2026-11" hrefFor={hrefFor} onValueChange={onValueChange} />);
    const previous = link("Previous month, October 2026");
    expect(fireEvent.click(previous)).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith("2026-10", {
      start: "2026-10-01",
      end: "2026-10-31",
      reason: "previous",
      event: expect.any(MouseEvent),
    });
    onValueChange.mockImplementation((_, { event }) => event.preventDefault());
    expect(fireEvent.click(previous)).toBe(false);
    // Another tab gets that one, and this page stays as it is.
    onValueChange.mockClear();
    expect(fireEvent.click(previous, { ctrlKey: true })).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("change the unit too", async () => {
    const onUnitChange = vi.fn();
    render(<Stepper units={["week", "month"]} hrefFor={hrefFor} onUnitChange={onUnitChange} />);
    expect(link("Week")).toHaveAttribute("href", "#archive-2026-W52");
    await press(link("Month"));
    expect(onUnitChange).not.toHaveBeenCalled();
    await press(link("Week"));
    expect(onUnitChange).toHaveBeenCalledWith("week");
    expect(label()).toHaveTextContent("Week 52, 21–27 Dec 2026");
    expect(link("Week")).toHaveAttribute("aria-current", "true");
  });

  it("can be your router's, in every part or in one", () => {
    const { rerender } = render(
      <Stepper
        value="2026-11"
        max="2026-11"
        hrefFor={hrefFor}
        renderLink={({ href, value }) => <RouterLink href={href} data-value={value} />}
      />,
    );
    const previous = link("Previous month, October 2026");
    expect(previous).toHaveAttribute("data-router");
    expect(previous).toHaveAttribute("href", "#archive-2026-10");
    expect(previous).toHaveAttribute("data-value", "2026-10");
    // It is the same element with and without a way on, so the focus stays in it.
    expect(link("Next month")).toHaveAttribute("data-router");
    expect(link("Next month")).toHaveAttribute("aria-disabled", "true");
    expect(fireEvent.click(link("Next month"))).toBe(false);
    rerender(
      <Stepper value="2026-11" hrefFor={hrefFor}>
        <PeriodStepperNext render={<RouterLink />} className="size-6" />
      </Stepper>,
    );
    expect(link("Next month, December 2026")).toHaveAttribute("data-router");
    expect(link("Next month, December 2026")).toHaveAttribute("href", "#archive-2026-12");
    expect(link("Next month, December 2026")).toHaveClass("size-6");
  });
});

describe("out of use", () => {
  it("takes no press and has no Tab stop", async () => {
    const onValueChange = vi.fn();
    render(<Stepper disabled units={["day", "month"]} onValueChange={onValueChange} />);
    for (const element of screen.getAllByRole("button")) expect(element).toBeDisabled();
    fireEvent.click(previous());
    await userEvent.tab();
    expect(document.body).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(group()).toHaveAttribute("data-disabled");
  });
});

describe("on a server", () => {
  it("has the period that it was given, and no guess about today", () => {
    const read = (stepper: ReactElement) => {
      const page = document.createElement("div");
      page.innerHTML = renderToString(stepper);
      const text = (part: string) => page.querySelector(`[data-slot=period-stepper-${part}]`);
      return { text: text("text")?.textContent, today: text("today") };
    };
    const given = read(<Stepper value="2026-05" />);
    expect(given.text).toBe("May 2026");
    // It holds its place.
    expect(given.today).toHaveTextContent("This month");
    expect(given.today).toHaveClass("invisible");
    expect(read(<Stepper />).text).toBe("\u00a0");
    const known = read(<Stepper now="2026-12-24T12:00Z" />);
    expect(known.text).toBe("December 2026");
    expect(known.today).not.toHaveClass("invisible");
  });

  it("wakes up without a word, and knows today then", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const host = document.createElement("div");
    document.body.append(host);
    const app = (
      <StrictMode>
        <Stepper max="today" />
      </StrictMode>
    );
    host.innerHTML = renderToString(app);
    expect(within(host).getByRole("button", { name: "Next month" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    const root = await act(async () => hydrateRoot(host, app));
    expect(label()).toHaveTextContent("December 2026");
    expect(isOff(previous())).toBe(false);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
    act(() => root.unmount());
    host.remove();
  });
});

describe("the parts", () => {
  it("can be put in another order, with your own words, classes and elements", async () => {
    const ref = createRef<HTMLElement>();
    const row = createRef<HTMLElement>();
    render(
      <PeriodStepper
        ref={ref}
        {...settings}
        variant="joined"
        size="lg"
        className="gap-6"
        id="report"
        units={["month"]}
      >
        <PeriodStepperToday className="px-0">Now</PeriodStepperToday>
        <PeriodStepperRow ref={row} className="w-full">
          <PeriodStepperPrevious aria-label="Back" variant="secondary" />
          <PeriodStepperLabel render={<h2 />} className="text-start" />
          <PeriodStepperNext>Further</PeriodStepperNext>
        </PeriodStepperRow>
        <PeriodStepperUnits aria-label="By" className="ms-auto" />
      </PeriodStepper>,
    );
    expect(ref.current).toBe(group());
    expect(ref.current).toHaveAttribute("id", "report");
    expect(ref.current).toHaveClass("gap-6");
    expect(row.current).toHaveClass("w-full");
    expect(button("Now")).toHaveClass("px-0");
    expect(button("Back")).toHaveAttribute("data-variant", "secondary");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("December 2026");
    expect(next()).toHaveTextContent("Further");
    expect(screen.getByRole("group", { name: "By" })).toHaveClass("ms-auto");
  });

  it("run your handlers beside their own", async () => {
    const onClick = vi.fn();
    render(
      <Stepper>
        <PeriodStepperLabel />
        <PeriodStepperPrevious onClick={onClick} />
      </Stepper>,
    );
    await press(previous());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(label()).toHaveTextContent("November 2026");
  });

  it("need the stepper around them", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<PeriodStepperNext />)).toThrow(
      "Glowyx UI: PeriodStepperNext must be inside a PeriodStepper.",
    );
    error.mockRestore();
  });
});

describe("the picker", () => {
  const closed = () =>
    waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), { timeout: 1000 });

  it("opens the months, and gives the one that was pressed", async () => {
    const onValueChange = vi.fn();
    const { container } = render(<Picking onValueChange={onValueChange} max="today" />);
    const opener = button("Change month, December 2026");
    await expectNoA11yViolations(container);
    await press(opener);
    const popup = within(await screen.findByRole("dialog", { name: "Choose a month" }));
    await waitFor(() => expect(popup.getByRole("button", { name: /December 2026/ })).toHaveFocus());
    await press(popup.getByRole("button", { name: /February 2026/ }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("2026-02", dates("2026-02-01", "2026-02-28"));
    await closed();
    await waitFor(() => expect(button("Change month, February 2026")).toHaveFocus());
  });

  it.each<[PeriodUnit, string, RegExp, string]>([
    ["day", "Change day, Thu, 24 December 2026", /16 December 2026/, "2026-12-16"],
    ["week", "Change week, Week 52, 21–27 Dec 2026", /Week 51/, "2026-W51"],
    ["quarter", "Change quarter, Q4 2026", /^Second quarter 2026|^Q2/, "2026-Q2"],
    ["year", "Change year, 2026", /^2024/, "2024"],
  ])("opens the calendar of a %s", async (unit, name, target, value) => {
    const onValueChange = vi.fn();
    render(<Picking unit={unit} onValueChange={onValueChange} />);
    await press(button(name));
    const popup = within(await screen.findByRole("dialog", { name: `Choose a ${unit}` }));
    await press(popup.getByRole("button", { name: target }));
    expect(onValueChange).toHaveBeenCalledWith(value, expect.anything());
    await closed();
  });

  it("goes to the address of the month that was pressed, but to none that runs a script", async () => {
    const onValueChange = vi.fn();
    // In jsdom such an address runs.
    const hrefFor = (value: string) =>
      value === "2026-02" ? "java\nscript:void(document.title='It ran')" : `#archive-${value}`;
    render(<Picking hrefFor={hrefFor} onValueChange={onValueChange} />);
    const pick = async (month: RegExp) => {
      await press(button(/^Change month/));
      const popup = within(await screen.findByRole("dialog"));
      await press(popup.getByRole("button", { name: month }));
      await closed();
    };
    await pick(/March 2026/);
    await waitFor(() => expect(location.hash).toBe("#archive-2026-03"));
    await pick(/February 2026/);
    await new Promise((done) => setTimeout(done, 50));
    expect(document.title).toBe("");
    expect(onValueChange).toHaveBeenLastCalledWith("2026-02", expect.anything());
    location.hash = "";
  });

  it("closes at a press on the period that is chosen already", async () => {
    const onValueChange = vi.fn();
    render(<Picking onValueChange={onValueChange} />);
    await press(button(/^Change month/));
    const popup = within(await screen.findByRole("dialog"));
    await press(popup.getByRole("button", { name: /December 2026/ }));
    await closed();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("gives weeks that begin on Sunday their number too", async () => {
    const onValueChange = vi.fn();
    render(
      <Picking
        unit="week"
        locale="en-US"
        weekStartsOn={0}
        minimalDays={1}
        value="2026-W52"
        onValueChange={onValueChange}
      />,
    );
    await press(button("Change week, Week 52, Dec 20–26, 2026"));
    const popup = within(await screen.findByRole("dialog"));
    await press(popup.getByRole("button", { name: /December 13/ }));
    expect(onValueChange).toHaveBeenCalledWith("2026-W51", dates("2026-12-13", "2026-12-19"));
  });

  it("says the new period to a screen reader after a step, not after a choice", async () => {
    render(<Picking />);
    const said = () => group().querySelector("[data-slot=announcer]");
    expect(said()).toBeEmptyDOMElement();
    await press(previous());
    await waitFor(() => expect(said()).toHaveTextContent("November 2026"), { timeout: 2000 });
  });

  it("can be opened by its owner, in your words, and is out of use with the stepper", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Picking
        labels={{ change: (_, period) => `Ändern: ${period}`, choose: () => "Monat wählen" }}
        picker={{ open: true, onOpenChange, labels: { previousYear: "Voriges Jahr" } }}
      />,
    );
    const popup = await screen.findByRole("dialog", { name: "Monat wählen" });
    expect(within(popup).getByRole("button", { name: "Voriges Jahr" })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    rerender(<Picking disabled />);
    expect(screen.getByRole("button", { name: "Change month, December 2026" })).toBeDisabled();
  });
});
