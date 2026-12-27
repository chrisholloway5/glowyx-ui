import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { dayHalves } from "../../lib/date-segments.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  DateWheel,
  type DateWheelProps,
  TimeWheel,
  type TimeWheelProps,
  WheelPicker,
  WheelPickerColumn,
  type WheelPickerColumnProps,
} from "./wheel-picker.js";

// jsdom has no scrollTo: a column jumps there, and a roll by hand has to be told that it is over. A
// row is 36px.
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const ROW = 36;
const rest = () => {
  for (const box of screen.getAllByRole("listbox")) fireEvent(box, new Event("scrollend"));
  act(() => vi.advanceTimersByTime(500));
};
const column = (name: string) => screen.getByRole("listbox", { name });
const press = (name: string, ...keys: string[]) => {
  for (const key of keys) fireEvent.keyDown(column(name), { key });
  rest();
};
/** What stands in the middle, and is chosen. */
const chosen = (name: string) =>
  column(name).querySelector("[aria-selected=true]:not([aria-hidden])")?.textContent ?? null;
const middle = (name: string) =>
  document.getElementById(column(name).getAttribute("aria-activedescendant") ?? "")?.textContent;
/** Rolls by hand, row by row. */
const roll = (name: string, rows: number) => {
  const box = column(name);
  for (let i = 0; i < Math.abs(rows); i++) {
    box.scrollTop += ROW * Math.sign(rows);
    fireEvent.scroll(box);
  }
};

const feet = [4, 5, 6, 7].map((value) => ({ value, label: `${value} ft` }));
const Feet = (props: Partial<WheelPickerColumnProps<number>>) => (
  <WheelPicker aria-label="Height">
    <WheelPickerColumn aria-label="Feet" items={feet} {...props} />
  </WheelPicker>
);

const Birthday = (props: DateWheelProps) => (
  <DateWheel aria-label="Birthday" locale="en-GB" {...props} />
);

const Alarm = (props: TimeWheelProps) => <TimeWheel aria-label="Alarm" locale="en-US" {...props} />;

function Owner() {
  const [time, setTime] = useState<string | null>(null);
  return (
    <>
      <Alarm value={time} onValueChange={setTime} startValue="07:00" />
      <output>{time ?? "none"}</output>
    </>
  );
}

describe("WheelPickerColumn", () => {
  it("tells the value once, at rest, and each one that passes on the way", () => {
    const onValueChange = vi.fn();
    const onValueChanging = vi.fn();
    render(<Feet defaultValue={4} {...{ onValueChange, onValueChanging }} />);
    roll("Feet", 3);
    expect(onValueChanging.mock.calls).toEqual([[5], [6], [7]]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(middle("Feet")).toBe("7 ft");
    rest();
    expect(onValueChange.mock.calls).toEqual([[7]]);
    expect(chosen("Feet")).toBe("7 ft");
  });

  it("doesn't come to rest under a finger", () => {
    const onValueChange = vi.fn();
    render(<Feet defaultValue={4} onValueChange={onValueChange} />);
    fireEvent.touchStart(column("Feet"));
    roll("Feet", 1);
    act(() => vi.advanceTimersByTime(500));
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.touchEnd(column("Feet"));
    rest();
    expect(onValueChange.mock.calls).toEqual([[5]]);
  });

  it("stands faintly on an item until something is chosen, which a press on it does", () => {
    const onValueChange = vi.fn();
    render(<Feet startValue={5} onValueChange={onValueChange} />);
    expect(chosen("Feet")).toBeNull();
    expect(middle("Feet")).toBe("5 ft");
    fireEvent.click(screen.getByText("5 ft"));
    rest();
    expect(onValueChange.mock.calls).toEqual([[5]]);
    fireEvent.click(screen.getByText("7 ft"));
    rest();
    expect(chosen("Feet")).toBe("7 ft");
  });

  it("goes by one, by five and to the ends, over items that can't be chosen", () => {
    const items = Array.from({ length: 12 }, (_, i) => ({
      value: i,
      label: `Item ${i}`,
      disabled: i === 0 || i === 2,
    }));
    render(<Feet items={items} defaultValue={1} />);
    for (const [key, text] of [
      ["ArrowDown", "Item 3"],
      ["PageDown", "Item 8"],
      ["End", "Item 11"],
      ["ArrowDown", "Item 11"],
      ["Home", "Item 1"],
      ["ArrowUp", "Item 1"],
    ] as const) {
      press("Feet", key);
      expect(chosen("Feet"), key).toBe(text);
    }
  });

  it("rolls on from an item that can't be chosen to the nearest one", () => {
    const onValueChange = vi.fn();
    const items = feet.map((item) => ({ ...item, disabled: item.value > 5 }));
    render(<Feet items={items} defaultValue={4} onValueChange={onValueChange} />);
    roll("Feet", 3);
    rest();
    expect(chosen("Feet")).toBe("5 ft");
    expect(onValueChange.mock.calls).toEqual([[5]]);
  });

  it("goes round, and comes back to the copy in the middle at rest", () => {
    render(<Feet loop defaultValue={7} />);
    expect(screen.getAllByRole("option")).toHaveLength(4);
    const { scrollTop } = column("Feet");
    press("Feet", "ArrowDown");
    expect(chosen("Feet")).toBe("4 ft");
    expect(column("Feet").scrollTop).toBe(scrollTop - 3 * ROW);
    roll("Feet", -6);
    expect(column("Feet").scrollTop).toBe(scrollTop - 9 * ROW);
    rest();
    expect(chosen("Feet")).toBe("6 ft");
    expect(column("Feet").scrollTop).toBe(scrollTop - ROW);
  });

  it("follows a value from outside, and goes back when its owner refuses", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Feet value={4} onValueChange={onValueChange} />);
    rerender(<Feet value={6} onValueChange={onValueChange} />);
    rest();
    expect(column("Feet").scrollTop).toBe(2 * ROW);
    expect(onValueChange).not.toHaveBeenCalled();
    press("Feet", "ArrowDown");
    rest();
    expect(onValueChange.mock.calls).toEqual([[7]]);
    expect(column("Feet").scrollTop).toBe(2 * ROW);
    expect(chosen("Feet")).toBe("6 ft");
  });

  it("stays on its value when items come in front of it", () => {
    const { rerender } = render(<Feet value={4} />);
    rerender(<Feet value={4} items={[{ value: 3, label: "3 ft" }, ...feet]} />);
    expect(column("Feet").scrollTop).toBe(ROW);
    expect(chosen("Feet")).toBe("4 ft");
  });

  it("has what the keys chose when the focus leaves", () => {
    const onValueChange = vi.fn();
    render(<Feet defaultValue={4} onValueChange={onValueChange} />);
    column("Feet").scrollTo = () => {};
    fireEvent.keyDown(column("Feet"), { key: "End" });
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.blur(column("Feet"));
    expect(onValueChange.mock.calls).toEqual([[7]]);
  });

  it("rolls on when the next key comes just before the browser says that the last roll is over", () => {
    const onValueChange = vi.fn();
    render(<Feet defaultValue={4} onValueChange={onValueChange} />);
    const box = column("Feet");
    // In a browser it glides there.
    const scrollTo = vi.fn();
    box.scrollTo = scrollTo;
    const glide = (row: number) => {
      box.scrollTop = row * ROW;
      fireEvent.scroll(box);
    };
    fireEvent.keyDown(box, { key: "ArrowDown" });
    glide(1);
    fireEvent.keyDown(box, { key: "ArrowDown" });
    fireEvent(box, new Event("scrollend"));
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 2 * ROW, behavior: "smooth" });
    expect(box.scrollTop).toBe(ROW);
    expect(onValueChange).not.toHaveBeenCalled();
    glide(2);
    fireEvent(box, new Event("scrollend"));
    expect(onValueChange.mock.calls).toEqual([[6]]);
  });

  it("rests when a finger is taken from it by the browser", () => {
    const onValueChange = vi.fn();
    render(<Feet defaultValue={4} onValueChange={onValueChange} />);
    fireEvent.touchStart(column("Feet"));
    roll("Feet", 1);
    act(() => vi.advanceTimersByTime(500));
    fireEvent.touchCancel(column("Feet"));
    act(() => vi.advanceTimersByTime(500));
    expect(onValueChange.mock.calls).toEqual([[5]]);
  });

  it("follows its value again when its items went away under a roll", () => {
    const { rerender } = render(<Feet value={4} />);
    roll("Feet", 1);
    rerender(<Feet value={4} items={[]} />);
    act(() => vi.advanceTimersByTime(500));
    rerender(<Feet value={6} />);
    expect(column("Feet").scrollTop).toBe(2 * ROW);
  });

  it("draws nothing wrong without items", () => {
    render(<Feet items={[]} />);
    press("Feet", "ArrowDown", "a", "Enter");
    expect(column("Feet")).not.toHaveAttribute("aria-activedescendant");
  });

  it("puts the chosen item in the middle on a server", () => {
    const html = renderToString(<Feet value={6} />);
    expect(html).toContain("translateY(calc(var(--glowyx-wheel-picker-row) * -2))");
  });
});

it("takes over a server's HTML that has another word for AM", async () => {
  const time = <TimeWheel aria-label="Start" locale="ko-KR" hourCycle={12} defaultValue="09:30" />;
  const [am] = dayHalves("ko-KR");
  const html = renderToString(time);
  expect(html).toContain(`>${am}<`);
  const container = document.createElement("div");
  document.body.append(container);
  container.innerHTML = html.replaceAll(am, "a.m.");
  const onRecoverableError = vi.fn();
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  const root = await act(async () => hydrateRoot(container, time, { onRecoverableError }));
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(errors).not.toHaveBeenCalled();
  await act(async () => root.unmount());
  container.remove();
  errors.mockRestore();
});

describe("DateWheel", () => {
  it("has its columns in the order and the words of the language", async () => {
    const names = () => screen.getAllByRole("listbox").map((box) => box.getAttribute("aria-label"));
    const { container, rerender } = render(<Birthday value="2026-12-24" />);
    expect(names()).toEqual(["day", "month", "year"]);
    expect(chosen("month")).toBe("December");
    rerender(<Birthday value="2026-12-24" locale="en-US" />);
    expect(names()).toEqual(["month", "day", "year"]);
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });

  it("rolls the 31st back to the 28th when the month becomes February", () => {
    const onValueChange = vi.fn();
    render(<Birthday defaultValue="2026-01-31" onValueChange={onValueChange} />);
    press("month", "ArrowDown");
    rest();
    expect(onValueChange.mock.calls).toEqual([["2026-02-28"]]);
    expect(chosen("day")).toBe("28");
    expect(column("day").scrollTop).toBe(27 * ROW);
    press("day", "ArrowDown");
    expect(chosen("day")).toBe("28");
  });

  it("goes to a digit or a letter, and to the longer number behind it", () => {
    render(<Birthday defaultValue="2026-01-05" />);
    press("month", "s");
    expect(chosen("month")).toBe("September");
    press("day", "2");
    expect(chosen("day")).toBe("2");
    press("day", "4");
    expect(chosen("day")).toBe("24");
    press("year", "1", "9", "9", "0");
    expect(chosen("year")).toBe("1990");
  });

  it("stays within its limits", () => {
    const onValueChange = vi.fn();
    render(
      <Birthday
        defaultValue="2027-02-10"
        min="2026-11-20"
        max="2027-02-15"
        onValueChange={onValueChange}
      />,
    );
    expect(column("year")).toHaveTextContent(/^20262027$/);
    press("year", "ArrowUp");
    expect(onValueChange).toHaveBeenLastCalledWith("2026-11-20");
    expect(chosen("month")).toBe("November");
    press("month", "Home");
    expect(chosen("month")).toBe("November");
  });

  it("stands on today, or where it is told, while it is empty", () => {
    vi.setSystemTime("2026-12-24T12:00:00Z");
    const { rerender } = render(<Birthday timeZone="UTC" />);
    expect([middle("day"), middle("year"), chosen("day")]).toEqual(["24", "2026", null]);
    rerender(<Birthday timeZone="UTC" startValue="1990-06-15" />);
    expect([middle("day"), middle("month"), middle("year")]).toEqual(["15", "June", "1990"]);
  });

  it("is a control of its form", async () => {
    vi.useRealTimers();
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field name="birthday">
          <FieldLabel>Birthday</FieldLabel>
          <DateWheel locale="en-GB" required startValue="1990-06-15" />
          <FieldDescription>For your card.</FieldDescription>
          <FieldError>Choose a date.</FieldError>
        </Field>
        <button type="submit">Save</button>
        <button type="reset">Reset</button>
      </Form>,
    );
    const group = screen.getByRole("group", { name: "Birthday" });
    fireEvent.click(screen.getByText("Save"));
    expect(await screen.findByText("Choose a date.")).toBeInTheDocument();
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(column("day")).toHaveFocus();
    expect(column("day")).toHaveAttribute("aria-invalid", "true");
    expect(group).toHaveAccessibleDescription(/For your card/);

    fireEvent.keyDown(column("day"), { key: "ArrowDown" });
    fireEvent.blur(column("day"));
    fireEvent.click(screen.getByText("Save"));
    await vi.waitFor(() => expect(onFormSubmit).toHaveBeenCalledWith({ birthday: "1990-06-16" }));
    fireEvent.click(screen.getByText("Reset"));
    await vi.waitFor(() => expect(chosen("day")).toBeNull());
  });

  it("can't be moved while it is disabled or read-only", () => {
    const onValueChange = vi.fn();
    const props = { value: "2026-12-24", onValueChange };
    const { rerender } = render(<Birthday {...props} readOnly />);
    press("day", "ArrowDown", "5");
    fireEvent.click(screen.getByText("November"));
    rest();
    expect(column("day")).toHaveAttribute("tabindex", "0");
    rerender(<Birthday {...props} disabled />);
    expect(column("day")).not.toHaveAttribute("tabindex");
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("TimeWheel", () => {
  it("has AM and PM where the clock has them, and one value for both", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Alarm defaultValue="00:30" onValueChange={onValueChange} />);
    expect([chosen("hour"), chosen("minute"), chosen("AM/PM")]).toEqual(["12", "30", "AM"]);
    press("AM/PM", "p");
    expect(onValueChange).toHaveBeenLastCalledWith("12:30");
    press("hour", "3");
    expect(onValueChange).toHaveBeenLastCalledWith("15:30");
    rerender(<Alarm defaultValue="00:30" hourCycle={24} />);
    expect(screen.getAllByRole("listbox")).toHaveLength(2);
    expect(chosen("hour")).toBe("15");
  });

  it("goes in steps, and keeps a minute between two of them", () => {
    const onValueChange = vi.fn();
    render(<Alarm defaultValue="14:07" minuteStep={15} onValueChange={onValueChange} />);
    expect(chosen("minute")).toBe("07");
    press("hour", "ArrowDown");
    expect(onValueChange).toHaveBeenLastCalledWith("15:07");
    press("minute", "ArrowDown");
    expect(onValueChange).toHaveBeenLastCalledWith("15:15");
    expect(screen.queryByText("07")).not.toBeInTheDocument();
    press("minute", "End");
    expect(onValueChange).toHaveBeenLastCalledWith("15:45");
  });

  it("goes to the nearest time within its limits, also over midnight", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Alarm
        defaultValue="16:45"
        min="09:30"
        max="17:15"
        minuteStep={15}
        onValueChange={onValueChange}
      />,
    );
    press("hour", "ArrowDown");
    expect(onValueChange).toHaveBeenLastCalledWith("17:15");
    press("AM/PM", "ArrowUp");
    expect(onValueChange).toHaveBeenLastCalledWith("09:30");
    rerender(<Alarm value="23:00" hourCycle={24} min="22:00" max="06:00" />);
    const open = screen
      .getAllByRole("option")
      .filter((option) => column("hour").contains(option) && !option.ariaDisabled);
    expect(open.map((option) => option.textContent).join(" ")).toBe("00 01 02 03 04 05 06 22 23");
  });

  it("says that its value is outside the limits", async () => {
    vi.useRealTimers();
    render(
      <Form>
        <Field name="time">
          <FieldLabel>Alarm</FieldLabel>
          <Alarm defaultValue="08:00" min="09:00" />
          <FieldError />
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    fireEvent.click(screen.getByText("Save"));
    expect(
      await screen.findByText("This time isn't available. Choose another."),
    ).toBeInTheDocument();
  });

  it("is brought up to date by its owner", () => {
    render(<Owner />);
    expect(screen.getByRole("status")).toHaveTextContent("none");
    press("minute", "3", "0");
    expect(screen.getByRole("status")).toHaveTextContent("07:30");
  });
});
