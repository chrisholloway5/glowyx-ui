// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { CheckoutValues } from "glowyx-ui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { CheckoutSteps, type CheckoutStepsOrder, type CheckoutStepsProps } from "./checkout-steps";
import {
  addressIn,
  choiceIn,
  settledBy,
  sumsOf,
  valuesToSend,
  waysTo,
} from "./checkout-steps-answers";
import * as data from "./checkout-steps-data";
// The page fetches it once it stands. Here it is ready, so that it always comes at once, and never only on some computers.
import "./checkout-steps-choices";

afterEach(cleanup);
let page = 0;
beforeEach(() => {
  sessionStorage.clear();
  page += 1;
  history.replaceState(null, "", `/checkout-${page}`);
});

const { labels, ways, items } = data;
const ida: CheckoutValues = {
  email: "ida@example.com",
  "delivery.name": "Ida Berg",
  "delivery.line1": "Lindengasse 3",
  "delivery.postalCode": "1070",
  "delivery.city": "Vienna",
  "delivery.country": "AT",
};

testSectionContract(CheckoutSteps, {
  looks: [{ known: { ...ida, shipping: "noon" } }],
  optional: { help: null, terms: null, taxRate: null },
  data,
  level: 1,
  // The ways to pay come with a file of their own, right after the script. All the rest has to stay as it was sent.
  changing: "[data-slot=checkout-payment]",
  later: [
    // The ways of the other countries.
    ...textsIn(ways.slice(1)),
    // The shops come with the choice to collect it.
    ...textsIn(ways.map(({ places }) => places)),
    // The ways to pay belong to a later step, and are fetched once the page stands.
    ...textsIn(data.methods),
    data.timeZone,
  ],
});

const at = (country: string) => waysTo(ways, country);

describe("the answers", () => {
  it("has the ways of a country, or those for all the others", () => {
    expect(at("AT").places).toHaveLength(2);
    expect(at("DE").options.map(({ value }) => value)).toEqual(["standard", "express"]);
    expect(at("NL")).toBe(ways.at(-1));
    expect(waysTo([{ countries: ["AT"], options: [] }], "NL").options).toEqual([]);
  });

  it("begins at the first thing that isn't known", () => {
    const by = (values: CheckoutValues) => {
      const address = addressIn(values);
      const choice = choiceIn(values, at(address.country));
      return Object.keys(settledBy({ values, address, choice, method: null }, data.countries));
    };
    expect(by({ "delivery.country": "AT" })).toEqual([]);
    expect(by(ida)).toEqual(["contact"]);
    expect(by({ ...ida, shipping: "noon" })).toEqual(["contact", "delivery"]);
    // There is no such way to Germany.
    expect(by({ ...ida, shipping: "noon", "delivery.country": "DE" })).toEqual(["contact"]);
    expect(by({ ...ida, way: "pickup", pickup: "hafen" })).toEqual(["contact", "delivery"]);
    expect(by({ ...ida, way: "pickup" })).toEqual(["contact"]);
    // Half of an address, as a draft may have it, is asked for again.
    expect(by({ ...ida, email: "ida@" })).toEqual([]);
    expect(by({ ...ida, "delivery.postalCode": "" })).toEqual([]);
    expect(by({ ...ida, "billing.same": false, "billing.country": "AT" })).toEqual([]);
    // Nobody sends there.
    expect(by({ ...ida, "delivery.country": "US", "delivery.region": "NY" })).toEqual([]);
    // The only way is known, but nobody has seen yet what it costs.
    expect(by({ ...ida, "delivery.country": "NL" })).toEqual(["contact"]);
  });

  it("sends only what holds, with the address that counts", () => {
    const saved = [
      { id: "home", usual: true, address: { name: "Ida", line1: "Lindengasse 3", country: "AT" } },
    ];
    const typed = {
      ...ida,
      "delivery.line1": "Quay 2",
      way: "pickup",
      pickup: "hafen",
      news: true,
    };
    const [standard] = at("DE").options;
    expect(valuesToSend(typed, saved, { option: standard })).toEqual({
      email: ida.email,
      news: true,
      "delivery.saved": "home",
      "delivery.name": "Ida",
      "delivery.line1": "Lindengasse 3",
      "delivery.country": "AT",
      "billing.same": true,
      way: "ship",
      shipping: "standard",
    });
    const place = at("AT").places?.[1];
    const other = {
      ...typed,
      "billing.same": false,
      "billing.name": "Tom",
      "billing.country": "DE",
    };
    expect(valuesToSend({ ...other, shipping: "noon" }, [], { place })).toEqual({
      ...ida,
      news: true,
      "delivery.line1": "Quay 2",
      "billing.same": false,
      "billing.name": "Tom",
      "billing.country": "DE",
      way: "pickup",
      pickup: "hafen",
    });
  });

  it("says every choice of the sample, also a size that has no other name than itself", () => {
    expect(items.map(({ options }) => options?.Size)).toEqual(["M", "41"]);
    expect(items.flatMap(({ options }) => Object.values(options ?? {}))).not.toContain("");
  });

  it("adds up exactly, and knows no delivery before it is chosen", () => {
    const things = [
      { id: "a", name: "A", quantity: 3, price: "0.10" },
      { id: "b", name: "B", quantity: 1, price: "0.20" },
    ];
    expect(sumsOf(things, {}, "EUR")).toMatchObject({
      goods: "0.50",
      delivery: null,
      total: "0.50",
    });
    const [, noon] = at("AT").options;
    expect(sumsOf(things, { option: noon }, "EUR").total).toBe("13.00");
    const place = at("AT").places?.[0];
    expect(sumsOf(things, { place }, "EUR")).toMatchObject({ delivery: "0.00", total: "0.50" });
    // What is sold out by now isn't paid for.
    const gone = { id: "c", name: "C", quantity: 1, price: "48.00", unavailable: true };
    expect(sumsOf([...things, gone], {}, "EUR").total).toBe("0.50");
  });

  it("adds up in currencies without cents and with three digits", () => {
    const three = [{ id: "a", name: "A", quantity: 3, price: "1.255" }];
    const way = { value: "a", title: "A", arrives: "2026-01-14", price: "1.500" };
    expect(sumsOf(three, { option: way }, "KWD").total).toBe("5.265");
    const yen = [{ id: "a", name: "A", quantity: 3, price: "1200" }];
    expect(sumsOf(yen, { option: { ...way, price: "500" } }, "JPY").total).toBe("4100");
    const many = Array.from({ length: 1000 }, (_, i) => ({
      id: String(i),
      name: "A",
      quantity: 1,
      price: "0.10",
    }));
    expect(sumsOf(many, {}, "EUR").total).toBe("100.00");
  });

  it("takes off no more than the goods cost, and still asks for the delivery", () => {
    const things = [{ id: "a", name: "A", quantity: 1, price: "15.00" }];
    const [, noon] = at("AT").options;
    const by = (value: string) =>
      sumsOf(things, { option: noon }, "EUR", [{ label: "Voucher", value }]).total;
    expect(by("-4.00")).toBe("23.50");
    expect(by("-20.00")).toBe("12.50");
    expect(by("2.50")).toBe("30.00");
  });

  it("takes the address that is usual until another one is chosen", () => {
    const saved = [
      { id: "home", usual: true, address: { line1: "Lindengasse 3", country: "AT" } },
      { id: "work", address: { line1: "Hafen 1", country: "DE" } },
    ];
    expect(addressIn({}, saved).line1).toBe("Lindengasse 3");
    expect(addressIn({ "delivery.saved": "work" }, saved).country).toBe("DE");
    const own = { "delivery.saved": "another", "delivery.line1": "Quay 2" };
    expect(addressIn(own, saved).line1).toBe("Quay 2");
  });
});

const step = (name: string) => screen.getByRole("region", { name: new RegExp(`^\\d, ${name}`) });
const goOn = (name: string) =>
  within(step(name)).getByRole("button", { name: labels.next }) as HTMLButtonElement;
const isOpen = (name: string) => step(name).getAttribute("aria-current") === "step";

function show(props: Partial<CheckoutStepsProps> = {}) {
  const user = userEvent.setup();
  render(<CheckoutSteps {...props} />);
  return user;
}

describe("the steps", () => {
  it("say at the fields what is missing, with a button that is never out of use", async () => {
    const user = show();
    expect(goOn(labels.contact).disabled).toBe(false);
    await user.click(goOn(labels.contact));
    expect(await screen.findByText(labels.fields.emailMissing)).toBeDefined();
    expect(isOpen(labels.contact)).toBe(true);
  });

  it("fold to what was entered, and the focus goes to the next heading", async () => {
    const user = show({ known: ida });
    // Who is known begins at the delivery.
    expect(isOpen(labels.delivery)).toBe(true);
    expect(step(labels.contact).textContent).toContain("ida@example.com");
    expect(step(labels.contact).textContent).toContain("Lindengasse 3");
    await user.click(within(step(labels.delivery)).getByRole("radio", { name: /Before noon/ }));
    expect(screen.getAllByText("€251.50").length).toBeGreaterThan(0);
    await user.click(goOn(labels.delivery));
    await waitFor(() => expect(isOpen(labels.payment)).toBe(true));
    expect(document.activeElement?.textContent).toContain(labels.payment);
    expect(step(labels.delivery).textContent).toContain("Before noon");
    expect(location.search).toBe("?step=payment");
  });

  it("ask for a way to pay before they go on", async () => {
    const user = show({ known: { ...ida, shipping: "noon" } });
    expect(isOpen(labels.payment)).toBe(true);
    await screen.findByRole("radio", { name: /^Invoice/ });
    await user.click(goOn(labels.payment));
    expect(await screen.findByText(labels.methodMissing)).toBeDefined();
    await user.click(await screen.findByRole("radio", { name: /^Invoice/ }));
    await user.click(goOn(labels.payment));
    await waitFor(() => expect(isOpen(labels.check)).toBe(true));
    // Once at its own step, and once more in short.
    const check = step(labels.check).textContent;
    for (const word of ["Lindengasse 3", "Invoice", "14 January"]) expect(check).toContain(word);
  });

  it("have the shops to collect from", async () => {
    const user = show({ known: ida });
    const delivery = within(step(labels.delivery));
    await user.click(delivery.getByRole("radio", { name: labels.ways.pickup }));
    const [first] = at("AT").places ?? [];
    await user.click(await delivery.findByRole("radio", { name: new RegExp(`^${first?.name}`) }));
    await user.click(goOn(labels.delivery));
    await waitFor(() => expect(isOpen(labels.payment)).toBe(true));
    expect(step(labels.delivery).textContent).toContain(first?.name);
  });

  it("ask for the delivery again when the country is another, and say why", async () => {
    const user = show({
      known: { ...ida, shipping: "noon" },
      saved: [
        { id: "home", label: "Home", usual: true, address: { ...addressIn(ida) } },
        {
          id: "work",
          label: "Work",
          address: {
            name: "Ida",
            line1: "Hafen 1",
            city: "Kiel",
            postalCode: "24103",
            country: "DE",
          },
        },
      ],
    });
    await user.click(within(step(labels.contact)).getByRole("button", { name: /^Change/ }));
    await user.click(screen.getByRole("radio", { name: /Work/ }));
    // At once, and not only when they get there.
    expect(step(labels.delivery).textContent).toContain(labels.steps.error);
    expect(screen.queryByText("€251.50")).toBeNull();
    await user.click(goOn(labels.contact));
    await waitFor(() => expect(isOpen(labels.delivery)).toBe(true));
    expect(step(labels.delivery).textContent).toContain(labels.reopened("Germany"));
    await user.click(within(step(labels.delivery)).getByRole("radio", { name: /Express/ }));
    await user.click(goOn(labels.delivery));
    await waitFor(() => expect(isOpen(labels.payment)).toBe(true));
    expect(screen.queryByText(labels.reopened("Germany"))).toBeNull();
  });

  it("go back with the browser, and keep what was chosen", async () => {
    const user = show({ known: ida });
    await user.click(within(step(labels.delivery)).getByRole("radio", { name: /Before noon/ }));
    await user.click(goOn(labels.delivery));
    await waitFor(() => expect(isOpen(labels.payment)).toBe(true));
    await waitFor(() => expect(location.search).toBe("?step=payment"));
    act(() => history.back());
    await waitFor(() => expect(location.search).toBe("?step=delivery"));
    await waitFor(() => expect(isOpen(labels.delivery)).toBe(true));
    const noon = within(step(labels.delivery)).getByRole("radio", { name: /Before noon/ });
    expect(noon.getAttribute("aria-checked")).toBe("true");
  });

  it("don't follow an address that leads further than the answers", () => {
    history.replaceState(null, "", `/checkout-${page}?step=check`);
    show({ known: ida });
    expect(isOpen(labels.delivery)).toBe(true);
  });

  it("stay open with the reason when the server objects", async () => {
    const error = "We can't find this street.";
    const onStep = vi.fn(async () => ({ error }));
    const user = show({ known: ida, onStep });
    await user.click(within(step(labels.contact)).getByRole("button", { name: /^Change/ }));
    await user.click(goOn(labels.contact));
    expect(await screen.findByText(error)).toBeDefined();
    expect(isOpen(labels.contact)).toBe(true);
    expect(onStep).toHaveBeenCalledWith("contact", expect.objectContaining({ email: ida.email }));
  });
});

describe("the order", () => {
  const ready = { ...ida, shipping: "noon" };
  const toTheEnd = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(await screen.findByRole("radio", { name: /^Invoice/ }));
    await user.click(goOn(labels.payment));
    await waitFor(() => expect(isOpen(labels.check)).toBe(true));
    return screen.getByRole("button", { name: /^Place order/ });
  };

  it("has the sum of the button, and nothing of the payment but its kind", async () => {
    const onPlaceOrder = vi.fn(async () => ({ number: "77" }));
    const user = show({ known: ready, onPlaceOrder });
    const place = await toTheEnd(user);
    expect(place.textContent).toContain("€251.50");
    await user.click(place);
    const thanks = await screen.findByRole("heading", { name: labels.placed });
    expect(document.activeElement).toBe(thanks);
    expect(screen.getByText(/Its number is 77/).textContent).toContain("ida@example.com");
    expect(onPlaceOrder).toHaveBeenCalledWith({
      id: expect.any(String),
      amount: "251.50",
      values: expect.objectContaining({ email: "ida@example.com", shipping: "noon" }),
      method: "invoice",
    });
    // What was typed is forgotten, and it never held anything of the payment.
    expect(JSON.stringify({ ...sessionStorage })).not.toMatch(/ida@|invoice|card/);
  });

  it("neither keeps nor hands on what is typed into fields of the payment", async () => {
    const onPlaceOrder = vi.fn(async (_order: CheckoutStepsOrder) => ({ number: "78" }));
    const user = show({
      known: ida,
      onPlaceOrder,
      payment: <input aria-label="Number" name="number" autoComplete="cc-number" />,
    });
    await user.click(within(step(labels.delivery)).getByRole("radio", { name: /Before noon/ }));
    await user.click(goOn(labels.delivery));
    await user.click(await screen.findByRole("radio", { name: /^Card/ }));
    await user.type(await screen.findByLabelText("Number"), "4000123412341234");
    await user.click(goOn(labels.payment));
    await waitFor(() => expect(isOpen(labels.check)).toBe(true));
    // Longer than the draft waits before it writes.
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 1000)));
    expect(JSON.stringify({ ...sessionStorage })).toContain("noon");
    expect(JSON.stringify({ ...sessionStorage })).not.toMatch(/4000|number|card/i);
    await user.click(screen.getByRole("button", { name: /^Place order/ }));
    await waitFor(() => expect(onPlaceOrder).toHaveBeenCalled());
    const [order] = onPlaceOrder.mock.calls[0] ?? [];
    expect(order?.method).toBe("card");
    expect(JSON.stringify(order)).not.toMatch(/4000|"number"/);
  });

  it("leads back to the payment when that is refused", async () => {
    const error = "Your bank said no.";
    const user = show({
      known: ready,
      onPlaceOrder: async () => ({ error, notCharged: true }),
    });
    await user.click(await toTheEnd(user));
    expect((await screen.findAllByText(new RegExp(error))).length).toBeGreaterThan(0);
    expect(step(labels.payment).textContent).toContain(labels.steps.error);
    expect(step(labels.contact).textContent).toContain("ida@example.com");
    await user.click(within(step(labels.payment)).getByRole("button", { name: /^Change/ }));
    await waitFor(() => expect(isOpen(labels.payment)).toBe(true));
  });

  it("counts the pieces of the cart, whatever is in it", () => {
    show({ items: items.map((item) => ({ ...item, quantity: 2 })), taxRate: null });
    expect(screen.getAllByText("4 things").length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain("tax");
  });
});

const wait = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));
const known = { ...ida, shipping: "noon" };
const opened = () =>
  [labels.contact, labels.delivery, labels.payment, labels.check].find((name) => isOpen(name));
const field = (name: string) =>
  within(step(labels.contact)).getByRole("textbox", { name }) as HTMLInputElement;
const change = (name: string) => within(step(name)).getByRole("button", { name: /^Change/ });
const main = () => document.querySelector("[data-slot=checkout-main]")?.textContent;
const total = () => document.querySelector("[data-slot=order-summary-total]")?.textContent;

/** To the last button, by invoice. */
async function toTheButton(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("radio", { name: /^Invoice/ }));
  await user.click(goOn(labels.payment));
  await waitFor(() => expect(isOpen(labels.check)).toBe(true));
  return screen.getByRole("button", { name: /^Place order/ });
}

describe("what isn't there any more", () => {
  it("lets people go on where there is one way only", async () => {
    const user = show({
      known: { ...ida, "delivery.country": "NL", "delivery.postalCode": "1011 AB" },
    });
    expect(opened()).toBe(labels.delivery);
    expect(total()).toContain("€253.90");
    await user.click(goOn(labels.delivery));
    await waitFor(() => expect(opened()).toBe(labels.payment));
  });

  it("asks again after a reload for what was only half typed", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<CheckoutSteps />);
    await user.type(field("Email"), "ida@");
    await user.type(field("Full name"), "Ida");
    await user.type(field("Street and number"), "Lindengasse 3");
    await user.type(field("Town"), "Vienna");
    unmount();
    render(<CheckoutSteps />);
    await waitFor(() => expect(field("Town").value).toBe("Vienna"));
    expect(opened()).toBe(labels.contact);
  });

  it("doesn't show the next buyer at the same computer what the first one typed", async () => {
    const user = userEvent.setup();
    const at = { "delivery.country": "AT" };
    const { unmount } = render(<CheckoutSteps known={{ ...at, email: "ida@example.com" }} />);
    await user.type(field("Street and number"), "Lindengasse 3");
    unmount();
    const { unmount: leave } = render(
      <CheckoutSteps known={{ ...at, email: "tom@example.com" }} />,
    );
    await wait(50);
    expect(field("Street and number").value).toBe("");
    leave();
    // The first one still has it.
    render(<CheckoutSteps known={{ ...at, email: "ida@example.com" }} />);
    await waitFor(() => expect(field("Street and number").value).toBe("Lindengasse 3"));
  });

  it("asks for the delivery again when its price has changed, and says why", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<CheckoutSteps known={known} />);
    await toTheButton(user);
    const dearer = ways.map((one) => ({
      ...one,
      options: one.options.map((option) => ({ ...option, price: "19.00" })),
    }));
    rerender(<CheckoutSteps known={known} ways={dearer} />);
    await waitFor(() => expect(opened()).toBe(labels.delivery));
    expect(step(labels.delivery).textContent).toContain(labels.moved);
    await user.click(goOn(labels.delivery));
    await waitFor(() => expect(opened()).toBe(labels.check));
    expect(screen.getByRole("button", { name: "Place order, €258.00" })).toBeDefined();
  });

  it("asks for a way to pay again when that isn't offered any more", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<CheckoutSteps known={known} />);
    await toTheButton(user);
    rerender(<CheckoutSteps known={known} methods={data.methods.slice(0, 2)} />);
    await waitFor(() => expect(opened()).toBe(labels.payment));
  });

  it("takes no known address in a country where it doesn't send", async () => {
    const there = { name: "Ida", line1: "1 Main St", city: "Troy", region: "NY" };
    const address = { ...there, postalCode: "12180", country: "US" };
    const user = show({
      known: { email: "ida@example.com" },
      saved: [{ id: "us", usual: true, address }],
    });
    expect(opened()).toBe(labels.contact);
    await user.click(goOn(labels.contact));
    expect(await screen.findByText(labels.notThere("United States"))).toBeDefined();
    expect(opened()).toBe(labels.contact);
  });

  it("goes to what is missing when an address leads too far", async () => {
    const user = show({ known });
    await user.click(change(labels.contact));
    await user.type(field("Email"), "x");
    act(() => {
      history.pushState(null, "", `/checkout-${page}?step=check`);
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await waitFor(() => expect(location.search).toBe("?step=check"));
    expect(opened()).toBe(labels.contact);
  });

  it("counts nothing that is sold out by now, and shows it", () => {
    const [coat, shoe] = items;
    if (!coat || !shoe) throw new Error("There are no samples");
    show({ items: [coat, { ...shoe, unavailable: true, note: "Sold out", taxRate: 20 } as never] });
    expect(total()).toContain("€129.00");
    expect(screen.getAllByText("1 thing").length).toBeGreaterThan(0);
    expect(screen.getAllByText(labels.line.notCounted).length).toBeGreaterThan(0);
    // A line of the cart has more than an element of the page may have.
    const line = document.querySelector("[data-slot=cart-line][data-status=unavailable]");
    expect(line?.getAttributeNames().sort()).toEqual(
      ["class", "data-density", "data-readonly", "data-slot", "data-status"].sort(),
    );
  });

  it("has nothing to order in an empty cart, and a way back to it", () => {
    show({ known, items: items.map((item) => ({ ...item, unavailable: true })) });
    expect(screen.getByRole("heading", { name: labels.nothing })).toBeDefined();
    expect(screen.getByText(labels.nothingNote)).toBeDefined();
    expect(screen.getByRole("link", { name: labels.toCart }).getAttribute("href")).toBe("/cart");
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("the sums of the server", () => {
  const amounts = { goods: "239.00", delivery: "12.50", total: "274.65", tax: "0.00" };
  const onTop = { ...amounts, extras: [{ label: "Sales tax", value: "23.15" }] };

  it("takes off what the cart takes off", () => {
    show({ known, extras: [{ label: "Discount, WINTER", value: "-23.90" }] });
    expect(screen.getAllByText("Discount, WINTER").length).toBeGreaterThan(0);
    expect(total()).toContain("€227.60");
  });

  it("stand in place of its own until something else is chosen", async () => {
    const onStep = vi.fn(async () => ({ amounts: onTop }));
    const user = show({ known, onStep });
    const button = await toTheButton(user);
    expect(button.textContent).toContain("€274.65");
    expect(screen.getAllByText("Sales tax").length).toBeGreaterThan(0);
    expect(total()).toContain(labels.summary.total);
    // Nobody has worked it out for the other way yet.
    await user.click(change(labels.delivery));
    await user.click(within(step(labels.delivery)).getByRole("radio", { name: /Standard/ }));
    expect(total()).toContain(labels.summary.totalSoFar);
    expect(screen.queryByText("Sales tax")).toBeNull();
    expect(onStep).toHaveBeenCalledWith("payment", expect.objectContaining({ way: "ship" }));
  });

  it("come with a refusal: the button says the new one, and a second press orders", async () => {
    const error = "Tax was missing in the sum.";
    const onPlaceOrder = vi.fn(async ({ amount }: CheckoutStepsOrder) =>
      amount === onTop.total ? { number: "5" } : { error, step: "check" as const, amounts: onTop },
    );
    const user = show({ known, onPlaceOrder });
    await user.click(await toTheButton(user));
    expect(await screen.findByText(new RegExp(error))).toBeDefined();
    // It isn't the payment that was refused.
    expect(step(labels.payment).textContent).not.toContain(labels.steps.error);
    // A press right after a new sum was meant for the old one.
    await wait(600);
    await user.click(screen.getByRole("button", { name: "Place order, €274.65" }));
    expect(await screen.findByRole("heading", { name: labels.placed })).toBeDefined();
    const [first, second] = onPlaceOrder.mock.calls.map(([{ id }]) => id);
    expect(second).not.toBe(first);
  });
});

describe("an order in doubt", () => {
  const lost = () => Promise.reject(new Error("The line broke"));
  const quiet = () => vi.spyOn(console, "error").mockImplementation(() => {});
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps its id over a reload, says so, and forgets it once there is an answer", async () => {
    quiet();
    const ids: string[] = [];
    let answer: () => Promise<{ number: string }> = lost;
    const onPlaceOrder = ({ id }: CheckoutStepsOrder) => {
      ids.push(id);
      return answer();
    };
    const user = userEvent.setup();
    const { unmount } = render(<CheckoutSteps {...{ known, onPlaceOrder }} />);
    await user.click(await toTheButton(user));
    expect(await screen.findByText(new RegExp(labels.place.unclear))).toBeDefined();
    // Only its id is kept, and that before the answer.
    expect(JSON.stringify({ ...sessionStorage })).toContain(ids[0]);
    unmount();
    history.replaceState(null, "", `/checkout-${page}`);

    render(<CheckoutSteps {...{ known, onPlaceOrder }} />);
    expect(await screen.findByText(labels.open)).toBeDefined();
    answer = async () => ({ number: "77" });
    await user.click(await toTheButton(user));
    expect(await screen.findByText(/Its number is 77/)).toBeDefined();
    expect(ids).toEqual([ids[0], ids[0]]);
    expect(sessionStorage).toHaveLength(0);
  });

  it("asks by itself after a reload how it ended", async () => {
    sessionStorage.setItem("checkout-ida@example.com-open-order", "the-id");
    const onCheckOrder = vi.fn(async () => ({ number: "78" }));
    // The server has emptied the cart by then.
    show({ known, items: [], onPlaceOrder: lost, onCheckOrder });
    expect(await screen.findByRole("heading", { name: labels.placed })).toBeDefined();
    expect(screen.getByText(/Its number is 78/).textContent).toContain("ida@example.com");
    expect(onCheckOrder).toHaveBeenCalledWith("the-id");
    expect(sessionStorage).toHaveLength(0);
  });

  it("lets people ask again while nobody knows, and go on when it wasn't placed", async () => {
    sessionStorage.setItem("checkout-ida@example.com-open-order", "the-id");
    const answers = [{ status: "unclear" as const }, { error: "It never came." }];
    const onCheckOrder = vi.fn(async () => answers.shift());
    const user = show({ known, onPlaceOrder: lost, onCheckOrder });
    await user.click(await screen.findByRole("button", { name: labels.place.check }));
    // Why, too: nobody has pressed the button here that says it else.
    expect(await screen.findByText("It never came.")).toBeDefined();
    expect(screen.queryByText(labels.open)).toBeNull();
    expect(screen.queryByRole("button", { name: labels.place.check })).toBeNull();
    expect(onCheckOrder).toHaveBeenCalledTimes(2);
    expect(opened()).toBe(labels.payment);
    expect(sessionStorage).toHaveLength(0);
  });

  it("asks at the button too, when the bank has still to say yes", async () => {
    const onCheckOrder = vi.fn(async (_: string) => ({ number: "79" }));
    const onPlaceOrder = vi.fn(async (_: CheckoutStepsOrder) => ({ status: "confirm" as const }));
    const user = show({ known, onPlaceOrder, onCheckOrder });
    await user.click(await toTheButton(user));
    expect(await screen.findByText(labels.place.confirm)).toBeDefined();
    await user.click(screen.getByRole("button", { name: labels.place.check }));
    expect(await screen.findByText(/Its number is 79/)).toBeDefined();
    expect(onCheckOrder.mock.calls[0]?.[0]).toBe(onPlaceOrder.mock.calls[0]?.[0].id);
  });

  it("keeps its id also when the page learns only then who is ordering", async () => {
    quiet();
    const answers = [{ status: "unclear" as const }, { number: "81" }];
    const onCheckOrder = vi.fn(async (_: string) => answers.shift());
    const onPlaceOrder = vi.fn((_: CheckoutStepsOrder) => lost());
    const user = userEvent.setup();
    const { rerender } = render(<CheckoutSteps {...{ known, onPlaceOrder, onCheckOrder }} />);
    await user.click(await toTheButton(user));
    await screen.findByText(new RegExp(labels.place.unclear));
    const account = { ...known, email: "ida@work.example" };
    rerender(<CheckoutSteps {...{ known: account, onPlaceOrder, onCheckOrder }} />);
    const check = () => screen.getByRole("button", { name: labels.place.check, hidden: true });
    await act(async () => check().click());
    // It is kept for a reload under the new name, and not left behind for the next buyer.
    const { id } = onPlaceOrder.mock.calls[0]?.[0] ?? {};
    expect({ ...sessionStorage }).toEqual({ "checkout-ida@work.example-open-order": id });
    await act(async () => check().click());
    expect(await screen.findByText(/Its number is 81/)).toBeDefined();
    expect(onCheckOrder.mock.calls).toEqual([[id], [id]]);
    expect(onPlaceOrder).toHaveBeenCalledOnce();
    expect(sessionStorage).toHaveLength(0);
  });

  it("is sent once, however often and wherever people press while it is on its way", async () => {
    let answer: (value: { error: string }) => void = () => {};
    const onPlaceOrder = vi.fn(
      () =>
        new Promise<{ error: string }>((resolve) => {
          answer = resolve;
        }),
    );
    const user = show({ known, onPlaceOrder });
    await user.dblClick(await toTheButton(user));
    await user.click(change(labels.payment));
    await user.click(goOn(labels.payment));
    await waitFor(() => expect(opened()).toBe(labels.check));
    await user.click(screen.getByRole("button", { name: /^Place order/ }));
    expect(onPlaceOrder).toHaveBeenCalledTimes(1);
    await act(async () => answer({ error: "Your bank said no." }));
    expect(screen.getAllByText(/Your bank said no/).length).toBeGreaterThan(0);
  });

  it("isn't pretended while the page has no server", async () => {
    const user = show({ known });
    await user.click(await toTheButton(user));
    expect(await screen.findByRole("heading", { name: labels.sample }, { timeout: 3000 })).toBe(
      document.activeElement,
    );
    expect(main()).toContain(labels.sampleNote);
    expect(main()).not.toMatch(/Thank you|receipt/);
  });

  it("hands over where it goes when a known address was left as it is", async () => {
    const onPlaceOrder = vi.fn(async (_: CheckoutStepsOrder) => ({ number: "80" }));
    const address = { ...addressIn(ida) };
    const user = show({
      known: { email: "ida@example.com", shipping: "noon" },
      saved: [{ id: "home", usual: true, address }],
      onPlaceOrder,
    });
    await user.click(await toTheButton(user));
    await screen.findByRole("heading", { name: labels.placed });
    expect(onPlaceOrder.mock.calls[0]?.[0].values).toMatchObject({
      "delivery.saved": "home",
      "delivery.line1": "Lindengasse 3",
      "delivery.country": "AT",
      way: "ship",
    });
  });
});

describe("the ways to pay without a network", () => {
  // Last in this file: from a `doMock` on vitest answers each fetch itself, on a busy computer after seconds.
  it("say so when the ways to pay can't be fetched, and fetch them again when asked to", async () => {
    const fetched = () =>
      act(async () => void (await import("./checkout-steps-choices").catch(() => {})));
    vi.doMock("./checkout-steps-choices", () => {
      throw new Error("offline");
    });
    // It counts from the first fetch after it.
    await fetched();
    const user = show({ known: { ...ida, shipping: "noon" } });
    await fetched();
    expect(await screen.findByText(labels.choiceLost)).toBeDefined();
    // Nobody gets past a choice that isn't there.
    await user.click(goOn(labels.payment));
    expect(await screen.findByText(labels.notYet)).toBeDefined();
    expect(isOpen(labels.payment)).toBe(true);
    vi.doUnmock("./checkout-steps-choices");
    await fetched();
    await user.click(screen.getByRole("button", { name: labels.again }));
    await fetched();
    await user.click(await screen.findByRole("radio", { name: /^Invoice/ }));
    expect(screen.queryByText(labels.choiceLost)).toBeNull();
    await user.click(goOn(labels.payment));
    await waitFor(() => expect(isOpen(labels.check)).toBe(true));
  });
});
