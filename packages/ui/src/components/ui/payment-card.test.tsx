import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { PaymentCard, PaymentCardNumber } from "./payment-card.js";

const slot = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot=payment-card-${name}]`);
const groups = () =>
  [...document.querySelectorAll("[data-slot=payment-card-digits]")].map((each) => each.textContent);
const image = () => screen.getByRole("img");

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("PaymentCard", () => {
  it("is one image whose name says all of it", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <PaymentCard
        ref={ref}
        className="mine"
        label="Debit card"
        issuer="Fjord Bank"
        last4="4242"
        name="Mara Klein"
        expires="2999-04"
        status="frozen"
      />,
    );
    expect(screen.getAllByRole("img")).toEqual([ref.current]);
    expect(image()).toHaveAccessibleName(
      "Debit card, Fjord Bank, ending in 4242, Mara Klein, expires 04/2999, frozen",
    );
    expect(image()).toHaveClass("mine");
    expect(slot("month")).toHaveTextContent("04/99");
    await expectNoA11yViolations(container);
  });

  it("cuts a longer number to its last four, and warns without repeating it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(<PaymentCard last4="4111 1111 1111 9876" />);
    expect(image()).toHaveAccessibleName("Card, ending in 9876");
    expect(container.innerHTML).not.toContain("1111");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("last four");
    expect(warn.mock.calls[0]?.[0]).not.toMatch(/9876|1111/);
  });

  it("groups the digits as cards of their length do", () => {
    const { rerender } = render(<PaymentCard last4="4242" />);
    expect(groups()).toEqual(["••••", "••••", "••••", "4242"]);
    rerender(<PaymentCard last4="0005" numberLength={15} />);
    expect(groups()).toEqual(["••••", "••••••", "•0005"]);
    rerender(<PaymentCard last4="0005" numberLength={19} />);
    expect(groups()).toEqual(["••••", "••••", "••••", "•••0", "005"]);
    rerender(<PaymentCard last4="0005" grouping="6-4" />);
    expect(groups()).toEqual(["••••••", "0005"]);
    rerender(<PaymentCard last4="42" />);
    expect(groups().at(-1)).toBe("••42");
  });

  it("keeps its digits and its month from left to right", () => {
    render(
      <div dir="rtl">
        <PaymentCard last4="4242" name="مريم" expires={{ month: 4, year: 99 }} />
      </div>,
    );
    expect(slot("number")).toHaveAttribute("dir", "ltr");
    expect(slot("month")).toHaveAttribute("dir", "ltr");
    expect(slot("month")).toHaveTextContent("04/99");
    expect(slot("name")).not.toHaveClass("uppercase");
  });

  it("is good to the last day of its month, and expires after it", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 3, 30, 23, 59, 30));
    render(<PaymentCard last4="4242" expires="2027-04" />);
    expect(image()).toHaveAttribute("data-status", "active");
    act(() => vi.advanceTimersByTime(60_000));
    expect(image()).toHaveAttribute("data-status", "expired");
    expect(image()).toHaveAccessibleName(/, expired$/);
    expect(slot("status")).toHaveTextContent("Expired");
  });

  it("says nothing on a server about a day it can't know, unless it is told", () => {
    expect(renderToString(<PaymentCard last4="4242" expires="2020-01" />)).toContain(
      'data-status="active"',
    );
    expect(
      renderToString(<PaymentCard last4="4242" expires="2020-01" now="2026-12-24T10:00Z" />),
    ).toContain('data-status="expired"');
  });

  it("leaves a date out that isn't one", () => {
    render(<PaymentCard last4="4242" expires="soon" />);
    expect(slot("date")).toBeNull();
    expect(image()).toHaveAccessibleName("Card, ending in 4242");
  });

  it("turns only with onSideChange, and hides the far side", async () => {
    const user = userEvent.setup();
    const onSideChange = vi.fn();
    const { rerender } = render(<PaymentCard last4="4242" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(slot("back")).toBeNull();
    rerender(<PaymentCard last4="4242" onSideChange={onSideChange} />);
    const button = screen.getByRole("button", { name: "Card, ending in 4242" });
    expect(button).toHaveAccessibleDescription("Show the back");
    expect(button).not.toHaveAttribute("aria-pressed");
    expect(slot("back")).toHaveClass("invisible");
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onSideChange).toHaveBeenCalledWith("back");
    expect(button).toHaveAccessibleDescription("Show the front");
    expect(slot("back")).not.toHaveClass("invisible");
    expect(slot("front")).toHaveClass("invisible");
    expect(button).toHaveFocus();
  });

  it("stays on the side that its owner says", async () => {
    const user = userEvent.setup();
    render(<PaymentCard last4="4242" side="back" onSideChange={() => {}} backText="Call us" />);
    await user.click(screen.getByRole("button"));
    expect(slot("front")).toHaveClass("invisible");
    expect(slot("back-text")).toHaveTextContent("Call us");
  });

  it("lets a screen reader have the words on the back", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<PaymentCard last4="4242" side="back" backText="Write to us." />);
    expect(image()).toHaveAccessibleDescription("Write to us.");
    rerender(
      <PaymentCard key="turns" last4="4242" onSideChange={() => {}} backText="Write to us." />,
    );
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await user.click(screen.getByRole("button"));
    expect(screen.getByRole("status")).toHaveTextContent("Write to us.");
    await user.click(screen.getByRole("button"));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("says that it loads, and nothing of the card", () => {
    render(<PaymentCard last4="" status="loading" onSideChange={() => {}} />);
    expect(image()).toHaveAccessibleName("Loading card");
    expect(image()).toHaveAttribute("aria-busy", "true");
    expect(groups()).toEqual([]);
  });
});

describe("PaymentCardNumber", () => {
  it("stands in a line of text", () => {
    render(<PaymentCardNumber last4="4242" short label="endet auf 4242" />);
    expect(screen.getByRole("img", { name: "endet auf 4242" })).toHaveTextContent("••••4242");
  });
});
