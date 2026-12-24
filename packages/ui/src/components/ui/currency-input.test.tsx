import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { MoneyProvider } from "../../hooks/use-money.js";
import type { CurrencyCode } from "../../lib/region-data.js";
import { CurrencyInput, type CurrencyInputProps } from "./currency-input.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

const some: readonly CurrencyCode[] = ["EUR", "USD", "JPY", "KWD"];
const input = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Amount" });
const button = () => screen.getByRole("combobox", { name: /^Currency/ });
const slot = (name: string) => document.querySelector(`[data-slot=${name}]`);
const setup = (props?: CurrencyInputProps) =>
  render(<CurrencyInput aria-label="Amount" locale="en-US" currency="EUR" {...props} />);
const inForm = (props?: CurrencyInputProps) =>
  render(
    <Form aria-label="Transfer">
      <Field name="amount" validationMode="onBlur">
        <FieldLabel>Amount</FieldLabel>
        <CurrencyInput locale="en-US" currency="EUR" {...props} />
        <FieldError />
        <FieldDescription>Without fees.</FieldDescription>
      </Field>
      <button type="submit">Send</button>
      <button type="reset">Start again</button>
    </Form>,
  );
const data = (name = "amount") =>
  new FormData(document.querySelector("form") as HTMLFormElement).getAll(name);
const error = () => slot("field-error")?.textContent;
const spoken = (text: string) =>
  waitFor(() => expect(slot("currency-input")).toHaveTextContent(text), { timeout: 2000 });

/** Types or pastes over all that is there, and leaves the field. */
async function enter(text: string, pasted = false) {
  await userEvent.clear(input());
  if (pasted) await userEvent.paste(text);
  else await userEvent.type(input(), text);
  await userEvent.tab();
}

async function chooseCurrency(name: string) {
  await userEvent.click(button());
  await userEvent.click(await screen.findByRole("option", { name: new RegExp(name) }));
}

/** An owner that keeps a number, as a careless one may. */
function Numeric() {
  const [value, setValue] = useState<number | null>(null);
  return (
    <>
      <CurrencyInput
        aria-label="Amount"
        locale="en-US"
        currency="EUR"
        value={value === null ? null : String(value)}
        onValueChange={(next) => setValue(next === null ? null : Number(next))}
      />
      <button type="button" onClick={() => setValue(null)}>
        Empty
      </button>
    </>
  );
}

function Pair() {
  const [amount, setAmount] = useState<string | null>("12.50");
  const [currency, setCurrency] = useState<CurrencyCode>("EUR");
  return (
    <>
      <CurrencyInput
        aria-label="Amount"
        locale="en-US"
        currencies={some}
        currency={currency}
        onCurrencyChange={setCurrency}
        value={amount}
        onValueChange={setAmount}
      />
      <output>{`${amount} ${currency}`}</output>
    </>
  );
}

describe("CurrencyInput", () => {
  it.each([
    ["en-US", "1,234.50", "1234.50", "1,234.50"],
    ["en-US", "1.234,50", "1234.50", "1,234.50"],
    ["en-US", "1234,5", "1234.50", "1,234.50"],
    ["en-US", "€ 12", "12.00", "12.00"],
    ["en-US", "12 EUR", "12.00", "12.00"],
    ["en-US", ".5", "0.50", "0.50"],
    ["de-DE", "1.234,50", "1234.50", "1.234,50"],
    ["de-DE", "1,234.50", "1234.50", "1.234,50"],
    ["de-DE", "1.234", "1234.00", "1.234,00"],
    ["de-DE", "12,3 €", "12.30", "12,30"],
    ["fr-FR", "1 234,5", "1234.50", "1\u00a0234,50"],
    ["fr-FR", "1234.5", "1234.50", "1\u00a0234,50"],
    ["de-CH", "1'234.50", "1234.50", "1'234.50"],
    ["de-CH", "1’234,5", "1234.50", "1'234.50"],
    ["ar-EG", "١٬٢٣٤٫٥٠", "1234.50", "١٬٢٣٤٫٥٠"],
    ["ar-EG", "1234.5", "1234.50", "١٬٢٣٤٫٥٠"],
  ])("reads in %s what is written as %s", async (locale, text, value, shown) => {
    const onValueChange = vi.fn();
    setup({ locale, onValueChange });
    await enter(text, true);
    expect(onValueChange).toHaveBeenLastCalledWith(value, {
      minor: BigInt(value.replace(".", "")),
    });
    expect(input()).toHaveValue(shown);
  });

  it("takes brackets for less than nothing, and shows a real minus", async () => {
    const onValueChange = vi.fn();
    setup({ onValueChange, allowNegative: true });
    await enter("(12.00)", true);
    expect(onValueChange).toHaveBeenLastCalledWith("-12.00", { minor: -1200n });
    expect(input()).toHaveValue("−12.00");
    // The digits of an iPhone have no minus.
    expect(input()).toHaveAttribute("inputmode", "text");
  });

  it("gives null for nothing, and never 0", async () => {
    const onValueChange = vi.fn();
    inForm({ defaultValue: "5", onValueChange });
    expect(data()).toEqual(["5.00"]);
    await userEvent.clear(input());
    expect(onValueChange).toHaveBeenLastCalledWith(null, { minor: null });
    await userEvent.tab();
    expect(input()).toHaveValue("");
    expect(data()).toEqual([]);
    await enter("0");
    expect(onValueChange).toHaveBeenLastCalledWith("0.00", { minor: 0n });
    expect(data()).toEqual(["0.00"]);
  });

  it("has the digits of the currency", () => {
    const { rerender } = setup({ currency: "JPY", defaultValue: "1234" });
    expect(input()).toHaveValue("1,234");
    rerender(<CurrencyInput aria-label="Amount" locale="en-US" currency="KWD" value="1.5" />);
    expect(input()).toHaveValue("1.500");
    rerender(
      <CurrencyInput
        aria-label="Amount"
        locale="en-US"
        currency="EUR"
        value="1.5"
        fractionDigits={3}
      />,
    );
    expect(input()).toHaveValue("1.500");
  });

  it("counts in cents whatever digits are shown, and in none that aren't whole", async () => {
    const onValueChange = vi.fn();
    const { rerender } = setup({ fractionDigits: 3, onValueChange });
    await enter("1.25");
    expect(onValueChange).toHaveBeenLastCalledWith("1.250", { minor: 125n });
    await enter("1.259");
    expect(onValueChange).toHaveBeenLastCalledWith("1.259", { minor: null });
    rerender(
      <CurrencyInput
        aria-label="Amount"
        locale="en-US"
        currency="EUR"
        fractionDigits={0}
        onValueChange={onValueChange}
      />,
    );
    await enter("7");
    expect(onValueChange).toHaveBeenLastCalledWith("7", { minor: 700n });
  });

  it("keeps a twenty-digit amount exact", async () => {
    const onValueChange = vi.fn();
    setup({ onValueChange });
    await enter("12345678901234567890.12");
    expect(onValueChange).toHaveBeenLastCalledWith("12345678901234567890.12", {
      minor: 1234567890123456789012n,
    });
    expect(input()).toHaveValue("12,345,678,901,234,567,890.12");
  });

  it("leaves the text alone while somebody writes", async () => {
    setup();
    await userEvent.type(input(), "12345");
    expect(input()).toHaveValue("12345");
    await userEvent.type(input(), ".678");
    expect(input()).toHaveValue("12345.678");
    await userEvent.tab();
    expect(input()).toHaveValue("12,345.68");
  });

  it("takes the groups out for the time of writing, so that a digit less is a digit less", async () => {
    const onValueChange = vi.fn();
    setup({ currency: "JPY", defaultValue: "1234", onValueChange });
    act(() => {
      input().focus();
      input().setSelectionRange(5, 5);
    });
    expect(input()).toHaveValue("1234");
    await userEvent.keyboard("{Backspace}");
    expect(onValueChange).toHaveBeenLastCalledWith("123", { minor: 123n });
    await userEvent.tab();
    expect(input()).toHaveValue("123");
  });

  it("writes the amount out when it is disabled in the middle of it, as while a form is sent", async () => {
    const { rerender } = setup();
    await userEvent.type(input(), "1234.567");
    // A browser takes the focus from a disabled input without a blur.
    const draw = (disabled: boolean) =>
      rerender(
        <CurrencyInput aria-label="Amount" locale="en-US" currency="EUR" disabled={disabled} />,
      );
    draw(true);
    expect(input()).toHaveValue("1,234.57");
    draw(false);
    expect(input()).toHaveValue("1,234.57");
  });

  it("leaves a read-only amount as it is", () => {
    setup({ defaultValue: "1234", readOnly: true });
    act(() => input().focus());
    expect(input()).toHaveValue("1,234.00");
  });

  it("says that it has rounded, and only then", async () => {
    setup();
    await enter("1.235");
    expect(input()).toHaveValue("1.24");
    await spoken("Rounded to €1.24");
    await enter("1.5");
    await act(() => new Promise((done) => setTimeout(done, 700)));
    expect(slot("currency-input")).not.toHaveTextContent("Rounded to €1.50");
  });

  it("keeps what an owner of numbers gives back from writing over the text", async () => {
    render(<Numeric />);
    await userEvent.type(input(), "1.50");
    expect(input()).toHaveValue("1.50");
    await userEvent.click(screen.getByRole("button", { name: "Empty" }));
    expect(input()).toHaveValue("");
  });

  it("shows what an owner has who refuses a change", async () => {
    setup({ value: "5.00" });
    await userEvent.type(input(), "9");
    expect(input()).toHaveValue("5.00");
  });

  it("puts the sign where the language does", () => {
    const { rerender } = setup();
    const side = () => slot("input-group-addon")?.getAttribute("data-align");
    expect(slot("currency-input-sign")).toHaveTextContent("€");
    expect(side()).toBe("start");
    rerender(<CurrencyInput aria-label="Amount" locale="de-DE" currency="EUR" />);
    expect(side()).toBe("end");
    rerender(<CurrencyInput aria-label="Amount" locale="en-US" currency="EUR" sign="code" />);
    expect(slot("currency-input-sign")).toHaveTextContent("EUR");
    rerender(<CurrencyInput aria-label="Amount" locale="en-US" currency="EUR" sign="none" />);
    expect(slot("currency-input-sign")).toBeNull();
    expect(input()).toHaveAccessibleDescription("Euro");
  });

  it("changes the currency and keeps the amount, cents included", async () => {
    render(<Pair />);
    const output = document.querySelector("output");
    expect(button()).toHaveAccessibleName("Currency, Euro EUR");
    await chooseCurrency("Japanese Yen");
    expect(input()).toHaveValue("13");
    expect(output).toHaveTextContent("13 JPY");
    await spoken("Rounded to ¥13");
    await chooseCurrency("Kuwaiti Dinar");
    expect(input()).toHaveValue("12.500");
    expect(output).toHaveTextContent("12.500 KWD");
    expect(input()).toHaveAccessibleDescription("Kuwaiti Dinar");
  });

  it("sends the amount with a point, and the currency if it has a name", async () => {
    inForm({
      locale: "de-DE",
      currency: undefined,
      currencies: some,
      defaultCurrency: "USD",
      currencyName: "currency",
      defaultValue: "3",
    });
    // Without a blur: Enter sends too.
    await userEvent.clear(input());
    await userEvent.type(input(), "1234,567");
    expect(data()).toEqual(["1234.57"]);
    expect(data("currency")).toEqual(["USD"]);
    await chooseCurrency("Euro");
    expect(data("currency")).toEqual(["EUR"]);
    await userEvent.click(screen.getByRole("button", { name: "Start again" }));
    await waitFor(() => expect(input()).toHaveValue("3,00"));
    expect(data()).toEqual(["3.00"]);
    expect(data("currency")).toEqual(["USD"]);
  });

  it("checks the limits once people leave, not while they write", async () => {
    inForm({ min: "10", max: "5000" });
    await userEvent.type(input(), "5");
    expect(error()).toBeUndefined();
    await userEvent.tab();
    await waitFor(() => expect(error()).toBe("This has to be €10.00 or more."));
    expect(input()).toBeInvalid();
    await enter("5000.01");
    await waitFor(() => expect(error()).toBe("This has to be €5,000.00 or less."));
    await enter("5000");
    await waitFor(() => expect(error()).toBeUndefined());
    await enter("-20");
    await waitFor(() => expect(error()).toBe("This amount can't be below zero."));
  });

  it("keeps what can't be read, and says so in the words given", async () => {
    const onValueChange = vi.fn();
    const problem = vi.fn((what: string, amount: string) => `${what}: ${amount}`);
    inForm({ onValueChange, labels: { problem } });
    await enter("twelve");
    expect(input()).toHaveValue("twelve");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(data()).toEqual([]);
    await waitFor(() => expect(error()).toBe("unreadable: 1,234.50"));
  });

  it("takes the currency and the language of a MoneyProvider, and asks for a currency", () => {
    render(
      <MoneyProvider currency="CHF" locale="de-CH">
        <CurrencyInput aria-label="Amount" defaultValue="1234.5" />
      </MoneyProvider>,
    );
    expect(input()).toHaveValue("1'234.50");
    expect(input()).toHaveAccessibleDescription("Schweizer Franken");
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<CurrencyInput aria-label="Other" />)).toThrow(/no currency is known/);
    quiet.mockRestore();
  });

  it("draws the same on a server whatever language the visitor has", () => {
    const html = renderToString(
      <CurrencyInput aria-label="Amount" currency="EUR" defaultValue="1234.5" />,
    );
    expect(html).toContain('value="1,234.50"');
  });

  it("hands its ref and other props to the input, and its class to the frame", () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <CurrencyInput
        ref={ref}
        aria-label="Amount"
        locale="en-US"
        currency="EUR"
        id="price"
        className="w-40"
      />,
    );
    expect(ref.current).toBe(input());
    expect(input()).toHaveAttribute("id", "price");
    expect(input()).toHaveAttribute("inputmode", "decimal");
    expect(slot("currency-input")).toHaveClass("w-40");
  });

  it("has no accessibility violations", async () => {
    const { container } = inForm({ currency: undefined, currencies: some, required: true });
    expect(input()).toHaveAccessibleDescription(/Euro.*Without fees\.|Without fees\..*Euro/);
    await expectNoA11yViolations(container);
  });
});
