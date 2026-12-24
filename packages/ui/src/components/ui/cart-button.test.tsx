import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { MoneyProvider } from "../../hooks/use-money.js";
import { CartButton } from "./cart-button.js";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "./drawer.js";

const button = () => screen.getByRole("button");
const badge = () => document.querySelector("[data-slot=cart-button-badge]");
const shown = () => badge()?.getAttribute("data-count");
const euros = { currency: "EUR", locale: "en-IE" } as const;

afterEach(() => {
  vi.useRealTimers();
});

describe("the count", () => {
  it("has no badge at 0, below it, or while it isn't known", () => {
    const { rerender } = render(<CartButton count={0} />);
    expect(button()).toHaveAccessibleName("Cart, empty");
    expect(badge()).toBeNull();
    for (const count of [undefined, Number.NaN]) {
      rerender(<CartButton count={count} total={20} {...euros} />);
      expect(button()).toHaveAccessibleName("Cart");
      expect(badge()).toBeNull();
    }
    rerender(<CartButton count={-1} />);
    expect(badge()).toBeNull();
  });

  it("is said in full above max", () => {
    const { rerender } = render(<CartButton count={1} locale="en-IE" />);
    expect(shown()).toBe("1");
    expect(button()).toHaveAccessibleName("Cart, 1 item");
    rerender(<CartButton count={99} locale="en-IE" />);
    expect(shown()).toBe("99");
    rerender(<CartButton count={120} locale="en-IE" />);
    expect(shown()).toBe("99+");
    expect(button()).toHaveAccessibleName("Cart, 120 items");
    rerender(<CartButton count={12} max={9} locale="en-IE" />);
    expect(shown()).toBe("9+");
  });

  it("is one for half a kilogram", () => {
    render(<CartButton count={0.5} locale="en-IE" />);
    expect(shown()).toBe("1");
    expect(button()).toHaveAccessibleName("Cart, 1 item");
  });

  it("is only a dot when asked, with the same name", () => {
    render(<CartButton count={3} indicator="dot" />);
    expect(badge()).not.toHaveAttribute("data-count");
    expect(button()).toHaveAccessibleName("Cart, 3 items");
  });

  it("swells when it rises, and not when it falls or first arrives", () => {
    const animate = vi.fn();
    const original = Element.prototype.animate;
    Element.prototype.animate = animate;
    onTestFinished(() => {
      Element.prototype.animate = original;
    });
    const { rerender } = render(<CartButton />);
    rerender(<CartButton count={3} />);
    rerender(<CartButton count={2} />);
    rerender(<CartButton count={2} />);
    expect(animate).not.toHaveBeenCalled();
    rerender(<CartButton count={3} />);
    expect(animate).toHaveBeenCalledOnce();
    rerender(<CartButton count={0} />);
    rerender(<CartButton count={1} />);
    expect(animate).toHaveBeenCalledTimes(2);
  });
});

it("shows the total beside the icon and says it, but none for an empty cart", () => {
  const { rerender } = render(<CartButton count={3} total="147" {...euros} />);
  expect(button()).toHaveTextContent("€147.00");
  expect(button()).toHaveAccessibleName("Cart, €147.00, 3 items");
  rerender(<CartButton count={0} total={0} {...euros} />);
  expect(button()).toHaveTextContent("");
  expect(button()).toHaveAccessibleName("Cart, empty");
});

it("says the word that is seen", () => {
  const { rerender } = render(<CartButton count={2} shape="label" labels={{ cart: "Basket" }} />);
  expect(button()).toHaveAccessibleName("Basket, 2 items");
  rerender(<CartButton count={0} labels={{ cart: "Basket" }} />);
  expect(button()).toHaveAccessibleName("Basket, empty");
  rerender(<CartButton labels={{ cart: "Basket" }} />);
  expect(button()).toHaveAccessibleName("Basket");
});

it("writes the count in the shop's language", () => {
  render(
    <MoneyProvider locale="ar-EG">
      <CartButton count={3} />
    </MoneyProvider>,
  );
  expect(shown()).toBe("٣");
});

it("shows a word, in any language", () => {
  render(
    <CartButton
      count={2}
      shape="label"
      labels={{ cart: "Warenkorb", name: (count) => `Warenkorb, ${count} Artikel` }}
    />,
  );
  expect(button()).toHaveTextContent("Warenkorb");
  expect(button()).toHaveAccessibleName("Warenkorb, 2 Artikel");
});

it("opens a Drawer as its trigger, and gets the focus back", async () => {
  render(
    <Drawer>
      <DrawerTrigger render={<CartButton count={3} />} />
      <DrawerContent>
        <DrawerTitle>Your cart</DrawerTitle>
      </DrawerContent>
    </Drawer>,
  );
  const trigger = screen.getByRole("button", { name: "Cart, 3 items" });
  expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  await userEvent.click(trigger);
  expect(await screen.findByRole("dialog", { name: "Your cart" })).toBeInTheDocument();
  expect(trigger).toHaveAttribute("aria-expanded", "true");
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(trigger).toHaveFocus());
});

it("stays a link when it is one", () => {
  const ref = createRef<HTMLElement>();
  render(<CartButton ref={ref} count={1} className="ms-2" render={<a href="/cart" />} />);
  const link = screen.getByRole("link", { name: "Cart, 1 item" });
  expect(link).toBe(ref.current);
  expect(link).toHaveAttribute("href", "/cart");
  expect(link).toHaveClass("ms-2", "glowyx");
  expect(shown()).toBe("1");
});

it("can be pressed while the cart changes, and shows it after a moment", () => {
  vi.useFakeTimers();
  const onClick = vi.fn();
  render(<CartButton busy count={2} onClick={onClick} />);
  expect(button()).toHaveAttribute("aria-busy", "true");
  expect(document.querySelector("[data-slot=cart-button-spinner]")).toBeNull();
  act(() => vi.advanceTimersByTime(250));
  expect(document.querySelector("[data-slot=cart-button-spinner]")).not.toBeNull();
  button().click();
  expect(onClick).toHaveBeenCalledOnce();
});

it("isn't there while the cart is empty, when it is told to hide", () => {
  const { rerender } = render(<CartButton floating hideEmpty />);
  expect(screen.queryByRole("button")).toBeNull();
  rerender(<CartButton floating hideEmpty count={0} />);
  expect(screen.queryByRole("button")).toBeNull();
  rerender(<CartButton floating hideEmpty count={1} />);
  expect(button()).toHaveAttribute("data-variant", "default");
});

it("hydrates without a mismatch from an unknown count", async () => {
  const page = (count?: number) => <CartButton count={count} total={count && 20} currency="EUR" />;
  const container = document.createElement("div");
  container.innerHTML = renderToString(page());
  document.body.append(container);
  onTestFinished(() => container.remove());
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  let root: Root | undefined;
  await act(async () => {
    root = hydrateRoot(container, page());
  });
  await act(async () => root?.render(page(3)));
  expect(consoleError).not.toHaveBeenCalled();
  expect(shown()).toBe("3");
  consoleError.mockRestore();
});

it("has no accessibility violations", async () => {
  const { container } = render(
    <>
      <CartButton count={3} total={20} {...euros} />
      <CartButton icon={<svg aria-hidden="true" />} shape="label" variant="outline" />
    </>,
  );
  await expectNoA11yViolations(container);
});
