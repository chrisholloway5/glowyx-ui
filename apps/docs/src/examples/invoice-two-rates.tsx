import {
  Invoice,
  InvoiceFacts,
  InvoiceHeader,
  InvoiceLines,
  InvoiceTaxes,
  InvoiceTotals,
} from "glowyx-ui";

export default function InvoiceTwoRates() {
  return (
    <Invoice
      number="R-1187"
      kind="receipt"
      status="paid"
      currency="EUR"
      locale="en-IE"
      paper="none"
      labels={{ taxRate: "VAT", tax: "VAT" }}
    >
      <InvoiceHeader>Linnet Books</InvoiceHeader>
      <InvoiceFacts issued="2027-01-09" facts={[{ label: "Paid with", value: "Visa, 4242" }]} />
      <InvoiceLines
        lines={[
          {
            description: "Walking in Winter",
            detail: "Hardback",
            quantity: 2,
            unitPrice: "19.50",
            taxRate: 0,
            discount: "10%",
            total: "35.10",
          },
          {
            description: "Reading lamp",
            quantity: 1,
            unitPrice: "40.00",
            taxRate: 23,
            total: "40.00",
          },
          {
            description: "Repair of a lamp shade",
            quantity: 1,
            unitPrice: "6.80",
            taxRate: 13.5,
            total: "6.80",
          },
        ]}
      />
      <InvoiceTaxes
        taxes={[
          { rate: 0, net: "35.10", tax: "0.00", note: "Printed books" },
          { rate: 13.5, net: "6.80", tax: "0.92" },
          { rate: 23, net: "40.00", tax: "9.20" },
        ]}
      />
      <InvoiceTotals
        rows={[
          { label: "Net", amount: "81.90" },
          { label: "VAT", amount: "10.12" },
        ]}
        total="92.02"
      />
    </Invoice>
  );
}
