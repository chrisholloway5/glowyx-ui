import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type FormEvent, type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import { Calendar, type CalendarProps } from "./calendar.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

const day = (name: string | RegExp) => screen.getByRole("button", { name });
const chosen = () =>
  [...document.querySelectorAll<HTMLElement>("[aria-selected=true] [data-date]")].map(
    (button) => button.dataset.date,
  );
const grids = () => screen.getAllByRole("grid").map((grid) => grid.getAttribute("aria-label"));

const december = (props: CalendarProps = {}) => (
  <Calendar aria-label="Day" locale="en-GB" today="2026-12-10" {...props} />
);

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

describe("one day", () => {
  it("is given as the text of the pressed day, and taken out by a second press", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(december({ onValueChange }));
    await user.click(day(/^Thursday,? 24 December 2026/));
    expect(onValueChange).toHaveBeenLastCalledWith("2026-12-24");
    expect(chosen()).toEqual(["2026-12-24"]);
    expect(day(/24 December 2026, selected$/)).toHaveFocus();
    await expectNoA11yViolations(container);
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(chosen()).toEqual([]);
  });

  it("stays when it is required", async () => {
    const onValueChange = vi.fn();
    render(december({ required: true, defaultValue: "2026-12-24", onValueChange }));
    await userEvent.click(day(/24 December/));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(chosen()).toEqual(["2026-12-24"]);
  });

  it("stays as its owner keeps it", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(december({ value: "2026-12-24", onValueChange }));
    await userEvent.click(day(/18 December/));
    expect(onValueChange).toHaveBeenLastCalledWith("2026-12-18");
    expect(chosen()).toEqual(["2026-12-24"]);
    // Another month comes along with a value from outside.
    rerender(december({ value: "2027-03-02" }));
    expect(chosen()).toEqual(["2027-03-02"]);
    expect(grids()).toEqual(["March 2027"]);
  });

  it("brings its month in when it belongs to the next one", async () => {
    render(december({ defaultValue: "2026-12-24" }));
    await userEvent.click(day(/^Saturday,? 2 January 2027/));
    expect(grids()).toEqual(["January 2027"]);
    expect(day(/^Saturday,? 2 January 2027, selected/)).toHaveFocus();
  });

  it("can't be chosen while the calendar is disabled or read-only", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(december({ disabled: true, onValueChange }));
    expect(day(/18 December/)).toBeDisabled();
    rerender(december({ readOnly: true, onValueChange }));
    await userEvent.click(day(/18 December/));
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(day("Next month"));
    expect(grids()).toEqual(["January 2027"]);
  });
});

describe("the first month", () => {
  it.each([
    ["the value's", { value: "2026-03-05" }, "March 2026"],
    ["the limit's nearest to today", { min: "2027-04-10" }, "April 2027"],
    ["today's", {}, "December 2026"],
  ])("is %s", (_, props, month) => {
    render(december(props));
    expect(grids()).toEqual([month]);
  });
});

describe("limits", () => {
  it("say why a day is off", async () => {
    const onValueChange = vi.fn();
    render(
      december({
        min: "2026-12-10",
        isDateDisabled: ["2026-12-25"],
        getDayDescription: (date) => (date === "2026-12-25" ? "Closed for Christmas" : undefined),
        onValueChange,
      }),
    );
    const closed = day(/25 December 2026, Closed for Christmas$/);
    expect(closed).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(closed);
    await userEvent.click(day(/9 December 2026, unavailable$/));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("allow nothing when min is after max, and say so in development", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => log.mockRestore());
    render(december({ min: "2026-12-20", max: "2026-12-10" }));
    expect(log).toHaveBeenCalledWith(expect.stringContaining("no day of this calendar"));
    expect(document.querySelectorAll("[data-date]:not([aria-disabled])")).toHaveLength(0);
  });
});

describe("several days", () => {
  it("are kept in order of date, and stop at maxSelected", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(december({ multiple: true, maxSelected: 3, onValueChange }));
    expect(screen.getByRole("grid")).toHaveAttribute("aria-multiselectable", "true");
    for (const date of [24, 7, 15]) await user.click(day(new RegExp(`y,? ${date} December`)));
    expect(onValueChange).toHaveBeenLastCalledWith(["2026-12-07", "2026-12-15", "2026-12-24"]);
    const other = day(/18 December 2026, At most 3 days$/);
    await user.click(other);
    expect(onValueChange).toHaveBeenCalledTimes(3);
    // Nobody ruled it out: it isn't struck through.
    expect(other.querySelector("[data-slot=calendar-day-number]")).not.toHaveClass("line-through");
    await user.click(day(/15 December/));
    expect(onValueChange).toHaveBeenLastCalledWith(["2026-12-07", "2026-12-24"]);
    expect(day(/18 December/)).not.toHaveAttribute("aria-disabled");
  });

  it("leave the month where it is when one is taken out", async () => {
    render(december({ multiple: true, defaultValue: ["2026-12-07", "2027-01-15"] }));
    await userEvent.click(day("Next month"));
    await userEvent.click(day(/15 January/));
    expect(grids()).toEqual(["January 2027"]);
    expect(chosen()).toEqual([]);
  });
});

describe("in a form", () => {
  it("is named by its Field, sent under its name and reset with the form", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Sent>
        <Field name="pickup">
          <FieldLabel>Pick-up day</FieldLabel>
          {december({ "aria-label": undefined, defaultValue: "2026-12-24" })}
          <FieldDescription>From 9:00.</FieldDescription>
        </Field>
      </Sent>,
    );
    const calendar = screen.getByRole("group", { name: "Pick-up day" });
    expect(calendar).toHaveAccessibleDescription("From 9:00.");
    await expectNoA11yViolations(container);
    await user.click(day(/18 December/));
    await user.click(day("Save"));
    expect(screen.getByRole("status")).toHaveTextContent('[["pickup","2026-12-18"]]');
    await user.click(day("Reset"));
    await vi.waitFor(() => expect(chosen()).toEqual(["2026-12-24"]));
  });

  it("keeps the menus for month and year out of its Field", async () => {
    const onFormSubmit = vi.fn();
    const { container } = render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="born">
          <FieldLabel>Date of birth</FieldLabel>
          <Calendar caption="menus" min="1920-01-01" max="2026-12-24" defaultValue="1990-06-04" />
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    const ids = [...container.querySelectorAll("[id]")].map(({ id }) => id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    expect(screen.getByRole("combobox", { name: "Choose a month" })).toHaveTextContent("June");
    expect(screen.getByRole("combobox", { name: "Choose a year" })).toHaveTextContent("1990");
    await userEvent.click(screen.getByText("Date of birth"));
    expect(screen.queryByRole("option")).toBeNull();
    await userEvent.click(day("Save"));
    expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ born: "1990-06-04" });
  });

  it("sends each of several days", async () => {
    render(
      <Sent>
        {december({ multiple: true, name: "off", defaultValue: ["2026-12-24", "2026-12-07"] })}
      </Sent>,
    );
    await userEvent.click(day("Save"));
    expect(screen.getByRole("status")).toHaveTextContent(
      '[["off","2026-12-07"],["off","2026-12-24"]]',
    );
  });

  it("asks for a day, and leads to the calendar", async () => {
    render(
      <Sent>
        <Field name="pickup">
          <FieldLabel>Pick-up day</FieldLabel>
          {december({ "aria-label": undefined, required: true })}
          <FieldError match="valueMissing">Choose a day.</FieldError>
        </Field>
      </Sent>,
    );
    await userEvent.click(day("Save"));
    expect(await screen.findByText("Choose a day.")).toBeVisible();
    expect(screen.getByRole("group", { name: "Pick-up day" })).toHaveAttribute("data-invalid");
    await vi.waitFor(() => expect(day(/10 December/)).toHaveFocus());
  });

  it("refuses a day that can't be chosen any more", async () => {
    render(
      <Sent>
        <Field name="pickup">
          <FieldLabel>Pick-up day</FieldLabel>
          {december({ defaultValue: "2026-12-02", min: "2026-12-10" })}
          <FieldError />
        </Field>
      </Sent>,
    );
    await userEvent.click(day("Save"));
    expect(
      await screen.findByText("This day isn't available. Choose another."),
    ).toBeInTheDocument();
  });
});

it("says and draws marks, and what is under a day", () => {
  render(
    december({
      marks: (date) => (date === "2026-12-15" ? { tone: "info", label: "Events", count: 2 } : null),
      renderDay: (date) => (date === "2026-12-15" ? "£49" : null),
    }),
  );
  const marked = day(/15 December 2026, Events: 2$/);
  expect(marked.querySelectorAll("[data-slot=calendar-mark]")).toHaveLength(2);
  expect(marked).toHaveTextContent("15£49");
});

it("takes its words from the settings around it, and its ref and props to the frame", () => {
  const ref = createRef<HTMLDivElement>();
  render(
    <DateSettingsProvider labels={{ nextMonth: "Weiter", selected: "gewählt" }}>
      {december({ defaultValue: "2026-12-24", ref, className: "mine", id: "cal" } as CalendarProps)}
    </DateSettingsProvider>,
  );
  expect(day("Weiter")).toBeInTheDocument();
  expect(day(/gewählt$/)).toBeInTheDocument();
  expect(ref.current).toBe(document.getElementById("cal"));
  expect(ref.current).toHaveClass("mine");
  expect(ref.current).toHaveAttribute("data-slot", "calendar");
});

it("renders on a server with the chosen day", () => {
  const html = renderToString(december({ today: undefined, defaultValue: "2026-12-24" }));
  expect(html).toContain("December 2026");
  expect(html).toContain("selected");
});

it("keeps the press of a day from its own onClick apart from the value", () => {
  const onClick = vi.fn();
  render(december({ onClick }));
  act(() => void fireEvent.click(day(/18 December/)));
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(chosen()).toEqual(["2026-12-18"]);
});
