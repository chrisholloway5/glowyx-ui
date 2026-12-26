import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  PaymentSchedule,
  type PaymentScheduleProps,
  PaymentScheduleTeaser,
  type PaymentScheduleTeaserProps,
} from "./payment-schedule.js";

const NOW = "2027-02-15T12:00:00Z";

const draw = (props: PaymentScheduleProps) =>
  render(<PaymentSchedule currency="EUR" locale="en-US" now={NOW} timeZone="UTC" {...props} />);
const drawTeaser = (props: Partial<PaymentScheduleTeaserProps>) =>
  render(
    <PaymentScheduleTeaser
      currency="EUR"
      locale="en-US"
      amount="100.00"
      parts={3}
      fees={0}
      {...props}
    />,
  );

const items = () =>
  within(screen.getByRole("list", { name: "Payments" }))
    .getAllByRole("listitem")
    .map(({ textContent }) => textContent?.replace(/\s+/g, " ").trim());
const statuses = () =>
  [...document.querySelectorAll("[data-slot=payment-schedule-item]")].map((item) =>
    item.getAttribute("data-status"),
  );
const nextMarks = () =>
  [...document.querySelectorAll("[data-slot=payment-schedule-mark]")].map((mark) =>
    mark.hasAttribute("data-next"),
  );

// What is shown depends on the reader's clock, which these tests leave alone: the days are far off.
describe("PaymentSchedule", () => {
  it("splits a total into parts that add up to it", () => {
    draw({ total: "100.00", parts: 3, start: "2099-03-02" });
    expect(items()).toEqual([
      "Mar 2, 2099 €33.34 Upcoming",
      "Apr 2, 2099 €33.33 Upcoming",
      "May 2, 2099 €33.33 Upcoming",
    ]);
    expect(screen.getByText("Total").closest("p")).toHaveTextContent("Total €100.00");
  });

  it("counts each month from the first day, so that a February moves nothing", () => {
    draw({ total: 90, parts: 3, start: "2099-01-31" });
    const days = [...document.querySelectorAll("time")].map((time) => time.dateTime);
    expect(days).toEqual(["2099-01-31", "2099-02-28", "2099-03-31"]);
  });

  it("goes on by weeks and by days", () => {
    const { rerender } = draw({ total: 90, parts: 3, start: "2099-12-24", every: "week" });
    const days = () => [...document.querySelectorAll("time")].map((time) => time.dateTime);
    expect(days()).toEqual(["2099-12-24", "2099-12-31", "2100-01-07"]);
    rerender(
      <PaymentSchedule
        currency="EUR"
        total={90}
        parts={3}
        start="2099-12-24"
        every={{ days: 30 }}
      />,
    );
    expect(days()).toEqual(["2099-12-24", "2100-01-23", "2100-02-22"]);
  });

  it("doesn't take a past day for paid", () => {
    draw({
      payments: [
        { at: "2020-01-02", amount: 10 },
        { at: "2099-01-02", amount: 10 },
      ],
    });
    expect(statuses()).toEqual([null, "upcoming"]);
    expect(items()[0]).toBe("Jan 2, 2020 €10.00");
    expect(nextMarks()).toEqual([false, true]);
  });

  it("says in words what was paid and what is late, and marks the next one", () => {
    draw({
      payments: [
        { at: "2027-01-02", amount: 10, status: "paid" },
        { at: "2027-02-02", amount: 10, status: "late" },
        { at: "2027-03-02", amount: 10, status: "due" },
        { at: "2027-04-02", amount: 10, status: "upcoming" },
      ],
    });
    expect(items()).toEqual([
      "Jan 2, 2027 €10.00 Paid",
      "Feb 2, 2027 €10.00 Late",
      "Mar 2, 2027 €10.00 Due",
      "Apr 2, 2027 €10.00 Upcoming",
    ]);
    expect(nextMarks()).toEqual([false, false, true, false]);
  });

  it("writes no total for renewals, and the one it is given", () => {
    const payments = [
      { at: "2099-01-02", amount: 10 },
      { at: "2099-02-02", amount: 10 },
    ];
    const { unmount } = draw({ payments });
    expect(screen.queryByText("Total")).toBeNull();
    unmount();
    draw({ payments, total: 20 });
    expect(screen.getByText("Total").closest("p")).toHaveTextContent("Total €20.00");
  });

  it("states the whole cost when there are fees, without being asked", () => {
    draw({
      payments: [
        { at: "2099-01-02", amount: "0.10" },
        { at: "2099-02-02", amount: "0.20" },
      ],
      fees: "0.05",
    });
    expect(screen.getByText("Total").closest("p")).toHaveTextContent(
      "Total, including €0.05 in fees €0.30",
    );
  });

  it("says that there are no fees when it knows", () => {
    draw({ total: 100, parts: 2, start: "2099-01-02", fees: 0 });
    expect(screen.getByText("Total").closest("p")).toHaveTextContent("Total, no fees €100.00");
  });

  it("is a sentence for one payment, and nothing for none", () => {
    const { container, rerender } = draw({ payments: [{ at: "2099-01-02", amount: 100 }] });
    expect(screen.queryByRole("list")).toBeNull();
    expect(container).toHaveTextContent("One payment of €100.00 on Jan 2, 2099");
    rerender(<PaymentSchedule currency="EUR" payments={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("is a table with heads when it is asked to, and with more than twelve payments", () => {
    const { unmount } = draw({
      variant: "table",
      total: 100,
      payments: [
        { at: "2027-01-02", amount: 30, label: "Deposit", status: "paid" },
        { at: "2099-02-02", amount: 70, label: "The rest" },
      ],
    });
    const table = screen.getByRole("table", { name: "Payments" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map(({ textContent }) => textContent),
    ).toEqual(["Payment", "Day", "Status", "Amount"]);
    expect(within(table).getAllByRole("row")[1]).toHaveTextContent("DepositJan 2, 2027Paid€30.00");
    expect(within(table).getAllByRole("row")[3]).toHaveTextContent("Total€100.00");
    unmount();
    draw({ total: 120, parts: 13, start: "2099-01-02" });
    expect(screen.getAllByRole("row")).toHaveLength(15);
  });

  it("begins today when no day is given, and leaves the days out until it knows it", () => {
    const html = renderToString(<PaymentSchedule currency="EUR" total={90} parts={3} />);
    expect(html).toContain("€30.00");
    expect(html).not.toContain("<time");
    expect(html).toContain('data-status="due"');
    const withNow = renderToString(
      <PaymentSchedule currency="EUR" total={90} parts={3} now={NOW} timeZone="UTC" />,
    );
    expect(withNow).toContain("Feb 15, 2027");
    draw({ total: 90, parts: 3 });
    expect(statuses()).toEqual(["due", "upcoming", "upcoming"]);
  });

  it("keeps the place of what only the calendar can say", () => {
    const table = renderToString(
      <PaymentSchedule
        currency="EUR"
        variant="table"
        payments={[
          { at: "2099-01-02", amount: 10 },
          { at: "2099-02-02", amount: 10, status: "paid" },
        ]}
      />,
    );
    expect(table.match(/class="invisible">Upcoming</g)).toHaveLength(1);
    draw({ variant: "table", total: 20, parts: 2, start: "2099-01-02" });
    expect(document.querySelector("[data-slot=payment-schedule-place]")).toBeNull();
  });

  it("takes its words and the page's language", () => {
    draw({
      total: 100,
      parts: 2,
      start: "2099-03-02",
      locale: "de-DE",
      fees: 0,
      labels: { list: "Raten", upcoming: "Offen", total: "Summe", noFees: "ohne Gebühren" },
    });
    const list = screen.getByRole("list", { name: "Raten" });
    expect(within(list).getAllByRole("listitem")[0]).toHaveTextContent("02.03.2099 50,00 € Offen");
    expect(screen.getByText("Summe").closest("p")).toHaveTextContent("ohne Gebühren");
  });
});

describe("PaymentScheduleTeaser", () => {
  const line = () =>
    document.querySelector("[data-slot=payment-schedule-teaser-text]")?.textContent;

  it("says so when the parts aren't equal", () => {
    drawTeaser({});
    expect(line()).toBe("3 payments: first €33.34, then 2 × €33.33");
  });

  it("is short when they are, and right when more than one is larger", () => {
    const { unmount } = drawTeaser({ amount: 99 });
    expect(line()).toBe("3 payments of €33.00");
    unmount();
    drawTeaser({ amount: "100.01" });
    expect(line()).toBe("3 payments: first 2 × €33.34, then €33.33");
  });

  it("speaks of one payment as of one", () => {
    drawTeaser({ parts: 1 });
    expect(line()).toBe("1 payment of €100.00");
  });

  it("puts the fees into the parts, and the whole cost beside them", () => {
    drawTeaser({ amount: 99, fees: 3 });
    expect(line()).toBe("3 payments of €34.00, €102.00 in all, with €3.00 in fees");
  });

  it("explains itself behind a button, and gives the focus back", async () => {
    drawTeaser({ fees: 2, children: <a href="/terms">The terms</a>, provider: "Paid to the shop" });
    const button = screen.getByRole("button", { name: "How it works" });
    await userEvent.click(button);
    const popup = await screen.findByRole("dialog", { name: "Pay in 3 parts" });
    expect(popup).toHaveTextContent("Price€100.00Fees€2.00You pay in all€102.00");
    expect(popup).toHaveTextContent("One payment each month, the first when you order.");
    expect(within(popup).getByRole("link", { name: "The terms" })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(button).toHaveFocus());
  });
});
