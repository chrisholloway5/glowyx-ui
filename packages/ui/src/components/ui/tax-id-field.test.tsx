import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, forwardRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { TaxIdField, type TaxIdFieldProps, type TaxIdResult } from "./tax-id-field.js";

const input = () => screen.getByRole("textbox") as HTMLInputElement;
const line = () => document.querySelector("[data-slot=tax-id-field-message]") as HTMLElement;
const status = () =>
  document.querySelector("[data-slot=tax-id-field]")?.getAttribute("data-status");
const type = (value: string) => fireEvent.input(input(), { target: { value } });
/** In steps, as what an effect starts begins only after the act it runs in. */
async function pass(ms: number) {
  for (let done = 0; done < ms; done += 100) await act(() => vi.advanceTimersByTimeAsync(100));
}

const Austrian = forwardRef<HTMLInputElement, Partial<TaxIdFieldProps>>(
  function Austrian(props, ref) {
    return <TaxIdField ref={ref} aria-label="VAT number" country="AT" locale="en-US" {...props} />;
  },
);

function Controlled() {
  const [value, setValue] = useState("");
  return <Austrian value={value} onValueChange={setValue} />;
}

function promised() {
  const calls: { id: string; signal: AbortSignal; answer: (result: TaxIdResult) => void }[] = [];
  const onCheck = vi.fn(
    (id: string, signal: AbortSignal) =>
      new Promise<TaxIdResult>((answer) => calls.push({ id, signal, answer })),
  );
  return { calls, onCheck };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("TaxIdField", () => {
  it("shows an example, and tidies the number after it is left", () => {
    const onValueChange = vi.fn();
    render(<Austrian onValueChange={onValueChange} />);
    expect(line()).toHaveTextContent("Such as ATU12345678");
    expect(input()).toHaveAccessibleDescription("Such as ATU12345678");
    type("at u 1234 5678");
    expect(input()).toHaveValue("at u 1234 5678");
    expect(onValueChange).toHaveBeenLastCalledWith("at u 1234 5678", {
      id: "ATU12345678",
      complete: true,
      reason: "input",
      event: expect.any(Event),
    });
    fireEvent.blur(input());
    expect(input()).toHaveValue("ATU12345678");
    expect(onValueChange).toHaveBeenLastCalledWith("ATU12345678", {
      id: "ATU12345678",
      complete: true,
      reason: "clean",
      event: expect.any(Event),
    });
  });

  it("says a wrong shape after the field is left, and never holds the form back", () => {
    render(<Austrian />);
    type("ATU1234");
    expect(status()).toBe("example");
    fireEvent.blur(input());
    expect(line()).toHaveTextContent("Should look like ATU12345678");
    expect(input()).toHaveValue("ATU1234");
    expect(input()).not.toHaveAttribute("aria-invalid");
    expect(input().checkValidity()).toBe(true);
    type("ATU12345");
    expect(status()).toBe("example");
  });

  it("tidies with Enter, and leaves Enter of an input method alone", () => {
    render(<Austrian />);
    type("u12345678");
    fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    expect(input()).toHaveValue("u12345678");
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(input()).toHaveValue("ATU12345678");
  });

  it("names the country of a number from elsewhere", () => {
    render(<Austrian defaultValue="de 123 456 789" />);
    expect(line()).toHaveTextContent("A number of another country: Germany");
    expect(input()).toHaveValue("de 123 456 789");
  });

  it("asks once typing rests, and says who the number belongs to", async () => {
    const { calls, onCheck } = promised();
    render(<Austrian onCheck={onCheck} />);
    type("atu1234567");
    await pass(2000);
    expect(onCheck).not.toHaveBeenCalled();
    type("atu12345678");
    await pass(400);
    expect(onCheck).not.toHaveBeenCalled();
    await pass(200);
    expect(calls.map(({ id }) => id)).toEqual(["ATU12345678"]);
    expect(status()).toBe("checking");
    expect(document.querySelector("[data-slot=tax-id-field]")).toHaveAttribute("aria-busy", "true");

    await act(async () =>
      calls[0]?.answer({ status: "valid", name: " Lindner GmbH ", address: "Graz" }),
    );
    await pass(1000);
    expect(line().textContent).toBe("Registered to \u2068Lindner GmbH\u2069, \u2068Graz\u2069");
    expect(screen.getByRole("status")).toHaveTextContent("Registered to");
    // Tidying it doesn't ask again.
    fireEvent.blur(input());
    await pass(2000);
    expect(onCheck).toHaveBeenCalledTimes(1);
    expect(status()).toBe("valid");
  });

  it("drops the answer to an older number, and ends its request", async () => {
    const { calls, onCheck } = promised();
    render(<Austrian onCheck={onCheck} />);
    type("ATU11111111");
    await pass(600);
    type("ATU22222222");
    expect(calls[0]?.signal.aborted).toBe(true);
    await pass(600);
    await act(async () => calls[1]?.answer({ status: "invalid" }));
    await act(async () => calls[0]?.answer({ status: "valid", name: "Old GmbH" }));
    await pass(600);
    expect(line()).toHaveTextContent("Not registered");
    expect(input()).toHaveAttribute("aria-invalid", "true");
    // What is being typed isn't wrong any more.
    type("ATU2222222");
    expect(input()).not.toHaveAttribute("aria-invalid");
  });

  it("keeps the number when the register can't be asked, and hands the error on", async () => {
    const error = new Error("503");
    const onError = vi.fn();
    render(
      <Austrian
        defaultValue="ATU12345678"
        onCheck={() => Promise.reject(error)}
        onError={onError}
      />,
    );
    await pass(2000);
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
    expect(line()).toHaveTextContent("You can go on");
    expect(input()).toHaveValue("ATU12345678");
    expect(input()).not.toHaveAttribute("aria-invalid");
  });

  it("checks again when the country changes, and tidies the text for it", async () => {
    const { calls, onCheck } = promised();
    const { rerender } = render(<Austrian country="PT" onCheck={onCheck} />);
    type("123456789");
    fireEvent.blur(input());
    await pass(600);
    expect(calls.at(-1)?.id).toBe("PT123456789");
    rerender(<Austrian country="FR" onCheck={onCheck} />);
    expect(status()).toBe("foreign");
    expect(input()).toHaveValue("PT123456789");
    rerender(<Austrian country="US" onCheck={onCheck} />);
    await pass(600);
    expect(calls.at(-1)?.id).toBe("PT123456789");
    expect(onCheck).toHaveBeenCalledTimes(2);
  });

  it("doesn't ask about half a number that would also pass for a whole one", async () => {
    const { calls, onCheck } = promised();
    render(<Austrian country="RO" onCheck={onCheck} />);
    // Two to ten figures: whoever looks at the paper after four of them isn't done.
    type("RO1234");
    await pass(2000);
    expect(onCheck).not.toHaveBeenCalled();
    type("RO1234567890");
    await pass(600);
    expect(calls.map(({ id }) => id)).toEqual(["RO1234567890"]);
    type("RO12345678");
    await pass(2000);
    expect(onCheck).toHaveBeenCalledTimes(1);
    fireEvent.blur(input());
    await pass(600);
    expect(calls.map(({ id }) => id)).toEqual(["RO1234567890", "RO12345678"]);
  });

  it("claims nothing where it knows no shape, and asks after the field is left", async () => {
    const { onCheck } = promised();
    render(<Austrian country="US" onCheck={onCheck} />);
    expect(line()).toBeEmptyDOMElement();
    type("12-3456789");
    await pass(2000);
    expect(onCheck).not.toHaveBeenCalled();
    fireEvent.blur(input());
    await pass(600);
    expect(onCheck).toHaveBeenCalledWith("123456789", expect.any(AbortSignal));
    expect(input()).toHaveValue("12-3456789");
  });

  it("shows a result that is kept outside, and asks nobody then", async () => {
    const { onCheck } = promised();
    const props = { defaultValue: "ATU12345678", onCheck };
    const { rerender } = render(<Austrian {...props} result={{ status: "invalid" }} />);
    await pass(2000);
    expect(onCheck).not.toHaveBeenCalled();
    expect(status()).toBe("invalid");
    rerender(<Austrian {...props} result={null} />);
    expect(status()).toBe("example");
    rerender(<Austrian {...props} result={null} pending />);
    await pass(300);
    expect(status()).toBe("checking");
  });

  it("says nothing aloud about what was there from the start", async () => {
    render(<Austrian defaultValue="ATU12" />);
    await pass(2000);
    expect(status()).toBe("shape");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    type("ATU123");
    fireEvent.blur(input());
    await pass(600);
    expect(screen.getByRole("status")).toHaveTextContent("Should look like");
  });

  it("changes nothing while it is read-only or disabled", async () => {
    const { onCheck } = promised();
    const { rerender } = render(<Austrian readOnly defaultValue="at u12345678" />);
    fireEvent.blur(input());
    expect(input()).toHaveValue("at u12345678");
    rerender(<Austrian disabled defaultValue="at u12345678" onCheck={onCheck} />);
    await pass(2000);
    expect(onCheck).not.toHaveBeenCalled();
  });

  it("works with a value from outside", () => {
    render(<Controlled />);
    type("u12345678");
    fireEvent.blur(input());
    expect(input()).toHaveValue("ATU12345678");
  });

  it("goes to the server tidy, and back to its first number with a reset", () => {
    render(
      <form>
        <Austrian name="vat" defaultValue="ATU12345678" />
        <button type="reset">Reset</button>
      </form>,
    );
    type("u87654321");
    fireEvent.blur(input());
    const form = document.querySelector("form") as HTMLFormElement;
    expect([...new FormData(form)]).toEqual([["vat", "ATU87654321"]]);
    type("x");
    fireEvent.blur(input());
    expect(status()).toBe("shape");
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    act(() => vi.advanceTimersByTime(10));
    expect(input()).toHaveValue("ATU12345678");
  });

  it("takes label, hint and a server's error from its Field", async () => {
    render(
      <Form errors={{ vat: "Used by another account." }}>
        <Field name="vat">
          <FieldLabel>VAT number</FieldLabel>
          <TaxIdField country="AT" />
          <FieldDescription>For companies only.</FieldDescription>
          <FieldError />
        </Field>
      </Form>,
    );
    expect(screen.getByLabelText("VAT number")).toBe(input());
    expect(input()).toHaveAttribute("aria-invalid", "true");
    const described = input().getAttribute("aria-describedby")?.split(" ") ?? [];
    const texts = described.map((id) => document.getElementById(id)?.textContent);
    expect(texts).toEqual(
      expect.arrayContaining([
        "Such as ATU12345678",
        "For companies only.",
        "Used by another account.",
      ]),
    );
  });

  it("gives the input to ref, and the rest of the props too", () => {
    const ref = createRef<HTMLInputElement>();
    render(<Austrian ref={ref} required className="w-60" data-test="x" />);
    expect(ref.current).toBe(input());
    expect(input()).toBeRequired();
    expect(input()).toHaveAttribute("data-test", "x");
    expect(document.querySelector("[data-slot=tax-id-field]")).toHaveClass("w-60");
  });

  it("is drawn whole on a server", () => {
    const html = renderToString(<Austrian defaultValue="ATU12" />);
    expect(html).toContain("Should look like");
  });

  it("has no accessibility violations", async () => {
    vi.useRealTimers();
    const { container } = render(
      <Austrian defaultValue="ATU12345678" result={{ status: "valid", name: "Lindner GmbH" }} />,
    );
    await expectNoA11yViolations(container);
  });
});
