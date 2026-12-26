import { act, render, screen, within } from "@testing-library/react";
import { type ComponentProps, createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import { MoneyProvider } from "../../hooks/use-money.js";
import {
  Invoice,
  InvoiceFacts,
  type InvoiceFactsProps,
  InvoiceHeader,
  type InvoiceLine,
  InvoiceLines,
  InvoiceNotes,
  InvoiceParties,
  InvoiceParty,
  InvoicePayment,
  type InvoiceProps,
  InvoiceTaxes,
  type InvoiceTaxesProps,
  InvoiceTotals,
  type InvoiceTotalsProps,
} from "./invoice.js";

const film: InvoiceLine = {
  description: "Printed film",
  quantity: 3.5,
  unit: "m",
  unitPrice: "42.00",
  total: "147.00",
};
const fitting: InvoiceLine = { description: "Fitting", quantity: 1, total: "180.00" };

interface Parts {
  facts?: InvoiceFactsProps;
  lines?: ComponentProps<typeof InvoiceLines>;
  taxes?: InvoiceTaxesProps;
  totals?: InvoiceTotalsProps;
}

function bill({ facts, lines, taxes, totals }: Parts = {}, props: Partial<InvoiceProps> = {}) {
  return (
    <Invoice number="2027-014" currency="EUR" locale="en-IE" {...props}>
      <InvoiceHeader>Harbour Studio</InvoiceHeader>
      {facts && <InvoiceFacts {...facts} />}
      {lines && <InvoiceLines {...lines} />}
      {taxes && <InvoiceTaxes {...taxes} />}
      {totals && <InvoiceTotals {...totals} />}
    </Invoice>
  );
}

const slot = (name: string) => document.querySelector(`[data-slot=${name}]`);
const slots = (name: string) => [...document.querySelectorAll(`[data-slot=${name}]`)];
const texts = (name: string) => slots(name).map((each) => each.textContent);

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("Invoice", () => {
  it("is an article named by what it is and its number", () => {
    render(bill());
    const article = screen.getByRole("article", { name: "Invoice 2027-014" });
    expect(article).toHaveAttribute("lang", "en-IE");
    expect(article).toHaveAttribute("dir", "ltr");
    expect(within(article).getByRole("heading", { level: 2, name: "Invoice" })).toBeVisible();
    expect(slot("invoice-number")).toHaveTextContent("2027-014");
    expect(slot("invoice-status")).toBeNull();
  });

  it("is a draft without a number, and says so once", () => {
    render(bill({}, { number: null }));
    expect(screen.getByRole("article", { name: "Invoice, Draft" })).toBeVisible();
    expect(screen.getAllByText("Draft")).toHaveLength(1);
    expect(slot("invoice-number")).toBeNull();
  });

  it("isn't called a draft where another status is given without a number", () => {
    render(bill({}, { number: "", kind: "receipt", status: "paid" }));
    expect(screen.getByRole("article", { name: "Receipt, Paid" })).toBeVisible();
    expect(screen.queryByText("Draft")).toBeNull();
  });

  it.each([
    ["overdue", "Overdue"],
    ["void", "Void"],
    ["refunded", "Refunded"],
  ] as const)("says %s in a word", (status, word) => {
    render(bill({}, { status }));
    expect(slot("invoice-status")).toHaveTextContent(word);
  });

  it("has a word across the sheet only when it is void, hidden from screen readers", () => {
    const { rerender } = render(bill({}, { status: "overdue" }));
    expect(slot("invoice-watermark")).toBeNull();
    rerender(bill({}, { status: "void" }));
    expect(slot("invoice-watermark")).toHaveAttribute("aria-hidden", "true");
    expect(slot("invoice-watermark")).toHaveTextContent("Void");
  });

  it("writes a long word across the sheet smaller", () => {
    const { rerender } = render(bill({}, { status: "void" }));
    const size = () =>
      Number(slot("invoice-watermark")?.querySelector("text")?.getAttribute("font-size"));
    const short = size();
    rerender(bill({}, { status: "void", labels: { statuses: { void: "Storniert" } } }));
    expect(size()).toBeLessThan(short);
    rerender(bill({}, { status: "void", labels: { statuses: { void: "" } } }));
    expect(size()).toBe(short);
  });

  it("keeps its own language and currency inside other providers", () => {
    render(
      <MoneyProvider currency="USD" locale="de-DE" trimZeros>
        <DateSettingsProvider locale="fr-FR" timeZone="Pacific/Auckland">
          {bill({
            facts: { issued: "2027-01-06" },
            lines: { lines: [{ ...film, total: "1147.00" }] },
          })}
        </DateSettingsProvider>
      </MoneyProvider>,
    );
    expect(slot("invoice-fact-value")).toHaveTextContent(/^6 January 2027$/);
    expect(screen.getByRole("cell", { name: "€1,147.00" })).toBeVisible();
  });

  it("is in English without a locale, whatever the visitor speaks", () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("de-DE");
    render(bill({ facts: { issued: "2027-01-06" } }, { locale: undefined }));
    expect(slot("invoice-fact-value")).toHaveTextContent("January 6, 2027");
    expect(slot("invoice")).toHaveAttribute("lang", "en");
  });

  it("takes some of the words, and the rest stay English", () => {
    render(
      bill(
        { lines: { lines: [fitting] } },
        {
          kind: "credit-note",
          status: "refunded",
          labels: { kinds: { "credit-note": "Gutschrift" }, amount: "Betrag" },
        },
      ),
    );
    expect(screen.getByRole("article", { name: "Gutschrift 2027-014" })).toBeVisible();
    expect(slot("invoice-status")).toHaveTextContent("Refunded");
    expect(texts("invoice-column")).toEqual(["Description", "Quantity", "Betrag"]);
  });

  it("is written from right to left in a language that is", () => {
    render(bill({}, { locale: "ar-EG" }));
    expect(slot("invoice")).toHaveAttribute("dir", "rtl");
    expect(slot("invoice")).toHaveAttribute("lang", "ar-EG");
  });

  it("puts the titles of its parts one level below its own", () => {
    render(
      <Invoice number="1" currency="EUR" headingLevel={3}>
        <InvoiceHeader />
        <InvoiceParties>
          <InvoiceParty title="Billed to" />
        </InvoiceParties>
        <InvoicePayment />
        <InvoiceNotes title="Terms">None.</InvoiceNotes>
      </Invoice>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Invoice" })).toBeVisible();
    for (const name of ["Billed to", "Payment", "Terms"]) {
      expect(screen.getByRole("heading", { level: 4, name })).toBeVisible();
    }
    expect(slot("invoice-sender")).toBeNull();
  });

  it("hands ref, className and other props to its element, as do its parts", () => {
    const ref = createRef<HTMLElement>();
    const table = createRef<HTMLElement>();
    render(
      bill({ lines: { lines: [film], ref: table, className: "mine", id: "lines" } }, {
        ref,
        className: "max-w-full",
        "aria-label": "Your bill",
      } as Partial<InvoiceProps>),
    );
    expect(ref.current).toBe(screen.getByRole("article", { name: "Your bill" }));
    expect(ref.current).toHaveClass("max-w-full");
    expect(ref.current).not.toHaveClass("max-w-[210mm]");
    expect(table.current?.tagName).toBe("TABLE");
    expect(table.current).toHaveClass("mine");
    expect(table.current).toHaveAttribute("id", "lines");
    expect(table.current).toHaveAttribute("data-slot", "invoice-lines");
  });

  it("says where a part belongs that stands alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<InvoiceTotals total="1.00" />)).toThrow(
      "Glowyx UI: InvoiceTotals must stand inside Invoice.",
    );
  });
});

describe("InvoiceParty", () => {
  it("writes the address in the bill's language, and its country only abroad", () => {
    const address = {
      name: "Café Morgen",
      line1: "Badenerstrasse 97",
      city: "Zürich",
      country: "CH",
    };
    const party = (from: string) => (
      <Invoice number="1" currency="CHF" locale="de-CH">
        <InvoiceParty title="An" address={address} from={from} taxId="CHE-123" />
      </Invoice>
    );
    const { rerender } = render(party("CH"));
    expect(slot("invoice-party")).not.toHaveTextContent("Schweiz");
    expect(slot("invoice-tax-id")).toHaveTextContent("Tax ID CHE-123");
    rerender(party("DE"));
    expect(slot("invoice-party")).toHaveTextContent(/Schweiz/i);
  });

  it("has no dash in place of an address that isn't given", () => {
    render(
      <Invoice number="1" currency="EUR">
        <InvoiceParty title="Contact">bills@example.com</InvoiceParty>
      </Invoice>,
    );
    expect(slot("invoice-party")).toHaveTextContent(/^Contactbills@example\.com$/);
  });
});

describe("InvoiceFacts", () => {
  it("writes days as times, a span of days and what else there is", () => {
    render(
      bill({
        facts: {
          issued: "2027-01-06",
          delivered: { start: "2026-12-14", end: "2026-12-18" },
          due: "2027-02-05",
          facts: [{ label: "Order", value: "LB-2291" }],
        },
      }),
    );
    expect(texts("invoice-fact-label")).toEqual(["Issued", "Delivered", "Due", "Order"]);
    expect(texts("invoice-fact-value")).toEqual([
      "6 January 2027",
      expect.stringMatching(/^14\s?–\s?18 December 2026$/),
      "5 February 2027",
      "LB-2291",
    ]);
    expect(screen.getByText("6 January 2027")).toHaveAttribute("datetime", "2027-01-06");
  });

  it("says until when a quote holds", () => {
    render(bill({ facts: { due: "2027-03-31" } }, { kind: "quote" }));
    expect(texts("invoice-fact-label")).toEqual(["Valid until"]);
  });

  it("draws nothing without a fact", () => {
    render(bill({ facts: {} }));
    expect(slot("invoice-facts")).toBeNull();
  });
});

describe("InvoiceLines", () => {
  it("is a table with a name, heads and a head for each row", () => {
    render(bill({ lines: { lines: [film, fitting] } }));
    const table = screen.getByRole("table", { name: "Items" });
    const heads = within(table).getAllByRole("columnheader");
    expect(heads.map((head) => head.textContent)).toEqual([
      "Description",
      "Quantity",
      "Unit price",
      "Amount",
    ]);
    expect(within(table).getByRole("rowheader", { name: "Printed film" })).toBeVisible();
    expect(within(table).getAllByRole("row")).toHaveLength(3);
    // Written out, since a browser forgets them where the table is drawn as a list.
    for (const element of table.querySelectorAll("thead, tbody, tr, th, td")) {
      expect(element).toHaveAttribute("role");
    }
  });

  it("shows the columns that a line needs, or those that are asked for", () => {
    const lines = [film, { ...fitting, taxRate: 23, discount: "10%" }];
    const { rerender } = render(bill({ lines: { lines } }));
    expect(texts("invoice-column")).toEqual([
      "Description",
      "Quantity",
      "Unit price",
      "Tax",
      "Discount",
      "Amount",
    ]);
    rerender(bill({ lines: { lines, columns: ["taxRate"] } }));
    expect(texts("invoice-column")).toEqual(["Description", "Tax", "Amount"]);
  });

  it("writes quantities, prices, rates and discounts the way the locale does", () => {
    const lines: InvoiceLine[] = [
      {
        ...film,
        quantity: "1250.50",
        unit: "kg",
        unitPrice: "0.0045",
        taxRate: "8.1",
        discount: "5.00",
      },
      { ...film, quantity: 2, unit: undefined, unitPrice: 1200, taxRate: 0, discount: "12.5 %" },
    ];
    render(bill({ lines: { lines } }, { locale: "de-DE" }));
    const cells = screen
      .getAllByRole("row")
      .slice(1)
      .map((row) =>
        within(row)
          .getAllByRole("cell")
          .map((cell) => cell.querySelector("bdi")?.textContent?.replace(/\s/g, " ")),
      );
    expect(cells).toEqual([
      ["1.250,50 kg", "0,0045 €", "8,1 %", "5,00 €", "147,00 €"],
      ["2", "1.200,00 €", "0 %", "12,5 %", "147,00 €"],
    ]);
  });

  it("puts a times sign only before a price that is there", () => {
    const { rerender } = render(bill({ lines: { lines: [film, fitting] } }));
    expect(slots("invoice-times")).toHaveLength(1);
    rerender(bill({ lines: { lines: [film, fitting], columns: ["quantity"] } }));
    expect(slots("invoice-times")).toHaveLength(0);
  });

  it("shows what isn't a number as it is", () => {
    const line = { ...film, quantity: "a few", unitPrice: "on request", taxRate: "exempt" };
    render(bill({ lines: { lines: [line] } }));
    for (const name of ["a few m", "on request", "exempt"]) {
      expect(
        screen.getByText(
          (_, element) =>
            element?.textContent === `${name.replace(" m", "\u00a0m")}` &&
            element.tagName === "BDI",
        ),
      ).toBeVisible();
    }
  });

  it("leaves a cell empty where a line has nothing to say", () => {
    render(bill({ lines: { lines: [film, { description: "Delivery", total: "0.00" }] } }));
    const [, , delivery] = screen.getAllByRole("row");
    const cells = within(delivery as HTMLElement).getAllByRole("cell");
    expect(cells.map((cell) => cell.textContent)).toEqual(["", "", "€0.00"]);
  });

  it("draws nothing without a line, and a thousand of them", () => {
    const { rerender } = render(bill({ lines: { lines: [] } }));
    expect(screen.queryByRole("table")).toBeNull();
    rerender(bill({ lines: { lines: Array.from({ length: 1000 }, () => fitting) } }));
    expect(slot("invoice-lines")?.querySelectorAll("tbody tr")).toHaveLength(1000);
  });
});

describe("InvoiceTaxes", () => {
  it("has a row for each rate, and a reason in place of a rate", () => {
    render(
      bill({
        taxes: {
          taxes: [
            { rate: 13.5, net: "50.00", tax: "6.75" },
            { net: "960.00", tax: "0.00", note: "Reverse charge" },
          ],
        },
      }),
    );
    const table = screen.getByRole("table", { name: "Taxes" });
    expect(within(table).getByRole("rowheader", { name: "13.5%" })).toBeVisible();
    expect(within(table).getByRole("rowheader", { name: "Reverse charge" })).toBeVisible();
    expect(table).not.toHaveTextContent(/\b0%/);
  });

  it("draws nothing without a rate", () => {
    render(bill({ taxes: { taxes: [] } }));
    expect(screen.queryByRole("table")).toBeNull();
  });
});

describe("InvoiceTotals", () => {
  it("is a list of words and amounts, with what is due at the end", () => {
    render(
      bill({
        totals: {
          rows: [{ label: "VAT 23%", amount: "309.81" }],
          total: "1656.81",
          paid: "400.00",
          due: "1256.81",
        },
      }),
    );
    expect(texts("invoice-totals-label")).toEqual(["VAT 23%", "Total", "Paid", "Amount due"]);
    expect(texts("invoice-totals-amount")).toEqual([
      "€309.81",
      "€1,656.81",
      "€400.00",
      "€1,256.81",
    ]);
    expect(slot("invoice-totals")?.tagName).toBe("DL");
  });

  it("shows amounts below 0 with the locale's minus", () => {
    render(bill({ totals: { total: "-960.00" } }, { kind: "credit-note", locale: "sv-SE" }));
    expect(slot("invoice-totals-amount")).toHaveTextContent(/^−960,00\s€$/);
  });
});

describe("the check while developing", () => {
  const wrong: Parts = { lines: { lines: [film, fitting] }, totals: { total: "300.00" } };
  const right: Parts = { lines: { lines: [film, fitting] }, totals: { total: "327.00" } };

  it("warns once when lines and total disagree", async () => {
    const { rerender } = render(bill(wrong));
    await act(async () => {});
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      "Glowyx UI: Invoice 2027-014: its lines don't add up to its total, and neither the taxes nor the rows explain the difference.",
    );
    rerender(bill(wrong));
    await act(async () => {});
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("says nothing when they agree, and while all of them change at once", async () => {
    const { rerender } = render(bill(right));
    await act(async () => {});
    rerender(bill({ lines: { lines: [film] }, totals: { total: "147.00" } }));
    await act(async () => {});
    expect(warn).not.toHaveBeenCalled();
  });

  it("forgets a part that goes", async () => {
    const taxes = { taxes: [{ rate: 10, net: "147.00", tax: "14.70" }] };
    const lines = { lines: [film] };
    const { rerender } = render(bill({ lines, taxes, totals: { total: "161.70" } }));
    await act(async () => {});
    rerender(bill({ lines, totals: { total: "147.00" } }));
    await act(async () => {});
    expect(warn).not.toHaveBeenCalled();
  });

  it("is silent in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    render(bill(wrong));
    await act(async () => {});
    expect(warn).not.toHaveBeenCalled();
  });
});

const whole = (
  <Invoice number="2027-014" status="void" currency="EUR" locale="de-DE">
    <InvoiceHeader>Harbour Studio</InvoiceHeader>
    <InvoiceParties>
      <InvoiceParty
        title="Billed to"
        address={{ name: "Linnet Books", city: "Dublin", country: "IE" }}
      />
    </InvoiceParties>
    <InvoiceFacts issued="2027-01-06" delivered={{ start: "2026-12-30", end: "2027-01-04" }} />
    <InvoiceLines lines={[{ ...film, taxRate: 8.1, discount: "10%" }, fitting]} />
    <InvoiceTaxes taxes={[{ rate: 0, net: "327.00", tax: "0.00", note: "Exempt" }]} />
    <InvoiceTotals total="327.00" due="327.00" />
    <InvoicePayment details={[{ label: "IBAN", value: "IE29" }]} code={<svg aria-hidden="true" />}>
      By bank transfer.
    </InvoicePayment>
    <InvoiceNotes>Thank you.</InvoiceNotes>
  </Invoice>
);

it("has no faults that axe finds", async () => {
  const { container } = render(whole);
  await expectNoA11yViolations(container);
});

it("is the same from a server", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const root = document.createElement("div");
  root.innerHTML = renderToString(whole);
  const before = root.innerHTML;
  document.body.append(root);
  await act(async () => {
    hydrateRoot(root, whole);
  });
  expect(root.innerHTML).toBe(before);
  expect(error.mock.calls.map((call) => call.join(" ").slice(0, 400))).toEqual([]);
  root.remove();
});
