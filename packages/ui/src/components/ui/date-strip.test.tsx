import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, forwardRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import { DateStrip, type DateStripProps } from "./date-strip.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

const Strip = forwardRef<HTMLDivElement, DateStripProps>((props, ref) => (
  <DateStrip ref={ref} aria-label="Day" locale="en-GB" today="2026-12-24" {...props} />
));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const month = () => document.querySelector("[data-slot=date-strip-month]")?.textContent;
const focused = () => document.activeElement?.getAttribute("data-date");
const drawn = () =>
  [...document.querySelectorAll("[data-date]")].map((day) => day.getAttribute("data-date"));
/** The one day that Tab reaches. */
const stop = () =>
  document.querySelector("[data-date][tabindex='0']")?.getAttribute("data-date") ?? null;
const reduceMotion = () =>
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        matches: query.includes("reduce"),
        addEventListener() {},
        removeEventListener() {},
      }) as unknown as MediaQueryList,
  );

afterEach(() => {
  vi.restoreAllMocks();
});

function Visit() {
  const [sent, setSent] = useState("");
  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get("day")));
      }}
    >
      <Field name="day">
        <FieldLabel>Day of the visit</FieldLabel>
        <DateStrip locale="en-GB" today="2026-12-24" required />
        <FieldError />
      </Field>
      <button type="submit">Book</button>
      <button type="reset">Reset</button>
      <output>{sent}</output>
    </Form>
  );
}

describe("DateStrip", () => {
  it("shows the week of today with a page on either side, and gives the day that is pressed", async () => {
    const onValueChange = vi.fn();
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<Strip ref={ref} className="mx-4" {...{ onValueChange }} />);
    expect(ref.current).toHaveClass("mx-4");
    expect(drawn()).toHaveLength(21);
    expect(drawn()[7]).toBe("2026-12-21");
    expect(stop()).toBe("2026-12-24");
    expect(month()).toBe("December 2026");
    await userEvent.click(button(/^Saturday,? 26 December 2026$/));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("2026-12-26");
    const chosen = screen.getByRole("gridcell", { selected: true });
    expect(within(chosen).getByRole("button")).toHaveAccessibleName(
      /^Saturday,? 26 December 2026, selected$/,
    );
    expect(focused()).toBe("2026-12-26");
    // A second press leaves it.
    await userEvent.click(button(/^Saturday,? 26/));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await expectNoA11yViolations(container);
  });

  it("begins today, or at min, when it isn't aligned", () => {
    const { rerender } = render(<Strip aligned={false} min="2026-12-24" />);
    expect(drawn()[0]).toBe("2026-12-24");
    expect(drawn()).toHaveLength(14);
    rerender(<Strip key="b" aligned={false} min="2027-01-04" />);
    expect(drawn()[0]).toBe("2027-01-04");
    rerender(<Strip key="c" aligned={false} min="2026-12-24" defaultValue="2027-01-02" />);
    // The page that the chosen day is on, counted from today.
    expect(stop()).toBe("2027-01-02");
    expect(drawn().slice(0, 8)).toEqual(expect.arrayContaining(["2026-12-24", "2026-12-31"]));
  });

  it("draws no more days than the limits allow", async () => {
    render(<Strip min="2026-12-23" max="2027-01-05" />);
    expect(drawn()[0]).toBe("2026-12-21");
    expect(drawn().at(-1)).toBe("2027-01-03");
    expect(button("Previous days")).toHaveAttribute("aria-disabled", "true");
    expect(button(/^Monday,? 21 December 2026, unavailable$/)).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await userEvent.click(button("Next days"));
    await waitFor(() => expect(drawn().at(-1)).toBe("2027-01-10"));
    await userEvent.click(button("Next days"));
    await waitFor(() => expect(button("Next days")).toHaveAttribute("aria-disabled", "true"));
    expect(button("Next days")).toHaveFocus();
  });

  it("names the month most days belong to, and both years over New Year", async () => {
    reduceMotion();
    render(<Strip defaultValue="2027-01-27" />);
    expect(month()).toBe("January 2027");
    await userEvent.click(button("Previous days"));
    await userEvent.click(button("Next days"));
    await userEvent.click(button("Next days"));
    // 1 to 7 February.
    expect(month()).toBe("February 2027");
    for (let i = 0; i < 4; i++) await userEvent.click(button("Next days"));
    // 1 to 7 March, and then the week of the 29th, with four days in April.
    expect(month()).toBe("March 2027");
    for (let i = 0; i < 4; i++) await userEvent.click(button("Next days"));
    expect(month()).toBe("April 2027");
    for (let i = 0; i < 13; i++) await userEvent.click(button("Previous days"));
    expect(month()).toBe("Dec 2026 to Jan 2027");
    expect(screen.getByRole("grid")).toHaveAccessibleName("Dec 2026 to Jan 2027");
  });

  it("goes on by keys, a page on with Page Down, and keeps the focus", async () => {
    const onPageChange = vi.fn();
    render(<Strip defaultValue="2026-12-24" onPageChange={onPageChange} />);
    act(() => button(/^Thursday,? 24/).focus());
    for (const [key, day] of [
      ["{ArrowRight}", "2026-12-25"],
      ["{End}", "2026-12-27"],
      ["{ArrowRight}", "2026-12-28"],
      ["{ArrowLeft}", "2026-12-27"],
      ["{Home}", "2026-12-21"],
      ["{PageDown}", "2026-12-28"],
      ["{PageDown}", "2027-01-04"],
      ["{PageUp}", "2026-12-28"],
    ] as const) {
      await userEvent.keyboard(key);
      expect(focused(), key).toBe(day);
      expect(stop(), key).toBe(day);
    }
    expect(onPageChange).toHaveBeenLastCalledWith({ start: "2026-12-28", end: "2027-01-03" });
    await waitFor(() => expect(drawn()).toHaveLength(21));
    expect(focused()).toBe("2026-12-28");
  });

  it("stops at the limits with the keys, on days that say why they are off", async () => {
    render(
      <Strip
        min="2026-12-22"
        max="2026-12-31"
        isDateDisabled={["2026-12-25"]}
        getDayDescription={(date) => (date === "2026-12-25" ? "Closed" : undefined)}
      />,
    );
    act(() => button(/^Thursday,? 24/).focus());
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toHaveAccessibleName(/^Friday,? 25 December 2026, Closed$/);
    await userEvent.keyboard("{Enter}{Home}");
    expect(screen.queryByRole("gridcell", { selected: true })).toBeNull();
    expect(focused()).toBe("2026-12-22");
    await userEvent.keyboard("{PageDown}{PageDown}");
    expect(focused()).toBe("2026-12-31");
  });

  it("turns the arrow keys round from right to left", async () => {
    render(
      <div dir="rtl" style={{ direction: "rtl" }}>
        <Strip />
      </div>,
    );
    act(() => button(/^Thursday,? 24/).focus());
    await userEvent.keyboard("{ArrowLeft}");
    expect(focused()).toBe("2026-12-25");
  });

  it("moves to a value from outside, and brings one back that is out of view", async () => {
    const { rerender } = render(<Strip value="2026-12-24" />);
    rerender(<Strip value="2027-03-10" />);
    expect(month()).toBe("March 2027");
    expect(stop()).toBe("2027-03-10");
    await userEvent.click(button("Next days"));
    await userEvent.click(button("Next days"));
    await userEvent.click(button("Back to 10 Mar 2027"));
    expect(focused()).toBe("2027-03-10");
    expect(screen.queryByRole("button", { name: /^Back to/ })).toBeNull();
    rerender(<Strip value={null} />);
    expect(month()).toBe("March 2027");
  });

  it("goes by the step it is given", async () => {
    reduceMotion();
    render(<Strip days={5} step={2} aligned={false} />);
    await userEvent.click(button("Next days"));
    expect(drawn()[5]).toBe("2026-12-26");
  });

  it("leads to the next free day when none in view is free", async () => {
    const findNextFree = vi.fn(() => "2027-01-04");
    const onValueChange = vi.fn();
    render(
      <Strip isDateDisabled={(date) => date < "2027-01-04"} {...{ findNextFree, onValueChange }} />,
    );
    expect(findNextFree).toHaveBeenLastCalledWith("2026-12-27");
    await userEvent.click(button("Next free day: 4 January"));
    expect(focused()).toBe("2027-01-04");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /^Next free/ })).toBeNull();
  });

  it("says marks and draws three dots at most, and what is written under a day", () => {
    render(
      <Strip
        marks={(date) =>
          date === "2026-12-24" ? { tone: "info", label: "Events", count: 5 } : null
        }
        renderDay={(date) => (date === "2026-12-26" ? "€20" : null)}
      />,
    );
    const day = button(/^Thursday,? 24 December 2026, Today, Events: 5$/);
    expect(day.parentElement?.querySelectorAll("[data-slot=date-strip-mark]")).toHaveLength(3);
    expect(button(/^Saturday,? 26 December 2026$/).parentElement).toHaveTextContent("€20");
  });

  it("opens the month, takes a day from it and moves there", async () => {
    render(<Strip withCalendar defaultValue="2026-12-24" />);
    const trigger = button("Choose a date");
    await userEvent.click(trigger);
    const popup = screen.getByRole("dialog", { name: "Choose a date" });
    await waitFor(() => expect(focused()).toBe("2026-12-24"));
    await userEvent.click(within(popup).getByRole("button", { name: "Next month" }));
    await userEvent.click(within(popup).getByRole("button", { name: /^Wednesday,? 20 January/ }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(month()).toBe("January 2027");
    expect(button(/^Wednesday,? 20 January.*selected$/)).toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("is named by its Field, checked, sent and reset with the form", async () => {
    render(<Visit />);
    await userEvent.click(button("Book"));
    await waitFor(() => expect(focused()).toBe("2026-12-24"));
    expect(screen.getByRole("group", { name: "Day of the visit" })).toHaveAttribute("data-invalid");
    await userEvent.keyboard("{ArrowRight}{Enter}");
    await userEvent.click(button("Book"));
    expect(document.querySelector("output")).toHaveTextContent("2026-12-25");
    await userEvent.click(button("Reset"));
    await waitFor(() => expect(screen.queryByRole("gridcell", { selected: true })).toBeNull());
  });

  it("chooses nothing while it is read-only or disabled", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Strip readOnly onValueChange={onValueChange} />);
    await userEvent.click(button(/^Friday,? 25/));
    expect(focused()).toBe("2026-12-25");
    rerender(<Strip disabled onValueChange={onValueChange} />);
    expect(button(/^Friday,? 25/)).toBeDisabled();
    expect(button("Next days")).toBeDisabled();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("speaks another language, with its own words", () => {
    render(
      <DateSettingsProvider locale="de" labels={{ today: "Heute" }}>
        <DateStrip
          aria-label="Tag"
          today="2026-12-24"
          labels={{ previousDays: "Tage davor", nextDays: "Tage danach" }}
        />
      </DateSettingsProvider>,
    );
    expect(button("Donnerstag, 24. Dezember 2026, Heute").parentElement).toHaveTextContent("Do24");
    expect(button("Tage danach")).toBeInTheDocument();
  });

  it("draws its frame on a server, and the days as soon as something says which", () => {
    const box = document.createElement("div");
    box.innerHTML = renderToString(<DateStrip aria-label="Day" />);
    expect(box.querySelector("[role=grid]")).toHaveAttribute("aria-busy", "true");
    box.innerHTML = renderToString(<DateStrip aria-label="Day" defaultValue="2026-12-24" />);
    expect(box.querySelectorAll("[data-date]")).toHaveLength(21);
  });
});
