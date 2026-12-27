import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type DateFilterValue, matchesDateFilter } from "../../lib/date-conditions.js";
import {
  DateFilter,
  DateFilterContent,
  type DateFilterContentProps,
  type DateFilterProps,
} from "./date-filter.js";

// A Thursday, at noon in London.
beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-24T12:00:00Z"), shouldAdvanceTime: true });
});
afterEach(() => {
  vi.useRealTimers();
});

const before: DateFilterValue = { operator: "before", date: "2026-12-24" };
const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const trigger = () => document.querySelector("[data-slot=date-filter-trigger]") as HTMLElement;
const matches = () => document.querySelector("[data-slot=date-filter-matches]")?.textContent;
const parts = () => screen.getAllByRole("spinbutton");
const shown = () => parts().map((part) => (part as HTMLInputElement).value);

function Created(props: Partial<DateFilterProps>) {
  return <DateFilter label="Created" locale="en-GB" timeZone="Europe/London" {...props} />;
}
function Panel(props: DateFilterContentProps) {
  return <DateFilterContent label="Created" locale="en-GB" timeZone="Europe/London" {...props} />;
}

function Live() {
  const [value, setValue] = useState<DateFilterValue | null>(before);
  return (
    <>
      <Panel live value={value} onValueChange={setValue} />
      <output>{JSON.stringify(value)}</output>
      <button type="button" onClick={() => setValue({ operator: "is", date: "2027-01-05" })}>
        Other
      </button>
    </>
  );
}

async function choose(name: string, from = "Condition") {
  const person = user();
  await person.click(screen.getByRole("combobox", { name: from }));
  await person.click(await screen.findByRole("option", { name }));
}

/** Opens it, and waits for the focus: the popover moves it a frame later. */
async function open() {
  await user().click(trigger());
  const dialog = await screen.findByRole("dialog");
  await waitFor(() => expect(within(dialog).getByRole("combobox")).toHaveFocus());
}

describe("DateFilter", () => {
  it("says its condition as its name, and that there is none", () => {
    const { rerender } = render(<Created value={null} />);
    expect(trigger()).toHaveAccessibleName("Created: any");
    rerender(<Created value={before} />);
    expect(trigger()).toHaveAccessibleName("Created is before 24 Dec 2026");
    // Half a condition filters nothing, so the button doesn't say it does.
    rerender(<Created value={{ operator: "before", date: null }} />);
    expect(trigger()).toHaveAccessibleName("Created: any");
    rerender(<Created value={{ operator: "fiscal-quarter" }} />);
    expect(trigger()).toHaveAccessibleName("Created fiscal-quarter");
  });

  it("tells a condition when it is applied, and closes", async () => {
    const onValueChange = vi.fn();
    render(<Created onValueChange={onValueChange} defaultValue={before} />);
    const person = user();
    await open();
    expect(screen.getByRole("dialog", { name: "Created" })).toBeVisible();
    await person.click(parts()[0] as HTMLElement);
    await person.keyboard("20");
    expect(matches()).toBe("Up to 19 December 2026");
    expect(onValueChange).not.toHaveBeenCalled();
    await person.click(screen.getByRole("button", { name: "Apply" }));
    expect(onValueChange.mock.calls).toEqual([[{ operator: "before", date: "2026-12-20" }]]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger()).toHaveAccessibleName("Created is before 20 Dec 2026");
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it("closes without telling the same condition again", async () => {
    const onValueChange = vi.fn();
    render(<Created onValueChange={onValueChange} defaultValue={before} />);
    await open();
    await user().click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("forgets what was changed when Escape closes it", async () => {
    const onValueChange = vi.fn();
    render(<Created onValueChange={onValueChange} defaultValue={before} />);
    const person = user();
    await open();
    await person.click(parts()[0] as HTMLElement);
    await person.keyboard("20{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await open();
    expect(shown()).toEqual(["24", "12", "2026"]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("is cleared without being opened, and keeps the focus", async () => {
    const onValueChange = vi.fn();
    render(<Created onValueChange={onValueChange} defaultValue={before} />);
    await user().click(screen.getByRole("button", { name: "Clear Created" }));
    expect(onValueChange.mock.calls).toEqual([[null]]);
    expect(screen.queryByRole("button", { name: "Clear Created" })).toBeNull();
    expect(trigger()).toHaveFocus();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("can't be opened or cleared while it is disabled", () => {
    render(<Created disabled value={before} />);
    expect(trigger()).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Clear Created" })).toBeNull();
  });

  it("gives the button its ref and props, and the element around it the class", () => {
    const ref = createRef<HTMLButtonElement>();
    const { container } = render(
      <DateFilter label="Created" ref={ref} id="created" className="ms-4" />,
    );
    expect(ref.current).toBe(trigger());
    expect(trigger()).toHaveAttribute("id", "created");
    expect(container.querySelector("[data-slot=date-filter]")).toHaveClass("ms-4");
  });

  it("writes the button and the sentence in the reader's language", async () => {
    render(
      <Created
        label="Erstellt"
        locale="de-DE"
        value={before}
        labels={{ before: (date) => `vor dem ${date}`, upTo: (date) => `Bis ${date}` }}
      />,
    );
    expect(trigger()).toHaveAccessibleName("Erstellt vor dem 24.12.2026");
    await open();
    expect(matches()).toBe("Bis 23. Dezember 2026");
  });

  it("renders on a server", () => {
    expect(renderToString(<Created value={{ operator: "last", amount: 7 }} />)).toContain(
      "is in the last 7 days",
    );
  });
});

describe("DateFilterContent", () => {
  it.each([
    [{ operator: "is", date: "2026-12-24" }, "Only 24 December 2026"],
    [{ operator: "before", date: "2026-12-24" }, "Up to 23 December 2026"],
    [{ operator: "after", date: "2026-12-24" }, "From 25 December 2026"],
    [{ operator: "older", amount: 30, unit: "day" }, "Up to 23 November 2026"],
    [{ operator: "empty" }, "Only those without a date"],
    [{ operator: "not-empty" }, "Only those with a date"],
    [{ operator: "is" }, "Fill this in to filter."],
  ] satisfies [DateFilterValue, string][])("says what %o matches", (value, sentence) => {
    render(<Panel value={value} />);
    expect(screen.getByRole("status")).toHaveTextContent(sentence);
  });

  it("counts today in the last days, where the reader is", () => {
    // Noon in London is the 25th already on Kiritimati.
    render(<Panel value={{ operator: "last", amount: 7 }} timeZone="Pacific/Kiritimati" />);
    expect(matches()?.replace(/[–\s]+/g, " ")).toBe("19 25 December 2026");
  });

  it("keeps the date when the condition changes", async () => {
    const onValueChange = vi.fn();
    render(<Panel defaultValue={before} onValueChange={onValueChange} />);
    await choose("is after");
    expect(shown()).toEqual(["24", "12", "2026"]);
    await choose("is between");
    expect(shown().slice(0, 3)).toEqual(["24", "12", "2026"]);
    await choose("is empty");
    expect(screen.queryAllByRole("spinbutton")).toHaveLength(0);
    await user().click(screen.getByRole("button", { name: "Apply" }));
    // And saves nothing that the condition doesn't use.
    expect(onValueChange.mock.calls).toEqual([[{ operator: "empty" }]]);
  });

  it("puts two dates in their order", async () => {
    const onValueChange = vi.fn();
    render(<Panel defaultValue={{ operator: "between" }} onValueChange={onValueChange} />);
    const person = user();
    await person.click(parts()[0] as HTMLElement);
    await person.keyboard("2412202601122026{Enter}");
    expect(onValueChange.mock.calls).toEqual([
      [{ operator: "between", start: "2026-12-01", end: "2026-12-24" }],
    ]);
    expect(shown()).toEqual(["01", "12", "2026", "24", "12", "2026"]);
  });

  it("leads to what is missing", async () => {
    const onValueChange = vi.fn();
    render(<Panel defaultValue={{ operator: "is" }} onValueChange={onValueChange} />);
    await user().click(screen.getByRole("button", { name: "Apply" }));
    expect(parts()[0]).toHaveFocus();
    expect(parts()[0]).toHaveAttribute("aria-invalid", "true");
    expect(onValueChange).not.toHaveBeenCalled();
    await choose("is in the last");
    const amount = screen.getByRole("textbox", { name: "Number" });
    await user().clear(amount);
    await user().click(screen.getByRole("button", { name: "Apply" }));
    expect(amount).toHaveFocus();
    // Marked, and told why: the line has said it before, so nobody would hear it again.
    expect(amount).toHaveAttribute("aria-invalid", "true");
    expect(amount).toHaveAccessibleDescription("Fill this in to filter.");
    await user().type(amount, "3");
    expect(amount).not.toHaveAttribute("aria-invalid", "true");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("applies a period with Enter", async () => {
    const onValueChange = vi.fn();
    render(<Panel defaultValue={{ operator: "last", amount: 7 }} onValueChange={onValueChange} />);
    await choose("weeks", "Unit");
    const amount = screen.getByRole("textbox", { name: "Number" });
    await user().clear(amount);
    await user().type(amount, "2{Enter}");
    expect(onValueChange.mock.calls).toEqual([[{ operator: "last", amount: 2, unit: "week" }]]);
  });

  it("tells each whole change while it is live", async () => {
    const { container } = render(<Live />);
    const told = () => container.querySelector("output")?.textContent;
    expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
    await choose("is after");
    expect(told()).toBe('{"operator":"after","date":"2026-12-24"}');
    // Half a condition filters nothing, and what was chosen stays.
    await choose("is between");
    expect(told()).toBe("null");
    expect(shown().slice(0, 3)).toEqual(["24", "12", "2026"]);
    fireEvent.click(screen.getByRole("button", { name: "Other" }));
    expect(shown()).toEqual(["05", "01", "2027"]);
    await user().click(screen.getByRole("button", { name: "Clear" }));
    expect(told()).toBe("null");
    expect(shown()).toEqual(["", "", ""]);
  });

  it("leaves a condition alone that it doesn't know", async () => {
    const onValueChange = vi.fn();
    const saved = { operator: "fiscal-quarter", amount: 3 } as DateFilterValue;
    render(<Panel defaultValue={saved} onValueChange={onValueChange} />);
    expect(screen.getByRole("combobox", { name: "Condition" })).toHaveTextContent("fiscal-quarter");
    await user().click(screen.getByRole("button", { name: "Apply" }));
    expect(onValueChange.mock.calls).toEqual([[saved]]);
  });

  it("offers only the conditions it is given, in their order", async () => {
    render(<Panel operators={["last", "is"]} />);
    await user().click(screen.getByRole("combobox", { name: "Condition" }));
    const names = (await screen.findAllByRole("option")).map(({ textContent }) => textContent);
    expect(names).toEqual(["is in the last", "is"]);
  });

  it("gives a value that filters rows by the day in a zone", () => {
    const context = { today: "2026-12-24", timeZone: "America/New_York" };
    // 23:30 on the 23rd in New York.
    expect(matchesDateFilter(before, "2026-12-24T04:30:00Z", context)).toBe(true);
    expect(matchesDateFilter(before, null, context)).toBe(false);
    expect(matchesDateFilter({ operator: "empty" }, null, context)).toBe(true);
  });

  it("has no accessibility violations", async () => {
    vi.useRealTimers();
    const { container } = render(
      <>
        <Created value={before} />
        <Panel defaultValue={{ operator: "between" }} />
        <Panel label="Paid" defaultValue={{ operator: "last", amount: 7 }} />
      </>,
    );
    expect(within(container).getAllByRole("group").length).toBeGreaterThan(1);
    await expectNoA11yViolations(container);
  });
});
