// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { PayAnswer, PayCheck } from "glowyx-ui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type How, PaymentFailed, type PaymentFailedActions } from "./payment-failed";
import { PaymentFailedBar } from "./payment-failed-bar";
import * as data from "./payment-failed-data";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const { account, bill, labels } = data;
const until = "June 29, 2026";

testSectionContract(PaymentFailed, {
  level: 1,
  looks: [
    { account },
    { bill: { ...bill, status: "stopped", nextTry: null } },
    { bill: { ...bill, status: "checking" } },
    { bill: { ...bill, status: "paid" } },
    { bill: { ...bill, reason: "expired", card: { ...bill.card, expires: "2026-05" } as never } },
    { bill: { ...bill, reason: "confirm", card: null } },
    { bill: null },
  ],
  optional: { signIn: null },
  data,
  later: [
    // Only somebody who is signed in sees them.
    account.name,
    account.home.label,
    // For a link that has run out.
    data.signIn.label,
  ],
});

/** A promise that is settled by hand. */
function later<T>() {
  let resolve: (value: T) => void = () => {};
  let reject: (error: unknown) => void = () => {};
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
const actionsWith = (own: Partial<PaymentFailedActions> = {}): PaymentFailedActions => ({
  pay: vi.fn(async (_: How) => {}),
  check: vi.fn(async (): Promise<PayCheck> => "paid"),
  ...own,
});
const payButton = () => screen.getByRole("button", { name: "Pay $108.00" });
const title = () => screen.getByRole("heading", { level: 1 });

describe("the page", () => {
  it("says the sum, why, and until which day all goes on", () => {
    render(<PaymentFailed />);
    expect(title()).toHaveTextContent("We couldn’t charge $108.00");
    expect(screen.getByText(/Your bank said no to Visa, ending in 4242\. Call them/)).toBeVisible();
    expect(screen.getByText(`Everything keeps working until ${until}.`)).toBeVisible();
    cleanup();
    render(<PaymentFailed today="2026-06-29" />);
    expect(
      screen.getByText(`Today, ${until}, is the last day on which everything works.`),
    ).toBeVisible();
    cleanup();
    // The server hasn't stopped the plan yet: nothing here may promise a day that is over.
    render(<PaymentFailed today="2026-07-02" />);
    expect(screen.queryByText(/keeps working|is the last day/)).toBeNull();
  });

  it("shows nothing of the account to somebody who isn't signed in", () => {
    const { container } = render(<PaymentFailed />);
    expect(container).not.toHaveTextContent(account.name);
    expect(screen.queryByRole("link")).toBeNull();
    cleanup();
    render(<PaymentFailed account={account} />);
    expect(screen.getByText("For Harbour Studio")).toBeVisible();
    expect(screen.getByRole("link", { name: labels.billOf })).toHaveAttribute(
      "href",
      account.billHref,
    );
  });

  it("lists each try and what comes, in the order of the days", () => {
    render(<PaymentFailed />);
    const steps = within(screen.getByRole("list", { name: labels.course })).getAllByRole(
      "listitem",
    );
    expect(steps.map((step) => step.querySelector("time")?.textContent)).toEqual([
      "June 15, 2026",
      "June 18, 2026",
      "June 22, 2026",
      until,
    ]);
    expect(steps[1]).toHaveTextContent(/Failed.*Try number 2/);
    expect(steps[3]).toHaveTextContent(/To come.*The last day of the plan/);
  });

  it("offers a card that has run out no more, also when the bank gave another reason", () => {
    const old = { brand: "Visa", last4: "4242", expires: "2026-05" };
    render(<PaymentFailed bill={{ ...bill, card: old }} />);
    expect(screen.getByText(/Visa, ending in 4242 has run out\./)).toBeVisible();
    expect(screen.getByRole("radio", { name: /4242/ })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("radio", { name: /Another card/ })).toBeChecked();
  });

  it("asks for another card when the old one was taken away", async () => {
    const actions = actionsWith();
    render(<PaymentFailed bill={{ ...bill, card: null }} actions={actions} />);
    await userEvent.click(payButton());
    expect(actions.pay).toHaveBeenCalledWith("another");
  });

  it("asks nobody to try a card once more that was taken away", () => {
    for (const reason of ["confirm", "unknown"] as const) {
      render(<PaymentFailed bill={{ ...bill, card: null, reason }} />);
      expect(screen.queryByText(/with it once more|Try it once more/)).toBeNull();
      cleanup();
    }
  });
});

describe("paying", () => {
  it("pays once for two presses, and then says Paid with the focus on it", async () => {
    const answer = later<PayAnswer>();
    const actions = actionsWith({ pay: vi.fn(() => answer.promise) });
    render(<PaymentFailed actions={actions} />);
    await userEvent.dblClick(payButton());
    await userEvent.click(screen.getByRole("button", { name: /Pay/ }));
    expect(actions.pay).toHaveBeenCalledTimes(1);
    expect(actions.pay).toHaveBeenCalledWith("same");
    expect(screen.getByRole("radio", { name: /Another card/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await act(async () => answer.resolve(undefined));
    expect(title()).toHaveTextContent(/^Paid$/);
    expect(title()).toHaveFocus();
    expect(screen.getByText(/\$108\.00 went through/)).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("stays paid while the page around still has the old bill, and not for the next bill", async () => {
    const actions = actionsWith();
    const { rerender } = render(<PaymentFailed actions={actions} />);
    await userEvent.click(payButton());
    rerender(<PaymentFailed actions={actions} bill={{ ...bill }} />);
    expect(title()).toHaveTextContent("Paid");
    rerender(<PaymentFailed actions={actions} bill={{ ...bill, number: "TOL-0015" }} />);
    expect(title()).toHaveTextContent("We couldn’t charge $108.00");
    expect(payButton()).toBeEnabled();
  });

  it("says so when somebody else has paid meanwhile", async () => {
    const pay = async () => ({ status: "paid" as const, before: true as const });
    render(<PaymentFailed actions={actionsWith({ pay })} />);
    await userEvent.click(payButton());
    expect(title()).toHaveTextContent("Paid");
    expect(screen.getByText(/was paid already, so nothing was charged again/)).toBeVisible();
  });

  it("turns to Paid by itself when the page hears of it, and leaves the focus where somebody is", async () => {
    const page = (status: "open" | "paid") => (
      <>
        <button type="button">Elsewhere</button>
        <PaymentFailed bill={{ ...bill, status }} actions={actionsWith()} />
      </>
    );
    const { rerender } = render(page("open"));
    screen.getByRole("button", { name: "Elsewhere" }).focus();
    rerender(page("paid"));
    expect(title()).toHaveTextContent("Paid");
    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Paid");
    expect(screen.getByText(/is paid, and nothing is left to do/)).toBeVisible();
  });

  it("says why it was refused, and lets people try with another card", async () => {
    const pay = vi
      .fn<PaymentFailedActions["pay"]>()
      .mockResolvedValueOnce({ error: "Your bank said no again.", notCharged: true })
      .mockResolvedValueOnce(undefined);
    render(<PaymentFailed actions={actionsWith({ pay })} />);
    await userEvent.click(payButton());
    expect(await screen.findByText("Your bank said no again. Nothing was charged.")).toBeVisible();
    await userEvent.click(screen.getByRole("radio", { name: /Another card/ }));
    await userEvent.click(payButton());
    expect(pay).toHaveBeenLastCalledWith("another");
    expect(title()).toHaveTextContent("Paid");
  });

  it("never offers a second payment after a lost answer, but looks how the first one ended", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const actions = actionsWith({ pay: vi.fn(() => Promise.reject(new Error("No answer"))) });
    render(<PaymentFailed actions={actions} />);
    await userEvent.click(payButton());
    expect(screen.queryByRole("button", { name: /^Pay/ })).toBeNull();
    expect(screen.getByRole("radio", { name: /4242/ })).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(screen.getByRole("button", { name: labels.pay.check }));
    expect(actions.pay).toHaveBeenCalledTimes(1);
    expect(title()).toHaveTextContent("Paid");
    quiet.mockRestore();
  });

  it("offers no payment to somebody who opens the page again while one is under way", async () => {
    const actions = actionsWith({ check: vi.fn(async (): Promise<PayCheck> => "failed") });
    render(<PaymentFailed bill={{ ...bill, status: "checking" }} actions={actions} />);
    expect(title()).toHaveTextContent("A payment of $108.00 is under way");
    expect(screen.queryByText(/Your bank said no/)).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Pay/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: labels.pay.check }));
    expect(title()).toHaveTextContent("We couldn’t charge $108.00");
    // It is known now that nothing was paid.
    await userEvent.click(payButton());
    expect(actions.pay).toHaveBeenCalledTimes(1);
  });

  it("offers no payment while another window pays, also after one that was refused here", async () => {
    const actions = actionsWith({
      pay: vi.fn(async () => ({ error: "Your bank said no again." })),
      check: vi.fn(async (): Promise<PayCheck> => "failed"),
    });
    const page = (status: "open" | "checking") => (
      <PaymentFailed bill={{ ...bill, status }} actions={actions} />
    );
    const { rerender } = render(page("open"));
    await userEvent.click(payButton());
    expect(await screen.findByText("Your bank said no again.")).toBeVisible();
    rerender(page("checking"));
    expect(title()).toHaveTextContent("A payment of $108.00 is under way");
    expect(screen.queryByRole("button", { name: /^Pay/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: labels.pay.check }));
    // That was known only after the bill said so, and holds until it says something else.
    rerender(page("checking"));
    expect(payButton()).toBeEnabled();
  });

  it("doesn't forget a payment under way when the page shows another bill in between", async () => {
    const actions = actionsWith({ pay: vi.fn(() => new Promise<never>(() => {})) });
    const page = (shown: typeof bill | null) => <PaymentFailed bill={shown} actions={actions} />;
    const { rerender } = render(page(bill));
    await userEvent.click(payButton());
    for (const other of [null, { ...bill, number: "TOL-0015" }]) {
      rerender(page(other));
      rerender(page({ ...bill }));
      expect(screen.queryByRole("button", { name: /^Pay/ })).toBeNull();
    }
    await userEvent.click(screen.getByRole("button", { name: labels.pay.check }));
    expect(actions.pay).toHaveBeenCalledTimes(1);
    expect(title()).toHaveTextContent("Paid");
  });

  it("tells nobody to use another card while it isn't known how the payment ended", async () => {
    const pay = async () => ({ status: "unclear" as const });
    render(<PaymentFailed actions={actionsWith({ pay, check: async () => "failed" })} />);
    await userEvent.click(payButton());
    expect(title()).toHaveTextContent("A payment of $108.00 is under way");
    expect(screen.queryByText(/use another card/)).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: labels.pay.check }));
    expect(title()).toHaveTextContent("We couldn’t charge $108.00");
    expect(screen.getByText(/use another card/)).toBeVisible();
  });

  it("knows after a look that a plan had stopped before somebody paid", async () => {
    const late = { ...bill, status: "checking" as const, nextTry: null };
    render(<PaymentFailed bill={late} today="2026-07-02" actions={actionsWith()} />);
    await userEvent.click(screen.getByRole("button", { name: labels.pay.check }));
    expect(screen.getByText(labels.worksAgain)).toBeVisible();
  });

  it("keeps the fields of the provider while the page hears of the payment that began here", async () => {
    const answer = later<PayAnswer>();
    const actions = actionsWith({ pay: () => answer.promise });
    const fields = <div data-testid="fields" />;
    const page = (status: "open" | "checking") => (
      <PaymentFailed bill={{ ...bill, card: null, status }} actions={actions} cardFields={fields} />
    );
    const { rerender } = render(page("open"));
    const before = screen.getByTestId("fields");
    await userEvent.click(payButton());
    rerender(page("checking"));
    // A provider's frame that goes and comes back has lost the number, and the payment with it.
    expect(screen.getByTestId("fields")).toBe(before);
    await act(async () => answer.resolve({ error: "Your bank said no again." }));
    expect(title()).toHaveTextContent("We couldn’t charge $108.00");
    expect(payButton()).toBeEnabled();
  });

  it("says that everything works again after a plan had stopped", async () => {
    render(
      <PaymentFailed
        bill={{ ...bill, status: "stopped", nextTry: null }}
        actions={actionsWith()}
      />,
    );
    expect(title()).toHaveTextContent("The plan has stopped, and $108.00 is still open");
    expect(screen.getByText(/It ran until June 29, 2026\..*Nothing was deleted\./)).toBeVisible();
    await userEvent.click(payButton());
    expect(screen.getByText(labels.worksAgain)).toBeVisible();
  });

  it("never claims in the sample that something was paid", async () => {
    render(<PaymentFailed />);
    await userEvent.click(payButton());
    expect(await screen.findByText(labels.sample, {}, { timeout: 3000 })).toBeVisible();
    expect(screen.queryByText(/went through/)).toBeNull();
  });
});

describe("a link that has run out", () => {
  it("says nothing of the bill, and sends a new one to an address it doesn't name", async () => {
    const sendLink = vi.fn(async () => {});
    const { container } = render(<PaymentFailed bill={null} actions={actionsWith({ sendLink })} />);
    expect(title()).toHaveTextContent(labels.gone);
    expect(container).not.toHaveTextContent(/108|TOL|4242|Studio/);
    expect(screen.getByRole("link", { name: "Sign in and pay" })).toHaveAttribute(
      "href",
      "/sign-in",
    );
    await userEvent.click(screen.getByRole("button", { name: labels.sendLink }));
    expect(await screen.findByText(labels.linkSent)).toBeVisible();
  });

  it("always says a refusal in words", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const sendLink = vi
      .fn<NonNullable<PaymentFailedActions["sendLink"]>>()
      .mockResolvedValueOnce({ ok: false, retryAfter: 60 })
      .mockResolvedValueOnce({ ok: false, errors: { link: "This bill is no longer open." } })
      .mockRejectedValueOnce(new Error("No answer"));
    render(<PaymentFailed bill={null} actions={actionsWith({ sendLink })} />);
    for (const words of [labels.wait, "This bill is no longer open.", labels.offline]) {
      await userEvent.click(screen.getByRole("button", { name: labels.sendLink }));
      expect(await screen.findByText(words)).toBeVisible();
    }
    quiet.mockRestore();
  });

  it("has only the sign-in where no link can be sent", () => {
    render(<PaymentFailed bill={null} actions={actionsWith()} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("link", { name: "Sign in and pay" })).toBeVisible();
  });
});

describe("the bar", () => {
  const bar = () => screen.queryByRole("region", { name: labels.bar.name });

  it("is a region with the sum, the day and the way to pay, and no alert", () => {
    render(<PaymentFailedBar href="/pay" />);
    expect(bar()).toHaveTextContent(
      `The payment of $108.00 didn’t go through. Everything keeps working until ${until}.`,
    );
    expect(screen.getByRole("link", { name: "Pay now" })).toHaveAttribute("href", "/pay");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(bar()).toHaveAttribute("data-tone", "info");
  });

  it("tells those who can't pay who has been told, without the sum", () => {
    render(<PaymentFailedBar keeper="Ada Berg" />);
    expect(bar()).toHaveTextContent(/Ada Berg has been told\./);
    expect(bar()).not.toHaveTextContent("108");
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("stays closed for the day, and is back on the next one and for the next bill", async () => {
    const { unmount } = render(<PaymentFailedBar />);
    await userEvent.click(screen.getByRole("button", { name: labels.bar.close }));
    expect(bar()).toBeNull();
    unmount();
    const again = render(<PaymentFailedBar />);
    expect(bar()).toBeNull();
    again.rerender(<PaymentFailedBar today="2026-06-19" />);
    expect(bar()).not.toBeNull();
    again.rerender(<PaymentFailedBar bill={{ ...bill, number: "TOL-0015" }} />);
    expect(bar()).not.toBeNull();
  });

  it("is stronger in the last two days, and can't be closed on the last one or after it", () => {
    const { rerender } = render(<PaymentFailedBar today="2026-06-28" />);
    expect(bar()).toHaveAttribute("data-tone", "warning");
    expect(screen.getByRole("button", { name: labels.bar.close })).toBeVisible();
    rerender(<PaymentFailedBar today="2026-06-29" />);
    expect(bar()).toHaveTextContent(`Today, ${until}, is the last day`);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<PaymentFailedBar bill={{ ...bill, status: "stopped" }} today="2026-07-02" />);
    expect(bar()).toHaveTextContent(labels.bar.stopped);
    expect(bar()).not.toHaveTextContent("keeps working");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("is gone once it is paid, and while that is being found out", () => {
    const { rerender } = render(<PaymentFailedBar bill={{ ...bill, status: "paid" }} />);
    expect(bar()).toBeNull();
    rerender(<PaymentFailedBar bill={{ ...bill, status: "checking" }} />);
    expect(bar()).toBeNull();
    rerender(<PaymentFailedBar bill={null} />);
    expect(bar()).toBeNull();
  });
});
