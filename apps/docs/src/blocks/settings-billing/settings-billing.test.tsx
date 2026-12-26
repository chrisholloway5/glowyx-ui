// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { multiplyMoney } from "glowyx-ui";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type BillingActions, SettingsBilling } from "./settings-billing";
import * as data from "./settings-billing-data";

afterEach(cleanup);

const { labels, subscription, billTo } = data;
const failed = {
  ...subscription,
  status: "failed" as const,
  until: "2026-06-29",
  failed: { amount: "108.00", date: "2026-06-15", reason: "The card has run out." },
};
const ending = { ...subscription, status: "ending" as const, next: null, until: "2026-07-15" };

testSectionContract(SettingsBilling, {
  landmark: "none",
  level: 2,
  looks: [
    { subscription: { ...subscription, status: "trial", until: "2026-07-15" } },
    { subscription: failed },
    { subscription: ending },
    { subscription: { ...subscription, status: "free", next: null }, payment: null, bills: [] },
    { payment: { kind: "bill", days: 30 }, usage: null },
    { locked: { reason: "Ada Berg looks after the bills." } },
    { loading: true },
  ],
  data,
  addresses: ["plan", "card", "bill-to", "usage", "bills"],
});

const actionsWith = (own: Partial<BillingActions> = {}): BillingActions => ({
  replaceCard: vi.fn(async () => {}),
  saveBillTo: vi.fn(async () => {}),
  keepPlan: vi.fn(async () => {}),
  ...own,
});
const button = (name: string) => screen.getByRole("button", { name });

describe("the next payment", () => {
  it("is what the seats cost in the sample, and what the bills say", () => {
    const { seatPrice, seats, currency, next } = subscription;
    expect(next?.amount).toBe(multiplyMoney(seatPrice, seats, currency));
    expect(new Set(data.bills.map(({ amount }) => amount))).toEqual(new Set([next?.amount]));
    render(<SettingsBilling />);
    const sum = screen.getByText("on July 15, 2026").parentElement;
    expect(sum).toHaveTextContent("$108.00 on July 15, 2026");
    expect(screen.getByText(/9 people at \$12\.00 a month\. Tax isn’t included\./)).toBeVisible();
  });

  it("is written with the tax and in the currency that the server gives", () => {
    const euro = {
      ...subscription,
      period: "year" as const,
      seatPrice: "142.80",
      currency: "EUR",
      tax: "Incl. 19% VAT.",
      next: { amount: "1285.20", date: "2027-01-14" },
    };
    render(<SettingsBilling subscription={euro} locale="en-GB" />);
    expect(screen.getByText("€1,285.20")).toBeInTheDocument();
    expect(screen.getByText(/9 people at €142\.80 a year\. Incl\. 19% VAT\./)).toBeInTheDocument();
  });
});

describe("a payment that didn't go through", () => {
  it("says why, until when all goes on, and how to mend it", async () => {
    const actions = actionsWith();
    render(<SettingsBilling subscription={failed} actions={actions} />);
    expect(screen.getByText(labels.failed("$108.00", "June 15, 2026"))).toBeInTheDocument();
    expect(
      screen.getByText(/The card has run out\. Everything goes on until June 29/),
    ).toBeVisible();
    await userEvent.click(
      screen.getAllByRole("button", { name: labels.replace })[0] as HTMLElement,
    );
    expect(actions.replaceCard).toHaveBeenCalled();
  });
});

describe("a plan that was cancelled", () => {
  it("can be kept, and then says what is charged next", async () => {
    const next = { amount: "108.00", date: "2026-07-15" };
    const keepPlan = async () => ({ ok: true as const, data: { next } });
    render(<SettingsBilling subscription={ending} actions={actionsWith({ keepPlan })} />);
    expect(screen.getByText(labels.nothing)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: labels.cancel })).toBeNull();
    await userEvent.click(button(labels.keep));
    expect(await screen.findByText(labels.isKept)).toBeInTheDocument();
    expect(screen.getByText("on July 15, 2026")).toBeInTheDocument();
    expect(screen.queryByText(labels.ending("July 15, 2026"))).toBeNull();
  });

  it("promises no sum that the server hasn't said", async () => {
    render(<SettingsBilling subscription={ending} actions={actionsWith()} />);
    await userEvent.click(button(labels.keep));
    expect(await screen.findByText(labels.isKept)).toBeInTheDocument();
    expect(screen.queryByText(labels.nothing)).toBeNull();
    expect(screen.queryByText(labels.next)).toBeNull();
  });

  it("says so when no answer comes, without a promise", async () => {
    const keepPlan = async () => {
      throw new Error("offline");
    };
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<SettingsBilling subscription={ending} actions={actionsWith({ keepPlan })} />);
    await userEvent.click(button(labels.keep));
    expect(await screen.findByText(labels.offline)).toBeInTheDocument();
    expect(screen.getByText(labels.ending("July 15, 2026"))).toBeInTheDocument();
  });
});

describe("the card", () => {
  it("warns when it runs out before the next payment, and not in that very month", () => {
    const card = { kind: "card", brand: "visa", last4: "4242", expires: "2026-06" } as const;
    const { rerender } = render(<SettingsBilling payment={card} />);
    expect(screen.getByText(labels.tooEarly)).toBeInTheDocument();
    rerender(<SettingsBilling payment={{ ...card, expires: "2026-07" }} />);
    expect(screen.queryByText(labels.tooEarly)).toBeNull();
  });
});

describe("who gets the bill", () => {
  it("is changed in place, and the focus goes back", async () => {
    const user = userEvent.setup();
    const actions = actionsWith();
    render(<SettingsBilling actions={actions} />);
    await user.click(button(labels.changeBillTo));
    const company = screen.getByRole("textbox", { name: labels.company });
    expect(company).toHaveFocus();
    await user.type(screen.getByRole("textbox", { name: labels.taxNumber }), "GB 123 4567 89");
    await user.click(button(labels.form.save));
    await waitFor(() => expect(button(labels.changeBillTo)).toHaveFocus());
    expect(actions.saveBillTo).toHaveBeenCalledWith(
      { ...billTo, taxNumber: "GB 123 4567 89" },
      expect.anything(),
    );
    expect(screen.getByText("GB 123 4567 89")).toBeInTheDocument();
    expect(screen.getByText(labels.billToSaved)).toBeInTheDocument();
  });

  it("keeps what was typed when the server says no", async () => {
    const user = userEvent.setup();
    const saveBillTo: BillingActions["saveBillTo"] = async () => ({
      ok: false,
      errors: { taxNumber: "This number isn’t known in the register." },
    });
    render(<SettingsBilling actions={actionsWith({ saveBillTo })} />);
    await user.click(button(labels.changeBillTo));
    const field = screen.getByRole("textbox", { name: labels.taxNumber });
    await user.type(field, "GB 1");
    await user.click(button(labels.form.save));
    expect(await screen.findByText("This number isn’t known in the register.")).toBeInTheDocument();
    expect(field).toHaveValue("GB 1");
  });
});

describe("whoever may not see it", () => {
  it("reads whom to ask, and neither sums nor bills", () => {
    render(<SettingsBilling locked={{ reason: "Ada Berg looks after the bills." }} />);
    expect(screen.getByText("Ada Berg looks after the bills.")).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("108");
    expect(document.body).not.toHaveTextContent("4242");
  });
});

it("names each download, and leads to cancelling with a link", () => {
  render(<SettingsBilling />);
  expect(
    screen.getByRole("link", { name: labels.downloadOf("TOL-0014", "June 15, 2026") }),
  ).toHaveAttribute("href", "#TOL-0014");
  expect(screen.getByRole("link", { name: labels.cancel })).toHaveClass("text-foreground");
});
