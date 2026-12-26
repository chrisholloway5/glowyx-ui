import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldLabel } from "./field.js";
import {
  RecurrenceEditor,
  type RecurrenceEditorProps,
  RecurrenceSelect,
  type RecurrenceSelectProps,
} from "./recurrence-editor.js";

const Editor = (props: Partial<RecurrenceEditorProps>) => (
  <RecurrenceEditor
    {...({ start: "2026-12-24", locale: "en-GB", ...props } as RecurrenceEditorProps)}
  />
);
const Short = (props: Partial<RecurrenceSelectProps>) => (
  <RecurrenceSelect
    {...({ start: "2026-12-24", locale: "en-GB", ...props } as RecurrenceSelectProps)}
  />
);

const box = (name: string) => screen.getByRole("combobox", { name }) as HTMLSelectElement;
const choose = (name: string, label: string) => {
  const option = within(box(name)).getByRole("option", { name: label }) as HTMLOptionElement;
  fireEvent.change(box(name), { target: { value: option.value } });
};
const options = (name: string) =>
  within(box(name))
    .getAllByRole("option")
    .map((option) => option.textContent);
const number = (name: string) => screen.getByRole("textbox", { name }) as HTMLInputElement;
const type = (name: string, text: string) => {
  number(name).focus();
  fireEvent.change(number(name), { target: { value: text } });
};
const sentence = () =>
  document.querySelector("[data-slot=recurrence-editor-sentence]")?.textContent;
const nextDates = () =>
  [...document.querySelectorAll("[data-slot=recurrence-editor-next] time")].map((time) =>
    time.getAttribute("datetime"),
  );
const chosenDays = () =>
  screen
    .getAllByRole("button", { pressed: true })
    .map((day) => day.querySelector(".sr-only")?.textContent);

afterEach(() => vi.useRealTimers());

describe("RecurrenceEditor", () => {
  it("goes from never to a rule and back, with a sentence and dates that prove it", () => {
    const onValueChange = vi.fn();
    render(<Editor onValueChange={onValueChange} />);
    expect(screen.getByRole("group", { name: "Repeats" })).toBeInTheDocument();
    expect(sentence()).toBe("Doesn't repeat");
    choose("Repeats", "Weekly");
    expect(onValueChange).toHaveBeenLastCalledWith("FREQ=WEEKLY;BYDAY=TH");
    expect(sentence()).toBe("Every week on Thursday");
    expect(nextDates()).toEqual(["2026-12-31", "2027-01-07", "2027-01-14"]);
    expect(chosenDays()).toEqual(["Thursday"]);
    choose("Repeats", "Never");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(nextDates()).toEqual([]);
  });

  it("offers the 24th and the fourth Thursday for 24 December 2026", () => {
    const onValueChange = vi.fn();
    render(<Editor defaultValue="FREQ=MONTHLY" onValueChange={onValueChange} />);
    expect(options("On")).toEqual(["Day 24", "The fourth Thursday"]);
    choose("On", "The fourth Thursday");
    expect(onValueChange).toHaveBeenLastCalledWith("FREQ=MONTHLY;BYDAY=4TH");
    expect(sentence()).toBe("Every month on the fourth Thursday");
    choose("Repeats", "Yearly");
    expect(options("On")).toEqual(["24 December", "The fourth Thursday of December"]);
    expect(onValueChange).toHaveBeenLastCalledWith("FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=24");
  });

  it("says that months without a 31st are left out, and offers the last day", () => {
    render(<Editor start="2026-12-31" defaultValue="FREQ=MONTHLY" />);
    expect(box("On")).toHaveAccessibleDescription("Months without day 31 are left out");
    expect(nextDates()).toEqual(["2027-01-31", "2027-03-31", "2027-05-31"]);
    choose("On", "The last day");
    expect(box("On")).not.toHaveAccessibleDescription();
    expect(nextDates()).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
  });

  it("keeps one weekday on", () => {
    const onValueChange = vi.fn();
    render(<Editor defaultValue="FREQ=WEEKLY;BYDAY=TU,TH" onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Tuesday" }));
    expect(onValueChange).toHaveBeenLastCalledWith("FREQ=WEEKLY;BYDAY=TH");
    fireEvent.click(screen.getByRole("button", { name: "Thursday" }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(chosenDays()).toEqual(["Thursday"]);
  });

  it("counts an emptied number as 1, and leaves the box empty until it is left", () => {
    render(<Editor defaultValue="FREQ=WEEKLY;INTERVAL=2" />);
    type("Every weeks", "");
    expect(number("Every week")).toHaveValue("");
    expect(sentence()).toBe("Every week on Thursday");
    fireEvent.blur(number("Every week"));
    expect(number("Every week")).toHaveValue("1");
    type("Every week", "3");
    expect(sentence()).toBe("Every 3 weeks on Thursday");
  });

  it("ends on a day or after a number of times, never both", () => {
    const onValueChange = vi.fn();
    render(<Editor defaultValue="FREQ=DAILY" onValueChange={onValueChange} />);
    choose("Ends", "On a day");
    expect(onValueChange).toHaveBeenLastCalledWith("FREQ=DAILY;UNTIL=20270124");
    expect(screen.getByRole("group", { name: "Last day" })).toBeInTheDocument();
    choose("Ends", "After");
    expect(onValueChange).toHaveBeenLastCalledWith("FREQ=DAILY;COUNT=10");
    expect(screen.queryByRole("group", { name: "Last day" })).toBeNull();
    type("Number of times", "3");
    expect(sentence()).toBe("Every day, 3 times");
    // The start is one of them.
    expect(nextDates()).toEqual(["2026-12-25", "2026-12-26"]);
    choose("Ends", "Never");
    expect(onValueChange).toHaveBeenLastCalledWith("FREQ=DAILY");
  });

  it("moves along with the start, but not what was set by hand", () => {
    const onValueChange = vi.fn();
    const props = { defaultValue: "FREQ=WEEKLY;BYDAY=TH", onValueChange };
    const { rerender } = render(<Editor {...props} />);
    rerender(<Editor {...props} start="2026-12-25" />);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("FREQ=WEEKLY;BYDAY=FR");
    expect(chosenDays()).toEqual(["Friday"]);
    fireEvent.click(screen.getByRole("button", { name: "Monday" }));
    rerender(<Editor {...props} start="2026-12-26" />);
    expect(chosenDays()).toEqual(["Monday", "Friday"]);
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it("keeps a rule it does not know, until somebody replaces it", () => {
    const onValueChange = vi.fn();
    const foreign = "FREQ=MONTHLY;BYDAY=FR;BYMONTHDAY=13";
    const { container } = render(
      <form>
        <Editor name="rule" defaultValue={foreign} onValueChange={onValueChange} />
      </form>,
    );
    const data = () => new FormData(container.querySelector("form") as HTMLFormElement).get("rule");
    expect(sentence()).toBe("Repeats by a rule from another app");
    expect(screen.getByText(foreign)).toBeInTheDocument();
    expect(data()).toBe(foreign);
    expect(onValueChange).not.toHaveBeenCalled();
    const replace = screen.getByRole("button", { name: "Replace" });
    replace.focus();
    fireEvent.click(replace);
    expect(onValueChange).toHaveBeenCalledWith("FREQ=WEEKLY;BYDAY=TH");
    expect(data()).toBe("FREQ=WEEKLY;BYDAY=TH");
    expect(box("Repeats")).toHaveFocus();
  });

  it("shows a day that isn't the start's, and keeps it", () => {
    const onValueChange = vi.fn();
    render(<Editor defaultValue="FREQ=MONTHLY;BYMONTHDAY=1" onValueChange={onValueChange} />);
    expect(options("On")).toEqual(["Day 1", "Day 24", "The fourth Thursday"]);
    type("Every month", "2");
    expect(onValueChange).toHaveBeenLastCalledWith("FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=1");
  });

  it("gives every rule an end where there is a limit", () => {
    const onValueChange = vi.fn();
    render(
      <Editor
        frequencies={["weekly", "monthly"]}
        maxUntil="2027-12-24"
        maxCount={5}
        onValueChange={onValueChange}
      />,
    );
    expect(options("Repeats")).toEqual(["Never", "Weekly", "Monthly"]);
    choose("Repeats", "Weekly");
    expect(onValueChange).toHaveBeenLastCalledWith("FREQ=WEEKLY;BYDAY=TH;UNTIL=20271224");
    expect(options("Ends")).toEqual(["On a day", "After"]);
    choose("Ends", "After");
    expect(onValueChange).toHaveBeenLastCalledWith("FREQ=WEEKLY;BYDAY=TH;COUNT=5");
    type("Number of times", "9");
    expect(sentence()).toBe("Every week on Thursday, 5 times");
  });

  it("says where the week begins when every second one counts", () => {
    const onValueChange = vi.fn();
    render(<Editor locale="en-US" defaultValue="FREQ=WEEKLY" onValueChange={onValueChange} />);
    type("Every week", "2");
    expect(onValueChange).toHaveBeenLastCalledWith("FREQ=WEEKLY;INTERVAL=2;WKST=SU");
  });

  it("writes the end of an event with a time as a moment in its zone", () => {
    const onValueChange = vi.fn();
    render(
      <Editor
        start="2026-12-24T09:00"
        timeZone="America/New_York"
        defaultValue="FREQ=DAILY"
        onValueChange={onValueChange}
      />,
    );
    choose("Ends", "On a day");
    expect(onValueChange).toHaveBeenLastCalledWith("FREQ=DAILY;UNTIL=20270125T045959Z");
    expect(sentence()).toBe("Every day until 24 January 2027");
  });

  it("takes and gives objects, and leaves the value to you when you keep it", () => {
    const onValueChange = vi.fn();
    const value = { frequency: "weekly", interval: 1, weekdays: [1] } as const;
    render(<Editor valueAs="object" value={value} onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Thursday" }));
    expect(onValueChange).toHaveBeenCalledWith({ ...value, weekdays: [1, 4] });
    expect(chosenDays()).toEqual(["Monday"]);
  });

  it("says the new sentence once", () => {
    vi.useFakeTimers();
    const { container } = render(<Editor defaultValue="FREQ=DAILY" />);
    const region = container.querySelector("[data-slot=recurrence-editor-rows] > :last-child");
    type("Every day", "2");
    type("Every days", "3");
    act(() => vi.advanceTimersByTime(400));
    expect(region).toHaveTextContent("");
    act(() => vi.advanceTimersByTime(200));
    expect(region).toHaveTextContent("Every 3 days");
  });

  it("goes back to its default with the form", async () => {
    const { container } = render(
      <form>
        <Editor name="rule" defaultValue="FREQ=DAILY" />
        <button type="reset">Reset</button>
      </form>,
    );
    choose("Repeats", "Weekly");
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await act(async () => {
      await new Promise((done) => setTimeout(done, 10));
    });
    expect(box("Repeats")).toHaveValue("daily");
    expect(new FormData(container.querySelector("form") as HTMLFormElement).get("rule")).toBe(
      "FREQ=DAILY",
    );
  });

  it("shows only the sentence when it can't be changed", () => {
    render(<Editor readOnly defaultValue="FREQ=DAILY" />);
    expect(sentence()).toBe("Every day");
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("speaks another language", () => {
    render(
      <Editor
        locale="de"
        defaultValue="FREQ=MONTHLY;BYDAY=4TH"
        labels={{
          on: "Am",
          nth: ({ week }, weekday) => `${week}. ${weekday}`,
          sentences: { monthlyNth: (_, { week }, weekday) => `Jeden Monat am ${week}. ${weekday}` },
        }}
      />,
    );
    expect(sentence()).toBe("Jeden Monat am 4. Donnerstag");
    expect(options("Am")).toEqual(["Day 24", "4. Donnerstag"]);
  });

  it("passes on what a div takes, and renders on a server", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <RecurrenceEditor
        ref={ref}
        start="2026-12-24"
        id="rule"
        className="p-2"
        aria-label="Shift"
      />,
    );
    expect(ref.current).toHaveAttribute("id", "rule");
    expect(ref.current).toHaveClass("p-2");
    expect(screen.getByRole("group", { name: "Shift" })).toBeInTheDocument();
    expect(renderToString(<Editor defaultValue="FREQ=DAILY" />)).toContain("Every day");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Editor defaultValue="FREQ=WEEKLY;UNTIL=20270124" />);
    await expectNoA11yViolations(container);
  });
});

function Kept() {
  const [value, setValue] = useState<string | null>("FREQ=WEEKLY;BYDAY=TH");
  const [start, setStart] = useState("2026-12-24");
  return (
    <>
      <Short start={start} value={value} onValueChange={setValue} />
      <button type="button" onClick={() => setStart("2026-12-25")}>
        Move
      </button>
      <output>{value}</output>
    </>
  );
}

describe("RecurrenceSelect", () => {
  const trigger = () =>
    document.querySelector("[data-slot=recurrence-select]") as HTMLButtonElement;
  const open = async () => {
    fireEvent.click(trigger());
    return (await screen.findAllByRole("option")).map((option) => option.textContent);
  };
  const press = async (name: string) => {
    const option = await screen.findByRole("option", { name });
    // Base UI takes a click only where the pointer has gone down before.
    fireEvent.pointerDown(option);
    fireEvent.mouseMove(option);
    await act(async () => fireEvent.click(option));
  };

  it("offers the common rules as sentences", async () => {
    const onValueChange = vi.fn();
    render(<Short onValueChange={onValueChange} />);
    expect(trigger()).toHaveTextContent("Doesn't repeat");
    expect(await open()).toEqual([
      "Doesn't repeat",
      "Every day",
      "Every week on Thursday",
      "Every month on the 24th",
      "Every year on 24 December",
      "Every weekday",
      "Custom…",
    ]);
    await press("Every weekday");
    expect(onValueChange).toHaveBeenCalledWith("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR");
    expect(trigger()).toHaveTextContent("Every weekday");
  });

  it("shows a value from outside as its own choice, not as custom", async () => {
    render(<Short defaultValue="FREQ=WEEKLY" />);
    expect(trigger()).toHaveTextContent("Every week on Thursday");
    expect(await open()).toHaveLength(7);
  });

  it("shows any other rule as its sentence, and one it doesn't know too", async () => {
    const { unmount } = render(<Short defaultValue="FREQ=DAILY;INTERVAL=3" />);
    expect(trigger()).toHaveTextContent("Every 3 days");
    expect((await open()).slice(-2)).toEqual(["Every 3 days", "Custom…"]);
    unmount();
    render(<Short defaultValue="FREQ=DAILY;BYHOUR=9" />);
    expect(trigger()).toHaveTextContent("Repeats by a rule from another app");
  });

  it("opens the editor for a custom rule, which counts with Done", async () => {
    const onValueChange = vi.fn();
    render(<Short onValueChange={onValueChange} />);
    await open();
    await press("Custom…");
    const dialog = await screen.findByRole("dialog", { name: "Repeats" });
    expect(within(dialog).getByText("Every week on Thursday")).toBeInTheDocument();
    type("Every week", "2");
    expect(onValueChange).not.toHaveBeenCalled();
    await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Done" })));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("FREQ=WEEKLY;INTERVAL=2;BYDAY=TH");
    expect(trigger()).toHaveTextContent("Every 2 weeks on Thursday");
  });

  it("changes nothing with Cancel", async () => {
    const onValueChange = vi.fn();
    render(<Short defaultValue="FREQ=DAILY" onValueChange={onValueChange} />);
    await open();
    await press("Custom…");
    const dialog = await screen.findByRole("dialog");
    type("Every day", "2");
    // The cross says the same: it does the same.
    const cancel = within(dialog).getAllByRole("button", { name: "Cancel" })[0] as HTMLElement;
    await act(async () => fireEvent.click(cancel));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger()).toHaveTextContent("Every day");
  });

  it("moves along with the start in the hands of its owner", () => {
    render(<Kept />);
    fireEvent.click(screen.getByRole("button", { name: "Move" }));
    expect(screen.getByRole("status")).toHaveTextContent("FREQ=WEEKLY;BYDAY=FR");
    expect(trigger()).toHaveTextContent("Every week on Friday");
  });

  it("takes its name from its Field, and sends the rule", () => {
    const { container } = render(
      <form>
        <Field name="rule">
          <FieldLabel nativeLabel={false} render={<div />}>
            Shift
          </FieldLabel>
          <Short defaultValue="FREQ=DAILY" />
        </Field>
      </form>,
    );
    expect(screen.getByRole("combobox", { name: "Shift" })).toBeInTheDocument();
    expect(new FormData(container.querySelector("form") as HTMLFormElement).get("rule")).toBe(
      "FREQ=DAILY",
    );
  });
});
