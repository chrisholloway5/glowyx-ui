import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type FormEvent, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DurationField, type DurationFieldProps } from "./duration-field.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

afterEach(() => {
  vi.restoreAllMocks();
});

const part = (name: string) => screen.getByRole("spinbutton", { name }) as HTMLInputElement;
const text = () => screen.getByRole("textbox") as HTMLInputElement;
const line = () => document.querySelector("[data-slot=duration-field-reading]");
/** What the frame says: "1 hr 30 min". */
const seen = () =>
  Array.from(document.querySelectorAll<HTMLElement>("[data-slot=duration-field-part]"))
    .map((each) =>
      Array.from(each.children)
        .map((child) => {
          const input = child.querySelector("input");
          return input ? input.value || input.placeholder : child.textContent;
        })
        .join(" "),
    )
    .join(" ");

function Spent(props: DurationFieldProps) {
  return (
    <>
      <DurationField aria-label="Time spent" locale="en-US" {...props} />
      <button type="button">Next</button>
    </>
  );
}

function Owned({ refuse = false, entry }: { refuse?: boolean; entry?: "text" }) {
  const [value, setValue] = useState<number | null>(90);
  return (
    <>
      <Spent entry={entry} value={value} onValueChange={refuse ? () => {} : setValue} />
      <button type="button" onClick={() => setValue(45)}>
        Other
      </button>
      <output>{String(value)}</output>
    </>
  );
}

function Sent({ submit = true, ...props }: DurationFieldProps & { submit?: boolean }) {
  const [sent, setSent] = useState<string>();
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(JSON.stringify([...new FormData(event.currentTarget)]));
  };
  return (
    <Form onSubmit={send}>
      <Field name="spent">
        <FieldLabel>Time spent</FieldLabel>
        <DurationField locale="en-US" {...props} />
        <FieldError data-testid="error" />
      </Field>
      {submit && <button type="submit">Save</button>}
      <button type="reset">Reset</button>
      <output>{sent}</output>
    </Form>
  );
}

describe("parts", () => {
  it("turns 90 minutes into 1 hour 30 on leaving", async () => {
    const onValueChange = vi.fn();
    render(<Spent onValueChange={onValueChange} />);
    await userEvent.click(part("minutes"));
    await userEvent.keyboard("90");
    expect(seen()).toBe("– hr 90 min");
    expect(onValueChange).toHaveBeenLastCalledWith(90);
    await userEvent.tab();
    expect(seen()).toBe("1 hr 30 min");
    // 9, and 90. The sum changes nothing.
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it("takes as many minutes as somebody types", async () => {
    const onValueChange = vi.fn();
    render(<Spent onValueChange={onValueChange} />);
    await userEvent.click(part("minutes"));
    await userEvent.keyboard("1500");
    await userEvent.tab();
    expect(onValueChange).toHaveBeenLastCalledWith(1500);
    expect(seen()).toBe("25 hr 0 min");
  });

  it("tells zero from empty", async () => {
    const onValueChange = vi.fn();
    render(<Spent onValueChange={onValueChange} clearable />);
    expect(seen()).toBe("– hr – min");
    expect(part("hours")).toHaveValue("");
    expect(part("hours")).toHaveAttribute("aria-valuetext", "Empty");
    await userEvent.click(part("minutes"));
    await userEvent.keyboard("0");
    expect(onValueChange).toHaveBeenLastCalledWith(0);
    await userEvent.tab();
    expect(seen()).toBe("0 hr 0 min");
    expect(part("hours")).toHaveAttribute("aria-valuetext", "0 hours");
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(part("minutes")).toHaveAttribute("aria-valuetext", "Empty");
    expect(part("hours")).toHaveFocus();
  });

  it("is a zero of days too, though a date has none", async () => {
    const onValueChange = vi.fn();
    render(<Spent units={["day", "hour"]} unit="hour" onValueChange={onValueChange} />);
    await userEvent.click(part("days"));
    await userEvent.keyboard("0");
    await userEvent.tab();
    expect(onValueChange).toHaveBeenLastCalledWith(0);
    expect(part("hours")).toHaveFocus();
    await userEvent.keyboard("30");
    await userEvent.tab();
    expect(onValueChange).toHaveBeenLastCalledWith(30);
    expect(seen()).toBe("1 day 6 hr");
  });

  it("counts an empty part as zero", async () => {
    const onValueChange = vi.fn();
    render(<Spent onValueChange={onValueChange} />);
    await userEvent.click(part("hours"));
    await userEvent.keyboard("2");
    expect(onValueChange).toHaveBeenLastCalledWith(120);
    await userEvent.tab();
    await userEvent.tab();
    expect(seen()).toBe("2 hr 0 min");
    expect(part("hours")).not.toHaveAttribute("aria-invalid");
  });

  it("keeps seconds it does not show", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <Spent
        unit="second"
        units={["hour", "minute"]}
        defaultValue={5430}
        name="spent"
        onValueChange={onValueChange}
      />,
    );
    const sent = () => container.querySelector<HTMLInputElement>("input[name=spent]")?.value;
    expect(seen()).toBe("1 hr 30 min");
    expect(sent()).toBe("5430");
    await userEvent.click(part("minutes"));
    await userEvent.tab();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(sent()).toBe("5430");
    await userEvent.click(part("minutes"));
    await userEvent.keyboard("{ArrowUp}");
    expect(onValueChange).toHaveBeenLastCalledWith(5460);
    expect(sent()).toBe("5460");
  });

  it.each([
    ["en-US", "2 days 1 hr 30 min"],
    ["de-DE", "2 Tg. 1 Std. 30 Min."],
    ["fr-FR", "2 j 1 h 30 min"],
    ["ja-JP", "2 日 1 時間 30 分"],
    ["sw", "siku 2 saa 1 dakika 30"],
    ["ar-EG", "٢ أيام ١ س ٣٠ د"],
  ])("writes units without DurationFormat in %s", (locale, written) => {
    const own = Object.getOwnPropertyDescriptor(Intl, "DurationFormat");
    if (own) Reflect.deleteProperty(Intl, "DurationFormat");
    try {
      render(<Spent locale={locale} units={["day", "hour", "minute"]} defaultValue={2970} />);
      expect(seen()).toBe(written);
    } finally {
      if (own) Object.defineProperty(Intl, "DurationFormat", own);
    }
  });

  it("says each part with its unit", () => {
    render(<Spent defaultValue={90} />);
    const group = screen.getByRole("group", { name: "Time spent" });
    const [hours, minutes] = within(group).getAllByRole("spinbutton");
    expect(hours).toHaveAccessibleName("hours");
    expect(hours).toHaveAttribute("aria-valuetext", "1 hour");
    expect(hours).toHaveAttribute("aria-valuenow", "1");
    expect(hours).not.toHaveAttribute("aria-valuemax");
    expect(minutes).toHaveAttribute("aria-valuetext", "30 minutes");
    expect(minutes).toHaveAttribute("aria-valuemax", "59");
  });

  it.each(["1h30", "1:30", "1 30", "1{ArrowRight}30"])(
    "goes on to the minutes in %s",
    async (keys) => {
      const onValueChange = vi.fn();
      render(<Spent onValueChange={onValueChange} />);
      await userEvent.click(part("hours"));
      await userEvent.keyboard(keys);
      expect(onValueChange).toHaveBeenLastCalledWith(90);
      expect(part("minutes")).toHaveFocus();
    },
  );

  it("goes on by the letter of each unit", async () => {
    const onValueChange = vi.fn();
    render(<Spent unit="second" onValueChange={onValueChange} />);
    await userEvent.click(part("hours"));
    await userEvent.keyboard("1h4m7s");
    expect(onValueChange).toHaveBeenLastCalledWith(3847);
  });

  it("goes on by itself when no other digit fits under the maximum", async () => {
    const onValueChange = vi.fn();
    render(<Spent max={480} onValueChange={onValueChange} />);
    await userEvent.click(part("hours"));
    await userEvent.keyboard("130");
    expect(onValueChange).toHaveBeenLastCalledWith(90);
  });

  it("goes to full steps by the arrow keys, over the hour too", async () => {
    render(<Spent defaultValue={100} step={15} />);
    await userEvent.click(part("minutes"));
    await userEvent.keyboard("{ArrowUp}");
    expect(seen()).toBe("1 hr 45 min");
    await userEvent.keyboard("{ArrowUp}");
    expect(seen()).toBe("2 hr 0 min");
    await userEvent.keyboard("{ArrowDown}");
    expect(seen()).toBe("1 hr 45 min");
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}{ArrowUp}");
    expect(seen()).toBe("2 hr 45 min");
    await userEvent.keyboard("{PageUp}");
    expect(seen()).toBe("8 hr 45 min");
  });

  it("begins another number after an arrow key", async () => {
    render(<Spent />);
    await userEvent.click(part("minutes"));
    await userEvent.keyboard("1{ArrowUp}5");
    expect(seen()).toBe("0 hr 5 min");
  });

  it("starts at the least that is allowed, and stops at the most", async () => {
    const onValueChange = vi.fn();
    render(<Spent min={15} max={20} onValueChange={onValueChange} />);
    await userEvent.click(part("minutes"));
    await userEvent.keyboard("{ArrowUp}");
    expect(onValueChange).toHaveBeenLastCalledWith(15);
    await userEvent.keyboard("{PageUp}{ArrowUp}");
    expect(onValueChange).toHaveBeenLastCalledWith(20);
    await userEvent.keyboard("{PageDown}{ArrowDown}");
    expect(onValueChange).toHaveBeenLastCalledWith(15);
  });

  it("leaves the browser its own keys", () => {
    const onValueChange = vi.fn();
    render(<Spent onValueChange={onValueChange} />);
    for (const key of ["ArrowUp", "h", "PageDown"]) {
      expect(fireEvent.keyDown(part("hours"), { key, ctrlKey: true })).toBe(true);
      expect(fireEvent.keyDown(part("hours"), { key, metaKey: true })).toBe(true);
    }
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("puts the focus in the part whose unit is pressed", async () => {
    render(<Spent defaultValue={90} />);
    await userEvent.click(part("hours"));
    await userEvent.click(screen.getByText("min"));
    expect(part("minutes")).toHaveFocus();
    await userEvent.click(screen.getByText("hr"));
    expect(part("hours")).toHaveFocus();
  });

  it("reads a text that is pasted, and copies one that can be", () => {
    const onValueChange = vi.fn();
    render(<Spent onValueChange={onValueChange} />);
    const paste = (pasted: string) =>
      fireEvent.paste(part("hours"), { clipboardData: { getData: () => pasted } });
    paste("2h 15m");
    expect(onValueChange).toHaveBeenLastCalledWith(135);
    paste("120");
    expect(onValueChange).toHaveBeenLastCalledWith(120);
    paste("1.5h");
    expect(onValueChange).toHaveBeenLastCalledWith(90);
    paste("tomorrow");
    expect(onValueChange).toHaveBeenCalledTimes(3);
    const setData = vi.fn();
    fireEvent.copy(part("minutes"), { clipboardData: { setData } });
    expect(setData).toHaveBeenCalledWith("text/plain", "1 hr 30 min");
    fireEvent.cut(part("minutes"), { clipboardData: { setData } });
    expect(setData).toHaveBeenCalledTimes(2);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("copies nothing while it is empty", () => {
    render(<Spent />);
    const setData = vi.fn();
    expect(fireEvent.copy(part("minutes"), { clipboardData: { setData } })).toBe(true);
    expect(setData).not.toHaveBeenCalled();
  });

  it("can't be changed while it is read-only", async () => {
    const onValueChange = vi.fn();
    render(
      <Spent defaultValue={90} readOnly clearable presets={[15]} onValueChange={onValueChange} />,
    );
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    expect(screen.getByRole("button", { name: "15 min" })).toBeDisabled();
    await userEvent.click(part("minutes"));
    await userEvent.keyboard("5{ArrowUp}{Backspace}h");
    fireEvent.paste(part("hours"), { clipboardData: { getData: () => "2h" } });
    const setData = vi.fn();
    fireEvent.cut(part("hours"), { clipboardData: { setData } });
    expect(setData).toHaveBeenCalledWith("text/plain", "1 hr 30 min");
    expect(seen()).toBe("1 hr 30 min");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("goes back to what its owner says", async () => {
    render(<Owned refuse />);
    await userEvent.click(part("minutes"));
    await userEvent.keyboard("{ArrowUp}");
    expect(seen()).toBe("1 hr 30 min");
    await userEvent.click(screen.getByRole("button", { name: "Other" }));
    expect(seen()).toBe("0 hr 45 min");
  });

  it("gives ISO texts, and takes them", async () => {
    const onValueChange = vi.fn();
    render(<Spent valueAs="iso" defaultValue="PT1H30M" onValueChange={onValueChange} />);
    expect(seen()).toBe("1 hr 30 min");
    await userEvent.click(part("hours"));
    await userEvent.keyboard("2");
    expect(onValueChange).toHaveBeenLastCalledWith("PT2H30M");
  });

  it("gives the parts of a whole for a unit that is larger than the last part", async () => {
    const onValueChange = vi.fn();
    render(
      <Spent
        unit="hour"
        units={["hour", "minute"]}
        defaultValue={1 / 3}
        onValueChange={onValueChange}
      />,
    );
    expect(seen()).toBe("0 hr 20 min");
    await userEvent.click(part("minutes"));
    await userEvent.keyboard("45");
    expect(onValueChange).toHaveBeenLastCalledWith(0.75);
  });

  it("hands out its root, and its first part", () => {
    const ref = createRef<HTMLDivElement>();
    const inputRef = createRef<HTMLInputElement>();
    render(
      <DurationField
        ref={ref}
        inputRef={inputRef}
        locale="en-US"
        className="w-40"
        id="spent"
        data-testid="it"
      />,
    );
    expect(ref.current).toBe(screen.getByTestId("it"));
    expect(ref.current).toHaveClass("w-40");
    expect(ref.current).toHaveAttribute("id", "spent");
    expect(inputRef.current).toBe(part("hours"));
  });

  it("hands out the new first part when the parts change", () => {
    const inputRef = createRef<HTMLInputElement>();
    const field = (props: DurationFieldProps) => (
      <DurationField inputRef={inputRef} locale="en-US" {...props} />
    );
    const { rerender } = render(field({ units: ["hour", "minute"] }));
    expect(inputRef.current).toBe(part("hours"));
    rerender(field({ units: ["minute"] }));
    expect(inputRef.current).toBe(part("minutes"));
    rerender(field({ entry: "text" }));
    expect(inputRef.current).toBe(screen.getByRole("textbox"));
  });
});

describe("one text", () => {
  it.each([
    ["en-US", "1h 30m", 90, /^1h 30m$/, "1 hour 30 minutes"],
    ["en-US", "1:30", 90, /^1h 30m$/, "1 hour 30 minutes"],
    ["en-US", "1.5h", 90, /^1h 30m$/, "1 hour 30 minutes"],
    ["en-US", "90", 90, /^1h 30m$/, "1 hour 30 minutes"],
    ["en-US", "2 days", 2880, /^48h$/, "48 hours"],
    ["en-US", "0", 0, /^0m$/, "0 minutes"],
    ["de-DE", "1,5 h", 90, /^1\s?(h|Std\.),? 30\sMin\.$/, "1 Stunde, 30 Minuten"],
  ])("in %s reads %j as %i", async (locale, typed, value, written, reading) => {
    const onValueChange = vi.fn();
    render(<Spent entry="text" locale={locale} onValueChange={onValueChange} />);
    await userEvent.type(text(), typed);
    // Below it stands what it was taken for, before it is taken.
    expect(line()).toHaveTextContent(reading);
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(onValueChange.mock.calls).toEqual([[value]]);
    expect(text().value).toMatch(written);
    expect(line()).toHaveTextContent(reading);
  });

  it("is named and described, and says what it read", async () => {
    render(<Spent entry="text" />);
    expect(text()).toHaveAccessibleName("Time spent");
    expect(text()).toHaveAccessibleDescription("Try 1h 30m or 90 min");
    expect(screen.queryByRole("group")).toBeNull();
    await userEvent.type(text(), "2h");
    expect(text()).toHaveAccessibleDescription("2 hours");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("2 hours"));
  });

  it("keeps a text that is no length, and says so", async () => {
    const onValueChange = vi.fn();
    const onInvalid = vi.fn();
    render(
      <Spent entry="text" defaultValue={30} onValueChange={onValueChange} onInvalid={onInvalid} />,
    );
    await userEvent.clear(text());
    await userEvent.type(text(), "a while");
    expect(line()).toBeEmptyDOMElement();
    expect(text()).not.toHaveAttribute("aria-invalid");
    await userEvent.tab();
    expect(onValueChange.mock.calls).toEqual([[null]]);
    expect(onInvalid).toHaveBeenCalledWith("unreadable");
    expect(text()).toHaveValue("a while");
    expect(text()).toHaveAttribute("aria-invalid", "true");
    expect(line()).toHaveTextContent("Enter a length of time, such as 1h 30m or 90 min.");
    // Put right, it isn't wrong any more, and isn't before the focus leaves again.
    await userEvent.clear(text());
    expect(text()).not.toHaveAttribute("aria-invalid");
    await userEvent.type(text(), "45");
    await userEvent.tab();
    expect(text()).toHaveValue("45m");
  });

  it("refuses a length below zero", async () => {
    const onInvalid = vi.fn();
    render(<Spent entry="text" onInvalid={onInvalid} />);
    await userEvent.type(text(), "-30");
    await userEvent.tab();
    expect(onInvalid).toHaveBeenCalledWith("unreadable");
  });

  it("steps by the arrow keys from what is typed", async () => {
    const onValueChange = vi.fn();
    render(<Spent entry="text" step={15} onValueChange={onValueChange} />);
    await userEvent.type(text(), "1h 10{ArrowUp}");
    expect(text()).toHaveValue("1h 15m");
    expect(onValueChange).toHaveBeenLastCalledWith(75);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(text()).toHaveValue("45m");
  });

  it("keeps the seconds behind a text that was only touched", async () => {
    const onValueChange = vi.fn();
    render(
      <Spent
        entry="text"
        unit="second"
        units={["hour", "minute"]}
        defaultValue={5430}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.type(text(), "x{Backspace}");
    await userEvent.tab();
    expect(text()).toHaveValue("1h 30m");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("lets its owner write over what is being typed", async () => {
    render(<Owned entry="text" />);
    await userEvent.clear(text());
    await userEvent.type(text(), "a while");
    await userEvent.click(screen.getByRole("button", { name: "Other" }));
    expect(text()).toHaveValue("45m");
    expect(text()).not.toHaveAttribute("aria-invalid");
  });

  it("can be emptied", async () => {
    const onValueChange = vi.fn();
    render(<Spent entry="text" clearable onValueChange={onValueChange} />);
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    await userEvent.type(text(), "a while");
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(text()).toHaveValue("");
    expect(text()).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.type(text(), "5{Enter}");
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onValueChange.mock.calls).toEqual([[5], [null]]);
  });

  it("gives its input the id, for a label of the page's own", () => {
    render(
      <>
        <label htmlFor="spent">Time spent</label>
        <DurationField id="spent" entry="text" locale="en-US" />
      </>,
    );
    expect(screen.getByLabelText("Time spent")).toBe(text());
  });
});

describe("presets", () => {
  const chip = (name: string) => screen.getByRole("button", { name });

  it.each(["parts", "text"] as const)("chooses a length with one press, as %s", async (entry) => {
    const onValueChange = vi.fn();
    render(
      <Spent
        entry={entry}
        presets={[15, 90, { value: 480, label: "A day's work" }]}
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByRole("group", { name: "Common lengths" })).toContainElement(chip("15 min"));
    await userEvent.click(chip("1 hr 30 min"));
    expect(chip("1 hr 30 min")).toHaveAttribute("aria-pressed", "true");
    // Pressed again it stays: a field that empties itself would surprise.
    await userEvent.click(chip("1 hr 30 min"));
    expect(chip("1 hr 30 min")).toHaveAttribute("aria-pressed", "true");
    expect(onValueChange.mock.calls).toEqual([[90]]);
    await userEvent.click(chip("A day's work"));
    expect(chip("1 hr 30 min")).toHaveAttribute("aria-pressed", "false");
    expect(onValueChange).toHaveBeenLastCalledWith(480);
    if (entry === "text") expect(text()).toHaveValue("8h");
    else expect(seen()).toBe("8 hr 0 min");
  });

  it("marks the one that is typed", async () => {
    render(<Spent presets={[15, 30]} />);
    await userEvent.click(part("minutes"));
    await userEvent.keyboard("30");
    expect(chip("30 min")).toHaveAttribute("aria-pressed", "true");
  });

  it("takes the place of a text that couldn't be read", async () => {
    render(<Spent entry="text" presets={[15]} />);
    await userEvent.type(text(), "a while");
    await userEvent.click(chip("15 min"));
    expect(text()).toHaveValue("15m");
    expect(text()).not.toHaveAttribute("aria-invalid");
  });
});

describe("in a form", () => {
  const error = () => screen.queryByTestId("error");
  const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }));

  it("sends the length once, and goes back to the first one", async () => {
    render(<Sent defaultValue={30} />);
    await userEvent.click(part("minutes"));
    await userEvent.keyboard("95");
    await save();
    expect(screen.getByText('[["spent","95"]]')).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(seen()).toBe("0 hr 30 min");
    await save();
    expect(screen.getByText('[["spent","30"]]')).toBeInTheDocument();
  });

  it("sends what a text was read as, by Enter too", async () => {
    render(<Sent entry="text" />);
    await userEvent.type(text(), "1:15{Enter}");
    expect(screen.getByText('[["spent","75"]]')).toBeInTheDocument();
    expect(text()).toHaveValue("1h 15m");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(text()).toHaveValue("");
    expect(line()).toHaveTextContent("Try 1h 30m or 90 min");
  });

  it("is sent by Enter without a button", async () => {
    render(<Sent submit={false} />);
    await userEvent.click(part("hours"));
    await userEvent.keyboard("2{Enter}");
    expect(screen.getByText('[["spent","120"]]')).toBeInTheDocument();
  });

  it("sends ISO text", async () => {
    render(<Sent valueAs="iso" defaultValue="PT45M" />);
    await save();
    expect(screen.getByText('[["spent","PT45M"]]')).toBeInTheDocument();
  });

  it("asks for a length, and takes a zero for one", async () => {
    render(<Sent required />);
    await save();
    expect(screen.queryByText(/spent",/)).toBeNull();
    expect(part("hours")).toHaveFocus();
    expect(part("hours")).toHaveAttribute("aria-invalid", "true");
    await userEvent.keyboard("0");
    await save();
    expect(screen.getByText('[["spent","0"]]')).toBeInTheDocument();
  });

  it.each([
    ["en-US", "Enter 8 hours or less.", "Enter 15 minutes or more."],
    ["de-DE", "Enter 8 Stunden or less.", "Enter 15 Minuten or more."],
  ])("says its limits in words in %s", async (locale, tooLong, tooShort) => {
    render(<Sent locale={locale} min={15} max={480} />);
    const [hours, minutes] = screen.getAllByRole("spinbutton") as [HTMLElement, HTMLElement];
    await userEvent.click(hours);
    await userEvent.keyboard("9");
    await save();
    expect(error()).toHaveTextContent(tooLong);
    await userEvent.click(hours);
    await userEvent.keyboard("{Backspace}");
    await userEvent.click(minutes);
    await userEvent.keyboard("5");
    await save();
    expect(error()).toHaveTextContent(tooShort);
    expect(screen.queryByText(/spent",/)).toBeNull();
    await userEvent.click(minutes);
    await userEvent.keyboard("20");
    await save();
    expect(error()).toBeNull();
    expect(screen.getByText('[["spent","20"]]')).toBeInTheDocument();
  });

  it("takes your own words", async () => {
    render(<Sent max={60} labels={{ tooLong: (max) => `Höchstens ${max}` }} />);
    await userEvent.click(part("minutes"));
    await userEvent.keyboard("61");
    await save();
    expect(error()).toHaveTextContent("Höchstens 1 hour");
  });

  it("leaves the sentence about a text to the Field", async () => {
    render(<Sent entry="text" />);
    await userEvent.type(text(), "a while");
    await save();
    expect(error()).toHaveTextContent("Enter a length of time, such as 1h 30m or 90 min.");
    expect(line()).toBeEmptyDOMElement();
    expect(text()).toHaveAttribute("aria-invalid", "true");
  });

  it("is named by its Field, whichever way it is typed", async () => {
    const { rerender } = render(<Sent />);
    expect(screen.getByRole("group", { name: "Time spent" })).toBeInTheDocument();
    await userEvent.click(screen.getByText("Time spent"));
    expect(part("hours")).toHaveFocus();
    rerender(<Sent entry="text" />);
    expect(text()).toHaveAccessibleName("Time spent");
    await userEvent.click(screen.getByText("Time spent"));
    expect(text()).toHaveFocus();
  });

  it("sends nothing while it is disabled, by a fieldset too", () => {
    const { container } = render(
      <form>
        <fieldset disabled>
          <Spent name="one" defaultValue={30} presets={[30]} />
        </fieldset>
        <DurationField name="two" locale="en-US" defaultValue={30} presets={[30]} disabled />
      </form>,
    );
    expect([...new FormData(container.querySelector("form") as HTMLFormElement)]).toEqual([]);
    for (const input of screen.getAllByRole("spinbutton")) expect(input).toBeDisabled();
    for (const chip of screen.getAllByRole("button", { name: "30 min" }))
      expect(chip).toBeDisabled();
  });
});

describe("limits without a Field", () => {
  it("marks itself once the focus has left, until it is put right", async () => {
    const onInvalid = vi.fn();
    render(<Spent max={60} onInvalid={onInvalid} />);
    await userEvent.click(part("minutes"));
    await userEvent.keyboard("90");
    expect(part("minutes")).not.toHaveAttribute("aria-invalid");
    await userEvent.tab();
    expect(onInvalid.mock.calls).toEqual([["too-long"]]);
    expect(part("minutes")).toHaveAttribute("aria-invalid", "true");
    await userEvent.click(part("hours"));
    await userEvent.keyboard("0");
    expect(part("minutes")).not.toHaveAttribute("aria-invalid");
  });
});

describe("on a server", () => {
  it.each(["parts", "text"] as const)("has its value in the HTML, as %s", async (entry) => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const onRecoverableError = vi.fn();
    const field = (
      <DurationField aria-label="Time spent" entry={entry} defaultValue={90} presets={[15]} />
    );
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(field);
    expect(box.querySelector<HTMLInputElement>("input")?.value).toBe(
      entry === "text" ? "1h 30m" : "1",
    );
    const root = await act(async () => hydrateRoot(box, field, { onRecoverableError }));
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(spy).not.toHaveBeenCalled();
    act(() => root.unmount());
    box.remove();
  });
});

describe("accessibility", () => {
  it.each(["parts", "text"] as const)("has no violations as %s", async (entry) => {
    const { container } = render(
      <>
        <Sent entry={entry} presets={[15, 30]} clearable defaultValue={30} max={480} />
        <DurationField aria-label="Break" entry={entry} />
        <DurationField aria-label="Way" entry={entry} disabled />
        <DurationField aria-label="Rest" entry={entry} readOnly defaultValue={20} />
        <DurationField aria-label="Lunch" entry={entry} invalid defaultValue={20} />
      </>,
    );
    await expectNoA11yViolations(container);
  });
});
