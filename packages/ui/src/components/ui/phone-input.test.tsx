import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { CountryCode } from "../../lib/region-data.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { PhoneInput, type PhoneInputProps } from "./phone-input.js";

const some: readonly CountryCode[] = ["DE", "AT", "US", "CA", "GB", "IT"];
const input = () => screen.getByLabelText<HTMLInputElement>("Phone", { selector: "[type=tel]" });
const country = () => screen.getByRole("combobox", { name: /^Country/ });
const setup = (props?: PhoneInputProps) =>
  render(
    <PhoneInput
      aria-label="Phone"
      locale="en"
      defaultCountry="DE"
      countries={some}
      name="phone"
      {...props}
    />,
  );
const inForm = (props?: PhoneInputProps, mode?: "onBlur") =>
  render(
    <Form aria-label="Contact">
      <Field name="phone" validationMode={mode}>
        <FieldLabel>Phone</FieldLabel>
        <PhoneInput locale="en" defaultCountry="DE" countries={some} {...props} />
        <FieldError />
        <FieldDescription>With or without the code.</FieldDescription>
      </Field>
      <button type="submit">Send</button>
      <button type="reset">Start again</button>
    </Form>,
  );
const data = () => new FormData(document.querySelector("form") as HTMLFormElement).getAll("phone");
const error = () => document.querySelector("[data-slot=field-error]")?.textContent;

function Owner() {
  const [value, setValue] = useState("+49301234567");
  return (
    <>
      <PhoneInput aria-label="Phone" locale="en" value={value} onValueChange={setValue} />
      <button type="button" onClick={() => setValue("")}>
        Empty
      </button>
      <output>{value}</output>
    </>
  );
}

describe("PhoneInput", () => {
  it("gives the international number, and what is known of it", async () => {
    const onValueChange = vi.fn();
    setup({ onValueChange });
    expect(country()).toHaveAccessibleName("Country, Germany +49");
    await userEvent.type(input(), "0301");
    expect(onValueChange.mock.calls).toEqual([
      ["+493", { country: "DE", national: "3", isPossible: false }],
      ["+4930", { country: "DE", national: "30", isPossible: false }],
      ["+49301", { country: "DE", national: "301", isPossible: false }],
    ]);
    await userEvent.type(input(), "234567");
    expect(onValueChange).toHaveBeenLastCalledWith("+49301234567", {
      country: "DE",
      national: "301234567",
      isPossible: true,
    });
  });

  it("groups on blur, never while typing, and leaves the caret", async () => {
    setup();
    await userEvent.type(input(), "0301234567");
    expect(input()).toHaveValue("0301234567");
    input().setSelectionRange(3, 3);
    await userEvent.keyboard("9a8");
    expect(input()).toHaveValue("030981234567");
    expect(input().selectionStart).toBe(5);
    await userEvent.tab();
    expect(input()).toHaveValue("030 981 234 567");
  });

  it("follows a number that says its country, and takes what is pasted", async () => {
    setup();
    await userEvent.click(input());
    await userEvent.paste("Tel. +1 (416) 555-0123 ext. 7");
    expect(country()).toHaveAccessibleName("Country, Canada +1");
    expect(input()).toHaveValue("+1 (416) 555-0123");
    await userEvent.tab();
    expect(input()).toHaveValue("+1 416 555 0123");
  });

  it("takes a whole number that the browser fills in", () => {
    const onValueChange = vi.fn();
    setup({ onValueChange });
    expect(input()).toHaveAttribute("autocomplete", "tel");
    fireEvent.input(input(), { target: { value: "+447700900123" } });
    expect(onValueChange).toHaveBeenCalledWith(
      "+447700900123",
      expect.objectContaining({ country: "GB", isPossible: true }),
    );
    expect(country()).toHaveAccessibleName("Country, United Kingdom +44");
  });

  it("keeps the digits when another country is chosen, and goes on with the number", async () => {
    const onValueChange = vi.fn();
    setup({ defaultValue: "+49301234567", onValueChange });
    expect(input()).toHaveValue("030 123 4567");
    await userEvent.click(country());
    await userEvent.type(await screen.findByPlaceholderText("Find a country"), "+43");
    expect(screen.getByRole("option")).toHaveAccessibleName(/Austria\s*\+43/);
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(
      "+43301234567",
      expect.objectContaining({ country: "AT" }),
    );
    expect(country()).toHaveAccessibleName("Country, Austria +43");
    await waitFor(() => expect(input()).toHaveFocus());
  });

  it("asks for a country when there is none", async () => {
    inForm({ defaultCountry: undefined });
    expect(country()).toHaveAccessibleName("Country");
    await userEvent.type(input(), "030 1234567");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(error()).toBe("Choose a country, or start with + and its code.");
    expect(input()).toHaveFocus();
  });

  it("has no list for one country, and says its code", async () => {
    inForm({ countries: ["AT"], defaultCountry: undefined });
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(input()).toHaveAccessibleDescription("+43 With or without the code.");
    // Whatever was there before, a number without a code is one from there.
    await userEvent.type(input(), "+49 30 1234567");
    await userEvent.clear(input());
    await userEvent.type(input(), "0660 1234567");
    expect(data()).toEqual(["+436601234567"]);
  });

  it("refuses letters without a fuss and says so once", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const onValueChange = vi.fn();
      setup({ onValueChange });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await user.type(input(), "ab");
      expect(input()).toHaveValue("");
      expect(onValueChange).not.toHaveBeenCalled();
      const said = document.querySelector("[data-slot=phone-input] > [data-slot=announcer]");
      act(() => void vi.advanceTimersByTime(600));
      expect(said).toHaveTextContent("Only digits can be typed here");
      act(() => void vi.advanceTimersByTime(6000));
      await user.type(input(), "c");
      act(() => void vi.advanceTimersByTime(600));
      expect(said).toBeEmptyDOMElement();
    } finally {
      vi.useRealTimers();
    }
  });

  it("is wrong on blur, and not while somebody writes", async () => {
    inForm({}, "onBlur");
    await userEvent.type(input(), "030");
    expect(input()).toBeValid();
    await userEvent.tab();
    await waitFor(() => expect(error()).toBe("This phone number is too short."));
    expect(input()).toBeInvalid();
    expect(input()).toHaveAccessibleDescription(
      "With or without the code. This phone number is too short.",
    );
    await userEvent.type(input(), "1");
    await waitFor(() => expect(input()).toBeValid());
    await userEvent.type(input(), "234567");
    await userEvent.tab();
    expect(input()).toBeValid();
  });

  it("holds back a form with half a number, and says nothing wrong while it is mended", async () => {
    inForm({ required: true });
    const send = screen.getByRole("button", { name: "Send" });
    await userEvent.click(send);
    expect(input()).toBeInvalid();
    await userEvent.type(input(), "030");
    expect(input()).toBeValid();
    await userEvent.click(send);
    expect(error()).toBe("This phone number is too short.");
  });

  it("asks validate about whole numbers only", async () => {
    const validate = vi.fn((value: string) => value.startsWith("+4917"));
    inForm({ validate });
    await userEvent.type(input(), "030");
    expect(validate).not.toHaveBeenCalled();
    await userEvent.type(input(), "1234567");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(error()).toBe("This phone number can't be right. Check its digits.");
    await userEvent.clear(input());
    await userEvent.type(input(), "0170 1234567");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(input()).toBeValid();
  });

  it("sends one value, and goes back to its default", async () => {
    inForm({ defaultValue: "+390612345678" });
    expect(country()).toHaveAccessibleName("Country, Italy +39");
    expect(input()).toHaveValue("06 1234 5678");
    expect(data()).toEqual(["+390612345678"]);
    await userEvent.clear(input());
    await userEvent.type(input(), "+49 30 1234567");
    expect(data()).toEqual(["+49301234567"]);
    await userEvent.click(screen.getByRole("button", { name: "Start again" }));
    await waitFor(() => expect(data()).toEqual(["+390612345678"]));
    expect(input()).toHaveValue("06 1234 5678");
    expect(country()).toHaveAccessibleName("Country, Italy +39");
  });

  it("can be controlled", async () => {
    render(<Owner />);
    await userEvent.type(input(), "8");
    expect(document.querySelector("output")).toHaveTextContent("+493012345678");
    expect(input()).toHaveValue("030 123 45678");
    await userEvent.click(screen.getByRole("button", { name: "Empty" }));
    expect(input()).toHaveValue("");
    // The first signs are no number yet, and stay all the same.
    await userEvent.type(input(), "+");
    expect(input()).toHaveValue("+");
  });

  it("reads a value that was stored as somebody wrote it, and sends it clean", async () => {
    const onValueChange = vi.fn();
    render(
      <form>
        <PhoneInput
          aria-label="Phone"
          name="phone"
          locale="en"
          value="+49 (0)30 1234567"
          onValueChange={onValueChange}
        />
      </form>,
    );
    expect(input()).toHaveValue("030 123 4567");
    expect(data()).toEqual(["+49301234567"]);
    // Its owner doesn't take the new one.
    await userEvent.type(input(), "8");
    expect(onValueChange).toHaveBeenCalledWith("+493012345678", expect.anything());
    expect(input()).toHaveValue("030 123 4567");
  });

  it("takes a country that is known later, unless somebody was faster", async () => {
    const onValueChange = vi.fn();
    const phone = (defaultCountry?: CountryCode) => (
      <PhoneInput
        aria-label="Phone"
        locale="en"
        countries={some}
        defaultCountry={defaultCountry}
        onValueChange={onValueChange}
      />
    );
    const { rerender } = render(phone());
    rerender(phone("DE"));
    expect(country()).toHaveAccessibleName("Country, Germany +49");
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(country());
    await userEvent.type(await screen.findByPlaceholderText("Find a country"), "ital{Enter}");
    expect(onValueChange.mock.calls).toEqual([
      ["", { country: "IT", national: "", isPossible: false }],
    ]);
    rerender(phone("US"));
    expect(country()).toHaveAccessibleName("Country, Italy +39");
  });

  it("is a plain field without the country, which then shows the code", () => {
    setup({ countryDisplay: "none", defaultValue: "+49301234567" });
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(input()).toHaveValue("+49 30 123 4567");
  });

  it("gives ref and the rest to the input, className to the frame, and takes both out of use", () => {
    const ref = createRef<HTMLInputElement>();
    setup({ ref, className: "w-40", placeholder: "e.g. 030 1234567", disabled: true } as never);
    expect(ref.current).toBe(input());
    expect(input()).toHaveAttribute("placeholder", "e.g. 030 1234567");
    expect(input()).toBeDisabled();
    expect(country()).toBeDisabled();
    expect(document.querySelector("[data-slot=phone-input]")).toHaveClass("w-40");
  });

  it("renders on a server, and passes axe in a Field", async () => {
    expect(renderToString(<PhoneInput aria-label="Phone" defaultCountry="DE" />)).toContain(
      "Country, Germany +49",
    );
    const { container } = inForm();
    expect(input()).toHaveAttribute("type", "tel");
    expect(input()).toHaveAttribute("dir", "ltr");
    await expectNoA11yViolations(container);
  });
});
