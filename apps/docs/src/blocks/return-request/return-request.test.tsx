// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  testSectionContract,
  textsIn,
  wordsOf,
} from "../../../../../packages/ui/test/section-contract";
import { ReturnRequest } from "./return-request";
import type { ReturnableOrder } from "./return-request-data";
import * as data from "./return-request-data";
import type { ReturnRequestAnswer, ReturnRequestValues } from "./return-request-steps";
import { paidFor, refundFor } from "./return-request-sums";

const { labels, order } = data;
if (!order) throw new Error("The samples have changed.");

/** Without the names of the options, which are keys: the words of another language can't replace them. */
const bare = order.lines.map((line) => ({ ...line, options: {} }));

let page = 0;
beforeEach(() => {
  page += 1;
  history.replaceState(null, "", `/return-${page}`);
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

testSectionContract(ReturnRequest, {
  level: 1,
  looks: [{ order: null }, { order: { ...order, lines: bare, isGift: true } }],
  optional: { problem: null, withdraw: null, path: null },
  data,
  later: textsIn([
    data.timeZone,
    // The steps after the first one, and what a return needn't know of an order.
    [data.reasons, data.ways],
    order.lines.map(({ picture, exchanges }) => [picture, exchanges]),
    [order.shipments, order.returns, order.payment],
  ]),
});

const show = (props: Parameters<typeof ReturnRequest>[0] = {}) =>
  wordsOf(render(<ReturnRequest now={data.now} {...props} />).container);
/** "Step 2 of 4: What you want for it". */
const heading = (name: string) =>
  screen.findByRole("heading", { name: (given) => given.endsWith(name) });
const button = (name: string) => screen.getByRole("button", { name });
const tick = (name: string) => screen.getByRole("checkbox", { name: new RegExp(name) });
type User = ReturnType<typeof userEvent.setup>;

/** From the goods to the last step. */
async function goThrough(
  user: User,
  { goods = ["Rain coat"], want = /^Money back/, way = /our shop/ } = {},
) {
  for (const name of goods) await user.click(tick(name));
  await user.click(button("Continue"));
  await heading(labels.steps.want);
  await user.click(screen.getByRole("radio", { name: want }));
  await user.click(button("Continue"));
  await heading(labels.steps.way);
  await user.click(screen.getByRole("radio", { name: way }));
  await user.click(button("Continue"));
  await heading(labels.steps.check);
}

it("says of what can't go back why, and since when, and keeps it in the list", () => {
  const late: ReturnableOrder = {
    ...order,
    lines: order.lines.map((line, at) => (at === 0 ? { ...line, returnBy: "2026-01-02" } : line)),
  };
  const words = show({ order: late });
  expect(words).toContain("Was possible until 2 January");
  // What went back before has no last day.
  expect(words).not.toContain("Was possible until 17 February");
  expect(words).toContain(labels.tooLate);
  expect(words).toContain("Sent back already");
  expect(words).toContain("Sale goods can be exchanged in the shop, not sent back.");
  expect(screen.getAllByRole("checkbox", { name: /Everyday shoe/ })).toHaveLength(1);
  expect(tick("Rain coat").getAttribute("aria-disabled")).toBe("true");
  // Broken things aren't a matter of days.
  expect(screen.getByRole("link", { name: "Tell us what is wrong" }).getAttribute("href")).toBe(
    "/orders/5288/problem",
  );
});

it("asks what goes back before it goes on", async () => {
  const user = userEvent.setup();
  show();
  await user.click(button("Continue"));
  expect((await screen.findAllByText(labels.picker.missingItems)).length).toBeGreaterThan(0);
  expect(screen.queryByRole("heading", { name: new RegExp(labels.steps.want) })).toBeNull();
});

it("names money first, with the same sum as credit, and has chosen nothing", async () => {
  const user = userEvent.setup();
  show();
  await user.click(tick("Rain coat"));
  await user.click(button("Continue"));
  await heading(labels.steps.want);
  const choices = screen.getAllByRole("radio");
  const names = choices.map((radio) => radio.closest("[data-slot=choice-card]")?.textContent ?? "");
  expect(names[0]).toMatch(/^Money back, €129\.00/);
  expect(names[2]).toMatch(/^Credit for the shop, €129\.00/);
  expect(choices.filter((radio) => radio.getAttribute("aria-checked") === "true")).toEqual([]);
  expect(choices[0]?.closest("[data-slot=choice-card]")?.className).toBe(
    choices[2]?.closest("[data-slot=choice-card]")?.className,
  );
  await user.click(button("Continue"));
  expect((await screen.findAllByText(labels.want.missing)).length).toBeGreaterThan(0);
});

it("keeps every answer on the way back", async () => {
  const user = userEvent.setup();
  show();
  await goThrough(user);
  for (const step of [labels.steps.way, labels.steps.want, labels.steps.goods]) {
    await user.click(button("Back"));
    await heading(step);
  }
  expect(tick("Rain coat").getAttribute("aria-checked") ?? "true").toBe("true");
  await user.click(button("Continue"));
  await heading(labels.steps.want);
  expect(screen.getByRole("radio", { name: /^Money back/ }).getAttribute("aria-checked")).toBe(
    "true",
  );
});

it("fills in again what was entered before the page was loaded anew", async () => {
  const user = userEvent.setup();
  show();
  await user.click(tick("Rain coat"));
  await user.click(button("Continue"));
  await heading(labels.steps.want);
  await user.click(screen.getByRole("radio", { name: /^Credit/ }));
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
  cleanup();
  history.replaceState(null, "", `/return-${page}-again`);
  show();
  expect(await screen.findByText(labels.restored)).toBeTruthy();
  await heading(labels.steps.want);
  expect(screen.getByRole("radio", { name: /^Credit/ }).getAttribute("aria-checked")).toBe("true");
});

it("gives back what was paid for the picked goods, less the fee that it named", async () => {
  const user = userEvent.setup();
  const [shop, ...others] = data.ways;
  if (!shop) throw new Error("The samples have changed.");
  const onSend = vi.fn(
    async (_: ReturnRequestValues): Promise<ReturnRequestAnswer> => ({
      number: "R-5288-2",
      code: "40B7",
      sendBy: "2026-01-26",
      label: { href: "/label.pdf" },
    }),
  );
  show({ onSend, ways: [{ ...shop, price: "4.90" }, ...others] });
  await user.click(tick("Rain coat"));
  await user.click(tick("Everyday shoe"));
  await user.click(button("Continue"));
  await heading(labels.steps.want);
  await user.click(screen.getByRole("radio", { name: /^Money back/ }));
  await user.click(button("Continue"));
  await heading(labels.steps.way);
  await user.click(screen.getByRole("radio", { name: /our shop, €4\.90, taken off/ }));
  await user.click(button("Continue"));
  await heading(labels.steps.check);
  const sums = document.querySelector("[data-slot=return-request-summary]");
  expect(sums?.textContent).toContain("€239.00");
  expect(sums?.textContent).toContain("€4.90");
  expect(sums?.textContent).toContain("€234.10");
  await user.click(button("Send the request"));
  await heading(labels.done.title);
  expect(onSend.mock.calls[0]?.[0]).toMatchObject({
    number: "5288",
    outcome: "money",
    way: "shop",
    refund: "234.10",
    lines: [
      { lineId: "line-1", quantity: 1 },
      { lineId: "line-3", quantity: 1 },
    ],
  });
  const words = wordsOf(document.body);
  expect(words).toContain("R-5288-2");
  expect(words).toContain("4 0 B 7");
  expect(words).toContain("by 26 January 2026");
  expect(words).toContain("€234.10 are on their way to you");
  expect(screen.getByRole("link", { name: labels.done.label }).getAttribute("href")).toBe(
    "/label.pdf",
  );
  // Sent is sent: the next visit begins anew.
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
  expect(JSON.stringify({ ...sessionStorage })).not.toContain("line-1");
});

it("exchanges for a size that is there, and names what was not chosen", async () => {
  const user = userEvent.setup();
  const onSend = vi.fn(
    async (_: ReturnRequestValues): Promise<ReturnRequestAnswer> => ({ number: "R-1" }),
  );
  const mine: ReturnableOrder = {
    ...order,
    lines: order.lines.map((line, at) =>
      at === 0
        ? {
            ...line,
            exchanges: [
              { value: "coat-l", label: "L" },
              { value: "coat-xl", label: "XL", soldOut: true },
            ],
          }
        : { ...line, exchanges: [] },
    ),
  };
  show({ order: mine, onSend });
  await user.click(tick("Rain coat"));
  await user.click(tick("Everyday shoe"));
  await user.click(button("Continue"));
  await heading(labels.steps.want);
  await user.click(screen.getByRole("radio", { name: /^Another size/ }));
  const size = screen.getByRole("combobox", { name: "Rain coat: which one instead?" });
  expect(screen.queryByRole("combobox", { name: /Everyday shoe/ })).toBeNull();
  expect(
    within(size).getByRole<HTMLOptionElement>("option", { name: "XL, sold out" }).disabled,
  ).toBe(true);
  // What is still to be exchanged isn't money, so the sum has the shoes alone.
  expect(document.querySelector("[data-slot=return-request-summary]")?.textContent).not.toContain(
    "€239.00",
  );
  await user.click(button("Continue"));
  expect((await screen.findAllByText(labels.want.missingSize("Rain coat"))).length).toBeGreaterThan(
    0,
  );
  await user.selectOptions(size, "coat-l");
  await user.click(button("Continue"));
  await heading(labels.steps.way);
  await user.click(screen.getByRole("radio", { name: /parcel shop/ }));
  await user.click(button("Continue"));
  await heading(labels.steps.check);
  expect(wordsOf(document.body)).toContain("Rain coat in L");
  // The shoes have no other size, so they are paid back, and only they.
  expect(document.querySelector("[data-slot=return-request-summary]")?.textContent).toContain(
    "€110.00",
  );
  await user.click(button("Send the request"));
  await heading(labels.done.title);
  expect(onSend.mock.calls[0]?.[0]).toMatchObject({
    refund: "110.00",
    lines: [
      { lineId: "line-1", exchangeFor: "coat-l" },
      { lineId: "line-3", exchangeFor: undefined },
    ],
  });
});

it("takes no fee for what is the shop's fault, and leads to where it is put right", async () => {
  const user = userEvent.setup();
  show({
    ways: [{ value: "label", title: "Print the label", text: "Any post office.", price: "4.90" }],
  });
  await user.click(tick("Rain coat"));
  await user.click(screen.getByRole("combobox", { name: /^Why/ }));
  await user.click(await screen.findByRole("option", { name: "It is broken" }));
  expect(await screen.findByText(new RegExp(labels.fault.slice(0, 30)))).toBeTruthy();
  await user.click(button("Continue"));
  await heading(labels.steps.want);
  await user.click(screen.getByRole("radio", { name: /^Money back/ }));
  await user.click(button("Continue"));
  await heading(labels.steps.way);
  expect(screen.getByRole("radio", { name: /Print the label, free/ })).toBeTruthy();
});

it("keeps its id for a second try after a lost answer, so that one return is registered", async () => {
  const user = userEvent.setup();
  vi.spyOn(console, "error").mockImplementation(() => {});
  const onSend = vi
    .fn<(request: ReturnRequestValues) => Promise<ReturnRequestAnswer>>()
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce({
      error: "The shop is counting its goods today. Please try again tomorrow.",
    })
    .mockResolvedValue({ number: "R-1" });
  show({ onSend });
  await goThrough(user);
  await user.click(button("Send the request"));
  expect((await screen.findAllByText(labels.wizard.failed)).length).toBeGreaterThan(0);
  await user.click(button("Send the request"));
  expect((await screen.findAllByText(/counting its goods/)).length).toBeGreaterThan(0);
  await user.click(button("Send the request"));
  await heading(labels.done.title);
  const ids = onSend.mock.calls.map(([{ id }]) => id);
  expect(ids[1]).toBe(ids[0]);
  // That one was refused for good, so the next is a new one.
  expect(ids[2]).not.toBe(ids[0]);
});

/** The order as the server has it once the lost request has reached it. */
const withReturn = (lines: { lineId: string; quantity: number }[]): ReturnableOrder => ({
  ...order,
  returns: [
    ...(order.returns ?? []),
    { id: "R-2", lines, status: "requested", reason: "", requestedAt: "2026-01-12T14:06:00+01:00" },
  ],
});
const lose = () => vi.fn(async (_: ReturnRequestValues) => Promise.reject(new Error("offline")));
const answers = () =>
  vi.fn(async (_: ReturnRequestValues): Promise<ReturnRequestAnswer> => ({ number: "R-2" }));
/** What a reload leaves of the page: the store of the tab. */
const reload = async () => {
  await act(() => new Promise((resolve) => setTimeout(resolve, 250)));
  cleanup();
  history.replaceState(null, "", `/return-${page}-again`);
};

it("sends the very same request after a lost answer and a reload, also when the order knows of it", async () => {
  const user = userEvent.setup();
  vi.spyOn(console, "error").mockImplementation(() => {});
  const onSend = lose();
  show({ onSend });
  await goThrough(user);
  await user.click(button("Send the request"));
  await screen.findAllByText(labels.wizard.failed);
  await reload();
  const again = answers();
  show({ order: withReturn([{ lineId: "line-1", quantity: 1 }]), onSend: again });
  expect(await screen.findByText(labels.unsure)).toBeTruthy();
  await heading(labels.steps.check);
  expect(wordsOf(document.body)).toContain("Rain coat");
  expect(document.querySelector("[data-slot=return-request-summary]")?.textContent).toContain(
    "€129.00",
  );
  await user.click(button("Send the request"));
  await heading(labels.done.title);
  expect(again.mock.calls).toEqual(onSend.mock.calls);
});

it("asks for the lost answer also when nothing else of the order is left", async () => {
  const user = userEvent.setup();
  vi.spyOn(console, "error").mockImplementation(() => {});
  show({ onSend: lose() });
  await goThrough(user);
  await user.click(button("Send the request"));
  await screen.findAllByText(labels.wizard.failed);
  await reload();
  show({ order: { ...order, status: "returned" }, onSend: answers() });
  expect(await screen.findByText(labels.unsure)).toBeTruthy();
  await user.click(button("Send the request"));
  await heading(labels.done.title);
  expect(wordsOf(document.body)).toContain("R-2");
});

it("keeps the number and the code on the page when the order comes anew behind them", async () => {
  const user = userEvent.setup();
  const { rerender } = render(<ReturnRequest now={data.now} onSend={answers()} />);
  await goThrough(user);
  await user.click(button("Send the request"));
  await heading(labels.done.title);
  rerender(
    <ReturnRequest
      now={data.now}
      onSend={answers()}
      order={withReturn(order.lines.map(({ id, quantity }) => ({ lineId: id, quantity })))}
    />,
  );
  expect(screen.getByRole("heading", { name: labels.done.title })).toBeTruthy();
  expect(wordsOf(document.body)).toContain("R-2");
  expect(screen.queryByRole("heading", { name: labels.closed })).toBeNull();
});

it("says which request a changed one stands for, when nobody knows whether that one arrived", async () => {
  const user = userEvent.setup();
  vi.spyOn(console, "error").mockImplementation(() => {});
  const onSend = answers().mockRejectedValueOnce(new Error("offline"));
  show({ onSend });
  await goThrough(user);
  await user.click(button("Send the request"));
  await screen.findAllByText(labels.wizard.failed);
  await user.click(button("Back"));
  await heading(labels.steps.way);
  await user.click(screen.getByRole("radio", { name: /parcel shop/ }));
  await user.click(button("Continue"));
  await heading(labels.steps.check);
  await user.click(button("Send the request"));
  await heading(labels.done.title);
  const [lost, changed] = onSend.mock.calls.map(([request]) => request);
  expect(lost?.replaces).toBeUndefined();
  expect(changed?.id).not.toBe(lost?.id);
  expect(changed).toMatchObject({ way: "point", replaces: [lost?.id] });
});

it("can be sent from a page without https, which has no randomUUID", async () => {
  const user = userEvent.setup();
  vi.stubGlobal("crypto", {});
  const onSend = answers();
  show({ onSend });
  await goThrough(user);
  await user.click(button("Send the request"));
  await heading(labels.done.title);
  expect(onSend.mock.lastCall?.[0].id).toMatch(/\w{8}/);
});

it("takes as many as are left when fewer can go back than were kept", async () => {
  const user = userEvent.setup();
  const three = {
    ...order,
    returns: [],
    lines: order.lines.map((line, at) =>
      at === 0 ? { ...line, quantity: 3, total: "387.00" } : line,
    ),
  };
  show({ order: three });
  await user.click(tick("Rain coat"));
  await reload();
  show({ order: { ...withReturn([{ lineId: "line-1", quantity: 2 }]), lines: three.lines } });
  await screen.findByText(labels.restored);
  await user.click(button("Continue"));
  await heading(labels.steps.want);
  expect(screen.getByRole("radio", { name: /^Money back, €129\.00/ })).toBeTruthy();
});

it("forgets the sum of the server when another size is chosen", async () => {
  const user = userEvent.setup();
  const onSend = answers().mockResolvedValueOnce({ error: "", refund: "99.00" });
  const both: ReturnableOrder = {
    ...order,
    lines: order.lines.map((line, at) => ({
      ...line,
      exchanges: at === 0 ? [{ value: "coat-l", label: "L" }] : [],
    })),
  };
  const sum = () => document.querySelector("[data-slot=return-request-summary]")?.textContent;
  show({ order: both, onSend });
  await user.click(tick("Rain coat"));
  await user.click(tick("Everyday shoe"));
  await user.click(button("Continue"));
  await heading(labels.steps.want);
  await user.click(screen.getByRole("radio", { name: /^Another size/ }));
  await user.selectOptions(screen.getByRole("combobox", { name: /^Rain coat/ }), "coat-l");
  await user.click(button("Continue"));
  await heading(labels.steps.way);
  await user.click(screen.getByRole("radio", { name: /parcel shop/ }));
  await user.click(button("Continue"));
  await heading(labels.steps.check);
  await user.click(button("Send the request"));
  await screen.findAllByText(labels.summary.changed("€99.00"));
  // Only what the server said: our own lines would not come to it.
  expect(sum()).toContain("€99.00");
  expect(sum()).not.toContain("€110.00");
  await user.click(button("Back"));
  await heading(labels.steps.way);
  await user.click(button("Back"));
  await heading(labels.steps.want);
  await user.selectOptions(screen.getByRole("combobox", { name: /^Rain coat/ }), "money");
  expect(sum()).not.toContain("€99.00");
  expect(sum()).toContain("€239.00");
});

it("gives the delivery back too when nothing is exchanged in the end", async () => {
  const user = userEvent.setup();
  const all: ReturnableOrder = {
    ...order,
    returns: [],
    lines: order.lines
      .slice(0, 1)
      .map((line) => ({ ...line, exchanges: [{ value: "coat-l", label: "L" }] })),
    amounts: { goods: "129.00", shipping: "5.90", total: "134.90", taxes: [] },
  };
  show({ order: all });
  await user.click(tick("Rain coat"));
  await user.click(button("Continue"));
  await heading(labels.steps.want);
  await user.click(screen.getByRole("radio", { name: /^Another size/ }));
  await user.selectOptions(screen.getByRole("combobox", { name: /^Rain coat/ }), "money");
  expect(document.querySelector("[data-slot=return-request-summary]")?.textContent).toContain(
    "€134.90",
  );
});

it("shows the sum of the server before it is sent again", async () => {
  const user = userEvent.setup();
  const onSend = vi
    .fn<(request: ReturnRequestValues) => Promise<ReturnRequestAnswer>>()
    .mockResolvedValueOnce({ error: "", refund: "119.00" })
    .mockResolvedValue({ number: "R-1" });
  show({ onSend });
  await goThrough(user);
  await user.click(button("Send the request"));
  expect((await screen.findAllByText(labels.summary.changed("€119.00"))).length).toBeGreaterThan(0);
  expect(document.querySelector("[data-slot=return-request-summary]")?.textContent).toContain(
    "€119.00",
  );
  await user.click(button("Send the request"));
  await heading(labels.done.title);
  expect(onSend.mock.lastCall?.[0].refund).toBe("119.00");
});

it("tells nobody to send anything before a shop is connected", async () => {
  const user = userEvent.setup();
  show();
  await goThrough(user);
  await user.click(button("Send the request"));
  await heading(labels.done.sample);
  expect(wordsOf(document.body)).toContain("Nothing was registered, so please send nothing.");
});

it("shows no price of a gift, and says who gets the money", async () => {
  const user = userEvent.setup();
  const words = show({ order: { ...order, isGift: true } });
  expect(words).not.toMatch(/€|\d\.\d\d/);
  await user.click(tick("Rain coat"));
  await user.click(button("Continue"));
  await heading(labels.steps.want);
  const names = screen
    .getAllByRole("radio")
    .map((radio) => radio.closest("[data-slot=choice-card]")?.textContent ?? "");
  expect(names.at(-1)).toContain(labels.want.moneyGift);
  expect(names.join(" ")).not.toMatch(/€|4021/);
  await user.click(screen.getByRole("radio", { name: /^Credit/ }));
  await user.click(button("Continue"));
  await heading(labels.steps.way);
  await user.click(screen.getByRole("radio", { name: /our shop/ }));
  await user.click(button("Continue"));
  await heading(labels.steps.check);
  expect(document.body.textContent).not.toMatch(/€|4021/);
});

it("never says the sum of a gift, also when the server names one", async () => {
  const user = userEvent.setup();
  const onSend = vi
    .fn<(request: ReturnRequestValues) => Promise<ReturnRequestAnswer>>()
    .mockResolvedValueOnce({ error: "", refund: "119.00" })
    .mockResolvedValue({ number: "R-1" });
  // What is a gift needs no prices from your server either.
  const free = {
    ...order,
    isGift: true,
    lines: order.lines.map((l) => ({ ...l, price: "0", total: "0" })),
  };
  show({
    order: { ...free, amounts: { ...order.amounts, discount: undefined, total: "0" } },
    onSend,
  });
  await goThrough(user);
  await user.click(button("Send the request"));
  expect((await screen.findAllByText(labels.summary.refused)).length).toBeGreaterThan(0);
  expect(document.body.textContent).not.toMatch(/€|119/);
  await user.click(button("Send the request"));
  await heading(labels.done.title);
  expect(onSend.mock.lastCall?.[0].refund).toBeNull();
});

it("says what holds for an order that hasn't come, or of which nothing is left", () => {
  show({ order: { ...order, status: "shipped", returns: [], shipments: [] } });
  expect(screen.getByRole("heading", { name: labels.notArrived })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Continue" })).toBeNull();
  cleanup();
  show({ order: { ...order, status: "refunded" } });
  expect(screen.getByRole("heading", { name: labels.closed })).toBeTruthy();
  expect(screen.getByRole("link", { name: labels.toOrder }).getAttribute("href")).toBe(
    "/orders/5288",
  );
});

it("finds the order of a guest by its number and email, and never says which of the two is wrong", async () => {
  const user = userEvent.setup();
  const onFind = vi.fn(async ({ email }: { email: string }) =>
    email === "ida@example.com" ? { order } : { error: "" },
  );
  show({ order: null, onFind });
  await user.click(button(labels.find.find));
  expect(await screen.findByText(labels.find.missingNumber)).toBeTruthy();
  await user.type(screen.getByRole("textbox", { name: labels.find.number }), "5288");
  const email = screen.getByRole("textbox", { name: labels.find.email });
  await user.type(email, "ida@example.org{Enter}");
  expect(await screen.findByText(labels.find.notFound("5288"))).toBeTruthy();
  await user.clear(email);
  await user.type(email, "ida@example.com{Enter}");
  expect(await heading(labels.steps.goods)).toBeTruthy();
  await waitFor(() => expect(document.activeElement?.textContent).toContain("Order 5288"));
});

const money = (goods: string, discount?: string): ReturnableOrder => ({
  ...order,
  returns: [],
  amounts: {
    goods,
    shipping: "5.90",
    total: goods,
    taxes: [],
    ...(discount && { discount: { label: "Ten off", amount: discount } }),
  },
  lines: order.lines.slice(0, 2).map((line, at) => ({
    ...line,
    ...(at === 0
      ? { quantity: 3, price: "10.00", total: "30.00" }
      : { quantity: 1, price: "20.00", total: "20.00" }),
  })),
});

it("divides a discount so that the pieces come to what was paid, however they go back", () => {
  const paid = money("50.00", "10.00");
  const [bowls, lamp] = paid.lines;
  if (!bowls || !lamp) throw new Error("There are two lines.");
  expect(paidFor(paid, [{ id: bowls.id, quantity: 3 }])).toBe("24.00");
  expect(paidFor(paid, [{ id: lamp.id, quantity: 1 }])).toBe("16.00");
  const odd = money("50.00", "0.01");
  const each = [0, 1, 2].map((gone) =>
    paidFor(
      {
        ...odd,
        returns: gone
          ? ([
              { id: "r", status: "refunded", lines: [{ lineId: bowls.id, quantity: gone }] },
            ] as never)
          : [],
      },
      [{ id: bowls.id, quantity: 1 }],
    ),
  );
  const all = paidFor(odd, [{ id: bowls.id, quantity: 3 }]);
  expect(each.reduce((sum, one) => sum + Math.round(Number(one) * 100), 0)).toBe(
    Math.round(Number(all) * 100),
  );
  // More than there is left is never paid.
  expect(paidFor(paid, [{ id: lamp.id, quantity: 7 }])).toBe("16.00");
});

it("gives the delivery back only when all of it goes back, and never takes more than there is", () => {
  const paid = money("50.00");
  const all = paid.lines.map(({ id, quantity }) => ({ id, quantity }));
  expect(refundFor(paid, all, { fee: "0", deliveryBack: true })).toMatchObject({
    delivery: "5.90",
    total: "55.90",
  });
  expect(refundFor(paid, all.slice(0, 1), { fee: "0", deliveryBack: true }).delivery).toBeNull();
  expect(
    refundFor(paid, [{ id: all[0]?.id ?? "", quantity: 1 }], { fee: "14.90", deliveryBack: true }),
  ).toMatchObject({
    fee: "10.00",
    total: "0.00",
  });
});
