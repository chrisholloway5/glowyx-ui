import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  OTPField,
  OTPFieldGroup,
  type OTPFieldProps,
  OTPFieldSeparator,
  OTPFieldSlot,
} from "./otp-field.js";

const boxes = () => screen.getAllByRole<HTMLInputElement>("textbox");
const box = (index: number) => boxes()[index] as HTMLInputElement;
const code = () =>
  boxes()
    .map((each) => each.value || "_")
    .join("");

/** Says a code is wrong as soon as it is complete, as a server would. */
function Checked({ tries, ...props }: OTPFieldProps & { tries: string[] }) {
  const [wrong, setWrong] = useState(false);
  return (
    <Field invalid={wrong}>
      <FieldLabel>Code</FieldLabel>
      <OTPField
        onValueChange={() => setWrong(false)}
        onValueComplete={(value) => {
          tries.push(value);
          setWrong(true);
        }}
        {...props}
      />
      <FieldError>Wrong code.</FieldError>
    </Field>
  );
}

describe("OTPField", () => {
  it("draws six boxes, and as many as length says", () => {
    const { rerender } = render(<OTPField aria-label="Code" />);
    expect(boxes()).toHaveLength(6);
    rerender(<OTPField aria-label="Code" length={4} />);
    expect(boxes()).toHaveLength(4);
  });

  it("goes from box to box as a code is typed, and says once that it is complete", async () => {
    const onValueChange = vi.fn();
    const onValueComplete = vi.fn();
    render(
      <OTPField
        aria-label="Code"
        onValueChange={onValueChange}
        onValueComplete={onValueComplete}
      />,
    );
    await userEvent.click(box(0));
    await userEvent.keyboard("012345");
    // A code that starts with 0 is a string, and stays whole.
    expect(onValueChange).toHaveBeenLastCalledWith("012345", expect.anything());
    expect(onValueComplete).toHaveBeenCalledTimes(1);
    expect(onValueComplete).toHaveBeenCalledWith("012345", expect.anything());
    expect(box(5)).toHaveFocus();
    // The last key pressed twice.
    await userEvent.keyboard("5");
    expect(onValueComplete).toHaveBeenCalledTimes(1);
    expect(code()).toBe("012345");
  });

  it.each([
    ["a code in two halves", "123 456", {}, "123456"],
    ["dashes", "123-456", {}, "123456"],
    ["a sentence", "Your code is 123 456", {}, "123456"],
    [
      "another number before it",
      "Shop 24: your code is 123456. It ends in 10 minutes",
      {},
      "123456",
    ],
    ["digits of an Arabic keyboard", "رمزك هو ١٢٣٤٥٦", {}, "123456"],
    [
      "letters and digits in a sentence",
      "Please use code K7M-9QX now",
      { validationType: "alphanumeric" },
      "K7M9QX",
    ],
    ["capitals in a sentence", "Your code is QWERTY", { validationType: "alpha" }, "QWERTY"],
    ["small letters alone", "qwerty", { validationType: "alpha" }, "qwerty"],
    [
      "a code in groups after a number",
      "Order 7 3: K7 M9 QX",
      { validationType: "alphanumeric" },
      "K7M9QX",
    ],
    ["any character", "a#c d!f", { validationType: "none" }, "a#cd!f"],
  ] as const)("takes the code from a paste: %s", async (_, text, props, expected) => {
    const onValueComplete = vi.fn();
    render(<OTPField aria-label="Code" onValueComplete={onValueComplete} {...props} />);
    await userEvent.click(box(0));
    await userEvent.paste(text);
    expect(code()).toBe(expected);
    expect(onValueComplete).toHaveBeenCalledTimes(1);
    expect(box(5)).toHaveFocus();
  });

  it("puts a whole code in all the boxes, also when some of them were filled", async () => {
    render(<OTPField aria-label="Code" />);
    await userEvent.click(box(0));
    await userEvent.keyboard("12");
    expect(box(2)).toHaveFocus();
    await userEvent.paste("345678");
    expect(code()).toBe("345678");
  });

  it("puts a part of a code where the focus is", async () => {
    render(<OTPField aria-label="Code" />);
    await userEvent.click(box(0));
    await userEvent.keyboard("12");
    await userEvent.paste("34");
    expect(code()).toBe("1234__");
  });

  it("replaces a character in the middle and leaves the others", async () => {
    const onValueComplete = vi.fn();
    render(<OTPField aria-label="Code" defaultValue="123456" onValueComplete={onValueComplete} />);
    await userEvent.click(box(2));
    await userEvent.keyboard("9");
    expect(code()).toBe("129456");
    expect(box(3)).toHaveFocus();
    // Somebody may be typing over the rest: only the last box ends a code.
    expect(onValueComplete).not.toHaveBeenCalled();
    await userEvent.keyboard("876");
    expect(code()).toBe("129876");
    expect(onValueComplete).toHaveBeenCalledTimes(1);
    expect(onValueComplete).toHaveBeenCalledWith("129876", expect.anything());
  });

  it("corrects the last character with Backspace and with a key over it", async () => {
    const onValueComplete = vi.fn();
    render(<OTPField aria-label="Code" onValueComplete={onValueComplete} />);
    await userEvent.click(box(0));
    await userEvent.keyboard("123457{Backspace}6");
    expect(code()).toBe("123456");
    await userEvent.keyboard("8");
    expect(code()).toBe("123458");
    expect(onValueComplete.mock.calls.map(([value]) => value)).toEqual([
      "123457",
      "123456",
      "123458",
    ]);
  });

  it("goes back a box with Backspace in an empty one, and clears it", async () => {
    render(<OTPField aria-label="Code" />);
    await userEvent.click(box(0));
    await userEvent.keyboard("123");
    expect(box(3)).toHaveFocus();
    await userEvent.keyboard("{Backspace}");
    expect(code()).toBe("12____");
    expect(box(2)).toHaveFocus();
  });

  it("takes a second try after an error, also of the same code", async () => {
    const tries: string[] = [];
    render(<Checked tries={tries} />);
    await userEvent.click(box(0));
    await userEvent.keyboard("111111");
    expect(screen.getByText("Wrong code.")).toBeVisible();
    await userEvent.keyboard("1");
    // The next key ends the error and begins a new code.
    await waitFor(() => expect(screen.queryByText("Wrong code.")).toBeNull());
    expect(code()).toBe("1_____");
    expect(box(1)).toHaveFocus();
    await userEvent.keyboard("11111");
    await userEvent.paste("111111");
    await userEvent.keyboard("222222");
    expect(tries).toEqual(["111111", "111111", "111111", "222222"]);
  });

  it("starts over on a phone too, whose keyboard names no keys, with the digit that was last", async () => {
    const tries: string[] = [];
    render(<Checked tries={tries} />);
    await userEvent.click(box(0));
    await userEvent.keyboard("234561");
    // The box holds a 1 already, so React sees no change.
    fireEvent.input(box(5), { target: { value: "1" } });
    expect(code()).toBe("1_____");
    expect(box(1)).toHaveFocus();
    fireEvent.input(box(1), { target: { value: "2" } });
    expect(code()).toBe("12____");
    expect(tries).toEqual(["234561"]);
  });

  it("doesn't take the event that follows an input method's text for another try", async () => {
    const tries: string[] = [];
    render(<Checked tries={tries} />);
    await userEvent.click(box(0));
    await userEvent.keyboard("111111");
    // As Firefox does after compositionend.
    fireEvent.input(box(5), { target: { value: "1" }, inputType: "insertCompositionText" });
    expect(code()).toBe("111111");
    expect(tries).toEqual(["111111"]);
  });

  it("knows the end of a code from the next try, both written by an input method in Firefox", async () => {
    const tries: string[] = [];
    render(<Checked tries={tries} />);
    const write = (at: number, character: string) => {
      fireEvent.compositionStart(box(at));
      // As the browser does, past React.
      const { set } = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value") ?? {};
      set?.call(box(at), character);
      fireEvent.compositionEnd(box(at), { data: character });
      fireEvent(
        box(at),
        new InputEvent("input", { bubbles: true, inputType: "insertCompositionText" }),
      );
    };
    await userEvent.click(box(0));
    for (const [at, character] of [..."234561"].entries()) write(at, character);
    expect(tries).toEqual(["234561"]);
    expect(code()).toBe("234561");
    // The same one again begins the next.
    write(5, "1");
    expect(code()).toBe("1_____");
    for (const [at, character] of [..."23456"].entries()) write(at + 1, character);
    expect(tries).toEqual(["234561", "123456"]);
  });

  it("goes on to the next box when a phone types the character that is there already", async () => {
    render(<OTPField aria-label="Code" defaultValue="123456" />);
    await userEvent.click(box(1));
    fireEvent.input(box(1), { target: { value: "2" } });
    expect(box(2)).toHaveFocus();
    expect(code()).toBe("123456");
  });

  it("changes one character of a wrong code when that is the box somebody chose", async () => {
    const tries: string[] = [];
    render(<Checked tries={tries} />);
    await userEvent.click(box(0));
    await userEvent.keyboard("123456");
    await userEvent.click(box(1));
    await userEvent.keyboard("9");
    expect(code()).toBe("193456");
    // Going over the others with the same keys ends the code too.
    await userEvent.keyboard("3456");
    expect(tries).toEqual(["123456", "193456"]);
  });

  it("keeps what its owner says", async () => {
    const onValueChange = vi.fn();
    render(<OTPField aria-label="Code" value="12" onValueChange={onValueChange} />);
    await userEvent.click(box(2));
    await userEvent.paste("654321");
    expect(onValueChange).toHaveBeenCalledWith("654321", expect.anything());
    expect(code()).toBe("12____");
  });

  it("takes digits of an Arabic keyboard, and no letters", async () => {
    const onValueInvalid = vi.fn();
    render(<OTPField aria-label="Code" onValueInvalid={onValueInvalid} />);
    await userEvent.click(box(0));
    await userEvent.keyboard("١٢a");
    expect(code()).toBe("12____");
    expect(onValueInvalid).toHaveBeenCalledWith("a", expect.anything());
  });

  it("takes letters and digits, in the case that normalizeValue gives them", async () => {
    render(
      <OTPField
        aria-label="Code"
        length={4}
        validationType="alphanumeric"
        normalizeValue={(value) => value.toUpperCase()}
      />,
    );
    await userEvent.click(box(0));
    await userEvent.keyboard("k7m9");
    expect(code()).toBe("K7M9");
    expect(box(0)).toHaveAttribute("inputmode", "text");
  });

  it("doesn't take the last key pressed twice for another code, whatever normalizeValue does", async () => {
    const onValueComplete = vi.fn();
    render(
      <OTPField
        aria-label="Code"
        length={4}
        validationType="alphanumeric"
        normalizeValue={(value) => value.toUpperCase()}
        onValueComplete={onValueComplete}
      />,
    );
    await userEvent.click(box(0));
    await userEvent.keyboard("k7mqq");
    expect(code()).toBe("K7MQ");
    expect(onValueComplete).toHaveBeenCalledTimes(1);
  });

  it("gives the first box the field's name and says the place of the others", async () => {
    const { container } = render(
      <Field invalid>
        <FieldLabel>Code</FieldLabel>
        <OTPField />
        <FieldDescription>We sent it to your phone.</FieldDescription>
        <FieldError>Wrong code.</FieldError>
      </Field>,
    );
    expect(box(0)).toHaveAccessibleName("Code");
    expect(box(1)).toHaveAccessibleName("Character 2 of 6");
    expect(box(5)).toHaveAccessibleName("Character 6 of 6");
    const group = screen.getByRole("group", { name: "Code" });
    expect(group).toHaveAccessibleDescription("We sent it to your phone. Wrong code.");
    for (const each of boxes()) {
      expect(each).toHaveAttribute("aria-invalid", "true");
      expect(each).not.toHaveAttribute("aria-describedby");
    }
    await userEvent.click(screen.getByText("Code"));
    expect(box(0)).toHaveFocus();
    await expectNoA11yViolations(container);
  });

  it("is named without a Field too, and by slotLabel in another language", async () => {
    const { container } = render(
      <>
        <OTPField
          aria-label="Code"
          aria-invalid
          length={2}
          slotLabel={(index, length) => `Zeichen ${index + 1} von ${length}`}
        />
        <h2 id="title">Second code</h2>
        <OTPField aria-labelledby="title" length={2} />
      </>,
    );
    expect(boxes().map((each) => each.getAttribute("aria-label"))).toEqual([
      "Code",
      "Zeichen 2 von 2",
      null,
      "Character 2 of 2",
    ]);
    expect(box(2)).toHaveAccessibleName("Second code");
    expect(box(0)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("group", { name: "Code" })).not.toHaveAttribute("aria-invalid");
    await expectNoA11yViolations(container);
  });

  it("is one stop for Tab, and the arrow keys move inside it", async () => {
    render(
      <>
        <OTPField aria-label="Code" defaultValue="123456" />
        <button type="button">Next</button>
      </>,
    );
    await userEvent.tab();
    expect(box(5)).toHaveFocus();
    await userEvent.keyboard("{Home}");
    expect(box(0)).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(box(1)).toHaveFocus();
    await userEvent.keyboard("{End}{ArrowLeft}");
    expect(box(4)).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button")).toHaveFocus();
  });

  it("asks the phone for the code of a text message", () => {
    render(<OTPField aria-label="Code" />);
    expect(box(0)).toHaveAttribute("autocomplete", "one-time-code");
    expect(box(0)).toHaveAttribute("inputmode", "numeric");
    expect(box(1)).toHaveAttribute("autocomplete", "off");
  });

  it("sends one value under one name, and goes back to its default on reset", async () => {
    const { container } = render(
      <form>
        <OTPField aria-label="Code" name="code" defaultValue="12" />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    await userEvent.click(box(2));
    await userEvent.keyboard("3456");
    expect([...new FormData(form)]).toEqual([["code", "123456"]]);
    await act(async () => form.reset());
    expect(code()).toBe("12____");
    expect([...new FormData(form)]).toEqual([["code", "12"]]);
  });

  it("submits the form once when the code is complete, for a second try too", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="code">
          <FieldLabel>Code</FieldLabel>
          <OTPField autoSubmit aria-invalid />
        </Field>
      </Form>,
    );
    await userEvent.click(box(0));
    await userEvent.keyboard("123456");
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
    expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ code: "123456" });
    await userEvent.keyboard("123456");
    expect(onFormSubmit).toHaveBeenCalledTimes(2);
  });

  it("holds a form back while it is required and empty, and takes the focus", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="code">
          <FieldLabel>Code</FieldLabel>
          <OTPField required />
          <FieldError match="valueMissing">Enter the code.</FieldError>
        </Field>
        <button type="submit">Go on</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Enter the code.")).toBeVisible();
    expect(box(0)).toHaveFocus();
  });

  it("changes nothing while disabled or read-only", async () => {
    const onValueChange = vi.fn();
    const props = {
      "aria-label": "Code",
      defaultValue: "123456",
      onValueChange,
      "aria-invalid": true,
    };
    const { rerender } = render(<OTPField {...props} readOnly />);
    await userEvent.click(box(5));
    await userEvent.keyboard("9{Backspace}");
    await userEvent.paste("654321");
    expect(code()).toBe("123456");
    rerender(<OTPField {...props} disabled />);
    for (const each of boxes()) expect(each).toBeDisabled();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("hides the characters with mask", () => {
    const { container } = render(<OTPField aria-label="Code" mask defaultValue="12" />);
    const types = [...container.querySelectorAll("[data-slot=otp-field-slot]")].map((each) =>
      each.getAttribute("type"),
    );
    expect(new Set(types)).toEqual(new Set(["password"]));
  });

  it.each([
    [6, [3, 3], [3, 3]],
    [6, [4], [4, 2]],
    [6, [4, 4], [4, 2]],
    [8, undefined, [4, 4]],
  ])("groups %i boxes by %j", (length, groups, expected) => {
    const { container } = render(<OTPField aria-label="Code" length={length} groups={groups} />);
    const drawn = [...container.querySelectorAll("[data-slot=otp-field-group]")];
    expect(drawn.map((group) => group.children.length)).toEqual(expected);
    const separators = container.querySelectorAll("[data-slot=otp-field-separator]");
    expect(separators).toHaveLength(groups ? expected.length - 1 : 0);
  });

  it("puts what stands in a separator in place of the dash", () => {
    const { container } = render(
      <OTPField aria-label="Code" length={6}>
        <OTPFieldGroup>
          <OTPFieldSlot />
          <OTPFieldSlot />
          <OTPFieldSlot />
        </OTPFieldGroup>
        <OTPFieldSeparator>and</OTPFieldSeparator>
        <OTPFieldGroup>
          <OTPFieldSlot />
          <OTPFieldSlot />
          <OTPFieldSlot />
        </OTPFieldGroup>
      </OTPField>,
    );
    const separator = container.querySelector("[data-slot=otp-field-separator]") as HTMLElement;
    expect(separator).toHaveTextContent("and");
    expect(separator).not.toHaveClass("w-3");
    expect(separator).not.toHaveClass("border-t-2");
  });

  it("takes a layout of its owner's, whose handlers come first", async () => {
    const onKeyDown = vi.fn();
    render(
      <OTPField aria-label="Code" length={3}>
        <OTPFieldGroup>
          <OTPFieldSlot onKeyDown={onKeyDown} />
          <OTPFieldSlot aria-label="The one in the middle" />
        </OTPFieldGroup>
        <OTPFieldSeparator>and</OTPFieldSeparator>
        <OTPFieldSlot />
      </OTPField>,
    );
    expect(box(1)).toHaveAccessibleName("The one in the middle");
    expect(box(2)).toHaveAccessibleName("Character 3 of 3");
    await userEvent.click(box(0));
    await userEvent.keyboard("123");
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(code()).toBe("123");
  });

  it("gives its owner the root, the first box and the last word on classes", () => {
    const root = createRef<HTMLDivElement>();
    const first = createRef<HTMLInputElement>();
    render(<OTPField ref={root} inputRef={first} aria-label="Code" className="gap-x-6" />);
    expect(root.current).toHaveAttribute("data-slot", "otp-field");
    expect(root.current).toHaveClass("gap-x-6");
    expect(root.current).not.toHaveClass("gap-x-2");
    expect(first.current).toBe(box(0));
  });

  it("takes the focus with autoFocus", () => {
    render(<OTPField aria-label="Code" autoFocus />);
    expect(box(0)).toHaveFocus();
  });

  it("runs from left to right on any page, but for characters of any kind", () => {
    const { rerender } = render(<OTPField aria-label="Code" />);
    expect(screen.getByRole("group")).toHaveAttribute("dir", "ltr");
    rerender(<OTPField aria-label="Code" validationType="none" />);
    expect(screen.getByRole("group")).not.toHaveAttribute("dir");
  });

  it("renders on a server with its code and its names", () => {
    const html = renderToString(
      <StrictMode>
        <OTPField aria-label="Code" defaultValue="123456" groups={[3, 3]} />
      </StrictMode>,
    );
    const page = document.createElement("div");
    page.innerHTML = html;
    const slots = [...page.querySelectorAll<HTMLInputElement>("[data-slot=otp-field-slot]")];
    expect(slots.map((slot) => slot.value).join("")).toBe("123456");
    expect(slots[5]).toHaveAttribute("aria-label", "Character 6 of 6");
  });

  it("takes over a server's page in StrictMode without a word in the console", async () => {
    const page = (
      <StrictMode>
        <Field>
          <FieldLabel>Code</FieldLabel>
          <OTPField length={3} />
        </Field>
      </StrictMode>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    document.body.append(container);
    const ids = () =>
      Array.from(container.querySelectorAll("input"), ({ id, maxLength }) => [id, maxLength]);
    const sent = ids();
    const said = vi.spyOn(console, "error");
    const root = await act(async () => hydrateRoot(container, page));
    // This server runs in jsdom, where React 18 warns of each useLayoutEffect.
    const calls = said.mock.calls.filter(([text]) => !/useLayoutEffect does nothing/.test(text));
    expect(calls).toEqual([]);
    expect(ids()).toEqual(sent);
    expect(container.querySelector("label")).toHaveAttribute("for", String(sent[0]?.[0]));
    act(() => root.unmount());
    container.remove();
    said.mockRestore();
  });
});
