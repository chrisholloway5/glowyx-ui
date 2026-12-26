// Bills as customers get them. invoice.spec.ts looks at each on a screen, on a phone and on paper.
import {
  Invoice,
  InvoiceFacts,
  InvoiceHeader,
  type InvoiceLine,
  InvoiceLines,
  InvoiceNotes,
  InvoiceParties,
  InvoiceParty,
  InvoicePayment,
  InvoiceTaxes,
  InvoiceTotals,
} from "glowyx-ui";
import { useState } from "react";

const film: InvoiceLine = {
  description: "Printed film",
  detail: "For two windows",
  quantity: 3.5,
  unit: "m",
  unitPrice: "42.00",
  taxRate: 23,
  discount: "10%",
  total: "132.30",
};

export function Bill() {
  return (
    <Invoice number="2027-014" status="overdue" currency="EUR" locale="en-IE">
      <InvoiceHeader>Harbour Studio</InvoiceHeader>
      <InvoiceFacts issued="2027-01-06" due="2027-02-05" />
      <InvoiceLines lines={[film]} />
      <InvoiceTaxes taxes={[{ rate: 23, net: "132.30", tax: "30.43" }]} />
      <InvoiceTotals total="162.73" />
      <InvoiceNotes>Thank you.</InvoiceNotes>
    </Invoice>
  );
}

export function Arabic() {
  return (
    <Invoice number="2027-014" currency="EGP" locale="ar-EG" labels={{ name: () => "فاتورة" }}>
      <InvoiceHeader>الميناء</InvoiceHeader>
      <InvoiceLines lines={[{ ...film, description: "طباعة", unit: undefined }]} />
      <InvoiceTotals total="132.30" />
    </Invoice>
  );
}

/** One word of forty wide letters. */
const wide = "W".repeat(40);

export function Long() {
  return (
    <div style={{ width: 220 }}>
      <Invoice number={wide} status="void" currency="EUR" locale="en-IE">
        <InvoiceHeader>{wide}</InvoiceHeader>
        <InvoiceParties>
          <InvoiceParty
            title={wide}
            address={{ name: wide, line1: wide, country: "IE" }}
            taxId={wide}
          />
        </InvoiceParties>
        <InvoiceFacts issued="2027-09-30" facts={[{ label: wide, value: wide }]} />
        <InvoiceLines
          lines={[
            {
              description: wide,
              detail: wide,
              quantity: "1234567.891",
              unit: wide,
              unitPrice: "1234567.89",
              taxRate: "12.345",
              discount: "1234567.89",
              total: "14814814.68",
            },
          ]}
        />
        <InvoiceTaxes taxes={[{ rate: 23, net: "14814814.68", tax: "3407407.38", note: wide }]} />
        <InvoiceTotals
          rows={[{ label: wide, amount: "3407407.38" }]}
          total="18222222.06"
          due="18222222.06"
        />
        <InvoicePayment details={[{ label: wide, value: wide }]}>{wide}</InvoicePayment>
        <InvoiceNotes title={wide}>{wide}</InvoiceNotes>
      </Invoice>
    </div>
  );
}

const linesOf = (count: number): InvoiceLine[] =>
  Array.from({ length: count }, (_, index) => ({
    description: `Candle ${index + 1}`,
    quantity: 1,
    unitPrice: "5.00",
    total: "5.00",
  }));

/** One line more with each press, so that the end of the page falls on every place of it. */
export function Growing() {
  const [count, setCount] = useState(13);
  return (
    <>
      <button
        type="button"
        className="glowyx print:hidden"
        onClick={() => setCount((last) => last + 1)}
      >
        One more
      </button>
      <Invoice number="2027-015" currency="EUR" locale="en-IE">
        <InvoiceHeader>Harbour Studio</InvoiceHeader>
        <InvoiceFacts issued="2027-01-06" due="2027-02-05" />
        <InvoiceLines lines={linesOf(count)} />
        <InvoiceTotals rows={[{ label: "VAT", amount: "0.00" }]} total={count * 5} />
      </Invoice>
    </>
  );
}

export function Many() {
  return (
    <Invoice number="2027-016" status="void" currency="EUR" locale="en-IE">
      <InvoiceHeader>Harbour Studio</InvoiceHeader>
      <InvoiceLines size="sm" lines={linesOf(300)} />
      <InvoiceTotals total="1500.00" />
    </Invoice>
  );
}
