import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { Input } from "./input.js";
import { MenuItem } from "./menu.js";
import {
  PaymentMethod,
  PaymentMethodActions,
  PaymentMethodPanel,
  PaymentMethodPicker,
  type PaymentMethodPickerProps,
} from "./payment-method-picker.js";

type PickerProps = Omit<PaymentMethodPickerProps, "ref">;

/** A new card, a bank and an invoice, of which two ask for more. */
const Methods = (props: PickerProps) => (
  <PaymentMethodPicker currency="EUR" locale="en-IE" {...props}>
    <PaymentMethod value="card" title="Card">
      <PaymentMethodPanel>
        <input name="holder" aria-label="Name on the card" />
      </PaymentMethodPanel>
    </PaymentMethod>
    <PaymentMethod value="bank" title="Direct debit">
      <PaymentMethodPanel>
        <input name="iban" aria-label="IBAN" />
      </PaymentMethodPanel>
    </PaymentMethod>
    <PaymentMethod value="invoice" title="Invoice" detail="Pay within 14 days" fee="1.50" />
  </PaymentMethodPicker>
);

const radio = (name: string | RegExp) => screen.getByRole("radio", { name });
const chosen = () => screen.queryAllByRole("radio", { checked: true });
const cards = () => [...document.querySelectorAll<HTMLElement>("[data-slot=choice-card]")];

/** Several methods with nothing in them. */
const some = (count: number) =>
  Array.from({ length: count }, (_, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the list never changes
    <PaymentMethod key={i} value={`m${i + 1}`} title={`Method ${i + 1}`} />
  ));

const Mine = () => <PaymentMethod value="mine" title="A wallet of ours" />;

function Refused() {
  const [value, setValue] = useState<string | null>("visa");
  const [isRefused, setIsRefused] = useState(false);
  return (
    <>
      <PaymentMethodPicker value={value} onValueChange={setValue}>
        <PaymentMethod
          value="visa"
          title="Debit card"
          detail="Ends in 4242"
          status={isRefused ? "declined" : "ok"}
          message={
            <>
              Your bank said no.{" "}
              <Button variant="link" onClick={() => setValue("new")}>
                Use another card
              </Button>
            </>
          }
        />
        <PaymentMethod value="new" title="Another card" />
      </PaymentMethodPicker>
      <button type="button" onClick={() => setIsRefused(true)}>
        Pay
      </button>
    </>
  );
}

function Saved({ onRename }: { onRename?: () => void }) {
  const [saved, setSaved] = useState(["4242", "1881", "0005"]);
  return (
    <PaymentMethodPicker defaultValue="1881">
      {saved.map((digits) => (
        <PaymentMethod key={digits} value={digits} title="Debit card" detail={`Ends in ${digits}`}>
          <PaymentMethodActions>
            <MenuItem onClick={onRename}>Rename</MenuItem>
            <MenuItem onClick={() => setSaved((all) => all.filter((each) => each !== digits))}>
              Remove
            </MenuItem>
          </PaymentMethodActions>
        </PaymentMethod>
      ))}
    </PaymentMethodPicker>
  );
}

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  expect(warn).not.toHaveBeenCalled();
  warn.mockRestore();
});

it("is a radio group, in which a press anywhere on a method chooses it", async () => {
  const onValueChange = vi.fn();
  render(<Methods onValueChange={onValueChange} />);
  expect(screen.getByRole("radiogroup", { name: "Payment method" })).toBeInTheDocument();
  expect(chosen()).toHaveLength(0);
  await userEvent.click(screen.getByText("Pay within 14 days"));
  expect(onValueChange.mock.calls).toEqual([["invoice"]]);
  expect(radio(/^Invoice/)).toBeChecked();
});

it("follows its owner", () => {
  const onValueChange = vi.fn();
  const { rerender } = render(<Methods value="card" onValueChange={onValueChange} />);
  fireEvent.click(radio("Direct debit"));
  expect(onValueChange).toHaveBeenCalledWith("bank");
  expect(radio("Card")).toBeChecked();
  rerender(<Methods value={null} />);
  expect(chosen()).toHaveLength(0);
});

describe("what belongs to a method", () => {
  it("keeps what was typed while another one is chosen", async () => {
    render(<Methods defaultValue="card" />);
    await userEvent.type(screen.getByLabelText("Name on the card"), "Ana");
    const field = screen.getByLabelText("Name on the card");
    await userEvent.click(radio("Direct debit"));
    await userEvent.type(screen.getByRole("textbox", { name: "IBAN" }), "IE29");
    await userEvent.click(radio("Card"));
    // The same element, so that a provider's frame doesn't load again.
    expect(screen.getByRole("textbox", { name: "Name on the card" })).toBe(field);
    expect(field).toHaveValue("Ana");
  });

  it("can't be reached and sends nothing while it is closed", async () => {
    const { container } = render(
      <form>
        <Methods name="pay" defaultValue="card" />
      </form>,
    );
    const sent = () =>
      Object.fromEntries(new FormData(container.querySelector("form") as HTMLFormElement));
    await userEvent.type(screen.getByLabelText("Name on the card"), "Ana");
    expect(sent()).toEqual({ pay: "card", holder: "Ana" });
    expect(screen.getByLabelText("IBAN")).toBeDisabled();
    expect(screen.queryByRole("textbox", { name: "IBAN" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("IBAN").closest("[inert]")).not.toBeNull();

    await userEvent.click(radio(/^Invoice/));
    expect(sent()).toEqual({ pay: "invoice" });
    expect(screen.getByLabelText("Name on the card")).toBeDisabled();
  });

  it("isn't checked by the form while it is closed", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="pay">
          <PaymentMethodPicker defaultValue="invoice">
            <PaymentMethod value="bank" title="Direct debit">
              <PaymentMethodPanel>
                <Field name="iban">
                  <FieldLabel>IBAN</FieldLabel>
                  <Input required />
                  <FieldError />
                </Field>
              </PaymentMethodPanel>
            </PaymentMethod>
            <PaymentMethod value="invoice" title="Invoice" />
          </PaymentMethodPicker>
        </Field>
        <button type="submit">Pay</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Pay" }));
    expect(onFormSubmit.mock.calls.map(([values]) => values)).toEqual([{ pay: "invoice" }]);
    await userEvent.click(radio("Direct debit"));
    await userEvent.click(screen.getByRole("button", { name: "Pay" }));
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("textbox", { name: "IBAN" })).toHaveFocus();
    await userEvent.keyboard("IE29");
    await userEvent.click(screen.getByRole("button", { name: "Pay" }));
    expect(onFormSubmit.mock.calls[1]?.[0]).toEqual({ pay: "bank", iban: "IE29" });
  });

  it("is a group with the method's name, right after its radio button", () => {
    render(<Methods defaultValue="bank" />);
    const panel = screen.getByRole("group", { name: "Direct debit" });
    expect(within(panel).getByRole("textbox", { name: "IBAN" })).toBeEnabled();
    expect(
      radio("Direct debit").compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(cards()[1]).toContainElement(panel);
  });

  it("gets no focus from the arrow keys, which choose at once", async () => {
    render(<Methods />);
    await userEvent.tab();
    expect(radio("Card")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(radio("Direct debit")).toBeChecked();
    expect(radio("Direct debit")).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("textbox", { name: "IBAN" })).toHaveFocus();
    // In there they belong to the field.
    await userEvent.keyboard("{ArrowDown}{ArrowUp}");
    expect(radio("Direct debit")).toBeChecked();
    expect(screen.getByRole("textbox", { name: "IBAN" })).toHaveFocus();
  });

  it("goes and comes when it needn't stay", async () => {
    render(
      <PaymentMethodPicker defaultValue="bank">
        <PaymentMethod value="bank" title="Direct debit">
          <PaymentMethodPanel keepMounted={false}>We ask your bank.</PaymentMethodPanel>
        </PaymentMethod>
        <PaymentMethod value="invoice" title="Invoice" />
      </PaymentMethodPicker>,
    );
    expect(screen.getByText("We ask your bank.")).toBeVisible();
    await userEvent.click(radio("Invoice"));
    await waitFor(() => expect(screen.queryByText("We ask your bank.")).not.toBeInTheDocument());
  });

  it("is out of use with the whole picker", () => {
    const { rerender } = render(<Methods defaultValue="bank" />);
    expect(screen.getByLabelText("IBAN")).toBeEnabled();
    rerender(<Methods defaultValue="bank" disabled />);
    expect(screen.getByLabelText("IBAN")).toBeDisabled();
    for (const each of screen.getAllByRole("radio")) {
      expect(each).toHaveAttribute("aria-disabled", "true");
    }
  });
});

describe("a method that doesn't work", () => {
  it("says so in its name", () => {
    render(
      <PaymentMethodPicker>
        <PaymentMethod value="a" title="Debit card" detail="Ends in 4242" status="expired" />
        <PaymentMethod value="b" title="Credit card" detail="Ends in 1881" status="declined" />
        <PaymentMethod value="c" title="Another card" message="Nothing is wrong." />
      </PaymentMethodPicker>,
    );
    expect(screen.getAllByRole("radio").map((each) => each.getAttribute("aria-label"))).toEqual([
      "Debit card, Ends in 4242, Expired",
      "Credit card, Ends in 1881, Declined",
      "Another card",
    ]);
    // And for those who see, in words too.
    expect(screen.getByText("Expired")).toBeVisible();
    expect(screen.getByText("Declined")).toBeVisible();
    expect(screen.queryByText("Nothing is wrong.")).not.toBeInTheDocument();
  });

  it("stays chosen after a refusal, says what to do, and is read out", async () => {
    render(<Refused />);
    expect(screen.queryByText(/said no/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Pay" }));
    const card = radio("Debit card, Ends in 4242, Declined");
    expect(card).toBeChecked();
    expect(card).toHaveAccessibleDescription("Your bank said no. Use another card");
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Debit card, Ends in 4242, Declined. Your bank said no. Use another card",
      ),
    );
    // The way out does its own work, and isn't a press on the card around it.
    await userEvent.click(screen.getByRole("button", { name: "Use another card" }));
    expect(radio("Another card")).toBeChecked();
  });
});

describe("one method", () => {
  const one = (props: PickerProps = {}) => (
    <PaymentMethodPicker name="pay" {...props}>
      <PaymentMethod value="bank" title="Direct debit" detail="From your bank" fee="0.50">
        <PaymentMethodPanel>
          <input name="iban" aria-label="IBAN" />
        </PaymentMethodPanel>
      </PaymentMethod>
    </PaymentMethodPicker>
  );

  it("is no choice, and is sent all the same with what belongs to it", async () => {
    const { container } = render(<form>{one({ currency: "EUR", locale: "en-IE" })}</form>);
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    const group = screen.getByRole("group", { name: "Payment method" });
    expect(group).toHaveTextContent("Direct debit+ €0.50From your bank");
    await userEvent.type(screen.getByRole("textbox", { name: "IBAN" }), "IE29");
    const form = container.querySelector("form") as HTMLFormElement;
    expect(Object.fromEntries(new FormData(form))).toEqual({ pay: "bank", iban: "IE29" });
  });

  it("sends nothing when it can't be had, and says why", () => {
    const { container } = render(
      <form>
        <PaymentMethodPicker name="pay">
          <PaymentMethod value="invoice" title="Invoice" disabled reason="Only up to €500" />
        </PaymentMethodPicker>
      </form>,
    );
    expect(screen.getByText("Only up to €500")).toBeVisible();
    expect([...new FormData(container.querySelector("form") as HTMLFormElement)]).toEqual([]);
  });

  it("stands in a server's HTML as in the browser's", async () => {
    const element = <StrictMode>{one({ currency: "EUR", locale: "en-IE" })}</StrictMode>;
    const container = document.createElement("div");
    container.innerHTML = renderToString(element);
    const before = container.textContent;
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = await act(async () => hydrateRoot(container, element));
    expect(error).not.toHaveBeenCalled();
    expect(container.textContent).toBe(before);
    act(() => root.unmount());
    error.mockRestore();
  });
});

describe("a method that is gone", () => {
  it("isn't replaced by another, and warns whoever builds the page", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Methods value="card" onValueChange={onValueChange} />);
    expect(warn).not.toHaveBeenCalled();
    rerender(<Methods value="visa" onValueChange={onValueChange} />);
    expect(chosen()).toHaveLength(0);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(warn.mock.calls).toEqual([[expect.stringContaining('"visa"')]]);
    warn.mockClear();
  });

  it("isn't missed where a component of the page's own may hold it", () => {
    render(
      <PaymentMethodPicker value="mine">
        <Mine />
        <PaymentMethod value="card" title="Card" />
      </PaymentMethodPicker>,
    );
    expect(radio("A wallet of ours")).toBeChecked();
  });
});

it("leaves no gap for a badge that isn't there", () => {
  render(
    <PaymentMethodPicker>
      <PaymentMethod value="a" title="Card" badge={false} mark={false} message="" />
      <PaymentMethod value="b" title="Cash" status="declined" message="" />
    </PaymentMethodPicker>,
  );
  expect(document.querySelector("[data-slot=payment-method-aside]")).toBeNull();
  expect(document.querySelector("[data-slot=payment-method-mark]")).toBeNull();
  expect(screen.getByText("Declined")).toBeVisible();
});

it("says what a method costs before it is chosen", () => {
  render(
    <PaymentMethodPicker currency="EUR" locale="de-AT">
      <PaymentMethod value="cash" title="Cash" fee={2} />
      <PaymentMethod value="free" title="Card" fee={0} />
      <PaymentMethod value="less" title="Direct debit" fee="-0.5" />
    </PaymentMethodPicker>,
  );
  const text = cards().map((card) => card.textContent?.replace(/\s/g, " "));
  expect(text).toEqual(["Cash+ € 2,00", "Card", "Direct debit-€ 0,50"]);
  expect(radio(/^Cash/).getAttribute("aria-label")?.replace(/\s/g, " ")).toBe("Cash, + € 2,00");
});

describe("a long list", () => {
  const visible = () => screen.getAllByRole("radio").map((each) => each.getAttribute("aria-label"));

  it("folds what is after the fifth, and opens it for good", async () => {
    render(<PaymentMethodPicker>{some(8)}</PaymentMethodPicker>);
    expect(visible()).toEqual(["Method 1", "Method 2", "Method 3", "Method 4", "Method 5"]);
    await userEvent.click(screen.getByRole("button", { name: "Show all 8 ways to pay" }));
    expect(visible()).toHaveLength(8);
    expect(radio("Method 6")).toHaveFocus();
    expect(chosen()).toHaveLength(0);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("never folds what is chosen, or was", async () => {
    render(<PaymentMethodPicker defaultValue="m7">{some(9)}</PaymentMethodPicker>);
    expect(visible()).toContain("Method 7");
    await userEvent.click(radio("Method 1"));
    expect(visible()).toContain("Method 7");
    expect(visible()).toHaveLength(6);
  });

  it("isn't folded for the sake of a single one", () => {
    const { rerender } = render(<PaymentMethodPicker>{some(6)}</PaymentMethodPicker>);
    expect(visible()).toHaveLength(6);
    rerender(<PaymentMethodPicker limit={3}>{some(6)}</PaymentMethodPicker>);
    expect(visible()).toHaveLength(3);
    rerender(<PaymentMethodPicker limit={Number.POSITIVE_INFINITY}>{some(6)}</PaymentMethodPicker>);
    expect(visible()).toHaveLength(6);
  });
});

describe("the menu of a method", () => {
  const button = (digits: string) =>
    screen.getByRole("button", { name: `Options for Debit card, Ends in ${digits}` });

  it("follows its owner, also when it is open from the start", async () => {
    const onOpenChange = vi.fn();
    const saved = (open: boolean) => (
      <PaymentMethodPicker>
        <PaymentMethod value="4242" title="Debit card" detail="Ends in 4242">
          <PaymentMethodActions open={open} onOpenChange={onOpenChange}>
            <MenuItem>Rename</MenuItem>
          </PaymentMethodActions>
        </PaymentMethod>
      </PaymentMethodPicker>
    );
    const { rerender } = render(saved(true));
    expect(await screen.findByRole("menuitem", { name: "Rename" })).toBeInTheDocument();
    rerender(saved(false));
    await waitFor(() => expect(screen.queryByRole("menuitem")).toBeNull());
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.click(button("4242"));
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true]);
  });

  it("is named after it, opens for a press that comes early, and chooses nothing", async () => {
    const onRename = vi.fn();
    render(<Saved onRename={onRename} />);
    fireEvent.click(button("4242"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Rename" }));
    expect(onRename).toHaveBeenCalledOnce();
    expect(radio("Debit card, Ends in 1881")).toBeChecked();
  });

  it("leaves the arrow keys to itself", async () => {
    render(<Saved />);
    // The menu brings a button of its own, which takes the focus over.
    await waitFor(() => expect(button("1881")).toHaveAttribute("data-slot", "menu-trigger"));
    act(() => button("1881").focus());
    await userEvent.keyboard("{ArrowDown}");
    expect(await screen.findByRole("menuitem", { name: "Rename" })).toBeInTheDocument();
    await userEvent.keyboard("{ArrowDown}{Escape}");
    await waitFor(() => expect(button("1881")).toHaveFocus());
    expect(radio("Debit card, Ends in 1881")).toBeChecked();
  });

  it("hands the focus on when it removes its method", async () => {
    render(<Saved />);
    fireEvent.click(button("4242"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    await waitFor(() => expect(screen.getAllByRole("radio")).toHaveLength(2));
    await waitFor(() => expect(radio("Debit card, Ends in 1881")).toHaveFocus());
  });
});

it("says why a method can't be had", async () => {
  const onValueChange = vi.fn();
  render(
    <PaymentMethodPicker onValueChange={onValueChange}>
      <PaymentMethod value="card" title="Card" reason="Not shown" />
      <PaymentMethod value="invoice" title="Invoice" disabled reason="Only up to €500">
        <PaymentMethodPanel>
          <input aria-label="Tax number" />
        </PaymentMethodPanel>
      </PaymentMethod>
    </PaymentMethodPicker>,
  );
  expect(radio("Invoice")).toHaveAccessibleDescription("Only up to €500");
  expect(screen.queryByText("Not shown")).not.toBeInTheDocument();
  await userEvent.click(screen.getByText("Invoice"));
  expect(onValueChange).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Tax number")).toBeDisabled();
});

it("sends the choice once, and goes back when its form resets", async () => {
  const { container } = render(
    <form>
      <Methods name="pay" defaultValue="card" />
      <button type="reset">Again</button>
    </form>,
  );
  const form = container.querySelector("form") as HTMLFormElement;
  await userEvent.click(radio(/^Invoice/));
  expect(new FormData(form).getAll("pay")).toEqual(["invoice"]);
  await userEvent.click(screen.getByRole("button", { name: "Again" }));
  await waitFor(() => expect(radio("Card")).toBeChecked());
  expect(new FormData(form).getAll("pay")).toEqual(["card"]);
});

it("takes the name and the errors of a Field", async () => {
  render(
    <Form>
      <Field name="pay">
        <FieldLabel>How do you want to pay?</FieldLabel>
        <Methods required />
        <FieldError match="valueMissing">Choose a way to pay.</FieldError>
      </Field>
      <button type="submit">Pay</button>
    </Form>,
  );
  const group = screen.getByRole("radiogroup", { name: "How do you want to pay?" });
  await userEvent.click(screen.getByRole("button", { name: "Pay" }));
  expect(group).toHaveAccessibleDescription("Choose a way to pay.");
  expect(radio("Card")).toHaveFocus();
});

it("takes other words, a class, a ref and props", () => {
  const root = createRef<HTMLDivElement>();
  const method = createRef<HTMLElement>();
  const panel = createRef<HTMLFieldSetElement>();
  render(
    <PaymentMethodPicker
      ref={root}
      className="mt-8"
      id="pay"
      value="a"
      labels={{ name: "Zahlungsart", expired: "Abgelaufen", method: ({ title }) => title }}
    >
      <PaymentMethod
        ref={method}
        value="a"
        title="Karte"
        status="expired"
        badge={<Badge>Standard</Badge>}
        className="mt-1"
        data-test="radio"
      >
        <PaymentMethodPanel ref={panel} className="gap-1" data-test="panel" />
      </PaymentMethod>
      <PaymentMethod value="b" title="Rechnung" />
    </PaymentMethodPicker>,
  );
  expect(root.current).toHaveAttribute("id", "pay");
  expect(root.current).toHaveClass("mt-8");
  expect(screen.getByRole("radiogroup", { name: "Zahlungsart" })).toBeInTheDocument();
  expect(method.current).toBe(radio("Karte"));
  expect(method.current).toHaveAttribute("data-test", "radio");
  expect(method.current).toHaveAccessibleDescription("Standard Abgelaufen");
  expect(cards()[0]).toHaveClass("mt-1");
  expect(panel.current).toHaveAttribute("data-test", "panel");
  expect(panel.current).toHaveClass("gap-1");
});

it("has no accessibility violations", async () => {
  const { container } = render(
    <>
      <Methods defaultValue="card" />
      <Saved />
    </>,
  );
  await expectNoA11yViolations(container);
});
