// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { CartPage } from "./cart-page";
import * as data from "./cart-page-data";
import { piecesIn, sumsOf } from "./cart-page-sums";

afterEach(cleanup);

testSectionContract(CartPage, {
  looks: [{ look: "single" }, { delivery: null }, { items: [] }],
  optional: { note: null, saved: [], delivery: null, wraps: null, payments: [], returns: null },
  data,
  later: [
    // The way on from an empty cart, and what a gift asks for.
    ...textsIn([data.onward, data.wraps]),
  ],
});

const [bowls, herbs, harvest] = data.items;
if (!bowls || !herbs || !harvest) throw new Error("The samples have changed.");
const at = (price: string, quantity: number, taxRate = 20) => ({
  ...{ id: `${price} ${taxRate}`, name: "Thing", price, quantity, taxRate },
});

describe("what a cart comes to", () => {
  const settings = { delivery: { label: "", price: "5.90", freeFrom: "60.00" }, currency: "EUR" };

  it("adds up exactly, and leaves out what can't be ordered", () => {
    const items = [at("0.10", 3), at("0.20", 1), { ...at("64.00", 1), unavailable: true }];
    expect(sumsOf(items, settings)).toMatchObject({
      goods: "0.50",
      delivery: "5.90",
      total: "6.40",
    });
    expect(piecesIn(items)).toBe(4);
  });

  it("sends for nothing from its sum on, counted after the discount", () => {
    expect(sumsOf([at("59.99", 1)], settings).delivery).toBe("5.90");
    expect(sumsOf([at("60.00", 1)], settings).total).toBe("60.00");
    const discounts = [{ code: "TEN", percent: 10 }];
    expect(sumsOf([at("60.00", 1)], { ...settings, discounts })).toMatchObject({
      savings: [{ code: "TEN", saving: "6.00" }],
      delivery: "5.90",
      total: "59.90",
    });
  });

  it("takes nothing off below the sum that a code needs", () => {
    const discounts = [{ code: "TEN", percent: 10, least: "40.00" }];
    expect(sumsOf([at("39.99", 1)], { ...settings, discounts }).savings).toEqual([]);
    expect(sumsOf([at("40.00", 1)], { ...settings, discounts }).savings).toHaveLength(1);
  });

  it("takes off no more than there is, however much the codes promise", () => {
    const by = (...percents: number[]) => {
      const discounts = percents.map((percent) => ({ code: String(percent), percent }));
      return sumsOf([at("10.00", 1)], { ...settings, discounts });
    };
    expect(by(60, 60)).toMatchObject({
      savings: [{ saving: "6.00" }, { saving: "4.00" }],
      total: "5.90",
    });
    expect(by(110).total).toBe("5.90");
    const codes = [{ code: "VOUCHER", saving: "20.00" }];
    expect(sumsOf([at("15.00", 1)], { ...settings, codes }).total).toBe("5.90");
  });

  it("gives each rate of tax its share of the delivery", () => {
    // Half of the goods at 20 %, half at 10 %, so 32.95 each: 5.49 and 3.00 are in them.
    const sums = sumsOf([at("30.00", 1, 20), at("30.00", 1, 10)], {
      ...settings,
      delivery: { label: "", price: "5.90" },
    });
    expect(sums).toMatchObject({ total: "65.90", tax: "8.49" });
  });

  it("goes by the digits of the currency", () => {
    const discounts = [{ code: "TEN", percent: 10 }];
    expect(sumsOf([at("1555", 1)], { delivery: null, discounts, currency: "JPY" })).toMatchObject({
      total: "1399",
      delivery: null,
    });
  });

  it("comes to nothing without goods", () => {
    expect(sumsOf([], { ...settings, wrap: "2.50" })).toMatchObject({ total: "0.00", tax: "0.00" });
  });
});

const line = (name: string) => {
  const found = screen
    .getAllByRole("listitem")
    .find((one) => within(one).queryByText(name) !== null);
  if (!found) throw new Error(`There is no line for ${name}.`);
  return found;
};
const total = () =>
  document.querySelector("[data-slot=order-summary-total] [data-slot=price]")?.textContent;

it("says at its line by how much a price has changed, and above how many things have", () => {
  const dearer = { ...bowls, priceThen: "17.00" };
  render(<CartPage items={[dearer, herbs, harvest]} />);
  expect(line("Pot for herbs").textContent).toContain("€2.00 less than when you put it in");
  expect(line("Small bowl").textContent).toContain("€1.50 more than when you put it in");
  expect(screen.getByText(data.labels.changed(3))).toBeTruthy();
  cleanup();
  render(<CartPage items={[bowls]} />);
  expect(document.body.textContent).not.toContain("changed since");
});

it("puts back with Undo what was taken out, with its quantity, its options and its note", async () => {
  const user = userEvent.setup();
  render(<CartPage items={[bowls, { ...herbs, quantity: 3 }]} saved={[]} />);
  const before = line("Pot for herbs").textContent;
  await user.click(screen.getByRole("button", { name: "Remove Pot for herbs" }));
  expect(screen.getByText("Pot for herbs is taken out")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Undo, put Pot for herbs back" }));
  expect(line("Pot for herbs").textContent).toContain(before);
});

it("counts a code from its sum on, and says why where it doesn't", async () => {
  const user = userEvent.setup();
  render(<CartPage items={[bowls]} />);
  await user.click(screen.getByRole("button", { name: data.labels.codes.open }));
  const field = screen.getByRole("textbox", { name: data.labels.coupon });
  await user.type(field, "winter{Enter}");
  expect(await screen.findByText("Counts from €40.00 on")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "One more, Small bowl" }));
  await user.clear(field);
  await user.type(field, "WINTER{Enter}");
  // 55.50 without a tenth, and 5.90 to send it.
  expect(await screen.findByText("Discount, WINTER")).toBeTruthy();
  expect(total()).toBe("€55.85");
  await user.click(screen.getByRole("button", { name: "One less, Small bowl" }));
  expect(screen.queryByText("Discount, WINTER")).toBeNull();
  expect(screen.getByText("Counts from €40.00 on")).toBeTruthy();
});

it("adds what the wrapping of a gift costs", async () => {
  const user = userEvent.setup();
  render(<CartPage items={[bowls]} />);
  expect(total()).toBe("€42.90");
  await user.click(screen.getByRole("switch", { name: data.labels.gift.gift }));
  await user.click(screen.getByRole("checkbox", { name: /Brown paper/ }));
  expect(total()).toBe("€45.40");
});

it("moves something out of the count for later, and back", async () => {
  const user = userEvent.setup();
  render(<CartPage items={[bowls, herbs]} saved={[]} />);
  expect(screen.getByRole("heading", { level: 2 }).textContent).toContain("3 items");
  await user.click(screen.getByRole("button", { name: "Save for later, Small bowl" }));
  expect(screen.getByRole("heading", { level: 2 }).textContent).toContain("1 item");
  const later = screen.getByRole("group", { name: data.labels.cart.saved });
  expect(within(later).getByText("Small bowl")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Put it in the cart, Small bowl" }));
  expect(screen.getByRole("heading", { level: 2 }).textContent).toContain("3 items");
});

it("leads on from an empty cart, and from one in which nothing can be ordered", () => {
  render(<CartPage items={[]} saved={[]} />);
  expect(screen.getByRole("link", { name: data.onward.label }).getAttribute("href")).toBe("/goods");
  expect(screen.queryByRole("link", { name: data.checkout.label })).toBeNull();
  cleanup();
  render(<CartPage items={[harvest]} />);
  expect(screen.getByText(data.labels.nothing)).toBeTruthy();
  expect(screen.getByRole("link", { name: data.onward.label })).toBeTruthy();
  expect(screen.queryByRole("link", { name: data.checkout.label })).toBeNull();
});

it("goes back to what the shop has when that refuses, and says so", async () => {
  vi.useFakeTimers();
  try {
    render(
      <CartPage
        cart={{ items: [bowls], onQuantityChange: () => Promise.reject(new Error("offline")) }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "One more, Small bowl" }));
    expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("3");
    await act(() => vi.advanceTimersByTimeAsync(700));
    expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("2");
    expect(line("Small bowl").textContent).toContain(data.labels.cart.notSaved);
  } finally {
    vi.useRealTimers();
  }
});

it("shows what your server has worked out in place of its own sums", () => {
  const amounts = {
    ...{ goods: "37.00", savings: [], delivery: "0", wrap: null, total: "31.00", tax: "5.17" },
  };
  render(<CartPage cart={{ items: [bowls], amounts }} />);
  expect(total()).toBe("€31.00");
  // Nothing that the cart can't do is offered.
  expect(screen.queryByRole("button", { name: /Save for later|Remove|discount/ })).toBeNull();
});

it("takes off what the codes of your own cart take off, and none that doesn't count", () => {
  const codes = [
    { code: "TEN", saving: "3.70" },
    { code: "OLD", saving: "9.00", error: "It is over." },
  ];
  render(<CartPage delivery={null} cart={{ items: [bowls], codes }} />);
  expect(total()).toBe("€33.30");
  expect(screen.getByText(data.labels.saving("TEN"))).toBeTruthy();
  expect(screen.queryByText(data.labels.saving("OLD"))).toBeNull();
});

it("says a tax that comes on top in a line of its own, and what your cart knows of a gift", () => {
  const amounts = {
    ...{ goods: "37.00", savings: [], delivery: "0", wrap: "2.50", total: "42.70", tax: "0" },
    extras: [{ label: "Sales tax", value: "3.20" }],
  };
  render(<CartPage cart={{ items: [bowls], amounts, gift: { gift: true, wrap: "paper" } }} />);
  expect(screen.getByText("Sales tax").parentElement?.textContent).toContain("€3.20");
  const gift = screen.getByRole("switch", { name: data.labels.gift.gift });
  expect(gift.getAttribute("aria-checked")).toBe("true");
});

it("promises no sum and no checkout before it knows what is in it", () => {
  render(<CartPage cart={{ items: undefined, status: "loading" }} />);
  expect(screen.getByText(data.labels.cart.loading)).toBeTruthy();
  expect(total()).toBeUndefined();
  expect(screen.queryByRole("link", { name: data.checkout.label })).toBeNull();
});
