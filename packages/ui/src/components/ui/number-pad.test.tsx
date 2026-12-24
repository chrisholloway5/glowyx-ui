import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { MoneyProvider } from "../../hooks/use-money.js";
import { Field, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { NumberPad, NumberPadKey, type NumberPadProps } from "./number-pad.js";

const key = (name: string) => screen.getByRole("button", { name });
const notice = () => document.querySelector("[data-slot=number-pad-notice]")?.textContent;
const spoken = () => document.querySelector("[data-slot=announcer]")?.textContent;
/** As a finger does: down, up and click. */
const tap = (...names: string[]) => {
  for (const name of names) {
    fireEvent.pointerDown(key(name));
    fireEvent.pointerUp(key(name));
    fireEvent.click(key(name), { detail: 1 });
  }
};
const keys = (text: string) => userEvent.keyboard(text);

function draw(props: Omit<NumberPadProps, "ref"> = {}) {
  const onValueChange = vi.fn();
  const view = render(
    <NumberPad currency="EUR" locale="en-IE" onValueChange={onValueChange} {...props} />,
  );
  const values = () => onValueChange.mock.calls.map(([value]) => value);
  return { ...view, onValueChange, values, last: () => values().at(-1) };
}

afterEach(() => vi.useRealTimers());

describe("an amount", () => {
  it("fills from the cents with entry cents, by the currency's digits", () => {
    const euro = draw({ entry: "cents" });
    tap("0", "1", "2", "5");
    expect(euro.values()).toEqual(["0.01", "0.12", "1.25"]);
    tap("Delete", "Delete", "Delete");
    expect(euro.values().slice(3)).toEqual(["0.12", "0.01", ""]);
    euro.unmount();

    const yen = draw({ entry: "cents", currency: "JPY" });
    tap("1", "2", "5");
    expect(yen.last()).toBe("125");
    yen.unmount();

    const dinar = draw({ entry: "cents", currency: "KWD" });
    tap("1", "2", "5");
    expect(dinar.last()).toBe("0.125");
  });

  it("goes on from a value without all its cents", () => {
    const { last } = draw({ entry: "cents", defaultValue: "12.5" });
    tap("7");
    expect(last()).toBe("125.07");
  });

  it("is always a decimal, also while the point waits for its digit", () => {
    const { values } = draw();
    tap("Decimal point");
    expect(values()).toEqual(["0"]);
    expect(key("Decimal point")).toHaveAttribute("data-pending");
    tap("0", "5");
    expect(values()).toEqual(["0", "0.0", "0.05"]);
    expect(key("Decimal point")).not.toHaveAttribute("data-pending");
  });

  it("has no zeros in front and no second point", () => {
    const { last } = draw();
    tap("0", "0", "7");
    expect(last()).toBe("7");
    tap("Decimal point", "Decimal point", "5", "Decimal point", "0");
    expect(last()).toBe("7.50");
  });

  it("takes no third digit after the point, and says why", () => {
    const { last, onValueChange } = draw({ defaultValue: "1.25" });
    tap("5");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(notice()).toBe("No more than 2 digits after the point");
    expect(screen.getByRole("group")).toHaveAccessibleDescription(notice() ?? "");
    tap("Delete");
    expect(last()).toBe("1.2");
    expect(notice()).toBe("");
  });

  it("takes the point off with the last digit after it", () => {
    const { values } = draw({ defaultValue: "3.5" });
    tap("Delete", "Decimal point", "Delete", "4");
    expect(values()).toEqual(["3", "34"]);
  });

  it("isn't brought above max by a digit, and names it", () => {
    const { values } = draw({ max: 500, defaultValue: "50" });
    tap("1");
    expect(values()).toEqual([]);
    expect(notice()).toBe("At most €500.00");
    tap("0");
    expect(values()).toEqual(["500"]);
  });

  it("has a most of digits", () => {
    const { last } = draw({ maxLength: 3 });
    tap("1", "2", "3", "4");
    expect(last()).toBe("123");
    expect(notice()).toBe("No more than 3 digits");
  });

  it("has no point for a currency without cents, and room for a key of yours", () => {
    draw({ currency: "JPY", extraKey: <NumberPadKey value="00" /> });
    expect(screen.queryByRole("button", { name: "Decimal point" })).toBeNull();
    expect(key("00")).toBeInTheDocument();
  });

  it("takes the currency from a provider, and asks for one", () => {
    const { unmount } = render(
      <MoneyProvider currency="KWD" locale="en">
        <NumberPad max={5} />
      </MoneyProvider>,
    );
    tap("9");
    expect(notice()?.replace(/\s/g, " ")).toBe("At most KWD 5.000");
    unmount();
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<NumberPad />)).toThrow("NumberPad: no currency is known");
    vi.restoreAllMocks();
  });
});

describe("a number", () => {
  it("is whole, or has the digits it is given", () => {
    const whole = draw({ mode: "number", currency: undefined });
    expect(screen.getAllByRole("button")).toHaveLength(11);
    tap("4", "2");
    expect(whole.last()).toBe("42");
    whole.unmount();
    const { last } = draw({ mode: "number", digits: 1 });
    tap("4", "Decimal point", "2", "3");
    expect(last()).toBe("4.2");
    expect(notice()).toBe("No more than 1 digit after the point");
  });
});

describe("a code", () => {
  it("is done once, at its length, and keeps its zeros", () => {
    const onValueComplete = vi.fn();
    const { values } = draw({ mode: "code", onValueComplete });
    tap("0", "0", "7");
    expect(onValueComplete).not.toHaveBeenCalled();
    tap("1", "9");
    expect(values()).toEqual(["0", "00", "007", "0071"]);
    expect(onValueComplete).toHaveBeenCalledOnce();
    expect(onValueComplete).toHaveBeenCalledWith("0071", {
      reason: "digit",
      event: expect.any(Event),
    });
  });

  it("is cleared from outside, and can then be done again", () => {
    const onValueComplete = vi.fn();
    const pad = (value: string) => (
      <NumberPad mode="code" length={2} value={value} onValueComplete={onValueComplete} />
    );
    const { rerender } = render(pad("1"));
    tap("2");
    rerender(pad("12"));
    rerender(pad(""));
    rerender(pad("3"));
    tap("4");
    expect(onValueComplete.mock.calls.map(([code]) => code)).toEqual(["12", "34"]);
  });

  it("says how many digits there are, and never which", () => {
    vi.useFakeTimers();
    draw({ mode: "code" });
    tap("7", "3", "9");
    act(() => vi.advanceTimersByTime(600));
    expect(spoken()).toBe("3 of 4");
  });
});

describe("pressing", () => {
  it("loses and doubles none of twelve quick presses", () => {
    const { last } = draw({ mode: "number" });
    const digits = [..."123456789012"];
    // Two thumbs: the next key is down before the last one is up.
    fireEvent.pointerDown(key("1"));
    for (const [i, digit] of digits.slice(1).entries()) {
      fireEvent.pointerDown(key(digit));
      fireEvent.pointerUp(key(digits[i] ?? ""));
      fireEvent.click(key(digits[i] ?? ""), { detail: 1 });
    }
    expect(last()).toBe("123456789012");
  });

  it("counts a click without a pointer, as from the keyboard and a screen reader", async () => {
    const { values } = draw({ mode: "number" });
    fireEvent.click(key("4"));
    act(() => key("5").focus());
    await keys("{Enter} ");
    expect(values()).toEqual(["4", "45", "455"]);
  });

  it("ignores the other buttons of a mouse", () => {
    const { values } = draw();
    fireEvent.pointerDown(key("4"), { button: 2 });
    expect(values()).toEqual([]);
  });

  it("takes a digit back when the finger went on to scroll", () => {
    const { onValueChange, values } = draw({ defaultValue: "1" });
    fireEvent.pointerDown(key("4"));
    fireEvent.pointerCancel(key("4"));
    expect(values()).toEqual(["14", "1"]);
    expect(onValueChange).toHaveBeenLastCalledWith("1", {
      reason: "cancel",
      event: expect.any(Event),
    });
  });

  it("takes back only what that press did when the finger went on to scroll", () => {
    const { values } = draw();
    tap("1");
    fireEvent.pointerDown(key("Decimal point"));
    fireEvent.pointerCancel(key("Decimal point"));
    expect(key("Decimal point")).not.toHaveAttribute("data-pending");
    expect(values()).toEqual(["1"]);
    tap("Decimal point");
    fireEvent.pointerDown(key("Delete"));
    fireEvent.pointerCancel(key("Delete"));
    expect(key("Decimal point")).toHaveAttribute("data-pending");
    fireEvent.pointerDown(key("5"));
    fireEvent.pointerCancel(key("5"));
    expect(key("Decimal point")).toHaveAttribute("data-pending");
    expect(values()).toEqual(["1", "1.5", "1"]);
  });

  it("no longer clears once it is disabled while Delete is held", () => {
    vi.useFakeTimers();
    const onValueChange = vi.fn();
    const pad = (disabled: boolean) => (
      <NumberPad
        mode="number"
        defaultValue="123"
        disabled={disabled}
        onValueChange={onValueChange}
      />
    );
    const { rerender } = render(pad(false));
    fireEvent.pointerDown(key("Delete"));
    rerender(pad(true));
    act(() => vi.advanceTimersByTime(600));
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["12"]);
  });

  it("clears all when Delete is held", () => {
    vi.useFakeTimers();
    const { values } = draw({ defaultValue: "1234" });
    fireEvent.pointerDown(key("Delete"));
    act(() => vi.advanceTimersByTime(499));
    expect(values()).toEqual(["123"]);
    act(() => vi.advanceTimersByTime(1));
    expect(values()).toEqual(["123", ""]);
    fireEvent.pointerUp(key("Delete"));
    act(() => vi.advanceTimersByTime(600));
    expect(spoken()).toBe("Empty");
  });

  it("does nothing when it is disabled", () => {
    const { onValueChange } = draw({ disabled: true, presets: [{ value: 10 }] });
    for (const button of screen.getAllByRole("button")) expect(button).toBeDisabled();
    fireEvent.keyDown(screen.getByRole("group"), { key: "4" });
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("the keyboard", () => {
  it("types from anywhere in the pad, with a comma or a point", async () => {
    const { values, last } = draw();
    act(() => key("9").focus());
    await keys("12,5{Backspace}");
    expect(values()).toEqual(["1", "12", "12.5", "12"]);
    await keys(".75");
    expect(last()).toBe("12.75");
    await keys("{Control>}1{/Control}");
    expect(last()).toBe("12.75");
  });

  it("clears with Escape, which a dialog hears only when there is nothing to clear", async () => {
    const onKeyDown = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog
      <div onKeyDown={onKeyDown}>
        <NumberPad mode="number" defaultValue="12" />
      </div>,
    );
    act(() => key("9").focus());
    await keys("{Escape}");
    expect(onKeyDown).not.toHaveBeenCalled();
    await keys("{Escape}");
    expect(onKeyDown).toHaveBeenCalledOnce();
  });

  it("takes what is pasted, as people write it", () => {
    const { values } = draw({ max: 5000 });
    const paste = (text: string) =>
      fireEvent.paste(key("5"), { clipboardData: { getData: () => text } });
    paste("€1,234.50");
    expect(values()).toEqual(["1234.50"]);
    paste("lots");
    expect(notice()).toBe("That isn't a number");
    paste("-5");
    paste("5001");
    expect(notice()).toBe("At most €5,000.00");
    paste("1.999");
    expect(notice()).toBe("No more than 2 digits after the point");
    expect(values()).toHaveLength(1);
  });

  it("takes a pasted code with gaps", () => {
    const { last } = draw({ mode: "code", length: 6 });
    fireEvent.paste(key("5"), { clipboardData: { getData: () => "123 456" } });
    expect(last()).toBe("123456");
  });
});

it("has keys for whole amounts", () => {
  vi.useFakeTimers();
  const { values } = draw({
    entry: "cents",
    max: 60,
    presets: [{ value: 10 }, { value: 50, label: "Fifty" }, { value: 100 }],
  });
  fireEvent.click(key("€10.00"));
  fireEvent.click(key("Fifty"));
  fireEvent.click(key("€100.00"));
  expect(values()).toEqual(["10.00", "50.00"]);
  expect(notice()).toBe("At most €60.00");
});

it("says a new amount once the typing rests", () => {
  vi.useFakeTimers();
  draw({ entry: "cents" });
  tap("1", "2", "5");
  act(() => vi.advanceTimersByTime(499));
  expect(spoken()).toBe("");
  act(() => vi.advanceTimersByTime(1));
  expect(spoken()).toBe("€1.25");
});

it("writes the digits of the language and keeps the value in ASCII", () => {
  const { last } = draw({ locale: "ar-EG" });
  tap("٤", "Decimal point", "٢");
  expect(last()).toBe("4.2");
});

it("has the 7 on top as a till", () => {
  draw({ order: "till" });
  const names = screen.getAllByRole("button").map((button) => button.textContent);
  expect(names.join("")).toBe("789456123.0");
});

it("takes the name, the label and the words of a Field, and goes back with its form", () => {
  const onFormSubmit = vi.fn();
  render(
    <Form onFormSubmit={onFormSubmit}>
      <Field name="tip">
        <FieldLabel>Tip</FieldLabel>
        <NumberPad currency="EUR" locale="en-IE" required />
      </Field>
      <button type="submit">Send</button>
      <button type="reset">Again</button>
    </Form>,
  );
  expect(screen.getByRole("group", { name: "Tip" })).toBeInTheDocument();
  fireEvent.click(screen.getByText("Send"));
  expect(onFormSubmit).not.toHaveBeenCalled();
  expect(key("1")).toHaveFocus();
  tap("5");
  fireEvent.click(screen.getByText("Send"));
  expect(onFormSubmit.mock.calls[0]?.[0]).toEqual({ tip: "5" });
});

it("goes back to its default when the form is reset", async () => {
  const data = () => new FormData(document.querySelector("form") as HTMLFormElement).get("sum");
  render(
    <form>
      <NumberPad currency="EUR" name="sum" defaultValue="3" />
      <button type="reset">Again</button>
    </form>,
  );
  tap("5");
  expect(data()).toBe("35");
  await userEvent.click(screen.getByText("Again"));
  await vi.waitFor(() => expect(data()).toBe("3"));
});

it("has a layout of your own", () => {
  const onClick = vi.fn();
  const { last } = draw({
    mode: "number",
    children: (
      <>
        <NumberPadKey value="8" />
        <NumberPadKey value="000">Thousand</NumberPadKey>
        <NumberPadKey aria-label="Use your fingerprint" onClick={onClick} />
      </>
    ),
  });
  tap("8", "Thousand", "Use your fingerprint");
  expect(last()).toBe("8000");
  expect(onClick).toHaveBeenCalledOnce();
});

it("passes on the rest of its props, and refs", () => {
  const pad = createRef<HTMLDivElement>();
  const one = createRef<HTMLButtonElement>();
  render(
    <NumberPad ref={pad} mode="number" id="pad" className="max-w-none" aria-label="Guests">
      <NumberPadKey ref={one} value="1" className="col-span-3" />
    </NumberPad>,
  );
  expect(pad.current).toHaveAttribute("id", "pad");
  expect(pad.current).toHaveClass("max-w-none");
  expect(pad.current).not.toHaveClass("max-w-72");
  expect(one.current).toHaveClass("col-span-3");
  expect(screen.getByRole("group", { name: "Guests" })).toBeInTheDocument();
});

it("is accessible, and draws on a server", async () => {
  const { container } = draw({ presets: [{ value: 10 }] });
  await expectNoA11yViolations(container);
  expect(renderToString(<NumberPad currency="EUR" />)).toContain("number-pad-key");
});
