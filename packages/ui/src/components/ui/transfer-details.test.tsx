import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as qr from "../../lib/qr-encode.js";
import {
  TransferDetails,
  type TransferDetailsProps,
  TransferDetailsRow,
} from "./transfer-details.js";

function Transfer(props: Partial<TransferDetailsProps>) {
  return (
    <TransferDetails
      name="Lindenhof Garden Supplies"
      iban="de89370400440532013000"
      amount="1064.90"
      currency="EUR"
      locale="en-IE"
      reference="Order 20417"
      {...props}
    />
  );
}

const encoded = vi.spyOn(qr, "encodeQr");
/** The lines of the code that was drawn last. */
const lines = () => encoded.mock.lastCall?.[0].split("\n");
const image = () => screen.queryByRole("img");
const message = () => document.querySelector("[data-slot=transfer-details-status]");
const copied = () => navigator.clipboard.readText();
const row = (label: string) =>
  screen.getByText(label, { selector: "dt" }).closest("[data-slot=transfer-details-row]");

afterEach(() => {
  encoded.mockClear();
});

describe("TransferDetails", () => {
  it("is a named group with a list of labels and values", () => {
    render(<Transfer bank="Commerzbank" bic="COBADEFFXXX" due="2027-06-14" />);
    expect(screen.getByRole("group", { name: "Bank transfer details" })).toBeInTheDocument();
    expect(row("Amount")).toHaveTextContent("€1,064.90");
    expect(row("IBAN")).toHaveTextContent("DE89 3704 0044 0532 0130 00");
    expect(row("Bank")).toHaveTextContent("Commerzbank");
    expect(row("Reference")).toHaveTextContent("We find your payment by it.");
    expect(row("Pay by")).toHaveTextContent("14 June 2027");
    // A day is not a thing to paste into a bank's field.
    expect(row("Pay by")?.querySelector("button")).toBeNull();
  });

  it("copies the IBAN without spaces and the reference as it is", async () => {
    const user = userEvent.setup();
    render(<Transfer />);
    await user.click(screen.getByRole("button", { name: "Copy the IBAN" }));
    expect(await copied()).toBe("DE89370400440532013000");
    await user.click(screen.getByRole("button", { name: "Copy the reference" }));
    expect(await copied()).toBe("Order 20417");
  });

  it.each([
    ["en-IE", "EUR", "1064.90"],
    ["de-DE", "EUR", "1064,90"],
    ["ar-EG", "EUR", "1064.90"],
    ["ja-JP", "JPY", "1065"],
  ])("copies the amount as a bank's field takes it: %s %s", async (locale, currency, text) => {
    const user = userEvent.setup();
    render(<Transfer locale={locale} currency={currency} />);
    await user.click(screen.getByRole("button", { name: "Copy the amount" }));
    expect(await copied()).toBe(text);
  });

  it("copies the bare value of a row, where it is given", async () => {
    const user = userEvent.setup();
    render(
      <Transfer
        iban={undefined}
        currency="GBP"
        rows={[
          { label: "Sort code", value: "12-34-56", copy: "123456" },
          { label: "Account type", value: "Business", copy: false },
        ]}
      >
        <TransferDetailsRow label="Purpose" value="GDDS" hint="Some banks ask for it." />
      </Transfer>,
    );
    await user.click(screen.getByRole("button", { name: "Copy the sort code" }));
    expect(await copied()).toBe("123456");
    expect(screen.queryByRole("button", { name: "Copy the account type" })).toBeNull();
    expect(row("Purpose")).toHaveTextContent("Some banks ask for it.");
  });
});

describe("its code", () => {
  it("is an image of what the rows say", () => {
    render(<Transfer bic="COBADEFFXXX" />);
    expect(image()).toHaveAccessibleName(
      "Code for your bank's app: €1,064.90 to Lindenhof Garden Supplies",
    );
    expect(lines()).toEqual([
      ...["BCD", "002", "1", "SCT", "COBADEFFXXX", "Lindenhof Garden Supplies"],
      ...["DE89370400440532013000", "EUR1064.90", "", "", "Order 20417"],
    ]);
  });

  it("carries a creditor reference in its own line", () => {
    render(<Transfer reference="RF18 5390 0754 7034" />);
    expect(lines()?.slice(8)).toEqual(["", "RF18539007547034"]);
  });

  it("isn't drawn for another currency, without an IBAN, or when nobody wants it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Transfer currency="GBP" />);
    expect(image()).toBeNull();
    rerender(<Transfer iban={undefined} />);
    expect(image()).toBeNull();
    rerender(<Transfer code="none" />);
    expect(image()).toBeNull();
    expect(screen.queryByRole("button", { name: "Show the code to scan" })).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("is left out for a wrong IBAN, which still shows as it was given, and a warning says why", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Transfer iban="DE88 3704 0044 0532 0130 00" />);
    expect(image()).toBeNull();
    expect(row("IBAN")).toHaveTextContent("DE88 3704 0044 0532 0130 00");
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("isn't an IBAN"));
    warn.mockRestore();
  });

  it("can be a drawing of your own", () => {
    render(<Transfer currency="CHF" code={<svg role="img" aria-label="Swiss payment code" />} />);
    expect(image()).toHaveAccessibleName("Swiss payment code");
  });

  it("opens with a button where there is no room for it", async () => {
    render(<Transfer />);
    const button = screen.getByRole("button", { name: "Show the code to scan" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(button);
    expect(screen.getByRole("button", { name: "Hide the code" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });
});

describe("its status", () => {
  it("asks for the rest once too little has come, in the code too", async () => {
    const user = userEvent.setup();
    render(<Transfer status="short" received="1000" />);
    expect(message()).toHaveTextContent("€1,000.00 has arrived. €64.90 is still missing.");
    expect(row("Still to pay")).toHaveTextContent("€64.90");
    expect(lines()?.[7]).toBe("EUR64.90");
    await user.click(screen.getByRole("button", { name: "Copy the amount" }));
    expect(await copied()).toBe("64.90");
  });

  it.each(["expired", "received"] as const)("has nothing to copy or scan once %s", (status) => {
    const { rerender } = render(<Transfer due="2027-06-14" />);
    screen.getByRole("button", { name: "Copy the IBAN" }).focus();
    rerender(<Transfer due="2027-06-14" status={status} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(image()).toBeNull();
    expect(screen.queryByText("Pay by")).toBeNull();
    expect(row("Amount")).toHaveTextContent("€1,064.90");
    expect(screen.getByRole("group")).toHaveFocus();
  });

  it("says in the same live region when it changes", () => {
    const { rerender } = render(<Transfer />);
    const region = message();
    expect(region).toHaveAttribute("role", "status");
    expect(region).toHaveTextContent("We are waiting for your transfer.");
    rerender(<Transfer status="received" />);
    expect(message()).toBe(region);
    expect(region).toHaveTextContent("€1,064.90 has arrived. Thank you.");
  });
});
