// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { sampleOrders } from "glowyx-ui";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import {
  testSectionContract,
  textsIn,
  wordsOf,
} from "../../../../../packages/ui/test/section-contract";
import { OrderConfirmation } from "./order-confirmation";
import type { OrderConfirmationOrder } from "./order-confirmation-data";
import * as data from "./order-confirmation-data";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const { order, labels } = data;
const { customer: _, addresses: __, ...linkOnly } = order;
/** Without the names of the options, which are keys: the words of another language can't replace them. */
const bare = (order: OrderConfirmationOrder): OrderConfirmationOrder => ({
  ...order,
  lines: order.lines.map((line) => ({ ...line, options: {} })),
});
const pays = (payment: Partial<OrderConfirmationOrder["payment"]>): OrderConfirmationOrder => ({
  ...order,
  payment: { ...order.payment, ...payment },
});
const transfer = {
  holder: "Pellwick GmbH",
  iban: "AT61 1904 3002 3457 3201",
  bic: "PELLATWW",
  reference: "PW-5307-81",
};
const chair = sampleOrders.find(({ number }) => number === "5301");
const pot = sampleOrders.find(({ number }) => number === "5306");
if (!chair || !pot) throw new Error("The samples have changed.");
const toCollect: OrderConfirmationOrder = {
  ...chair,
  payment: { ...chair.payment, state: "paid" },
  pickupCode: "4821",
};

testSectionContract<Parameters<typeof OrderConfirmation>[0]>(OrderConfirmation, {
  level: 1,
  looks: [
    { order: bare(linkOnly) },
    { order: bare(pays({ kind: "bank", state: "open", transfer, href: "/pay" })) },
    { order: bare(pays({ state: "failed", href: "/pay" })) },
    { order: bare(toCollect) },
  ],
  optional: { follow: null, unlock: null, help: null, children: null },
  data,
  // For somebody who has only the link, and what a picture shows beside its name.
  later: textsIn([
    data.unlock,
    data.timeZone,
    order.payment.label,
    order.lines.map(({ picture }) => picture),
  ]),
});

const show = (props: Parameters<typeof OrderConfirmation>[0] = {}) => {
  const { container } = render(<OrderConfirmation now={data.now} {...props} />);
  return wordsOf(container);
};
const title = () => screen.getByRole("heading", { level: 1 });

it("says that it worked, that it is paid and when it comes", () => {
  const words = show();
  expect(title().textContent).toBe("Thank you, Ravi. Your order is placed.");
  expect(words).toContain("€87.40 is paid, by card ending in 4021.");
  expect(screen.getByRole("heading", { name: "Arrives Tuesday, 13 January" })).toBeTruthy();
  expect(words).toContain("5 3 0 7");
  expect(screen.getByRole("link", { name: "Follow the order" }).getAttribute("href")).toBe(
    "/orders/5307",
  );
});

it("never says of a payment that isn't there that it is", () => {
  for (const state of ["checking", "open", "failed"] as const) {
    const words = show({ order: pays({ state, href: "/pay", until: "2026-01-19" }) });
    expect(title().textContent).toBe(labels[state]());
    expect(words, state).not.toMatch(/is paid|Thank you|Arrives/);
    const step = document.querySelector("[data-slot=delivery-tracker] [aria-current=step]");
    expect(step?.textContent, state).toContain("Payment");
    // Whoever waits for a bank must not be led to pay twice.
    expect(screen.queryAllByRole("link", { name: /^Pay / }), state).toHaveLength(
      state === "checking" ? 0 : 1,
    );
    cleanup();
  }
  expect(show({ order: pays({ state: "checking" }) })).toContain("Please don't pay again");
  cleanup();
  expect(show({ order: pays({ state: "failed" }) })).toContain("No money was taken.");
});

it("says of an invoice that it is paid later, and thanks for the order", () => {
  const words = show({
    order: pays({ kind: "invoice", label: "Invoice in 30 days", state: "later" }),
  });
  expect(title().textContent).toContain("Thank you");
  expect(words).toContain("You pay €87.40 later: Invoice in 30 days.");
  expect(words).not.toContain("is paid");
});

it("gives the details of a transfer, to read in groups and to copy without gaps", async () => {
  const user = userEvent.setup();
  const write = vi.fn(async () => {});
  vi.spyOn(navigator.clipboard, "writeText").mockImplementation(write);
  const words = show({
    order: pays({ kind: "bank", state: "open", until: "2026-01-19", transfer }),
  });
  expect(words).toContain("Please pay €87.40 by Monday, 19 January.");
  expect(words).toContain("AT61 1904 3002 3457 3201");
  await user.click(screen.getByRole("button", { name: "Copy IBAN" }));
  await user.click(screen.getByRole("button", { name: "Copy Amount" }));
  expect(write.mock.calls).toEqual([["AT611904300234573201"], ["87.40"]]);
});

it("shows nobody a name, an address, an email, a card or a code whom it doesn't know", () => {
  const { customer: _, addresses: __, ...collected } = toCollect;
  for (const order of [linkOnly, collected]) {
    const words = show({ order });
    expect(words).not.toMatch(/Ravi|Ida|Haselnussweg|Salzburg|@|4021|4821/);
    expect(words).toContain(labels.hidden);
    expect(screen.getByRole("link", { name: "Show the whole order" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: labels.email.change })).toBeNull();
    expect(screen.queryByLabelText(labels.account.password)).toBeNull();
    cleanup();
  }
});

it("shows no address either when only the name was left out, and hides nothing from its owner", () => {
  const { customer, addresses, ...open } = order;
  expect(show({ order: { ...open, addresses } })).not.toMatch(/Ravi|Haselnussweg|Salzburg/);
  expect(screen.queryByRole("link", { name: labels.changeAddress })).toBeNull();
  cleanup();
  // What is collected has no address that it goes to, so nothing is kept from anybody.
  expect(show({ order: { ...open, customer } })).not.toContain(labels.hidden);
});

it("says no last day that has gone by, and leads to no change that is too late", () => {
  const later = "2026-01-20T09:00:00+01:00";
  for (const state of ["open", "failed"] as const) {
    const words = show({ order: pays({ state, href: "/pay", until: "2026-01-19" }), now: later });
    expect(words, state).not.toContain("19 January");
    cleanup();
    expect(show({ order: pays({ state, until: "2026-01-20" }), now: later })).toContain(
      "20 January",
    );
    cleanup();
  }
  show({ now: "2026-01-12T17:59:00+01:00" });
  expect(screen.getByRole("link", { name: labels.changeAddress })).toBeTruthy();
  cleanup();
  show({ now: "2026-01-12T18:00:00+01:00" });
  expect(screen.queryByRole("link", { name: labels.changeAddress })).toBeNull();
});

it("makes the account with the corrected email, and forgets it with the next order", async () => {
  const user = userEvent.setup();
  const known = () => document.querySelector<HTMLInputElement>("[autocomplete=username]")?.value;
  const props = { now: data.now, onChangeEmail: async () => undefined };
  const { rerender } = render(<OrderConfirmation {...props} />);
  expect(known()).toBe("ravi@example.com");
  await user.click(screen.getByRole("button", { name: labels.email.change }));
  const field = screen.getByRole("textbox", { name: "Your email" });
  await user.clear(field);
  await user.type(field, "ravi@example.org{Enter}");
  await screen.findByText(labels.email.done("ravi@example.org"));
  expect(known()).toBe("ravi@example.org");
  const customer = { name: "Ida", email: "ida@example.com", guest: true };
  rerender(<OrderConfirmation {...props} order={{ ...order, number: "5306", customer }} />);
  expect(wordsOf(document.body)).not.toContain("ravi@example.org");
  expect(known()).toBe("ida@example.com");
});

it("sends the confirmation again to a corrected email, and says so", async () => {
  const user = userEvent.setup();
  const onChangeEmail = vi.fn(async () => undefined);
  show({ onChangeEmail });
  await user.click(screen.getByRole("button", { name: labels.email.change }));
  const field = screen.getByRole("textbox", { name: "Your email" });
  expect(document.activeElement).toBe(field);
  await user.clear(field);
  await user.type(field, "ravi@example");
  await user.click(screen.getByRole("button", { name: "Send it there" }));
  expect(await screen.findByText(labels.email.wrong)).toBeTruthy();
  expect(onChangeEmail).not.toHaveBeenCalled();
  await user.type(field, ".org");
  await user.click(screen.getByRole("button", { name: "Send it there" }));
  expect(await screen.findByText(labels.email.done("ravi@example.org"))).toBeTruthy();
  expect(onChangeEmail.mock.calls).toEqual([["ravi@example.org"]]);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: labels.email.change }));
});

it("keeps a new email in its field when it can't be changed, and sends it once for two presses", async () => {
  const user = userEvent.setup();
  vi.spyOn(console, "error").mockImplementation(() => {});
  let refuse = (_: Error) => {};
  const onChangeEmail = vi.fn(
    () =>
      new Promise<undefined>((_, reject) => {
        refuse = reject;
      }),
  );
  show({ onChangeEmail });
  await user.click(screen.getByRole("button", { name: labels.email.change }));
  const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Your email" });
  await user.clear(field);
  await user.type(field, "ravi@example.org{Enter}{Enter}");
  expect(onChangeEmail).toHaveBeenCalledTimes(1);
  refuse(new Error("offline"));
  expect(await screen.findByText(labels.email.failed)).toBeTruthy();
  expect(field.value).toBe("ravi@example.org");
});

it("shows the email without a button once it can't be changed any more", async () => {
  const user = userEvent.setup();
  const props = { order, now: data.now };
  const { rerender } = render(<OrderConfirmation {...props} onChangeEmail={null} />);
  const change = () => screen.queryByRole("button", { name: labels.email.change });
  expect(screen.getByText(order.customer?.email ?? "-")).toBeTruthy();
  expect(change()).toBeNull();
  // Somebody is typing as the parcel is packed: nothing that leads nowhere stays.
  rerender(<OrderConfirmation {...props} onChangeEmail={async () => undefined} />);
  await user.click(change() as HTMLElement);
  rerender(<OrderConfirmation {...props} onChangeEmail={null} />);
  expect(screen.queryByRole("textbox", { name: "Your email" })).toBeNull();
  expect(change()).toBeNull();
});

it("doesn't claim that anything was changed before a shop is connected", async () => {
  const user = userEvent.setup();
  show();
  await user.click(screen.getByRole("button", { name: labels.email.change }));
  await user.click(screen.getByRole("button", { name: "Send it there" }));
  expect(await screen.findByText(labels.email.sample)).toBeTruthy();
  await user.type(screen.getByLabelText("Password"), "a long password");
  await user.click(screen.getByRole("button", { name: labels.account.save }));
  expect(await screen.findByText(labels.account.sample)).toBeTruthy();
});

it("makes an account of a guest's order with nothing but a password", async () => {
  const user = userEvent.setup();
  const onCreateAccount = vi.fn(async () => undefined);
  show({ onCreateAccount });
  const password = screen.getByLabelText("Password");
  await user.type(password, "short{Enter}");
  expect(await screen.findByText(labels.account.short(12))).toBeTruthy();
  await user.type(password, "er is not longer{Enter}");
  const done = await screen.findByRole("heading", { name: labels.account.done });
  expect(onCreateAccount.mock.calls).toEqual([["shorter is not longer"]]);
  await waitFor(() => expect(document.activeElement).toBe(done));
  cleanup();
  show({ order: { ...order, customer: { name: "Ravi", email: "ravi@example.com" } } });
  expect(screen.queryByLabelText("Password")).toBeNull();
});

it("says until when and where it can be collected, with the code sign by sign", () => {
  const words = show({ order: toCollect });
  expect(screen.getByRole("heading", { name: /^Ready to collect until/ })).toBeTruthy();
  expect(words).toContain("4 8 2 1");
  expect(words).toContain(`${labels.collectAt}${chair.pickup?.name}`);
  expect(words).not.toContain(labels.goesTo);
});

it("names what comes in which of several parcels", () => {
  show({
    order: {
      ...order,
      parcels: [
        { arrives: "2026-01-13", lines: [{ lineId: "line-1" }, { lineId: "line-3" }] },
        { lines: [{ lineId: "line-2" }] },
      ],
    },
  });
  const list = screen.getByRole("heading", { name: "It comes in 2 parcels" }).parentElement;
  const items = within(list as HTMLElement)
    .getAllByRole("listitem")
    .map(({ textContent }) => textContent);
  expect(items[0]).toBe("Parcel 1: Arrives Tuesday, 13 January Small bowl, Espresso cup");
  expect(items[1]).toBe("Parcel 2 Wool blanket");
});

it("promises no day that has gone by to somebody who opens it later", () => {
  const words = show({ now: "2026-01-20T09:00:00+01:00" });
  expect(words).not.toContain("Arrives");
  expect(screen.getByRole("heading", { name: labels.noDay })).toBeTruthy();
  expect(screen.queryByRole("button", { name: labels.calendar.add })).toBeNull();
  cleanup();
  // Once it has left, its own page knows more, and the address can't be changed here.
  const sent = show({
    order: { ...pot, payment: { ...pot.payment, state: "paid" }, changeAddress: { href: "/a" } },
  });
  expect(screen.getByRole("heading", { name: /1 of 2/ })).toBeTruthy();
  expect(sent).not.toContain(labels.changeAddress);
});

it("says of an order that was cancelled only that", () => {
  const words = show({ order: { ...order, status: "cancelled" } });
  expect(title().textContent).toBe(labels.cancelled());
  expect(words).not.toMatch(/Arrives|is paid|Follow the order/);
  expect(screen.queryByRole("button", { name: labels.email.change })).toBeNull();
});

it("gives the focus to the title only where the checkout led here without a new page", () => {
  show();
  expect(document.activeElement).toBe(document.body);
  expect(title().hasAttribute("tabindex")).toBe(false);
  cleanup();
  show({ focusTitle: true });
  expect(document.activeElement).toBe(title());
});

it("offers the day for the calendar, as long as it is still to come", () => {
  show();
  expect(screen.getByRole("button", { name: labels.calendar.add })).toBeTruthy();
  cleanup();
  show({ order: pays({ state: "open" }) });
  expect(screen.queryByRole("button", { name: labels.calendar.add })).toBeNull();
});

it("reads whole without a script", () => {
  document.body.innerHTML = renderToString(<OrderConfirmation />);
  const words = wordsOf(document.body);
  for (const said of ["Thank you, Ravi", "Haselnussweg 9", "ravi@example.com", "Wool blanket"])
    expect(words).toContain(said);
});
