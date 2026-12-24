import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  Checkout,
  type CheckoutProps,
  CheckoutSection,
  CheckoutSectionContent,
  CheckoutSectionContinue,
  type CheckoutSectionContinueProps,
  type CheckoutSectionProps,
  CheckoutSectionSummary,
  CheckoutSectionTitle,
} from "./checkout-section.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { Input } from "./input.js";

interface StepProps
  extends Pick<CheckoutSectionProps, "value" | "status">,
    Pick<CheckoutSectionContinueProps, "onContinue" | "onContinueError"> {
  name: string;
}

function Step({ value, name, status, ...go }: StepProps) {
  return (
    <CheckoutSection value={value} status={status}>
      <CheckoutSectionTitle>{name}</CheckoutSectionTitle>
      <CheckoutSectionSummary>Entered for {name}</CheckoutSectionSummary>
      <CheckoutSectionContent>
        <input aria-label={`${name} field`} />
        <CheckoutSectionContinue {...go}>Continue from {name}</CheckoutSectionContinue>
      </CheckoutSectionContent>
    </CheckoutSection>
  );
}

const three = [
  { value: "contact", name: "Contact" },
  { value: "delivery", name: "Delivery" },
  { value: "payment", name: "Payment" },
];

function Shop({
  steps = three,
  ...props
}: Omit<CheckoutProps, "ref" | "children"> & { steps?: StepProps[] }) {
  return (
    <Checkout {...props}>
      {steps.map((step) => (
        <Step key={step.value} {...step} />
      ))}
    </Checkout>
  );
}

const step = (name: string) =>
  screen
    .getByText(name, { selector: "[data-slot=checkout-section-name]" })
    .closest("section") as HTMLElement;
const status = (name: string) => step(name).dataset.status;
const statuses = () => three.map(({ name }) => status(name));
const title = (name: string) => within(step(name)).getByRole("heading");
const next = (name: string) => screen.getByRole("button", { name: `Continue from ${name}` });
const change = (name: string) => screen.getByRole("button", { name: `Change ${name}` });

it("opens the first step, and later ones wait", async () => {
  const { container } = render(<Shop />);
  expect(statuses()).toEqual(["open", "waiting", "waiting"]);
  expect(step("Contact")).toHaveAttribute("aria-current", "step");
  expect(step("Delivery")).not.toHaveAttribute("aria-current");
  expect(title("Contact")).toHaveAccessibleName("1, Contact");
  expect(title("Delivery")).toHaveAccessibleName("2, Delivery, still to come");
  // Nothing in a step that waits can be reached.
  expect(screen.getAllByRole("button")).toEqual([next("Contact")]);
  expect(screen.getAllByRole("textbox")).toHaveLength(1);
  await expectNoA11yViolations(container);
});

it("folds a finished step to what was entered, and the next title takes the focus", async () => {
  const onValueChange = vi.fn();
  const onCompletedChange = vi.fn();
  render(<Shop onValueChange={onValueChange} onCompletedChange={onCompletedChange} />);
  await userEvent.click(next("Contact"));
  await waitFor(() => expect(statuses()).toEqual(["done", "open", "waiting"]));
  expect(title("Delivery")).toHaveFocus();
  expect(title("Contact")).toHaveAccessibleName("1, Contact, done");
  expect(screen.getByText("Entered for Contact")).toBeInTheDocument();
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("delivery");
  expect(onCompletedChange).toHaveBeenCalledExactlyOnceWith(["contact"]);
});

it("keeps what was typed when a step folds", async () => {
  render(<Shop />);
  await userEvent.type(screen.getByLabelText("Contact field"), "ada@example.com");
  await userEvent.click(next("Contact"));
  await waitFor(() => expect(status("Contact")).toBe("done"));
  await userEvent.click(change("Contact"));
  expect(screen.getByLabelText("Contact field")).toHaveValue("ada@example.com");
  expect(title("Contact")).toHaveFocus();
});

it("goes on to the first step that isn't done, and not to the next", async () => {
  render(<Shop defaultCompleted={["contact", "delivery"]} />);
  expect(statuses()).toEqual(["done", "done", "open"]);
  await userEvent.click(change("Contact"));
  expect(statuses()).toEqual(["open", "done", "waiting"]);
  await userEvent.click(next("Contact"));
  await waitFor(() => expect(statuses()).toEqual(["done", "done", "open"]));
});

function Changing() {
  const [wrong, setWrong] = useState(false);
  return (
    <Shop
      defaultCompleted={["contact", "delivery"]}
      steps={[
        { value: "contact", name: "Contact", onContinue: async () => setWrong(true) },
        { value: "delivery", name: "Delivery", status: wrong ? "error" : undefined },
        { value: "payment", name: "Payment" },
      ]}
    />
  );
}

it("goes back to a later step that the change has made wrong", async () => {
  render(<Changing />);
  await userEvent.click(change("Contact"));
  await userEvent.click(next("Contact"));
  await waitFor(() => expect(step("Delivery")).toHaveAttribute("aria-current", "step"));
  // It still says so while it is open.
  expect(status("Delivery")).toBe("error");
});

it("says what is wrong with a folded step, with a button to it", () => {
  render(
    <Shop
      defaultCompleted={["contact"]}
      steps={[{ value: "contact", name: "Contact", status: "error" }, ...three.slice(1)]}
    />,
  );
  expect(title("Contact")).toHaveAccessibleName("1, Contact, Needs another look");
  expect(change("Contact")).toBeVisible();
});

describe("Continue", () => {
  it("waits for a promise, and two presses count once", async () => {
    let finish = () => {};
    const onContinue = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    render(<Shop steps={[{ ...three[0], onContinue } as StepProps, ...three.slice(1)]} />);
    await userEvent.dblClick(next("Contact"));
    expect(onContinue).toHaveBeenCalledOnce();
    expect(next("Contact")).toHaveAttribute("aria-busy", "true");
    expect(status("Contact")).toBe("open");
    await act(async () => finish());
    expect(status("Contact")).toBe("done");
  });

  it("keeps the step open after false and after a rejection", async () => {
    const fault = new Error("offline");
    const onContinueError = vi.fn();
    const onContinue = vi.fn<() => unknown>(() => false);
    render(
      <Shop
        steps={[{ ...three[0], onContinue, onContinueError } as StepProps, ...three.slice(1)]}
      />,
    );
    await userEvent.click(next("Contact"));
    expect(status("Contact")).toBe("open");
    onContinue.mockImplementation(() => Promise.reject(fault));
    await userEvent.click(next("Contact"));
    await waitFor(() => expect(onContinueError).toHaveBeenCalledExactlyOnceWith(fault));
    expect(statuses()).toEqual(["open", "waiting", "waiting"]);
  });

  it("stays where people went while it was saving", async () => {
    let finish = () => {};
    const onContinue = () => new Promise<void>((resolve) => (finish = resolve));
    render(
      <Shop
        defaultValue="delivery"
        defaultCompleted={["contact"]}
        steps={[three[0], { ...three[1], onContinue }, three[2]] as StepProps[]}
      />,
    );
    await userEvent.click(next("Delivery"));
    await userEvent.click(change("Contact"));
    await act(async () => finish());
    expect(statuses()).toEqual(["open", "done", "waiting"]);
  });

  it("closes the last step when all are done", async () => {
    const onValueChange = vi.fn();
    render(<Shop defaultCompleted={["contact", "delivery"]} onValueChange={onValueChange} />);
    await userEvent.click(next("Payment"));
    await waitFor(() => expect(statuses()).toEqual(["done", "done", "done"]));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(title("Payment")).toHaveFocus();
  });

  it("lets a form of the step check its fields first, and hands over its data", async () => {
    const onContinue = vi.fn((data: FormData) => data.get("email"));
    render(
      <Checkout>
        <CheckoutSection value="contact">
          <CheckoutSectionTitle>Contact</CheckoutSectionTitle>
          <CheckoutSectionContent>
            <Form>
              <Field name="email">
                <FieldLabel>Email</FieldLabel>
                <Input type="email" required />
                <FieldError>Enter your email address.</FieldError>
              </Field>
              <CheckoutSectionContinue onContinue={onContinue} />
            </Form>
          </CheckoutSectionContent>
        </CheckoutSection>
      </Checkout>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByText("Enter your email address.")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(onContinue).not.toHaveBeenCalled();
    await userEvent.type(screen.getByRole("textbox"), "ada@example.com{Enter}");
    await waitFor(() => expect(status("Contact")).toBe("done"));
    expect(onContinue).toHaveBeenCalledOnce();
    expect(onContinue).toHaveReturnedWith("ada@example.com");
  });

  it("doesn't send a form around all steps, nor for Enter in a later one", async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Shop defaultValue="delivery" defaultCompleted={["contact"]} />
      </form>,
    );
    await userEvent.type(screen.getByLabelText("Delivery field"), "x{Enter}");
    expect(statuses()).toEqual(["done", "open", "waiting"]);
    await userEvent.click(next("Delivery"));
    await waitFor(() => expect(status("Payment")).toBe("open"));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("holds a step back whose own field is wrong, in a form around all of them", async () => {
    render(
      <form>
        <Checkout>
          <CheckoutSection value="contact">
            <CheckoutSectionTitle>Contact</CheckoutSectionTitle>
            <CheckoutSectionContent>
              <input required aria-label="Email" />
              <CheckoutSectionContinue />
            </CheckoutSectionContent>
          </CheckoutSection>
        </Checkout>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(status("Contact")).toBe("open");
  });
});

it("follows an owner, and moves the focus only for people who are in it", () => {
  const { rerender } = render(<Shop value="contact" completed={["contact"]} />);
  rerender(<Shop value="delivery" completed={["contact"]} />);
  expect(status("Delivery")).toBe("open");
  expect(document.body).toHaveFocus();
  act(() => screen.getByLabelText("Delivery field").focus());
  rerender(<Shop value="contact" completed={["contact"]} />);
  expect(title("Contact")).toHaveFocus();
});

it("goes on without a step that is left out", () => {
  const { rerender } = render(<Shop defaultCompleted={["contact"]} />);
  rerender(<Shop defaultCompleted={["contact"]} steps={[three[0], three[2]] as StepProps[]} />);
  expect(status("Payment")).toBe("open");
  expect(title("Payment")).toHaveAccessibleName("2, Payment");
});

it("has every step open in free flow, without buttons to change or go on", () => {
  render(<Shop flow="free" />);
  expect(statuses()).toEqual(["open", "open", "open"]);
  expect(screen.getAllByRole("textbox")).toHaveLength(3);
  expect(screen.queryByRole("button")).toBeNull();
  expect(document.querySelector("[aria-current]")).toBeNull();
});

it("keeps the name of a step whose title has an id of the page's", () => {
  render(
    <Checkout>
      <CheckoutSection value="contact">
        <CheckoutSectionTitle id="contact">Contact</CheckoutSectionTitle>
      </CheckoutSection>
    </Checkout>,
  );
  expect(screen.getByRole("heading")).toHaveAttribute("id", "contact");
  expect(screen.getByRole("region", { name: "1, Contact" })).toBeInTheDocument();
});

it("goes without numbers", () => {
  render(<Shop numbered={false} defaultCompleted={["contact"]} />);
  expect(title("Contact")).toHaveAccessibleName("Contact, done");
  expect(document.querySelector("[data-slot=checkout-section-mark]")).toBeNull();
});

it("opens a folded step whose field is wrong when the form around all is sent", async () => {
  render(
    <form>
      <Checkout defaultCompleted={["contact"]}>
        <CheckoutSection value="contact">
          <CheckoutSectionTitle>Contact</CheckoutSectionTitle>
          <CheckoutSectionContent>
            <input required aria-label="Email" />
          </CheckoutSectionContent>
        </CheckoutSection>
        <CheckoutSection value="payment">
          <CheckoutSectionTitle>Payment</CheckoutSectionTitle>
          <CheckoutSectionContent>
            <button type="submit">Pay</button>
          </CheckoutSectionContent>
        </CheckoutSection>
      </Checkout>
    </form>,
  );
  expect(status("Contact")).toBe("done");
  fireEvent.click(screen.getByRole("button", { name: "Pay" }));
  await waitFor(() => expect(status("Contact")).toBe("open"));
});

it("knows its steps on a server already", () => {
  const html = renderToString(
    <Checkout>
      <div>
        <CheckoutSection value="contact">
          <CheckoutSectionTitle>Contact</CheckoutSectionTitle>
        </CheckoutSection>
      </div>
      <CheckoutSection value="payment">
        <CheckoutSectionTitle>Payment</CheckoutSectionTitle>
      </CheckoutSection>
    </Checkout>,
  );
  expect(html).toContain('data-status="open"');
  expect(html.replace(/<!-- -->/g, "")).toContain(">2,</span>");
});
