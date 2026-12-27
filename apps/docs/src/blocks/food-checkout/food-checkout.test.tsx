// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FoodCheckout, type FoodCheckoutProps } from "./food-checkout";
import * as data from "./food-checkout-data";
import type { FoodAnswer, FoodOrder } from "./food-checkout-desk";
import { noTip, notesFor, sumsOf, timesFor } from "./food-checkout-sums";

testSectionContract(FoodCheckout, {
  looks: [{ usual: null }, { lines: [] }],
  level: 1,
  optional: { description: null, places: [], fees: [], tips: [], collection: null, phone: null },
  data,
  later: [
    // Only for food that is collected.
    "Rua do Salgueiro 14, 1100-998 Lisbon",
    "Pay at the counter",
    // They stand in fields, or are sent along.
    "Ada Berg",
    "+351 210 555 077",
    "Berg",
    // The name of a clock.
    "Europe/Lisbon",
  ],
});

// Fetched with the first press. Here they are there already, so that no test waits for the disk.
beforeAll(() => Promise.all([import("./food-checkout-sheet"), import("./food-checkout-own-tip")]));
afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

const user = userEvent.setup({ delay: null });
const done = { ok: true, number: "72", href: "/orders/72" } as const;
const taking = (...answers: (FoodAnswer | Error)[]) =>
  vi.fn(async (_order: FoodOrder): Promise<FoodAnswer> => {
    const next = answers.length > 1 ? answers.shift() : answers[0];
    if (next instanceof Error) throw next;
    return next ?? done;
  });
const start = (props: FoodCheckoutProps = {}) => {
  const onOrder = taking(done);
  const view = render(<FoodCheckout onOrder={onOrder} {...props} />);
  return { onOrder, ...view };
};
const part = (name: string) => within(screen.getByRole("region", { name }));
/** The sums beside the last button, not the folded dishes above. */
const sums = () => {
  const all = document.querySelectorAll<HTMLElement>("[data-slot=order-summary]");
  return all[all.length - 1] as HTMLElement;
};
const button = () => screen.getByRole("button", { name: /^(Order|Ask once more)/ });
/** The field comes with the chip that asks for it. */
const ownTip = async () => {
  const tip = part("Tip for the rider");
  await user.click(tip.getByRole("radio", { name: "Another sum" }));
  await waitFor(() => expect(tip.getByRole("textbox", { name: "Your tip" })).toBeEnabled());
  return tip.getByRole("textbox", { name: "Your tip" });
};
/** The button takes no press that was meant for the sum before. */
const later = () => act(() => new Promise((ready) => setTimeout(ready, 520)));

describe("FoodCheckout", () => {
  it("sets no tip beforehand, and says each as a share and a sum", async () => {
    start();
    const tip = part("Tip for the rider");
    expect(tip.getByRole("radio", { name: "No tip" })).toBeChecked();
    expect(sums()).not.toHaveTextContent("Tip");
    expect(button()).toHaveAccessibleName("Order, €38.20");
    await user.click(tip.getByRole("radio", { name: "10%, €3.53" }));
    expect(sums()).toHaveTextContent("Tip for the rider€3.53");
    expect(button()).toHaveAccessibleName("Order, €41.73");
    const field = await ownTip();
    expect(button()).toHaveAccessibleName("Order, €38.20");
    await user.type(field, "2");
    await user.tab();
    expect(button()).toHaveAccessibleName("Order, €40.20");
  });

  it("gives a reason for each fee", () => {
    start();
    for (const { name, reason } of data.fees) {
      const row = Array.from(
        sums().querySelectorAll<HTMLElement>("[data-slot=order-summary-row]"),
      ).find((one) => one.textContent?.startsWith(name));
      expect(row).toHaveTextContent(reason);
    }
  });

  it("orders the usual again with one press", async () => {
    const { onOrder } = start();
    await user.click(button());
    expect(onOrder).toHaveBeenCalledOnce();
    expect(onOrder.mock.calls[0]?.[0]).toEqual({
      id: expect.any(String),
      way: "delivery",
      lines: data.lines,
      place: {
        street: "Travessa do Moinho 4",
        floor: "2nd floor",
        town: "1100-997 Lisbon",
        bell: "Berg",
      },
      name: "Ada Berg",
      phone: "+351 210 555 077",
      time: null,
      tip: "0.00",
      method: "card",
      total: "38.20",
    });
    const thanks = await screen.findByRole("heading", { name: "The kitchen has your order" });
    expect(thanks).toHaveFocus();
    expect(screen.getByText(/It is with you at about 19:25\. Its number is 72\./)).toBeVisible();
    expect(screen.getByRole("link", { name: "See where it is" })).toHaveAttribute(
      "href",
      "/orders/72",
    );
    expect(screen.queryByText(/This is a sample/)).toBeNull();
  });

  it("says that nothing was ordered while nobody takes the order", async () => {
    render(<FoodCheckout />);
    await user.click(button());
    expect(await screen.findByText(/This is a sample/, {}, { timeout: 3000 })).toBeVisible();
  });

  it("names a dish that is gone and what replaces it, and keeps all the rest", async () => {
    const cake = { id: "almond-cake", name: "Almond cake", price: "5.80" };
    const onOrder = taking({ ok: false, gone: [{ line: "oranges", instead: cake }] }, done);
    start({ onOrder });
    await user.type(part("Where it goes").getByLabelText(/A note for the rider/), "Ring twice");
    await user.click(button());
    const title = await screen.findByRole("heading", { name: "Something changed in the kitchen" });
    expect(title).toHaveFocus();
    // Once to see, and once to hear, which comes a moment later.
    const words = "Oranges with cinnamon has just run out.";
    expect(screen.getByText(words, { ignore: "[role=status]" })).toBeVisible();
    expect(await screen.findByText(words, { selector: "[role=status]" })).toBeInTheDocument();

    await user.click(button());
    expect(onOrder).toHaveBeenCalledOnce();
    expect(button()).toHaveAccessibleDescription(/what we do about Oranges with cinnamon/);
    expect(title).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Take Almond cake, €5.80" }));
    expect(screen.getByText("Almond cake comes along in its place.")).toHaveFocus();
    expect(button()).toHaveAccessibleName("Order, €38.80");
    await later();
    await user.click(button());
    const [first, second] = onOrder.mock.calls.map(([order]) => order);
    expect(second?.lines.map(({ id }) => id)).toEqual([
      "lentil-soup",
      "flat-bread",
      "almond-cake",
      "lemonade",
    ]);
    expect(second?.note).toBe("Ring twice");
    // It is another order now, and not the same one asked again.
    expect(second?.id).not.toBe(first?.id);
  });

  it("adds a dish that comes in the place of another to the same one that is ordered already", async () => {
    const soup = { id: "lentil-soup", name: "Lentil soup", price: "6.50" };
    const onOrder = taking({ ok: false, gone: [{ line: "oranges", instead: soup }] }, done);
    start({ onOrder });
    await user.click(button());
    await user.click(await screen.findByRole("button", { name: "Take Lentil soup, €6.50" }));
    expect(button()).toHaveAccessibleName("Order, €39.50");
    await later();
    await user.click(button());
    const order = onOrder.mock.calls[1]?.[0];
    expect(order?.lines.map(({ id, quantity }) => [id, quantity])).toEqual([
      ["lentil-soup", 3],
      ["flat-bread", 1],
      ["lemonade", 1],
    ]);
    expect(order?.total).toBe("39.50");
  });

  it("leaves a dish out that has run out, and says so when nothing is left", async () => {
    const onOrder = taking({ ok: false, gone: [{ line: "flat-bread" }] });
    start({ onOrder, lines: data.lines.slice(1, 2), usual: { ...data.usual, way: "collection" } });
    await user.click(button());
    await user.click(
      await screen.findByRole("button", { name: "Leave Flat bread with herbs out" }),
    );
    expect(screen.getByText("Flat bread with herbs is out of your order.")).toHaveFocus();
    expect(screen.getAllByRole("link", { name: "To the menu" })[0]).toHaveAttribute(
      "href",
      "/menu",
    );
    await later();
    await user.click(button());
    expect(onOrder).toHaveBeenCalledOnce();
    expect(button()).toHaveAccessibleDescription("There is nothing in your order.");
    // Nor does the way cost anything then.
    expect(button()).toHaveAccessibleName("Order");
  });

  it("says that a payment was refused, and keeps everything", async () => {
    const onOrder = taking({ ok: false, declined: true }, done);
    start({ onOrder });
    await user.click(part("Tip for the rider").getByRole("radio", { name: /^5%/ }));
    await later();
    await user.click(button());
    expect(await screen.findByRole("alert")).toHaveTextContent(/refused, and nothing was taken/);
    const pay = part("How you pay");
    expect(pay.getByText("Refused just now")).toBeVisible();
    expect(part("Tip for the rider").getByRole("radio", { name: /^5%/ })).toBeChecked();
    await user.click(pay.getByRole("radio", { name: /Pay with your phone/ }));
    await user.click(button());
    expect(onOrder.mock.calls[1]?.[0]).toMatchObject({ method: "phone", tip: "1.77" });
  });

  it("asks again with the same order when no answer came", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const onOrder = taking(new Error("The line was cut."), done);
    start({ onOrder });
    await user.click(button());
    expect(await screen.findByRole("alert")).toHaveTextContent(/never cooked twice/);
    await user.click(screen.getByRole("button", { name: "Ask once more" }));
    await screen.findByRole("heading", { name: "The kitchen has your order" });
    expect(onOrder.mock.calls[1]?.[0]).toBe(onOrder.mock.calls[0]?.[0]);
    vi.mocked(console.error).mockRestore();
  });

  it("sends the same order as the same one also after a reload, for an hour", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const sent: FoodOrder[] = [];
    const visit = async (answer: FoodAnswer | Error, props: FoodCheckoutProps = {}) => {
      cleanup();
      const onOrder = taking(answer);
      start({ onOrder, ...props });
      await user.click(button());
      if (answer instanceof Error) await screen.findByRole("alert");
      else await screen.findByRole("heading", { name: "The kitchen has your order" });
      sent.push(onOrder.mock.calls[0]?.[0] as FoodOrder);
    };
    const lost = new Error("The line was cut.");
    await visit(lost);
    expect(JSON.stringify({ ...sessionStorage })).toContain(sent[0]?.id);
    expect(JSON.stringify({ ...sessionStorage })).not.toMatch(/Ada|Berg|351|Rua/);
    // Another order is cooked, too.
    await visit(done, { lines: data.lines.slice(1) });
    expect(sent[1]?.id).not.toBe(sent[0]?.id);
    await visit(done);
    expect(sent[2]).toEqual(sent[0]);
    // It has an answer by now.
    expect(sessionStorage).toHaveLength(0);
    await visit(lost);
    expect(sent[3]?.id).not.toBe(sent[0]?.id);
    // Whoever orders the usual again another day is hungry again.
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 61 * 60_000);
    await visit(lost);
    expect(sent[4]?.id).not.toBe(sent[3]?.id);
    vi.mocked(Date.now).mockRestore();
    sessionStorage.clear();
    await visit(lost, { keepAs: null });
    await visit(lost, { keepAs: null });
    expect(sent[6]?.id).not.toBe(sent[5]?.id);
    expect(sessionStorage).toHaveLength(0);
    vi.mocked(console.error).mockRestore();
  });

  it("asks before the page is left while nobody knows whether the kitchen has the order", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const isHeld = () => {
      const leaving = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(leaving);
      return leaving.defaultPrevented;
    };
    start({ onOrder: taking(new Error("The line was cut."), done) });
    expect(isHeld()).toBe(false);
    await user.click(button());
    await screen.findByRole("alert");
    expect(isHeld()).toBe(true);
    await user.click(screen.getByRole("button", { name: "Ask once more" }));
    await screen.findByRole("heading", { name: "The kitchen has your order" });
    expect(isHeld()).toBe(false);
    vi.mocked(console.error).mockRestore();
  });

  it("asks once more with the same order after an answer that says nothing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const onOrder = vi.fn(async (_: FoodOrder): Promise<FoodAnswer> => done);
    onOrder.mockResolvedValueOnce(undefined as unknown as FoodAnswer);
    start({ onOrder });
    await user.click(button());
    await user.click(await screen.findByRole("button", { name: "Ask once more" }));
    await screen.findByRole("heading", { name: "The kitchen has your order" });
    expect(onOrder.mock.calls[1]?.[0]).toBe(onOrder.mock.calls[0]?.[0]);
    vi.mocked(console.error).mockRestore();
  });

  it("says the time of the order also when the kitchen closed for good before the answer came", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const onOrder = taking(new Error("The line was cut."), { ok: true });
    const view = render(<FoodCheckout onOrder={onOrder} />);
    await user.click(button());
    await screen.findByRole("alert");
    view.rerender(<FoodCheckout onOrder={onOrder} hours={{ ...data.hours, week: {} }} />);
    await user.click(screen.getByRole("button", { name: "Ask once more" }));
    expect(await screen.findByText(/It is with you at about 19:25/)).toBeVisible();
    vi.mocked(console.error).mockRestore();
  });

  it("leaves the focus where it is once the order is placed, also as the clock goes on", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, now: Date.parse("2026-10-09T18:45:00+01:00") });
    start({ at: null });
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(button());
    const follow = await screen.findByRole("link", { name: "See where it is" });
    act(() => follow.focus());
    await act(() => vi.advanceTimersByTimeAsync(121_000));
    expect(follow).toHaveFocus();
    vi.useRealTimers();
  });

  it("doesn't wait for ever, and ends a request that hangs", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.spyOn(console, "error").mockImplementation(() => {});
    const signals: AbortSignal[] = [];
    start({
      onOrder: (_, { signal }) => {
        signals.push(signal);
        return new Promise(() => {});
      },
    });
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(button());
    await act(() => vi.advanceTimersByTimeAsync(29_000));
    expect(screen.queryByText(/No answer came/)).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(2_000));
    expect(screen.getByRole("alert")).toHaveTextContent(/No answer came/);
    expect(signals[0]?.aborted).toBe(true);
    vi.mocked(console.error).mockRestore();
    vi.useRealTimers();
  });

  it("leads a first order to what is missing, and sends nothing before", async () => {
    const { onOrder } = start({ usual: null, places: [] });
    expect(button()).toHaveAccessibleDescription("Add your address");
    await user.click(button());
    expect(onOrder).not.toHaveBeenCalled();
    const where = part("Where it goes");
    await waitFor(() => expect(where.getByLabelText("Street and number")).toHaveFocus());
    expect(where.getByText("Enter the street and the number.")).toBeVisible();
    await user.keyboard("Rua Nova 7");
    await user.type(where.getByLabelText("Postcode and town"), "1100-990 Lisbon");
    expect(button()).toHaveAccessibleDescription("Add your name and number");
    await user.type(where.getByLabelText("Your name"), "Ines Farrow");
    await user.type(where.getByLabelText("Phone"), "+351 210 555 078");
    await user.click(where.getByRole("checkbox", { name: "Leave it at the door" }));
    await user.type(where.getByLabelText(/Where exactly/), "on the bench");
    expect(button()).toHaveAccessibleDescription("Choose how you pay");
    await user.click(button());
    const card = part("How you pay").getByRole("radio", { name: /Card ending/ });
    expect(card).toHaveFocus();
    await user.click(card);
    await user.click(button());
    expect(onOrder.mock.calls[0]?.[0]).toMatchObject({
      place: { street: "Rua Nova 7", town: "1100-990 Lisbon" },
      name: "Ines Farrow",
      leaveAt: "on the bench",
    });
  });

  it("says how much is missing until it is brought, and lets it be collected", async () => {
    const { onOrder } = start({ lines: data.lines.slice(2, 3) });
    expect(button()).toHaveAccessibleDescription(
      "€9.80 more until we deliver. You can also collect it.",
    );
    await user.click(button());
    expect(onOrder).not.toHaveBeenCalled();
    await user.click(screen.getByRole("radio", { name: "I collect it" }));
    await later();
    await user.click(part("How you pay").getByRole("radio", { name: /Pay at the counter/ }));
    await user.click(button());
    expect(onOrder.mock.calls[0]?.[0]).toMatchObject({
      way: "collection",
      place: null,
      method: "counter",
      // Neither the way nor a tip for whoever would have brought it.
      tip: "0.00",
      total: "5.20",
    });
    // The number is only for a rider, as the page says beside it.
    expect(onOrder.mock.calls[0]?.[0]).not.toHaveProperty("phone");
    expect(await screen.findByText(/You can collect it at about 19:05/)).toBeVisible();
  });

  it("says when a chosen time has gone by, and offers the next", async () => {
    const onOrder = taking(done);
    const view = render(<FoodCheckout onOrder={onOrder} />);
    const when = part("When");
    await user.click(when.getByRole("radio", { name: "At a time of your choice" }));
    expect(button()).toHaveAccessibleDescription("Choose a time");
    await user.click(when.getByRole("radio", { name: "19:30" }));
    expect(button()).not.toHaveAccessibleDescription();
    view.rerender(<FoodCheckout onOrder={onOrder} at="2026-10-09T19:01:00+01:00" />);
    expect(when.getByRole("alert")).toHaveTextContent("19:30 can’t be done any more.");
    await user.click(button());
    expect(onOrder).not.toHaveBeenCalled();
    await user.click(when.getByRole("button", { name: "Take 20:00" }));
    await user.click(button());
    expect(onOrder.mock.calls[0]?.[0].time).toBe("2026-10-09T19:00:00.000Z");
  });

  it("says that the kitchen closes soon, and from when a closed one cooks", () => {
    const view = render(<FoodCheckout at="2026-10-09T21:50:00+01:00" />);
    const when = part("When");
    expect(when.getByText(/The kitchen closes at 22:00\./)).toBeVisible();
    view.rerender(<FoodCheckout at="2026-10-09T23:30:00+01:00" />);
    expect(when.getByText(/It cooks again from Saturday, 11:30\./)).toBeVisible();
    expect(when.getByText("at about Saturday, 12:10")).toBeVisible();
    view.rerender(<FoodCheckout hours={{ ...data.hours, week: {} }} />);
    expect(when.getByText(/closed for now\. Please ring us/)).toBeVisible();
    expect(button()).toHaveAccessibleDescription(/closed for now/);
  });

  it("asks which note there is change for, and asks again when it is too small", async () => {
    const { onOrder } = start();
    const pay = part("How you pay");
    await user.click(pay.getByRole("radio", { name: /Cash at the door/ }));
    const change = pay.getByRole("radiogroup", { name: "Do you need change?" });
    expect(within(change).getByRole("radio", { name: "I have it exactly" })).toBeChecked();
    await user.click(within(change).getByRole("radio", { name: "€40.00" }));
    await user.click(part("Tip for the rider").getByRole("radio", { name: /^15%/ }));
    await user.type(await ownTip(), "6");
    await user.tab();
    expect(button()).toHaveAccessibleDescription("Choose the note you pay with");
    await user.click(within(change).getByRole("radio", { name: "€50.00" }));
    await later();
    await user.click(button());
    expect(onOrder.mock.calls[0]?.[0]).toMatchObject({ method: "cash", changeFor: "50.00" });
  });

  it("reads out a new time only once it is more than five minutes off", async () => {
    const said = () =>
      Array.from(document.querySelectorAll("[role=status]"), (one) => one.textContent).join();
    const view = render(<FoodCheckout />);
    view.rerender(<FoodCheckout at="2026-10-09T18:50:00+01:00" />);
    expect(part("When").getByText("at about 19:30")).toBeVisible();
    await act(() => new Promise((ready) => setTimeout(ready, 300)));
    expect(said()).not.toContain("19:30");
    view.rerender(<FoodCheckout at="2026-10-09T18:55:00+01:00" />);
    await waitFor(() => expect(said()).toContain("The time has moved: at about 19:35 now."));
  });

  it("says how long the kitchen takes now, before anybody has ordered", async () => {
    const onOrder = taking({ ok: false, minutes: 65 }, done);
    start({ onOrder });
    await user.click(button());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The time has moved: at about 19:50 now.",
    );
    expect(part("When").getByText("at about 19:50")).toBeVisible();
    await user.click(button());
    expect(await screen.findByText(/It is with you at about 19:50/)).toBeVisible();
  });

  it("holds each part in a button that opens it", async () => {
    start();
    const row = part("Where it goes").getByRole("button", {
      name: "Where it goes Travessa do Moinho 4, 2nd floor",
    });
    await user.click(row);
    const sheet = await screen.findByRole("dialog", { name: "Where it goes" });
    await user.click(within(sheet).getByRole("radio", { name: /Work/ }));
    await user.click(within(sheet).getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(row).toHaveAccessibleName("Where it goes Rua da Palmeira 31");
  });

  it("says so when a part or a field can't be fetched, and tries again with the next press", async () => {
    const offline = () => {
      throw new Error("offline");
    };
    // It is said half a second later than it is shown, once more for who only hears the page.
    const isTold = () =>
      waitFor(() => expect(screen.getAllByText(data.labels.lost)).toHaveLength(2), {
        timeout: 4000,
      });
    vi.doMock("./food-checkout-sheet", offline);
    vi.doMock("./food-checkout-own-tip", offline);
    start();
    const row = part("When").getByRole("button", { name: /^When/ });
    await user.click(row);
    await isTold();
    expect(part("When").getByText(data.labels.lost)).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
    vi.doUnmock("./food-checkout-sheet");
    await user.click(row);
    expect(await screen.findByRole("dialog", {}, { timeout: 4000 })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), { timeout: 4000 });
    expect(part("When").queryByText(data.labels.lost)).toBeNull();

    const tip = part("Tip for the rider");
    await user.click(tip.getByRole("radio", { name: "Another sum" }));
    expect(await tip.findByText(data.labels.lost, {}, { timeout: 4000 })).toBeVisible();
    // No tip is given by somebody who couldn't say how much.
    expect(tip.getByRole("radio", { name: "No tip" })).toBeChecked();
    vi.doUnmock("./food-checkout-own-tip");
    await user.type(await ownTip(), "2");
    await user.tab();
    expect(button()).toHaveAccessibleName("Order, €40.20");
    expect(tip.queryByText(data.labels.lost)).toBeNull();
  });
});

describe("the sums", () => {
  const { lines, fees } = data;
  const by = { way: "delivery", fees, tip: noTip, currency: "EUR" } as const;

  it("lets a fee go from its sum on, and takes nothing off for a tip below nothing", () => {
    const many = lines.map((line) => ({ ...line, quantity: 3 }));
    expect(sumsOf(many, by).fees[0]).toMatchObject({ id: "delivery", isFree: true });
    expect(sumsOf(many, by).total).toBe("86.40");
    expect(sumsOf(lines, { ...by, tip: { amount: "-5" } }).total).toBe("38.20");
  });

  it("offers what people hand over, and never less than the sum", () => {
    expect(notesFor("35.20", [5, 10, 20, 50, 100], "EUR")).toEqual(["40.00", "50.00", "100.00"]);
    expect(notesFor("40.00", [5, 10, 20, 50, 100], "EUR")).toEqual(["50.00", "100.00"]);
  });

  it("offers quarters of an hour until the last order has come", () => {
    const { later, first } = timesFor(data.hours, 40, Date.parse("2026-10-09T21:02:00+01:00"));
    expect(new Date(first ?? 0).toISOString()).toBe("2026-10-09T20:45:00.000Z");
    expect(later[0]).toBe("2026-10-09T21:00:00.000Z");
    expect(later.at(-1)).toBe("2026-10-09T21:30:00.000Z");
  });

  it("ends the times of a kitchen that never closes", () => {
    const week = Object.fromEntries(
      [0, 1, 2, 3, 4, 5, 6].map((day) => [day, [{ start: "00:00", end: "00:00" }]]),
    );
    const { later } = timesFor({ ...data.hours, week }, 40, Date.parse("2026-10-09T21:02:00Z"));
    expect(later.length).toBeGreaterThan(20);
    expect(later.length).toBeLessThan(60);
  });
});
