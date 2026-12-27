import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Input } from "./input.js";
import {
  type PayAnswer,
  PayButton,
  type PayButtonProps,
  type PayCheck,
  type PayStatus,
} from "./pay-button.js";

const button = () => screen.getByRole("button");
const line = () => document.querySelector("[data-slot=pay-button-line]")?.textContent;
const alert = () => document.querySelector("[data-slot=pay-button-alert]")?.textContent;
const spoken = () => document.querySelector("[data-slot=announcer]")?.textContent;

/** A form that pays when it is sent, and says so by `status`. */
function Checkout({ onSubmit }: { onSubmit: () => void }) {
  const [status, setStatus] = useState<PayStatus>("idle");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
        setStatus("pending");
      }}
    >
      <Input aria-label="Name" />
      {element({ status })}
    </form>
  );
}

/** A payment that the test ends when it likes. */
function payment<T = PayAnswer>() {
  let resolve: (answer: T) => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const start = vi.fn(
    () =>
      new Promise<T>((yes, no) => {
        resolve = yes;
        reject = no;
      }),
  );
  return {
    start,
    resolve: (answer: T) => act(async () => resolve(answer)),
    reject: (reason: unknown) => act(async () => reject(reason)),
  };
}

const element = (props: Omit<PayButtonProps, "ref"> = {}) => (
  <PayButton amount="64.90" currency="EUR" locale="en-IE" {...props} />
);
const draw = (props?: Omit<PayButtonProps, "ref">) => render(element(props));

afterEach(() => {
  vi.useRealTimers();
});

describe("the words", () => {
  it("say what is done, with the sum", () => {
    const { rerender } = draw();
    const named = (props: Omit<PayButtonProps, "ref">) => {
      rerender(element(props));
      return button().textContent;
    };
    expect(named({})).toBe("Pay €64.90");
    expect(named({ action: "order" })).toBe("Place order, €64.90");
    expect(named({ action: "subscribe" })).toBe("Subscribe for €64.90");
    expect(named({ action: "donate" })).toBe("Donate €64.90");
    expect(named({ labels: { pay: (total) => `${total} zahlen` } })).toBe("€64.90 zahlen");
  });

  it("before a message are said in another language too", () => {
    const labels = {
      warning: "Achtung:",
      error: "Fehler:",
      unclear: "Offen.",
      failed: "Abgelehnt.",
    };
    const { container, rerender } = draw({ status: "unclear", labels });
    expect(container).toHaveTextContent("Achtung: Offen.");
    rerender(element({ status: "error", labels }));
    expect(container).toHaveTextContent("Fehler: Abgelehnt.");
  });

  it("don't ask to pay nothing", () => {
    draw({ amount: "0.00" });
    expect(button()).toHaveTextContent(/^Place order$/);
  });
});

describe("paying", () => {
  it("happens once for two presses and an Enter, and keeps the focus", async () => {
    const { start, resolve } = payment();
    const onStatusChange = vi.fn();
    draw({ onPay: start, onStatusChange });
    act(() => button().focus());
    // Before React has drawn anything.
    act(() => {
      button().click();
      button().click();
    });
    await userEvent.click(button());
    await userEvent.keyboard("{Enter}");
    expect(start).toHaveBeenCalledOnce();
    expect(start).toHaveBeenCalledWith("64.90");
    expect(button()).toHaveFocus();
    expect(button()).toHaveAttribute("aria-disabled", "true");
    expect(button()).toHaveAttribute("aria-busy", "true");
    expect(button()).toHaveAccessibleName("Pay €64.90");

    await resolve(undefined);
    expect(button()).toHaveAccessibleName("Paid €64.90");
    await userEvent.click(button());
    expect(start).toHaveBeenCalledOnce();
    expect(onStatusChange.mock.calls.map(([status]) => status)).toEqual(["pending", "paid"]);
  });

  it("keeps the sum that is being paid when the cart changes", async () => {
    const { start, resolve } = payment();
    const { rerender } = draw({ onPay: start });
    await userEvent.click(button());
    rerender(element({ onPay: start, amount: 80 }));
    expect(button()).toHaveTextContent("Pay €64.90");
    await resolve({ error: "Your card has expired." });
    expect(button()).toHaveTextContent("Pay €80.00");
  });

  it("says the sum that changed meanwhile, once the payment is refused", async () => {
    vi.useFakeTimers();
    const { start, resolve } = payment();
    const { rerender } = draw({ onPay: start });
    fireEvent.click(button());
    rerender(element({ onPay: start, amount: 80 }));
    await resolve({ error: "Your card has expired." });
    act(() => vi.advanceTimersByTime(400));
    expect(spoken()).toBe("The total is now €80.00.");
  });

  it("survives a sum that is no number", () => {
    draw({ amount: Number.NaN });
    expect(button()).toBeVisible();
  });

  it("asks for patience when it takes long", async () => {
    vi.useFakeTimers();
    const { start, resolve } = payment();
    draw({ onPay: start, slowAfter: 3000 });
    fireEvent.click(button());
    act(() => vi.advanceTimersByTime(2900));
    expect(line()).toBe("");
    expect(spoken()).toBe("Processing the payment.");
    act(() => vi.advanceTimersByTime(200));
    expect(line()).toBe("This takes longer than usual. Please keep this page open.");
    await resolve(undefined);
    expect(line()).toBe("");
    act(() => vi.advanceTimersByTime(400));
    expect(spoken()).toBe("Paid €64.90");
  });

  it("shows the reason of a refusal, and can be tried again", async () => {
    const { start, resolve } = payment();
    draw({ onPay: start });
    await userEvent.click(button());
    await resolve({ error: "Your card has expired." });
    expect(alert()).toBe("Error: Your card has expired.");
    expect(button()).toHaveTextContent("Pay €64.90");
    await userEvent.click(button());
    expect(start).toHaveBeenCalledTimes(2);
    expect(alert()).toBe("");
  });

  it('never says "not charged" unless it was told so', async () => {
    const { start, resolve } = payment();
    draw({ onPay: start });
    await userEvent.click(button());
    await resolve({ error: "" });
    expect(alert()).toBe("Error: The payment did not go through.");
    await userEvent.click(button());
    await resolve({ error: "", notCharged: true });
    expect(alert()).toBe("Error: The payment did not go through. You have not been charged.");
  });

  it("survives being taken off the page", async () => {
    const { start, resolve } = payment();
    const onStatusChange = vi.fn();
    const { unmount } = render(
      <StrictMode>{element({ onPay: start, onStatusChange })}</StrictMode>,
    );
    await userEvent.click(button());
    unmount();
    await resolve(undefined);
    expect(onStatusChange).toHaveBeenCalledOnce();
  });
});

describe("a payment without an answer", () => {
  it("is unclear, and can't be paid again", async () => {
    const { start, reject } = payment();
    const onStatusChange = vi.fn();
    draw({ onPay: start, onStatusChange });
    await userEvent.click(button());
    const lost = new TypeError("Failed to fetch");
    await reject(lost);
    expect(onStatusChange).toHaveBeenLastCalledWith("unclear", { error: lost });
    expect(alert()).toMatch(/^Warning: We can't tell yet/);
    expect(button()).toHaveAttribute("aria-disabled", "true");
    expect(button()).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(start).toHaveBeenCalledOnce();
  });

  it('is checked with onCheck, and paid again only after "failed"', async () => {
    const pay = payment();
    const check = payment<PayCheck>();
    draw({ onPay: pay.start, onCheck: check.start });
    await userEvent.click(button());
    await pay.resolve({ status: "unclear" });
    expect(button()).toHaveTextContent("Check the payment");
    await userEvent.click(button());
    await userEvent.click(button());
    expect(check.start).toHaveBeenCalledOnce();
    await check.resolve("unclear");
    expect(button()).toHaveTextContent("Check the payment");
    await userEvent.click(button());
    await check.reject(new Error("offline"));
    expect(button()).toHaveTextContent("Check the payment");
    expect(pay.start).toHaveBeenCalledOnce();
    await userEvent.click(button());
    await check.resolve("failed");
    expect(alert()).toBe("Error: The payment did not go through.");
    await userEvent.click(button());
    expect(pay.start).toHaveBeenCalledTimes(2);
  });

  it("is said once after each check, and hands on why a check failed", async () => {
    vi.useFakeTimers();
    const check = payment<PayCheck>();
    const onStatusChange = vi.fn();
    draw({ status: "unclear", onCheck: check.start, onStatusChange });
    fireEvent.click(button());
    // Gone while it is checked, so that the alert speaks again with the answer.
    expect(alert()).toBe("");
    const offline = new Error("offline");
    await check.reject(offline);
    expect(alert()).toMatch(/^Warning: We can't tell yet/);
    act(() => vi.advanceTimersByTime(400));
    expect(spoken()).toBe("");
    expect(onStatusChange).toHaveBeenCalledWith("unclear", { error: offline });
  });

  it("asks for a yes in the bank's app", async () => {
    const pay = payment();
    const { rerender } = draw({ onPay: pay.start });
    await userEvent.click(button());
    await pay.resolve({ status: "confirm" });
    expect(line()).toBe("Please confirm the payment in your bank's app.");
    expect(button()).toHaveAttribute("aria-busy", "true");
    rerender(element({ onPay: pay.start, status: "paid" }));
    expect(button()).toHaveTextContent("Paid €64.90");
  });
});

it("pays nothing for a press right after the sum has changed, and says the new one", () => {
  vi.useFakeTimers();
  const { start } = payment();
  const { rerender } = draw({ onPay: start });
  rerender(element({ onPay: start, amount: 70 }));
  act(() => vi.advanceTimersByTime(300));
  expect(spoken()).toBe("The total is now €70.00.");
  fireEvent.click(button());
  expect(start).not.toHaveBeenCalled();
  expect(line()).toBe("The total is now €70.00.");
  act(() => vi.advanceTimersByTime(300));
  fireEvent.click(button());
  expect(start).toHaveBeenCalledWith(70);
  expect(line()).toBe("");
});

it("leads to what is missing instead of paying", async () => {
  const onPay = vi.fn();
  const onBlockedPress = vi.fn();
  draw({ onPay, onBlockedPress, blocked: "Add a delivery address first." });
  expect(line()).toBe("Add a delivery address first.");
  expect(button()).toHaveAccessibleDescription("Add a delivery address first.");
  expect(button()).not.toHaveAttribute("aria-disabled");
  await userEvent.click(button());
  expect(onBlockedPress).toHaveBeenCalledOnce();
  expect(onPay).not.toHaveBeenCalled();
});

it("isn't blocked by an empty reason", async () => {
  const onPay = vi.fn();
  draw({ onPay, blocked: "" });
  await userEvent.click(button());
  expect(onPay).toHaveBeenCalledOnce();
});

it("says what is missing beside the reason of a refusal", () => {
  draw({ status: "error", message: "Card declined.", blocked: "Choose another card." });
  expect(alert()).toBe("Error: Card declined.");
  expect(line()).toBe("Choose another card.");
  expect(button()).toHaveAccessibleDescription("Choose another card.");
});

describe("in a form", () => {
  it("submits it without onPay, and once while the owner says that it is pending", async () => {
    const onSubmit = vi.fn();
    render(<Checkout onSubmit={onSubmit} />);
    await userEvent.type(screen.getByRole("textbox"), "Ada{Enter}{Enter}");
    await userEvent.click(button());
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("pays instead of the submit, and only when the fields are right", async () => {
    const { start } = payment();
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Input aria-label="Name" required />
        <Input aria-label="Not needed" required disabled />
        {element({ onPay: start })}
      </form>,
    );
    await userEvent.click(button());
    expect(start).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText("Name"), "Ada{Enter}{Enter}");
    expect(start).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

it("shows the owner's message, and links the terms", () => {
  draw({
    status: "error",
    message: "Card declined.",
    terms: "You agree to the terms.",
    action: "subscribe",
  });
  expect(alert()).toBe("Error: Card declined.");
  expect(button()).toHaveAccessibleDescription("You agree to the terms.");
});

it("gives className to the frame, and the rest and the ref to the button", () => {
  const ref = createRef<HTMLElement>();
  const { container } = render(
    <PayButton ref={ref} className="mt-4" fullWidth={false} data-testid="pay" type="button" />,
  );
  expect(container.firstElementChild).toHaveClass("mt-4", "w-fit");
  expect(screen.getByTestId("pay")).toBe(ref.current);
  expect(button()).toHaveAttribute("type", "button");
});

it("has its live regions before anything is pressed", () => {
  const html = renderToString(element());
  expect(html.match(/role="status"/g)).toHaveLength(2);
  expect(html.match(/role="alert"/g)).toHaveLength(1);
});

it("takes over a price below the button that the server wrote in another way", async () => {
  const container = document.createElement("div");
  container.innerHTML = renderToString(element({ blocked: "The least is SEK 200." }));
  document.body.append(container);
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  const onRecoverableError = vi.fn();
  const root = await act(async () =>
    hydrateRoot(container, element({ blocked: "The least is 200 kr." }), { onRecoverableError }),
  );
  onTestFinished(() => {
    act(() => root.unmount());
    container.remove();
    consoleError.mockRestore();
  });
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(consoleError).not.toHaveBeenCalled();
});

it("has no accessibility violations", async () => {
  const { container } = render(
    <>
      {element({ terms: <a href="#terms">Terms</a> })}
      {element({ status: "unclear" })}
      {element({ status: "paid" })}
      {element({ blocked: "Choose how to pay." })}
    </>,
  );
  await expectNoA11yViolations(container);
});
