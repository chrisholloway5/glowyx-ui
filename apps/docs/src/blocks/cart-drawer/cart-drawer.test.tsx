// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { CartDrawer } from "./cart-drawer";
import * as data from "./cart-drawer-data";
import { CartDrawerPanel } from "./cart-drawer-panel";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

testSectionContract(CartDrawer, {
  looks: [{ look: "floating" }],
  optional: { description: null, goods: [] },
  data,
  later: [
    // All that stands in the drawer.
    ...textsIn([data.items, data.checkout, data.whole, data.goods.map(({ options }) => options)]),
  ],
});

const [mug, cup] = data.goods;
const [bowls] = data.items;
if (!mug || !cup || !bowls) throw new Error("The samples have changed.");

const opener = () => screen.getByRole("button", { name: /^Cart, / });
const drawer = () => screen.findByRole("dialog");
const add = (name: string) => screen.getByRole("button", { name: `Add, ${name}` });

it("opens for the first thing that is put in, with it on top, and not for the next ones", async () => {
  const user = userEvent.setup();
  render(<CartDrawer />);
  expect(opener().getAttribute("aria-label")).toBe("Cart, 3 items");
  await user.click(add("Stoneware mug"));
  const cart = await drawer();
  expect(within(cart).getByRole("heading", { level: 2 }).textContent).toContain("4 items");
  expect(within(cart).getAllByRole("listitem")[0]?.textContent).toContain("Stoneware mug");
  await user.click(within(cart).getByRole("button", { name: data.labels.close }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await user.click(add("Espresso cup"));
  await waitFor(() => expect(opener().getAttribute("aria-label")).toBe("Cart, 5 items"));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("opens each time or never, as it is told", async () => {
  const user = userEvent.setup();
  render(<CartDrawer openOnAdd="never" />);
  await user.click(add("Stoneware mug"));
  await waitFor(() => expect(opener().getAttribute("aria-label")).toBe("Cart, 4 items"));
  expect(screen.queryByRole("dialog")).toBeNull();
  cleanup();
  render(<CartDrawer openOnAdd="always" />);
  await user.click(opener());
  await user.click(within(await drawer()).getByRole("button", { name: data.labels.close }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await user.click(add("Stoneware mug"));
  expect(await drawer()).toBeTruthy();
});

it("adds up what can be ordered, and says how far it is to free delivery", async () => {
  const user = userEvent.setup();
  const gone = { ...cup, unavailable: true, note: "Sold out" };
  render(<CartDrawer items={[bowls, gone]} />);
  await user.click(opener());
  const cart = await drawer();
  expect(cart.querySelector("[data-slot=cart-total]")?.textContent).toContain("€37.00");
  expect(cart.textContent).toContain("€23 to free delivery");
  await user.click(within(cart).getByRole("button", { name: "One more, Small bowl" }));
  expect(cart.textContent).toContain("€4.50 to free delivery");
});

it("has no way to the checkout when nothing in it can be ordered", async () => {
  const user = userEvent.setup();
  render(<CartDrawer items={[{ ...cup, unavailable: true, note: "Sold out" }]} />);
  await user.click(opener());
  const cart = await drawer();
  expect(within(cart).getByText(data.labels.nothing)).toBeTruthy();
  expect(within(cart).queryByRole("link", { name: data.checkout.label })).toBeNull();
  expect(within(cart).getByRole("link", { name: data.whole?.label })).toBeTruthy();
});

it("takes no more than there is", async () => {
  const user = userEvent.setup();
  render(<CartDrawer openOnAdd="never" goods={[{ ...mug, max: 1 }]} items={[]} />);
  await user.click(add("Stoneware mug"));
  await waitFor(() => expect(opener().getAttribute("aria-label")).toBe("Cart, 1 item"));
  expect(await screen.findByText(data.labels.add.soldOut, {}, { timeout: 4000 })).toBeTruthy();
});

it("stays when the last thing is taken out, and has a way back to the page", async () => {
  const user = userEvent.setup();
  render(<CartDrawer items={[]} />);
  await user.click(opener());
  const cart = await drawer();
  expect(within(cart).getByText(data.labels.cart.empty)).toBeTruthy();
  expect(within(cart).queryByRole("link", { name: data.checkout.label })).toBeNull();
  await user.click(within(cart).getByRole("button", { name: data.labels.goOn }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("follows a cart that changes elsewhere", async () => {
  const cartOf = (quantity: number) => (
    <CartDrawerPanel open onOpenChange={() => {}} cart={{ items: [{ ...bowls, quantity }] }} />
  );
  const { rerender } = render(cartOf(2));
  const cart = await drawer();
  expect(cart.textContent).toContain("2 items");
  rerender(cartOf(5));
  expect(cart.textContent).toContain("5 items");
  // Nothing that the cart can't do is offered.
  expect(within(cart).queryByRole("button", { name: /Remove/ })).toBeNull();
});

// Last in this file: from a `doMock` on vitest answers each fetch itself, on a busy computer after seconds.
it("says so when the drawer can't be fetched, with the way to the whole cart, and tries again", async () => {
  const fetched = () => act(async () => void (await import("./cart-drawer-panel").catch(() => {})));
  vi.doMock("./cart-drawer-panel", () => {
    throw new Error("offline");
  });
  // It counts from the first fetch after it.
  await fetched();
  const user = userEvent.setup();
  render(<CartDrawer />);
  await user.click(opener());
  await fetched();
  expect((await screen.findByText(data.labels.lost)).querySelector("a")?.textContent).toBe(
    data.whole?.label,
  );
  expect(opener().getAttribute("aria-expanded")).toBe("false");
  vi.doUnmock("./cart-drawer-panel");
  await fetched();
  await user.click(opener());
  await fetched();
  expect(await drawer()).toBeTruthy();
  expect(screen.queryByText(data.labels.lost)).toBeNull();
});
