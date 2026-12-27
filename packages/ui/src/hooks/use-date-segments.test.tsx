import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { createPortal } from "react-dom";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../test/a11y.js";
import {
  type DateFieldOrderOptions,
  type DateGranularity,
  dateFieldOrder,
} from "../lib/date-format.js";
import { dayHalves } from "../lib/date-segments.js";
import {
  DateSegment,
  DateSegmentLiteral,
  type UseDateSegmentsOptions,
  useDateSegments,
} from "./use-date-segments.js";

interface PartsProps extends Partial<UseDateSegmentsOptions>, DateFieldOrderOptions {
  granularity?: DateGranularity;
}

function Parts({ granularity, timeOnly, hourCycle, locale = "en-GB", ...options }: PartsProps) {
  const field = useDateSegments({
    parts: dateFieldOrder(locale, granularity, { timeOnly, hourCycle }),
    locale,
    timeZone: "UTC",
    ...options,
  });
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would need a legend
    <div role="group" aria-label="When" {...field.groupProps} data-problem={field.problem}>
      {field.segments.map((segment, i) =>
        segment.type === "literal" ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: texts have nothing but their place
          <DateSegmentLiteral key={i}>{segment.text}</DateSegmentLiteral>
        ) : (
          <DateSegment key={segment.type} segment={segment} />
        ),
      )}
      <button type="button" onClick={() => field.setValue(null)}>
        Clear
      </button>
    </div>
  );
}

function Owner() {
  const [value, setValue] = useState<string | null>("2026-12-24");
  const [count, setCount] = useState(0);
  return (
    <>
      <Parts value={value} onValueChange={setValue} />
      <button type="button" onClick={() => setCount(count + 1)}>
        Again {count}
      </button>
      <button type="button" onClick={() => setValue("2027-01-02")}>
        Other
      </button>
      <output>{value}</output>
    </>
  );
}

function WithPopup() {
  const { groupProps, segments } = useDateSegments({ parts: dateFieldOrder("en-GB") });
  return (
    <div {...groupProps}>
      {segments.map(
        (segment) =>
          segment.type !== "literal" && <DateSegment key={segment.type} segment={segment} />,
      )}
      {createPortal(<p>Popup</p>, document.body)}
    </div>
  );
}

/** One part with a class of its own and a prop that only an input can carry. */
function Boxed() {
  const { segments } = useDateSegments({
    parts: dateFieldOrder("en-GB"),
    locale: "en-GB",
    timeZone: "UTC",
  });
  const [segment] = segments;
  if (!segment || segment.type === "literal") return null;
  return <DateSegment segment={segment} className="mine" aria-describedby="help" />;
}

const part = (name: string) => screen.getByRole("spinbutton", { name }) as HTMLInputElement;
const texts = () =>
  screen.getAllByRole("spinbutton").map((input) => (input as HTMLInputElement).value || "-");
const problem = () => screen.getByRole("group").dataset.problem;

/** What a phone's keyboard does: no key with a name, only the text. */
const writeInto = (input: HTMLInputElement, data: string, init: InputEventInit = {}) =>
  fireEvent.input(input, {
    target: { value: input.value + data },
    data,
    inputType: "insertText",
    ...init,
  });

beforeEach(() => {
  // Only the clock: the timers of user-event go on.
  vi.useFakeTimers({ toFake: ["Date"], now: Date.UTC(2026, 11, 24, 14, 37) });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("typing", () => {
  it("moves on after 4 in a day but waits after 3", async () => {
    const user = userEvent.setup();
    render(<Parts />);
    await user.click(part("day"));
    await user.keyboard("3");
    expect(part("day")).toHaveFocus();
    await user.keyboard("1");
    expect(part("month")).toHaveFocus();
    await user.click(part("day"));
    await user.keyboard("4");
    expect(part("month")).toHaveFocus();
    expect(texts()).toEqual(["04", "-", "-"]);
  });

  it("takes a whole date, with or without its slashes, and speaks once it is one", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Parts onValueChange={onValueChange} />);
    await user.click(part("day"));
    await user.keyboard("4/03/2026");
    expect(texts()).toEqual(["04", "03", "2026"]);
    expect(onValueChange.mock.calls).toEqual([["2026-03-04"]]);
    await user.click(part("day"));
    await user.keyboard("05012027");
    expect(onValueChange).toHaveBeenLastCalledWith("2027-01-05");
    // The year is the last part, so a fifth digit begins another.
    await user.keyboard("1");
    expect(texts()).toEqual(["05", "01", "1"]);
  });

  it("lets a zero wait for its digit", async () => {
    const user = userEvent.setup();
    render(<Parts />);
    await user.click(part("day"));
    await user.keyboard("0");
    expect(part("day")).toHaveFocus();
    expect(part("day").value).toBe("0");
    expect(part("day")).not.toHaveAttribute("aria-valuenow");
    await user.keyboard("0");
    expect(part("day")).toHaveFocus();
    await user.tab();
    expect(texts()).toEqual(["-", "-", "-"]);
  });

  it("makes 2026 of 26 when the year is left, and nothing of three digits", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Parts onValueChange={onValueChange} />);
    await user.click(part("day"));
    await user.keyboard("241226");
    expect(onValueChange).not.toHaveBeenCalled();
    await user.tab();
    expect(onValueChange.mock.calls).toEqual([["2026-12-24"]]);
    await user.click(part("year"));
    await user.keyboard("202");
    await user.tab();
    expect(part("year").value).toBe("202");
    expect(problem()).toBe("incomplete");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("makes 2000 of 00 when the year is left", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Parts onValueChange={onValueChange} />);
    await user.click(part("day"));
    await user.keyboard("010100");
    await user.tab();
    expect(onValueChange.mock.calls).toEqual([["2000-01-01"]]);
  });

  it.each([
    ["26", "2027"],
    ["202", "2026"],
  ])("goes with an arrow from the half-typed year %s to %s", async (keys, year) => {
    const user = userEvent.setup();
    render(<Parts />);
    await user.click(part("year"));
    await user.keyboard(`${keys}{ArrowUp}`);
    expect(part("year").value).toBe(year);
  });

  it("doesn't take the p of sep for PM", async () => {
    const user = userEvent.setup();
    render(<Parts granularity="minute" locale="en-US" />);
    await user.click(part("month"));
    await user.keyboard("sep");
    expect(texts()).toEqual(["09", "-", "-", "-", "-", "-"]);
  });

  it("picks a month by its letters", async () => {
    const user = userEvent.setup();
    render(<Parts />);
    await user.click(part("month"));
    await user.keyboard("j");
    expect(part("month")).toHaveAttribute("aria-valuetext", "January");
    await user.keyboard("j");
    expect(part("month")).toHaveAttribute("aria-valuetext", "June");
    await user.click(part("month"));
    await user.keyboard("mar");
    expect(part("month").value).toBe("03");
    expect(part("year")).toHaveFocus();
    await user.click(part("month"));
    await user.keyboard("dec");
    expect(texts()).toEqual(["-", "12", "-"]);
  });

  it("keeps 31 until the focus leaves, then brings it to the month's last day", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Parts defaultValue="2026-01-31" onValueChange={onValueChange} />);
    await user.click(part("month"));
    await user.keyboard("2");
    expect(texts()).toEqual(["31", "02", "2026"]);
    expect(problem()).toBe("impossible");
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(part("month"));
    await user.keyboard("3");
    expect(onValueChange.mock.calls).toEqual([["2026-03-31"]]);
    await user.click(part("month"));
    await user.keyboard("2");
    await user.click(document.body);
    expect(texts()).toEqual(["28", "02", "2026"]);
    expect(onValueChange).toHaveBeenLastCalledWith("2026-02-28");
  });

  it("reads what a phone writes without the names of its keys", () => {
    const onValueChange = vi.fn();
    render(<Parts onValueChange={onValueChange} />);
    act(() => part("day").focus());
    for (const digit of "24122026") {
      const input = document.activeElement as HTMLInputElement;
      fireEvent.keyDown(input, { key: "Unidentified", keyCode: 229 });
      writeInto(input, digit);
    }
    expect(texts()).toEqual(["24", "12", "2026"]);
    expect(onValueChange.mock.calls).toEqual([["2026-12-24"]]);
    fireEvent.input(part("year"), { target: { value: "" }, inputType: "deleteContentBackward" });
    expect(texts()).toEqual(["24", "12", "-"]);
  });

  it("reads an input method that says all it has written with each letter", () => {
    render(<Parts locale="ko-KR" timeOnly />);
    act(() => part("오전/오후").focus());
    const half = part("오전/오후");
    for (const data of ["오", "오ㅎ", "오후"]) {
      writeInto(half, data, { inputType: "insertCompositionText", isComposing: true });
    }
    expect(half.value).toBe("오후");
    const hour = document.activeElement as HTMLInputElement;
    expect(hour).toBe(part("시"));
    writeInto(hour, "1", { inputType: "insertCompositionText", isComposing: true });
    writeInto(hour, "12", { inputType: "insertCompositionText", isComposing: true });
    expect(texts()).toEqual(["오후", "12", "-"]);
  });

  it("reads digits of other scripts and answers in them", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Parts locale="ar-EG" onValueChange={onValueChange} />);
    await user.click(part("يوم"));
    await user.keyboard("٢٤١٢٢٠٢٦");
    expect(texts()).toEqual(["٢٤", "١٢", "٢٠٢٦"]);
    expect(onValueChange).toHaveBeenCalledWith("2026-12-24");
  });
});

describe("a clock to 12", () => {
  const clock = (props: PartsProps = {}) => <Parts timeOnly locale="en-US" {...props} />;

  it.each([
    ["1215a", "00:15"],
    ["1215p", "12:15"],
    ["1430", "14:30"],
    ["230p", "14:30"],
    ["9:05am", "09:05"],
    ["0:30", "00:30"],
    ["0930p", "21:30"],
  ])("takes %s as %s", async (keys, value) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(clock({ onValueChange }));
    await user.click(part("hour"));
    await user.keyboard(keys);
    expect(onValueChange).toHaveBeenLastCalledWith(value);
  });

  it("asks for AM or PM when an hour could be either", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(clock({ onValueChange }));
    await user.click(part("hour"));
    await user.keyboard("930");
    expect(part("AM/PM")).toHaveFocus();
    expect(problem()).toBe("incomplete");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("turns AM into PM by a press, without a keyboard", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(clock({ defaultValue: "09:30", onValueChange }));
    expect(part("AM/PM")).toHaveAttribute("inputmode", "none");
    await user.click(part("AM/PM"));
    expect(texts()).toEqual(["09", "30", "PM"]);
    await user.click(part("AM/PM"));
    expect(onValueChange.mock.calls).toEqual([["21:30"], ["09:30"]]);
  });

  it("goes from 11 AM to 12 PM, and says the half with the hour", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(clock({ defaultValue: "11:59", onValueChange }));
    await user.click(part("hour"));
    await user.keyboard("{ArrowUp}");
    expect(onValueChange).toHaveBeenLastCalledWith("12:59");
    expect(part("hour")).toHaveAttribute("aria-valuetext", "12\u00a0PM");
    await user.click(part("minute"));
    await user.keyboard("{ArrowUp}");
    expect(onValueChange).toHaveBeenLastCalledWith("12:00");
  });
});

describe("keys", () => {
  it("goes round inside a part and starts empty ones at now", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Parts granularity="minute" onValueChange={onValueChange} step={15} />);
    await user.click(part("day"));
    for (let i = 0; i < 5; i++) await user.keyboard("{ArrowUp}{ArrowRight}");
    expect(onValueChange.mock.calls).toEqual([["2026-12-24T14:30"]]);
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(onValueChange).toHaveBeenLastCalledWith("2026-12-24T14:00");
    await user.click(part("month"));
    await user.keyboard("{ArrowUp}");
    expect(onValueChange).toHaveBeenLastCalledWith("2026-01-24T14:00");
    await user.keyboard("{End}{PageDown}{Home}");
    expect(onValueChange.mock.calls.slice(-3)).toEqual([
      ["2026-12-24T14:00"],
      ["2026-09-24T14:00"],
      ["2026-01-24T14:00"],
    ]);
  });

  it("empties a part with Backspace and goes back from an empty one", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Parts defaultValue="2026-12-24" onValueChange={onValueChange} />);
    await user.click(part("year"));
    await user.keyboard("{Backspace}");
    expect(part("year")).toHaveFocus();
    await user.keyboard("{Backspace}{Backspace}{Backspace}");
    expect(texts()).toEqual(["24", "-", "-"]);
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard("{Backspace}");
    expect(onValueChange.mock.calls).toEqual([[null]]);
  });

  it("leaves shortcuts, Tab and an input method alone", async () => {
    render(<Parts defaultValue="2026-12-24" />);
    act(() => part("day").focus());
    for (const init of [
      { key: "a", ctrlKey: true },
      { key: "ArrowDown", altKey: true },
      { key: "Tab" },
      { key: "4", isComposing: true },
    ]) {
      expect(fireEvent.keyDown(part("day"), init)).toBe(true);
    }
    expect(texts()).toEqual(["24", "12", "2026"]);
  });
});

describe("the owner", () => {
  it("speaks with null when a value has lost a part and the focus leaves", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onInvalid = vi.fn();
    render(<Parts defaultValue="2026-12-24" onValueChange={onValueChange} onInvalid={onInvalid} />);
    await user.click(part("month"));
    await user.keyboard("{Backspace}");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(part("month")).not.toHaveAttribute("aria-invalid");
    await user.click(document.body);
    expect(onValueChange.mock.calls).toEqual([[null]]);
    expect(onInvalid.mock.calls).toEqual([["incomplete"]]);
    expect(part("month")).toHaveAttribute("aria-invalid", "true");
    expect(texts()).toEqual(["24", "-", "2026"]);
    await user.click(part("month"));
    await user.keyboard("5");
    expect(part("month")).not.toHaveAttribute("aria-invalid");
  });

  it("keeps the draft when a parent renders again with the same value", async () => {
    const user = userEvent.setup();
    render(
      <StrictMode>
        <Owner />
      </StrictMode>,
    );
    await user.click(part("month"));
    await user.keyboard("{Backspace}");
    await user.click(screen.getByRole("button", { name: "Again 0" }));
    expect(texts()).toEqual(["24", "-", "2026"]);
    await user.click(part("month"));
    await user.keyboard("5");
    expect(screen.getByRole("status")).toHaveTextContent("2026-05-24");
    await user.click(screen.getByRole("button", { name: "Other" }));
    expect(texts()).toEqual(["02", "01", "2027"]);
  });

  it("shows the value it is given when the owner takes no other", async () => {
    const user = userEvent.setup();
    render(<Parts value="2026-12-24" />);
    await user.click(part("day"));
    await user.keyboard("5");
    expect(texts()).toEqual(["24", "12", "2026"]);
  });

  it("shows the seconds of its value when it is asked for them later", () => {
    const { rerender } = render(<Parts granularity="minute" defaultValue="2026-12-24T14:30" />);
    rerender(<Parts granularity="second" defaultValue="2026-12-24T14:30" />);
    expect(texts()).toEqual(["24", "12", "2026", "14", "30", "00"]);
    expect(problem()).toBeUndefined();
  });

  it("goes back to its default when resets changes", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Parts defaultValue="2026-12-24" />);
    await user.click(part("day"));
    await user.keyboard("5{Backspace}");
    rerender(<Parts defaultValue="2026-12-24" resets={1} />);
    expect(texts()).toEqual(["24", "12", "2026"]);
  });

  it("refuses a moment with a zone, and says what to do", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Parts value="2026-12-24T00:00:00Z" />);
    expect(texts()).toEqual(["-", "-", "-"]);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("toWallTime"));
    error.mockRestore();
  });

  it("says nothing when somebody only looks", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    // Half filled from outside: a day without its time.
    render(<Parts granularity="minute" value="2026-12-24" onValueChange={onValueChange} />);
    await user.click(part("day"));
    await user.click(document.body);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("marks what is outside the limits, and leaves it as it was typed", async () => {
    const user = userEvent.setup();
    const onInvalid = vi.fn();
    render(<Parts min="2026-01-01" max="2026-12-31" onInvalid={onInvalid} />);
    await user.click(part("day"));
    await user.keyboard("24122027");
    expect(problem()).toBe("too-late");
    await user.click(document.body);
    expect(texts()).toEqual(["24", "12", "2027"]);
    expect(onInvalid.mock.calls).toEqual([["too-late"]]);
  });

  it("changes nothing while it is read-only, but lets the focus and the copy through", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Parts value="2026-12-24" readOnly onValueChange={onValueChange} />);
    await user.click(part("day"));
    await user.keyboard("5{Backspace}{ArrowUp}{ArrowRight}");
    expect(part("month")).toHaveFocus();
    await user.paste("1/2/2027");
    const setData = vi.fn();
    fireEvent.cut(part("month"), { clipboardData: { setData } });
    expect(setData).toHaveBeenCalledWith("text/plain", "24/12/2026");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(texts()).toEqual(["24", "12", "2026"]);
  });
});

describe("the clipboard", () => {
  it.each(["2026-03-04", "4/3/2026", "4 March 2026"])("fills all parts from %j", async (text) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Parts onValueChange={onValueChange} />);
    await user.click(part("month"));
    await user.paste(text);
    expect(onValueChange.mock.calls).toEqual([["2026-03-04"]]);
    expect(part("year")).toHaveFocus();
  });

  it("puts a single number in the part it was pasted into, and ignores what it can't read", async () => {
    const user = userEvent.setup();
    render(<Parts />);
    await user.click(part("month"));
    await user.paste("11");
    await user.click(part("year"));
    await user.paste("2026");
    await user.paste("next week");
    expect(texts()).toEqual(["-", "11", "2026"]);
  });
});

describe("what is heard", () => {
  it.each([
    ["de-DE", ["Tag", "Monat", "Jahr"], "Dezember"],
    ["ar-EG", ["يوم", "الشهر", "السنة"], "ديسمبر"],
  ])("has names and values in %s", async (locale, names, december) => {
    const { container } = render(<Parts locale={locale} defaultValue="2026-12-24" />);
    const parts = screen.getAllByRole("spinbutton");
    expect(parts.map((input) => input.getAttribute("aria-label"))).toEqual(names);
    expect(parts[1]).toHaveAttribute("aria-valuetext", december);
    expect(parts[1]).toHaveAttribute("aria-valuenow", "12");
    await expectNoA11yViolations(container);
  });

  it("says that a part is empty, and has no number for it", () => {
    render(<Parts emptyLabel="Leer" />);
    expect(part("day")).toHaveAttribute("aria-valuetext", "Leer");
    expect(part("day")).not.toHaveAttribute("aria-valuenow");
    expect(part("day")).toHaveAttribute("aria-valuemax", "31");
  });
});

it("puts className on the box and every other prop on the input", () => {
  render(<Boxed />);
  const input = part("day");
  const box = input.parentElement;
  expect(box?.getAttribute("data-slot")).toBe("date-segment");
  expect(box?.className).toContain("mine");
  expect(input.getAttribute("aria-describedby")).toBe("help");
  expect(input.className).not.toContain("mine");
});

it("focuses the first empty part from a press beside them", () => {
  render(<Parts defaultValue="2026-12" />);
  fireEvent.mouseDown(screen.getByRole("group"));
  expect(part("day")).toHaveFocus();
});

it("leaves a press in a popup alone, which React brings here too", () => {
  render(<WithPopup />);
  expect(fireEvent.mouseDown(screen.getByText("Popup"))).toBe(true);
  expect(document.body).toHaveFocus();
});

it("is whole in a server's HTML", () => {
  const html = renderToString(<Parts defaultValue="2026-12-24" />);
  expect(html).toContain('value="24"');
  expect(html).toContain('aria-valuetext="December"');
});

it("takes over a server's HTML that has another word for AM", async () => {
  const time = <Parts locale="ko-KR" timeOnly hourCycle={12} defaultValue="09:30" />;
  const html = renderToString(time);
  const [am] = dayHalves("ko-KR");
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

it("counts by other rules", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(
    <Parts
      timeOnly
      onValueChange={onValueChange}
      rules={{
        write: ({ hour, minute }) =>
          hour === undefined || minute === undefined ? null : `PT${hour * 60 + minute}M`,
        limits: (type) => [0, type === "hour" ? Number.POSITIVE_INFINITY : 59],
        most: (type) => (type === "hour" ? Number.POSITIVE_INFINITY : 59),
      }}
    />,
  );
  await user.click(part("hour"));
  await user.keyboard("120:30");
  expect(onValueChange).toHaveBeenLastCalledWith("PT7230M");
  expect(part("hour")).not.toHaveAttribute("aria-valuemax");
});
