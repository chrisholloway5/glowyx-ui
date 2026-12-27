import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MoneyProvider } from "../../hooks/use-money.js";
import {
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryNote,
  type OrderSummaryProps,
  OrderSummaryRow,
  type OrderSummaryRowOwnProps,
  OrderSummaryRows,
  OrderSummaryTotal,
} from "./order-summary.js";
// The summary fetches it after the page. Here it is ready, or a busy computer would load it within the test's wait.
import "./popover.js";

const delivery: OrderSummaryRowOwnProps = { label: "Delivery", value: "4.90" };

function Summary({
  row = delivery,
  locale = "en-IE",
  ...props
}: OrderSummaryProps & { row?: OrderSummaryRowOwnProps; locale?: string }) {
  return (
    <MoneyProvider currency="EUR" locale={locale}>
      <OrderSummary total="63.90" {...props}>
        <OrderSummaryHeader />
        <OrderSummaryRows>
          <OrderSummaryRow label="3 items" value="59.00" />
          <OrderSummaryRow {...row} />
        </OrderSummaryRows>
        <OrderSummaryTotal />
        <OrderSummaryNote>Delivered by Friday.</OrderSummaryNote>
      </OrderSummary>
    </MoneyProvider>
  );
}

const slot = (name: string) => document.querySelector(`[data-slot=order-summary-${name}]`);
const amountOf = (label: string) => screen.getByText(label).closest("div")?.querySelector("dd");

describe("OrderSummary", () => {
  const warn = vi.spyOn(console, "warn");
  beforeEach(() => {
    warn.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("is a section named by its heading, and its rows are a description list", () => {
    render(<Summary />);
    const section = screen.getByRole("region", { name: "Order summary" });
    expect(within(section).getByRole("heading", { level: 2 })).toHaveTextContent("Order summary");
    expect(screen.getByText("Delivery").tagName).toBe("DT");
    expect(screen.getByText("Delivery").closest("dl")).toBe(slot("rows"));
    expect(amountOf("Delivery")).toHaveTextContent("€4.90");
    expect(slot("total")).toHaveTextContent("€63.90");
  });

  it("has a name without a heading too, and needs no rows", () => {
    render(
      <MoneyProvider currency="EUR" locale="en-IE">
        <OrderSummary>
          <OrderSummaryTotal value="12.00" was="15.00" currencyCode tax="1.92" />
        </OrderSummary>
      </MoneyProvider>,
    );
    const section = screen.getByRole("region", { name: "Order summary" });
    expect(section).toHaveTextContent("EUR");
    expect(section).toHaveTextContent("€15.00");
    expect(section).toHaveTextContent("Including €1.92 tax");
  });

  it("warns once when the rows don't make the total", async () => {
    vi.useFakeTimers();
    const { rerender } = render(<Summary total="64.00" />);
    await act(() => vi.runAllTimersAsync());
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]?.[0]).toContain("make 63.90 EUR, and its total is 64.00");
    rerender(<Summary total="64.00" id="again" />);
    await act(() => vi.runAllTimersAsync());
    expect(warn).toHaveBeenCalledOnce();
  });

  it.each<[string, OrderSummaryRowOwnProps, string]>([
    ["they do", delivery, "63.90"],
    ["a discount has no minus", { label: "Off", value: 5.7, tone: "discount" }, "53.30"],
    ["a discount has one", { label: "Off", value: "-5.70", tone: "discount" }, "53.3"],
    ["a row isn't known yet", { label: "Delivery", pending: true }, "70"],
    ["a row has words", { label: "Delivery", children: "Collected" }, "59"],
    [
      "a break-down belongs to its row",
      { label: "VAT", value: 3, rows: [{ label: "7%", value: 3 }] },
      "62",
    ],
  ])("doesn't warn when %s", async (_, row, total) => {
    vi.useFakeTimers();
    render(<Summary row={row} total={total} />);
    await act(() => vi.runAllTimersAsync());
    expect(warn).not.toHaveBeenCalled();
  });

  it("says that an amount isn't known, and marks what the total is called by", () => {
    render(<Summary row={{ label: "Delivery", value: 0, pending: true }} />);
    expect(amountOf("Delivery")).toHaveTextContent(/^Worked out at the next step$/);
    expect(amountOf("Delivery")?.closest("[data-estimated]")).not.toBeNull();
    // Both are in the page, and CSS shows one.
    expect(slot("total")).toContainElement(screen.getByText("Estimated total"));
  });

  it("writes Free only where it is asked to", () => {
    const { rerender } = render(<Summary total="59" row={{ label: "Delivery", value: 0 }} />);
    expect(amountOf("Delivery")).toHaveTextContent("€0.00");
    rerender(<Summary total="59" row={{ label: "Delivery", value: "0.00", free: true }} />);
    expect(amountOf("Delivery")).toHaveTextContent("Free");
  });

  it("writes the minus of the language, for a discount and a refund", () => {
    render(
      <Summary locale="sv-SE" total="-5" row={{ label: "Off", value: "64", tone: "discount" }} />,
    );
    expect(amountOf("Off")?.textContent).toMatch(/^\u221264,00/);
    expect(slot("total-value")?.textContent).toMatch(/\u22125,00/);
  });

  it("keeps the old figures while busy, and says the new total once", async () => {
    const { rerender } = render(<Summary announce busy />);
    const section = screen.getByRole("region");
    expect(section).toHaveAttribute("aria-busy", "true");
    expect(slot("total")).toHaveTextContent("€63.90");
    expect(section.querySelector("[role=status]")).toBeEmptyDOMElement();
    rerender(<Summary announce total="68.90" row={{ ...delivery, value: "9.90" }} />);
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("The total is now €68.90"),
    );
    expect(section).not.toHaveAttribute("aria-busy");
  });

  it("folds to a bar whose name holds the total", async () => {
    const onOpenChange = vi.fn();
    render(<Summary collapsible="always" onOpenChange={onOpenChange} />);
    const bar = screen.getByRole("button", { name: /^Order summary ?, total €63\.90/ });
    expect(bar).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("region", { name: "Order summary" })).not.toHaveAttribute("data-open");
    await userEvent.click(bar);
    expect(bar).toHaveAttribute("aria-expanded", "true");
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("takes the bar's total from OrderSummaryTotal too", () => {
    render(
      <MoneyProvider currency="EUR" locale="en-IE">
        <OrderSummary collapsible="phone" open>
          <OrderSummaryHeader headingLevel={3}>Your order</OrderSummaryHeader>
          <OrderSummaryTotal value="12.00" />
        </OrderSummary>
      </MoneyProvider>,
    );
    expect(screen.getByRole("button", { name: /^Your order ?, total €12\.00/ })).toBeVisible();
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2);
  });

  it("opens a break-down and an explanation", async () => {
    render(
      <Summary
        total="77.77"
        row={{
          label: "VAT",
          value: "18.77",
          rows: [{ label: "7%", value: "2.80" }],
          hint: "It depends on the goods.",
        }}
      />,
    );
    const toggle = screen.getByRole("button", { name: "VAT" });
    expect(screen.queryByText("7%")).toBeNull();
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(amountOf("7%")).toHaveTextContent("€2.80");
    await userEvent.click(screen.getByRole("button", { name: "About VAT" }));
    expect(await screen.findByRole("dialog", { name: "About VAT" })).toHaveTextContent(
      "It depends on the goods.",
    );
  });

  it("is all there in the server's page", () => {
    const html = renderToString(<Summary collapsible="phone" variant="receipt" />);
    expect(html).toContain("€63.90");
    expect(html).toContain('aria-label="Order summary"');
  });
});
