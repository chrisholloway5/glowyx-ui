import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { AddToCartButton, type AddToCartButtonProps } from "./add-to-cart-button.js";

const button = () => screen.getByRole("button");
const spoken = (role: "status" | "alert" = "status") =>
  document.querySelector(`[data-slot=add-to-cart-button] > [role=${role}]`)?.textContent;

/** A request that the test ends when it likes. */
function request() {
  let resolve: () => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const start = vi.fn(
    () =>
      new Promise<void>((yes, no) => {
        resolve = yes;
        reject = no;
      }),
  );
  return {
    start,
    resolve: () => act(async () => resolve()),
    reject: (reason: unknown) => act(async () => reject(reason)),
  };
}

const element = (props: Omit<AddToCartButtonProps, "ref"> = {}) => (
  <AddToCartButton itemName="Linen shirt" {...props} />
);

function WithQuantity(props: Omit<AddToCartButtonProps, "ref">) {
  const [quantity, setQuantity] = useState(0);
  return element({ quantity, onQuantityChange: setQuantity, ...props });
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("adding", () => {
  it("happens once for a double click, and keeps the focus until it is in", async () => {
    const { start, resolve } = request();
    render(element({ onAdd: start }));
    act(() => button().focus());
    // Before React has drawn anything.
    act(() => {
      button().click();
      button().click();
    });
    await userEvent.click(button());
    await userEvent.keyboard("{Enter}");
    expect(start).toHaveBeenCalledOnce();
    expect(button()).toHaveFocus();
    expect(button()).toHaveAttribute("aria-disabled", "true");
    expect(button()).toHaveAttribute("aria-busy", "true");
    expect(button()).toHaveAccessibleName("Add to cart, Linen shirt");

    await resolve();
    expect(button()).toHaveFocus();
    expect(button()).toHaveAccessibleName("Added, Linen shirt");
    await userEvent.keyboard("{Enter}");
    expect(start).toHaveBeenCalledTimes(2);
  });

  it("says that it is in once, and goes back to the start", async () => {
    vi.useFakeTimers();
    const { start, resolve } = request();
    render(element({ onAdd: start, confirmFor: 1000 }));
    fireEvent.click(button());
    act(() => vi.advanceTimersByTime(400));
    expect(spoken()).toBe("");
    await resolve();
    act(() => vi.advanceTimersByTime(400));
    expect(spoken()).toBe("Linen shirt added to cart");
    act(() => vi.advanceTimersByTime(700));
    expect(button()).toHaveAccessibleName("Add to cart, Linen shirt");
    act(() => vi.advanceTimersByTime(6000));
    expect(spoken()).toBe("");
  });

  it("takes a handler that returns nothing as done, and says a second one again", async () => {
    vi.useFakeTimers();
    render(element({ onAdd: () => {}, confirmFor: Number.POSITIVE_INFINITY }));
    await act(async () => fireEvent.click(button()));
    act(() => vi.advanceTimersByTime(400));
    expect(spoken()).toBe("Linen shirt added to cart");
    act(() => vi.advanceTimersByTime(5000));
    expect(spoken()).toBe("");
    expect(button()).toHaveAccessibleName("Added, Linen shirt");
    await act(async () => fireEvent.click(button()));
    act(() => vi.advanceTimersByTime(400));
    expect(spoken()).toBe("Linen shirt added to cart");
  });

  it("offers to try again after a rejection, and hands the error on", async () => {
    vi.useFakeTimers();
    const { start, reject, resolve } = request();
    const onError = vi.fn();
    render(element({ onAdd: start, onError }));
    fireEvent.click(button());
    const offline = new Error("offline");
    await reject(offline);
    expect(onError).toHaveBeenCalledWith(offline);
    expect(button()).toHaveAccessibleName("Try again, Linen shirt");
    act(() => vi.advanceTimersByTime(200));
    expect(spoken("alert")).toBe("Linen shirt could not be added to the cart");
    fireEvent.click(button());
    expect(start).toHaveBeenCalledTimes(2);
    await resolve();
    expect(button()).toHaveAccessibleName("Added, Linen shirt");
  });

  it("writes an error that nobody takes to the console", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { start, reject } = request();
    render(element({ onAdd: start }));
    await userEvent.click(button());
    const offline = new Error("offline");
    await reject(offline);
    expect(log).toHaveBeenCalledWith(offline);
  });

  it("survives being taken off the page", async () => {
    const log = vi.spyOn(console, "error");
    const { start, resolve } = request();
    const { unmount } = render(<StrictMode>{element({ onAdd: start })}</StrictMode>);
    await userEvent.click(button());
    unmount();
    await resolve();
    expect(log).not.toHaveBeenCalled();
  });

  it("shows the owner's status, and submits its form", async () => {
    vi.useFakeTimers();
    const onSubmit = vi.fn((event) => event.preventDefault());
    const form = (props: Omit<AddToCartButtonProps, "ref">) => (
      <form onSubmit={onSubmit}>{element({ type: "submit", ...props })}</form>
    );
    const { rerender } = render(form({ status: "idle" }));
    fireEvent.click(button());
    expect(onSubmit).toHaveBeenCalledOnce();
    rerender(form({ status: "pending" }));
    fireEvent.click(button());
    expect(onSubmit).toHaveBeenCalledOnce();
    rerender(form({ status: "added" }));
    act(() => vi.advanceTimersByTime(400));
    expect(spoken()).toBe("Linen shirt added to cart");
  });
});

it("shows the spinner only when it takes a while", () => {
  vi.useFakeTimers();
  const { start } = request();
  const { container } = render(element({ onAdd: start }));
  fireEvent.click(button());
  act(() => vi.advanceTimersByTime(100));
  expect(container.querySelector(".animate-spin")).toBeNull();
  act(() => vi.advanceTimersByTime(100));
  expect(container.querySelector(".animate-spin")).not.toBeNull();
});

it("holds the words of every state, so that its width stays", () => {
  const { container, rerender } = render(element());
  const texts = () =>
    [...container.querySelectorAll("[data-slot=add-to-cart-button-text]")].map(
      (text) => text.textContent,
    );
  for (const status of ["idle", "pending", "added", "error"] as const) {
    rerender(element({ status }));
    expect(texts()).toEqual(["Add to cart", "Added", "Try again"]);
    expect(
      container.querySelectorAll("[data-slot=add-to-cart-button-state]:not([aria-hidden])"),
    ).toHaveLength(1);
  }
});

describe("what can't be bought", () => {
  it("leads to the choice that is missing", async () => {
    const onAdd = vi.fn();
    const onUnavailablePress = vi.fn();
    render(element({ availability: "choose", onAdd, onUnavailablePress }));
    expect(button()).toHaveAccessibleName("Choose options, Linen shirt");
    await userEvent.click(button());
    expect(onUnavailablePress).toHaveBeenCalledOnce();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("offers a notice when it is sold out, or says why it is out of use", async () => {
    const onUnavailablePress = vi.fn();
    const onAdd = vi.fn();
    const { rerender } = render(
      element({ availability: "sold-out", price: "€49.00", onUnavailablePress }),
    );
    expect(button()).toHaveAccessibleName("Notify me, Linen shirt");
    await userEvent.click(button());
    expect(onUnavailablePress).toHaveBeenCalledOnce();
    rerender(element({ availability: "sold-out", onAdd }));
    expect(button()).toHaveAccessibleName("Sold out, Linen shirt");
    expect(button()).toHaveAttribute("aria-disabled", "true");
    expect(button()).toHaveFocus();
    await userEvent.click(button());
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("doesn't submit a form while something is missing", async () => {
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        {element({ type: "submit", availability: "choose", onUnavailablePress: () => {} })}
      </form>,
    );
    await userEvent.click(button());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("offers no second try for what has sold out meanwhile", () => {
    render(element({ availability: "sold-out", status: "error" }));
    expect(button()).toHaveAccessibleName("Sold out, Linen shirt");
  });

  it("adds what can be ordered ahead", async () => {
    const onAdd = vi.fn();
    render(element({ availability: "pre-order", onAdd }));
    expect(button()).toHaveAccessibleName("Pre-order, Linen shirt");
    await userEvent.click(button());
    expect(onAdd).toHaveBeenCalledOnce();
  });
});

describe("with a quantity", () => {
  it("turns into a stepper with the focus on plus, and back", async () => {
    render(<WithQuantity />);
    await userEvent.click(button());
    const plus = screen.getByRole("button", { name: "Increase quantity of Linen shirt" });
    expect(plus).toHaveFocus();
    expect(screen.getByRole("textbox", { name: "Quantity, Linen shirt" })).toHaveValue("1");
    await userEvent.click(screen.getByRole("button", { name: "Remove Linen shirt" }));
    expect(button()).toHaveAccessibleName("Add to cart, Linen shirt");
    expect(button()).toHaveFocus();
  });

  it("leaves the focus alone when the quantity changes elsewhere", () => {
    const { rerender } = render(element({ quantity: 0 }));
    rerender(element({ quantity: 2 }));
    expect(document.body).toHaveFocus();
    expect(screen.getByRole("textbox")).toHaveValue("2");
  });

  it("has a stepper that speaks another language too", () => {
    render(
      element({
        quantity: 1200,
        onQuantityChange: () => {},
        locale: "de-DE",
        stepperLabels: { increase: (item) => `Mehr ${item}` },
      }),
    );
    expect(screen.getByRole("textbox")).toHaveValue("1.200");
    expect(screen.getByRole("button", { name: "Mehr Linen shirt" })).toBeEnabled();
  });

  it("goes up to max", async () => {
    render(element({ quantity: 3, max: 3, onQuantityChange: () => {} }));
    expect(screen.getByRole("button", { name: /^Increase/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});

it("is a round button that keeps its words for screen readers", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const { rerender } = render(element({ shape: "icon", price: "€49.00" }));
  expect(button()).toHaveAccessibleName("Add to cart, Linen shirt");
  expect(button()).toHaveAttribute("data-size", "icon");
  expect(warn).not.toHaveBeenCalled();
  rerender(element({ shape: "icon", itemName: undefined }));
  expect(warn).toHaveBeenCalledOnce();
});

it("begins its name with all that is seen", () => {
  render(element({ price: "€49.00" }));
  expect(button()).toHaveAccessibleName(/^Add to cart\s?€49\.00\s?, Linen shirt$/);
});

it("gives className to the frame, and the rest and the ref to the button", () => {
  const ref = createRef<HTMLElement>();
  const { container } = render(
    <AddToCartButton ref={ref} className="mt-4" fullWidth data-testid="add" />,
  );
  expect(container.firstElementChild).toHaveClass("mt-4", "w-full");
  expect(screen.getByTestId("add")).toBe(ref.current);
});

it("has its live regions before anything is pressed", () => {
  const html = renderToString(element());
  expect(html.match(/role="status"/g)).toHaveLength(1);
  expect(html.match(/role="alert"/g)).toHaveLength(1);
});

it("has no accessibility violations", async () => {
  const { container } = render(
    <>
      {element({ price: "€49.00" })}
      {element({ status: "pending" })}
      {element({ availability: "sold-out" })}
      {element({ shape: "icon" })}
      {element({ quantity: 2 })}
    </>,
  );
  await expectNoA11yViolations(container);
});
