import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { masks } from "../../lib/text-mask.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { MaskedInput, type MaskedInputProps } from "./masked-input.js";

const input = () =>
  screen.getByLabelText<HTMLInputElement>("Code", { selector: "[data-slot=masked-input-text]" });
const setup = ({ mask = "00/00/00", ...props }: Partial<MaskedInputProps> = {}) =>
  render(<MaskedInput aria-label="Code" name="code" mask={mask} {...props} />);
const inForm = ({ mask = "aa-00", ...props }: Partial<MaskedInputProps>, mode?: "onBlur") =>
  render(
    <Form aria-label="Vehicle">
      <Field name="code" validationMode={mode}>
        <FieldLabel>Code</FieldLabel>
        <MaskedInput mask={mask} {...props} />
        <FieldDescription>Two letters and two digits.</FieldDescription>
        <FieldError />
      </Field>
      <button type="submit">Send</button>
      <button type="reset">Start again</button>
    </Form>,
  );
const data = () => new FormData(document.querySelector("form") as HTMLFormElement).getAll("code");
const error = () => document.querySelector("[data-slot=field-error]")?.textContent;
const guide = () => document.querySelector("[data-slot=masked-input-guide]")?.textContent;

/** Types at a place, or over a marked part, and says where the caret is afterwards. */
async function typeAt(start: number, keys: string, end = start) {
  await userEvent.type(input(), keys, { initialSelectionStart: start, initialSelectionEnd: end });
  return [input().value, input().selectionStart];
}

afterEach(() => vi.useRealTimers());

function Owner() {
  const [value, setValue] = useState("12-34");
  return (
    <>
      <MaskedInput
        aria-label="Code"
        mask="00/00/00"
        value={value}
        onValueChange={(next) => next.length < 6 && setValue(next)}
      />
      <button type="button" onClick={() => setValue("")}>
        Empty
      </button>
    </>
  );
}

describe("MaskedInput", () => {
  it("sets the separators while people type, and gives the value without them", async () => {
    const onValueChange = vi.fn();
    setup({ onValueChange });
    await userEvent.type(input(), "12345");
    expect(input()).toHaveValue("12/34/5");
    expect(onValueChange).toHaveBeenLastCalledWith("12345", { text: "12/34/5", complete: false });
    await userEvent.type(input(), "6");
    expect(onValueChange).toHaveBeenLastCalledWith("123456", { text: "12/34/56", complete: true });
  });

  it("puts nothing in the field before anybody has typed", async () => {
    setup({ guide: "full", placeholder: "24/12/26" });
    expect(input()).toHaveValue("");
    await userEvent.click(input());
    expect(input()).toHaveValue("");
    expect(guide()).toBe("__/__/__");
  });

  it("keeps the caret where a character comes in or goes", async () => {
    setup({ defaultValue: "1234" });
    expect(await typeAt(1, "9")).toEqual(["19/23/4", 2]);
    expect(await typeAt(5, "{Backspace}")).toEqual(["19/24", 4]);
    expect(await typeAt(0, "{Delete}")).toEqual(["92/4", 0]);
  });

  it("deletes the character beside a separator, not only the separator", async () => {
    setup({ defaultValue: "123456" });
    expect(await typeAt(3, "{Backspace}")).toEqual(["13/45/6", 1]);
    expect(await typeAt(2, "{Delete}")).toEqual(["13/56", 2]);
  });

  it("refuses what doesn't fit without a jump, and never pushes out what is there", async () => {
    const onValueChange = vi.fn();
    setup({ defaultValue: "123456", onValueChange });
    expect(await typeAt(1, "x")).toEqual(["12/34/56", 1]);
    expect(await typeAt(4, "7")).toEqual(["12/34/56", 4]);
    expect(await typeAt(0, "x", 2)).toEqual(["12/34/56", 2]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("takes a paste with other separators, over a part or in the middle", async () => {
    setup();
    await userEvent.click(input());
    await userEvent.paste("24.12.26");
    expect(input()).toHaveValue("24/12/26");
    input().setSelectionRange(0, 5);
    await userEvent.paste("0 1-0");
    expect(input()).toHaveValue("01/02/6");
    expect(input().selectionStart).toBe(4);
  });

  it("knows the letters and digits of the mask from those that are typed", async () => {
    setup({ mask: "+49 000 000" });
    await userEvent.type(input(), "49123");
    expect(input()).toHaveValue("+49 491 23");
    expect(await typeAt(4, "{Backspace}")).toEqual(["+49 491 23", 3]);
    await userEvent.clear(input());
    await userEvent.paste("+49 123");
    expect(input()).toHaveValue("+49 123");
  });

  it("keeps the rest while people put another first letter in", async () => {
    const onValueChange = vi.fn();
    setup({ mask: masks.iban, defaultValue: "DE89370400440532013000", onValueChange });
    expect(input()).toHaveValue("DE89 3704 0044 0532 0130 00");
    expect((await typeAt(1, "{Backspace}"))[0]).toBe("E893 7040 0440 5320 1300 0");
    expect(onValueChange).toHaveBeenLastCalledWith(
      "E89370400440532013000",
      expect.objectContaining({ complete: false }),
    );
    expect(await typeAt(0, "7")).toEqual(["E893 7040 0440 5320 1300 0", 0]);
    expect(await typeAt(0, "D")).toEqual(["DE89 3704 0044 0532 0130 00", 1]);
  });

  it("follows a mask that depends on the beginning", async () => {
    setup({ mask: masks.creditCardSpacing });
    await userEvent.type(input(), "371234567890123");
    expect(input()).toHaveValue("3712 345678 90123");
    expect(input()).toHaveAttribute("inputmode", "numeric");
    expect((await typeAt(0, "4", 1))[0]).toBe("4712 3456 7890 123");
  });

  it("makes capitals when asked, also of what it is given", async () => {
    setup({ mask: "aa-00", uppercase: true, defaultValue: "ab-1" });
    expect(input()).toHaveValue("AB-1");
    await userEvent.clear(input());
    await userEvent.type(input(), "xy9");
    expect(input()).toHaveValue("XY-9");
    expect(input()).not.toHaveAttribute("inputmode");
  });

  it("takes text from a keyboard that names no keys", () => {
    setup({ defaultValue: "1234" });
    input().focus();
    // Android sends the whole text and where the caret is, and no inputType.
    fireEvent.input(input(), { target: { value: "12/3", selectionEnd: 4 } });
    expect(input()).toHaveValue("12/3");
    fireEvent.input(input(), { target: { value: "12/39", selectionEnd: 5 } });
    expect(input()).toHaveValue("12/39");
  });

  it("leaves an input method alone until its word is done", () => {
    setup({ mask: "aa-aa" });
    fireEvent.compositionStart(input());
    fireEvent.input(input(), { target: { value: "e´" } });
    expect(input()).toHaveValue("e´");
    fireEvent.input(input(), { target: { value: "é1" } });
    fireEvent.compositionEnd(input());
    expect(input()).toHaveValue("é");
  });

  it("follows its owner, cleans a value with separators, and stays when it is refused", async () => {
    render(<Owner />);
    expect(input()).toHaveValue("12/34");
    await userEvent.type(input(), "56");
    expect(input()).toHaveValue("12/34/5");
    await userEvent.click(screen.getByRole("button"));
    expect(input()).toHaveValue("");
  });

  it.each([
    ["raw", "AB12"],
    ["text", "AB-12"],
  ] as const)("sends the %s once, and goes back on a reset", async (submit, sent) => {
    inForm({ submit, defaultValue: "AB12" });
    expect(data()).toEqual([sent]);
    await userEvent.type(input(), "{Backspace}");
    await userEvent.click(screen.getByRole("button", { name: "Start again" }));
    await waitFor(() => expect(input()).toHaveValue("AB-12"));
  });

  it("is wrong when something is missing, on blur and not before", async () => {
    inForm({}, "onBlur");
    await userEvent.type(input(), "ab1");
    expect(input()).not.toHaveAttribute("aria-invalid");
    await userEvent.tab();
    await waitFor(() => expect(error()).toBe("This isn't complete yet."));
    expect(input()).toHaveAttribute("aria-invalid", "true");
    await userEvent.type(input(), "2");
    await waitFor(() => expect(input()).not.toHaveAttribute("aria-invalid"));
  });

  it("holds the form back and takes people to it", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="code">
          <FieldLabel>Code</FieldLabel>
          <MaskedInput mask="00[-00]" required incompleteLabel="Zwei Ziffern oder vier." />
          <FieldError />
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    await userEvent.type(input(), "1");
    await userEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(error()).toBe("Zwei Ziffern oder vier."));
    await waitFor(() => expect(input()).toHaveFocus());
    await userEvent.type(input(), "2{Enter}");
    await waitFor(() => expect(onFormSubmit).toHaveBeenCalled());
    expect(onFormSubmit.mock.calls[0]?.[0]).toEqual({ code: "12" });
  });

  it("lets the form through once the owner has emptied it while it was disabled", () => {
    const form = (props: Partial<MaskedInputProps>) => (
      <form aria-label="Vehicle">
        <MaskedInput aria-label="Code" mask="aa-00" onValueChange={() => {}} {...props} />
      </form>
    );
    const { rerender } = render(form({ value: "ab1" }));
    const isValid = () => screen.getByRole<HTMLFormElement>("form").checkValidity();
    expect(isValid()).toBe(false);
    // "I don't have one", and then they do.
    rerender(form({ value: "", disabled: true }));
    rerender(form({ value: "ab12" }));
    expect(isValid()).toBe(true);
  });

  it("says what fits after three characters in a row that don't", () => {
    vi.useFakeTimers();
    setup({ mask: "00/aa" });
    const press = (value: string) =>
      fireEvent.input(input(), { target: { value, selectionEnd: value.length } });
    const said = () => {
      act(() => vi.advanceTimersByTime(700));
      return screen.getByRole("status").textContent;
    };
    press("x");
    press("y");
    expect(said()).toBe("");
    press("z");
    expect(said()).toBe("Only a digit fits here");
    press("12");
    for (let i = 0; i < 3; i++) press("123");
    expect(said()).toBe("Only a letter fits here");
  });

  it("shows what is missing for the eye only", async () => {
    setup({ mask: "00-aa", guide: "rest" });
    expect(guide()).toBeUndefined();
    await userEvent.type(input(), "1");
    expect(guide()).toBe("1_-__");
    expect(document.querySelector("[data-slot=masked-input-guide]")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await userEvent.type(input(), "2ab");
    expect(guide()).toBeUndefined();
  });

  it("is a plain input with the name and the hint of its Field", async () => {
    const { container } = inForm({});
    expect(input()).toHaveAccessibleDescription("Two letters and two digits.");
    expect(input()).toHaveAttribute("type", "text");
    await expectNoA11yViolations(container);
  });

  it("passes on its ref, its props and disabled", () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <MaskedInput
        aria-label="Code"
        mask="00/00"
        ref={ref}
        disabled
        defaultValue="12"
        autoComplete="off"
        className="w-40"
      />,
    );
    expect(ref.current).toBe(input());
    expect(input()).toBeDisabled();
    expect(input()).toHaveAttribute("autocomplete", "off");
    expect(document.querySelector("[data-slot=masked-input]")).toHaveClass("w-40");
  });

  it("draws the text on a server", () => {
    expect(renderToString(<MaskedInput mask="00/00" defaultValue="1234" />)).toContain(
      'value="12/34"',
    );
  });
});
