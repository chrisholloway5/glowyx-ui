// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  testSectionContract,
  textsIn,
  wordsOf,
} from "../../../../../packages/ui/test/section-contract";
import { OrderList } from "./order-list";
import type { ListedOrder } from "./order-list-data";
import * as data from "./order-list-data";
import { findOrders } from "./order-list-find";
import type { OrderListFind } from "./order-list-pages";

const { labels, orders } = data;
const orderOf = (number: string): ListedOrder => {
  const order = orders.find((one) => one.number === number);
  if (!order) throw new Error(`There is no sample order ${number}.`);
  return order;
};

let page = 0;
beforeEach(() => {
  page += 1;
  history.replaceState(null, "", `/orders-${page}`);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

testSectionContract(OrderList, {
  level: 1,
  looks: [{ orders: [] }, { orders: orders.slice(0, 1) }],
  optional: { shop: null, cart: null },
  data,
  later: textsIn([
    data.timeZone,
    // Orders that come with a press, and what a list doesn't say of an order.
    orders.slice(data.step),
    orders.map(({ lines, payment, shipments, returns, pickup, amounts }) => [
      lines.map(({ options, picture, notReturnable }) => [options, picture, notReturnable]),
      [payment, shipments, returns, pickup, amounts],
    ]),
    data.shop,
    data.cart,
  ]),
});

const show = (props: Parameters<typeof OrderList>[0] = {}) =>
  wordsOf(render(<OrderList now={data.now} {...props} />).container);
const cards = () => screen.queryAllByRole("article");
const card = (number: string) => screen.getByRole("article", { name: new RegExp(`${number}`) });
const wait = () => new Promise((resolve) => setTimeout(resolve, 0));

it("leads each order with how it stands, and names what was in it", () => {
  const words = show();
  expect(words).toContain("14 orders as of 12 January at 14:05");
  expect(cards()).toHaveLength(data.step);
  expect(card("5306").textContent).toContain("Arrives Tuesday, 13 January");
  expect(card("5306").textContent).toContain(
    "2 × Everyday bowl, A Pot on the Stove and Reading lamp",
  );
  expect(card("5301").textContent).toContain("Ready to collect until Wednesday, 21 January");
  expect(card("5260").textContent).toContain("Cancelled");
  // No name and no address: a list needs neither.
  expect(words).not.toMatch(/\bIda\b|Quittengasse/);
});

it("says how many parcels of an order have come", () => {
  show();
  expect(card("5306").textContent).toContain("1 of 2 parcels delivered");
});

it("says what went back, and how that stands", () => {
  show();
  expect(card("5288").textContent).toContain("1 item sent back: money given back");
});

it("names the order in each of its actions", () => {
  show();
  const [first] = cards();
  const { container } = { container: first as HTMLElement };
  const controls = [
    ...within(container).queryAllByRole("button"),
    ...within(container)
      .queryAllByRole("link")
      .filter((link) => link.closest("[data-slot=order-card-actions]")),
  ];
  expect(controls.length).toBeGreaterThan(1);
  for (const control of controls) {
    const name = control.getAttribute("aria-label") ?? control.textContent;
    expect(name).toContain("5306");
  }
  expect(within(container).getByRole("link", { name: "Follow it, order 5306" })).toBeTruthy();
});

it("finds goods in orders that aren't on the page yet, by every word and without accents", async () => {
  const user = userEvent.setup();
  show();
  expect(screen.queryByRole("article", { name: /4867/ })).toBeNull();
  await user.type(screen.getByRole("searchbox"), "hérbs  POT");
  await waitFor(() => expect(cards()).toHaveLength(1));
  expect(card("4867")).toBeTruthy();
  expect(screen.getByText("1 order").getAttribute("role")).toBe("status");
  await user.click(screen.getByRole("button", { name: labels.clearSearch }));
  await waitFor(() => expect(cards()).toHaveLength(data.step));
});

it("asks a server for what the page doesn't have", async () => {
  const user = userEvent.setup();
  const onFind = vi.fn<OrderListFind>(async ({ after, ...query }) => {
    const all = findOrders(orders, query, "Europe/Vienna");
    return { orders: all.slice(after, after + 6), total: all.length };
  });
  show({ orders: orders.slice(0, 6), total: 14, onFind, years: [2026, 2025, 2024] });
  await wait();
  // What the page came with isn't asked for again.
  expect(onFind).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: labels.load.load }));
  await waitFor(() => expect(cards()).toHaveLength(12));
  expect(onFind.mock.lastCall?.[0]).toEqual({ text: "", year: null, kind: "all", after: 6 });
  await user.type(screen.getByRole("searchbox"), "herbs");
  await waitFor(() => expect(cards()).toHaveLength(1));
  expect(card("4867")).toBeTruthy();
});

it("keeps the last list when the server can't look, and says so", async () => {
  const user = userEvent.setup();
  vi.spyOn(console, "error").mockImplementation(() => {});
  const onFind = vi
    .fn<OrderListFind>()
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValue({ orders: [orderOf("5260")], total: 1 });
  show({ orders: orders.slice(0, 3), total: 14, onFind });
  await user.click(screen.getByRole("tab", { name: labels.returns }));
  expect(await screen.findByText(labels.failed)).toBeTruthy();
  expect(cards()).toHaveLength(3);
  await user.click(screen.getByRole("button", { name: labels.retry }));
  await waitFor(() => expect(cards()).toHaveLength(1));
  expect(screen.queryByText(labels.failed)).toBeNull();
});

it("chooses by year and by kind, and keeps both in the address", async () => {
  const user = userEvent.setup();
  show();
  await user.selectOptions(screen.getByRole("combobox", { name: labels.year }), "2024");
  await waitFor(() => expect(cards().length).toBe(5));
  expect(screen.getByRole("heading", { name: "2024" })).toBeTruthy();
  expect(location.search).toContain("year=2024");
  await user.click(screen.getByRole("tab", { name: labels.returns }));
  expect(await screen.findByRole("heading", { name: labels.none })).toBeTruthy();
  await user.click(screen.getByRole("button", { name: labels.showAll }));
  await waitFor(() => expect(cards()).toHaveLength(data.step));
  await user.click(screen.getByRole("tab", { name: labels.open }));
  await waitFor(() => expect(cards()).toHaveLength(2));
});

it("buys again what is still sold, and names what isn't", async () => {
  const user = userEvent.setup();
  const mixed: ListedOrder = {
    ...orderOf("4803"),
    lines: orderOf("4803").lines.map((line, at) => (at === 0 ? { ...line, gone: true } : line)),
  };
  const onAgain = vi.fn(async () => undefined);
  show({ orders: [mixed], onAgain });
  expect(card("4803").textContent).toContain("No longer sold: Everyday bowl");
  await user.click(screen.getByRole("button", { name: "Buy again, order 4803" }));
  expect(
    await screen.findByText(/1 item is in your cart\. No longer sold: Everyday bowl\./),
  ).toBeTruthy();
  expect(onAgain).toHaveBeenCalledWith({ number: "4803", lines: [mixed.lines[1]] });
  expect(screen.getByRole("link", { name: "Go to the cart" })).toBeTruthy();
});

it("leads from what came long ago to a second purchase and its invoice, and not to its way", () => {
  show({ orders: [orderOf("5031")] });
  const actions = card("5031").querySelector("[data-slot=order-card-actions]") as HTMLElement;
  const [first, second] = [...actions.querySelectorAll("a, button")].map(
    (action) => action.firstChild?.textContent,
  );
  expect([first, second]).toEqual(["Buy again", "Invoice"]);
  // One order needs no count of how many are shown.
  expect(screen.queryByText("1 of 1 orders")).toBeNull();
});

it("offers no second purchase of an order of which nothing is sold any more", () => {
  show({ orders: [orderOf("4912")] });
  expect(card("4912").textContent).toContain("No longer sold: Dining chair");
  expect(screen.queryByRole("button", { name: /Buy again/ })).toBeNull();
});

it("doesn't claim that anything is in the cart when that isn't so", async () => {
  const user = userEvent.setup();
  vi.spyOn(console, "error").mockImplementation(() => {});
  show({ orders: [orderOf("5169")] });
  await user.click(screen.getByRole("button", { name: "Buy again, order 5169" }));
  expect(await screen.findByText(labels.sample)).toBeTruthy();
  cleanup();
  show({
    orders: [orderOf("5169")],
    onAgain: async () => Promise.reject(new Error("offline")),
  });
  await user.click(screen.getByRole("button", { name: "Buy again, order 5169" }));
  expect(await screen.findByText(labels.notAdded)).toBeTruthy();
});

it("says by when an order has to be paid, and leads there first", () => {
  const waits: ListedOrder = {
    ...orderOf("5260"),
    status: "awaiting-payment",
    payBy: "2026-01-19",
  };
  show({ orders: [waits] });
  expect(card("5260").textContent).toContain("Please pay by 19 January");
  const [first] = within(card("5260"))
    .getAllByRole("link")
    .filter((link) => link.closest("[data-slot=order-card-actions]"));
  expect(first?.getAttribute("href")).toBe("/orders/5260/pay");
});

it("asks nobody to pay again while a payment is being confirmed", () => {
  const waits = orderOf("5260");
  const pays = (state: NonNullable<ListedOrder["payment"]["state"]>, now = data.now) => {
    cleanup();
    show({
      now,
      orders: [
        {
          ...waits,
          status: "awaiting-payment",
          payBy: "2026-01-19",
          payment: { ...waits.payment, state },
        },
      ],
    });
    return {
      words: card("5260").textContent,
      link: screen.queryByRole("link", { name: "Pay now, order 5260" }),
    };
  };
  for (const state of ["checking", "paid"] as const) {
    const { words, link } = pays(state);
    expect(link, state).toBeNull();
    expect(words, state).not.toMatch(/[Pp]lease pay|Waiting for your payment/);
  }
  expect(pays("checking").words).toContain(labels.checking);
  expect(pays("open").link).toBeTruthy();
  // Too late to pay: no last day is said that has gone by.
  const late = pays("open", "2026-01-20T09:00:00+01:00");
  expect(late.link).toBeNull();
  expect(late.words).not.toContain("Please pay by");
});

it("promises no day that has gone by", () => {
  const words = show({ orders: [orderOf("5306")], now: "2026-01-20T09:00:00+01:00" });
  expect(words).not.toContain("Arrives");
  expect(words).toContain("On its way");
});

it("leads back to the shop when there is nothing yet", () => {
  show({ orders: [] });
  expect(screen.getByRole("heading", { name: labels.empty })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Look around the shop" }).getAttribute("href")).toBe("/");
  expect(screen.queryByRole("searchbox")).toBeNull();
});

it("has the list that the address asks for in the first HTML", () => {
  const html = renderToString(<OrderList search="?year=2024&q=chair" />);
  expect(html).toContain("4912");
  expect(html).not.toContain("5306");
});
