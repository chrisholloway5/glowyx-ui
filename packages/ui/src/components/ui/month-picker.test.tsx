import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  MonthGrid,
  MonthPicker,
  MonthPickerContent,
  MonthPickerField,
  type MonthPickerProps,
  MonthPickerTrigger,
} from "./month-picker.js";

const now = "2026-12-24T12:00:00Z";
const Grid = (props: ComponentProps<typeof MonthGrid>) => (
  <MonthGrid aria-label="Month" locale="en-GB" now={now} {...props} />
);
const tile = (name: string | RegExp) => screen.getByRole("button", { name });
const labels = () =>
  [...document.querySelectorAll("[data-slot=month-grid-label]")].map((one) => one.textContent);
const focused = () => (document.activeElement as HTMLElement).dataset.value;
const cells = (attribute: string) =>
  [...document.querySelectorAll(`[role=gridcell][${attribute}] button`)].map(
    (button) => (button as HTMLElement).dataset.value,
  );

vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
afterEach(() => vi.unstubAllEnvs());

describe("the grid", () => {
  it("gives the month as a text, whatever the time zone", async () => {
    const user = userEvent.setup();
    for (const timeZone of ["Pacific/Honolulu", "Pacific/Kiritimati"]) {
      const onValueChange = vi.fn();
      const { unmount } = render(<Grid timeZone={timeZone} onValueChange={onValueChange} />);
      await user.click(tile(/^\S+, December 2026/));
      expect(onValueChange.mock.calls).toEqual([["2026-12"]]);
      unmount();
    }
  });

  it("walks with the keys, also over the edge of a year", async () => {
    const onYearChange = vi.fn();
    render(<Grid defaultValue="2026-12" onYearChange={onYearChange} />);
    act(() => tile(/^\S+, December 2026, this month, selected/).focus());
    const user = userEvent.setup();
    for (const [key, value] of [
      ["{ArrowRight}", "2027-01"],
      ["{ArrowDown}", "2027-04"],
      ["{ArrowUp}{ArrowUp}", "2026-10"],
      ["{Home}", "2026-01"],
      ["{End}", "2026-12"],
      ["{PageDown}", "2027-12"],
      ["{PageUp}{ArrowLeft}", "2026-11"],
    ] as const) {
      await user.keyboard(key);
      expect(focused(), key).toBe(value);
      expect(document.querySelectorAll("[data-value][tabindex='0']")).toHaveLength(1);
    }
    expect(onYearChange.mock.calls.flat()).toEqual(["2027", "2026", "2027", "2026"]);
  });

  it("goes the other way with left and right in a page from right to left", async () => {
    render(
      <div dir="rtl" style={{ direction: "rtl" }}>
        <Grid defaultValue="2026-05" />
      </div>,
    );
    act(() => tile(/^May/).focus());
    await userEvent.setup().keyboard("{ArrowLeft}");
    expect(focused()).toBe("2026-06");
  });

  it("allows the month that a limit lies in, and stops there", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Grid min="2026-02-28" max="2026-11-01" onValueChange={onValueChange} />);
    await user.click(tile(/^\S+, January 2026, unavailable/));
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(tile(/^\S+, February 2026$/));
    await user.click(tile(/^\S+, November 2026$/));
    expect(onValueChange.mock.calls).toEqual([["2026-02"], ["2026-11"]]);
    await user.keyboard("{ArrowRight}");
    expect(focused()).toBe("2026-11");
    expect(tile("Previous year")).toHaveAttribute("aria-disabled", "true");
    expect(tile("Next year")).toHaveAttribute("aria-disabled", "true");
  });

  it("walks over a month that is ruled out, and says why it is", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Grid
        defaultValue="2026-04"
        isDisabled={(month) => month === "2026-05"}
        getItemDescription={(month) => (month === "2026-05" ? "closed" : undefined)}
        onValueChange={onValueChange}
      />,
    );
    act(() => tile(/^\S+, April/).focus());
    await user.keyboard("{ArrowRight}{Enter}");
    expect(tile("May 2026, closed")).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("empties on a second press, unless it is required", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(<Grid defaultValue="2026-03" onValueChange={onValueChange} />);
    await user.click(tile(/^\S+, March/));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    await user.click(tile(/^\S+, March/));
    rerender(<Grid required onValueChange={onValueChange} />);
    await user.click(tile(/^\S+, March/));
    expect(onValueChange).toHaveBeenLastCalledWith("2026-03");
  });

  it("jumps to a far year from its heading, and Escape goes back", async () => {
    const user = userEvent.setup();
    render(<Grid min="1990" />);
    await user.click(tile("2026, Choose a year"));
    expect(focused()).toBe("2026");
    expect(labels()).toHaveLength(12);
    await user.keyboard("{Escape}");
    expect(labels()[0]).toBe("Jan");
    await user.click(tile("2026, Choose a year"));
    await user.click(tile("Previous years"));
    await user.click(tile("2004"));
    expect(screen.getByRole("grid", { name: "2004" })).toBeVisible();
    expect(focused()).toBe("2004-01");
  });

  it("says the year after a button, but not after a key", async () => {
    const user = userEvent.setup();
    render(<Grid />);
    const status = document.querySelector("[aria-live=polite]");
    await user.click(tile("Next year"));
    expect(status).toHaveTextContent("2027");
    act(() => tile(/^\S+, January 2027/).focus());
    await user.keyboard("{ArrowLeft}");
    expect(status).toBeEmptyDOMElement();
  });

  it("shows the year of a value that comes from outside", () => {
    const { rerender } = render(<Grid value="2026-01" />);
    rerender(<Grid value="2031-05" />);
    expect(screen.getByRole("grid", { name: "2031" })).toBeVisible();
    expect(cells("data-selected")).toEqual(["2031-05"]);
  });

  it("lets one look through the years but choose nothing when it is read-only", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Grid readOnly defaultValue="2026-01" onValueChange={onValueChange} />);
    await user.click(tile("Next year"));
    await user.click(tile(/^\S+, March 2027/));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("grid")).toHaveAttribute("aria-readonly", "true");
  });

  it("has names that stand alone, in Polish too", () => {
    render(<Grid locale="pl" defaultValue="2026-12" />);
    expect(labels().slice(0, 3)).toEqual(["sty", "lut", "mar"]);
    expect(tile(/^\S+, grudzień 2026/)).toBeVisible();
  });

  it("is drawn on a server when it knows the year, and keeps its place when not", () => {
    expect(renderToString(<MonthGrid defaultYear="2026" />)).toContain("2026-12");
    expect(renderToString(<MonthGrid />)).toContain('aria-busy="true"');
  });

  it("stands the first and the last years there are", async () => {
    render(<Grid unit="year" value="0005" />);
    expect(labels()).toHaveLength(12);
    await userEvent.setup().click(tile("Previous years"));
    expect(labels()).toHaveLength(12);
  });

  it("has no faults for axe", async () => {
    const { container } = render(<Grid defaultValue="2026-03" max="2026-11" />);
    await expectNoA11yViolations(container);
  });
});

describe("quarters and years", () => {
  it("start quarters in the month of the fiscal year", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Grid unit="quarter" fiscalYearStart={4} onValueChange={onValueChange} />);
    expect(screen.getByRole("grid", { name: "2026/27" })).toBeVisible();
    expect(tile("Q1, First quarter 2026/27, April to June")).toHaveTextContent("Q1");
    expect(screen.getByText("Apr–Jun")).toBeVisible();
    // Today is in the third one.
    expect(tile(/^\S+, Third quarter 2026\/27, October to December, this quarter/)).toBeVisible();
    await user.click(tile(/^\S+, Fourth quarter 2026\/27, January to March/));
    expect(onValueChange).toHaveBeenLastCalledWith("2026-Q4");
  });

  it("read a day as the limit of a fiscal quarter", () => {
    render(<Grid unit="quarter" fiscalYearStart={4} min="2026-07-15" />);
    expect(tile(/^\S+, First quarter/)).toHaveAttribute("aria-disabled", "true");
    expect(tile(/^\S+, Second quarter/)).not.toHaveAttribute("aria-disabled");
  });

  it("step by twelve years", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Grid unit="year" onValueChange={onValueChange} />);
    expect(labels()[0]).toBe("2016");
    await user.click(tile("Next years"));
    await user.click(tile("2030"));
    expect(onValueChange).toHaveBeenLastCalledWith("2030");
    await user.keyboard("{PageUp}");
    expect(focused()).toBe("2018");
  });
});

describe("a range", () => {
  it("runs over New Year, and is drawn in both", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onDraftChange = vi.fn();
    render(<Grid range onValueChange={onValueChange} onDraftChange={onDraftChange} />);
    await user.click(tile(/^\S+, November 2026/));
    expect(document.querySelector("[aria-live]")).toHaveTextContent(
      "Start November 2026. Choose the last month.",
    );
    await user.click(tile("Next year"));
    await user.click(tile(/^\S+, March 2027/));
    expect(onDraftChange.mock.calls).toEqual([[{ start: "2026-11", end: null }]]);
    expect(onValueChange.mock.calls).toEqual([[{ start: "2026-11", end: "2027-03" }]]);
    expect(cells("aria-selected")).toEqual(["2027-01", "2027-02", "2027-03"]);
    expect(tile("Mar, March 2027, end of range")).toBeVisible();
    await user.click(tile("Previous year"));
    expect(cells("aria-selected")).toEqual(["2026-11", "2026-12"]);
    expect(tile("Nov, November 2026, start of range")).toBeVisible();
  });

  it("turns round when the end comes first", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Grid range onValueChange={onValueChange} />);
    await user.click(tile(/^\S+, August/));
    await user.click(tile(/^\S+, March/));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: "2026-03", end: "2026-08" });
  });

  it("brings the old one back on Escape, and when the focus goes elsewhere", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <>
        <Grid
          range
          defaultValue={{ start: "2026-02", end: "2026-03" }}
          onValueChange={onValueChange}
        />
        <button type="button">Elsewhere</button>
      </>,
    );
    await user.click(tile(/^\S+, July/));
    expect(cells("data-selected")).toEqual(["2026-07"]);
    await user.keyboard("{Escape}");
    expect(cells("data-selected")).toEqual(["2026-02", "2026-03"]);
    await user.click(tile(/^\S+, July/));
    await user.click(tile("Elsewhere"));
    expect(cells("data-selected")).toEqual(["2026-02", "2026-03"]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("tells that half a range is given up when its popup closes", async () => {
    const user = userEvent.setup();
    const onDraftChange = vi.fn();
    render(
      <MonthPicker range locale="en-GB" now={now}>
        <MonthPickerTrigger aria-label="Season" />
        <MonthPickerContent>
          <MonthGrid onDraftChange={onDraftChange} />
        </MonthPickerContent>
      </MonthPicker>,
    );
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("button", { name: /^\S+, July/ }));
    await user.click(document.body);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onDraftChange.mock.calls).toEqual([[{ start: "2026-07", end: null }], [null]]);
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("button", { name: /^\S+, July/ }));
    await user.click(tile(/^\S+, August/));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onDraftChange).toHaveBeenCalledTimes(3);
  });

  it("doesn't run over a month that is ruled out", async () => {
    const user = userEvent.setup();
    render(<Grid range isDisabled={(month) => month === "2026-06"} />);
    await user.click(tile(/^\S+, April/));
    expect(tile(/^May/)).not.toHaveAttribute("aria-disabled");
    expect(tile(/^\S+, July/)).toHaveAttribute("aria-disabled", "true");
    expect(tile(/^\S+, January/)).not.toHaveAttribute("aria-disabled");
  });
});

const Picker = ({ children, ...props }: MonthPickerProps) => (
  <MonthPicker locale="en-GB" now={now} {...props}>
    {children ?? <MonthPickerField />}
    <MonthPickerContent />
  </MonthPicker>
);
const part = (name: string) => screen.getByRole("spinbutton", { name }) as HTMLInputElement;

describe("in a field", () => {
  it("opens at its value, closes on a press and fills the parts", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Field>
        <FieldLabel>Billing month</FieldLabel>
        <Picker name="month" defaultValue="2027-02" onValueChange={onValueChange} />
      </Field>,
    );
    const opener = tile("Change month, February 2027");
    await user.click(opener);
    const popup = await screen.findByRole("dialog", { name: "Choose a month" });
    await waitFor(() => expect(focused()).toBe("2027-02"));
    await user.click(within(popup).getByRole("button", { name: /^May/ }));
    expect(onValueChange.mock.calls).toEqual([["2027-05"]]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(part("month").value).toBe("05");
    expect(tile("Change month, May 2027")).toHaveFocus();
  });

  it("opens with Alt and Down, and follows what is typed", async () => {
    const user = userEvent.setup();
    render(<Picker defaultValue="2026-02" />);
    await user.click(part("month"));
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    await waitFor(() => expect(focused()).toBe("2026-02"));
    await user.click(part("month"));
    expect(screen.getByRole("dialog")).toBeVisible();
    await user.keyboard("082031");
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(cells("data-selected")).toEqual(["2031-08"]);
  });

  it("doesn't complain while its popup is open, but when one is through", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Field validationMode="onBlur" validate={() => "Choose a month."}>
          <FieldLabel>Billing month</FieldLabel>
          <Picker />
          <FieldError />
        </Field>
        <button type="button">Elsewhere</button>
      </>,
    );
    await user.click(tile("Choose a month"));
    await waitFor(() => expect(focused()).toBe("2026-12"));
    await new Promise((done) => setTimeout(done, 20));
    expect(screen.queryByText("Choose a month.")).toBeNull();
    await user.click(tile("Elsewhere"));
    expect(await screen.findByText("Choose a month.")).toBeVisible();
  });

  it("takes the month that a limit lies in, and refuses one that is ruled out", async () => {
    const user = userEvent.setup();
    render(
      <Field validationMode="onBlur">
        <FieldLabel>Billing month</FieldLabel>
        <Picker min="2026-02-15" isDisabled={(month) => month === "2026-06"} />
        <FieldError />
      </Field>,
    );
    await user.click(part("month"));
    await user.keyboard("022026");
    await user.click(document.body);
    await new Promise((done) => setTimeout(done, 20));
    expect(document.querySelector("[data-slot=field-error]")).toBeNull();
    await user.click(part("month"));
    await user.keyboard("06");
    await user.click(document.body);
    expect(await screen.findByText("This month isn't available.")).toBeVisible();
  });

  it("takes the picker's word for its clear button", () => {
    render(
      <Picker defaultValue="2026-02" labels={{ clear: "Leeren" }}>
        <MonthPickerField clearable labels={{ unavailable: undefined }} />
      </Picker>,
    );
    expect(tile("Leeren")).toBeVisible();
  });

  it("is off with its Field, and opens nothing when it is read-only", async () => {
    const { rerender } = render(
      <Field disabled>
        <Picker defaultValue="2026-02" />
      </Field>,
    );
    await waitFor(() => expect(tile(/^Change month/)).toBeDisabled());
    rerender(
      <Field>
        <Picker defaultValue="2026-02" readOnly />
      </Field>,
    );
    expect(tile(/^Change month/)).toBeDisabled();
    expect(part("month")).toBeEnabled();
  });

  it("refuses to type what has no parts", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Picker unit="quarter" />)).toThrow("MonthPickerTrigger");
    error.mockRestore();
  });
});

describe("in a form", () => {
  it("sends both ends of a range, and starts again with it", async () => {
    const user = userEvent.setup();
    const sent = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          sent(Object.fromEntries(new FormData(event.currentTarget)));
        }}
      >
        <Picker range names={["from", "to"]} defaultValue={{ start: "2026-03", end: "2026-08" }}>
          <MonthPickerTrigger aria-label="Season" />
        </Picker>
        <button type="submit">Send</button>
        <button type="reset">Again</button>
      </form>,
    );
    const trigger = screen.getByRole("combobox", { name: "Season" });
    expect(trigger).toHaveTextContent("March–August 2026");
    await user.click(trigger);
    await waitFor(() => expect(focused()).toBe("2026-03"));
    await user.click(tile(/^\S+, June/));
    await user.click(tile(/^\S+, September/));
    await user.click(tile("Send"));
    expect(sent).toHaveBeenLastCalledWith({ from: "2026-06", to: "2026-09" });
    await user.click(tile("Again"));
    await waitFor(() => expect(trigger).toHaveTextContent("March–August 2026"));
  });

  it("is asked for, marked by the server and emptied", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(
      <Form errors={{ quarter: "This quarter is closed." }}>
        <Field name="quarter">
          <FieldLabel>Quarter</FieldLabel>
          <Picker unit="quarter" required defaultValue="2026-Q3" onValueChange={onValueChange}>
            <MonthPickerTrigger clearable placeholder="No quarter" />
          </Picker>
          <FieldError />
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    const trigger = screen.getByRole("combobox", { name: "Quarter" });
    expect(trigger).toHaveTextContent("Q3 2026");
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    expect(trigger).toHaveAccessibleDescription("This quarter is closed.");
    await expectNoA11yViolations(container);
    await user.click(tile("Clear Quarter"));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    await user.click(tile("Send"));
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});
