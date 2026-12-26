import {
  Invoice,
  InvoiceFacts,
  InvoiceHeader,
  InvoiceLines,
  InvoiceNotes,
  InvoiceTaxes,
  InvoiceTotals,
} from "glowyx-ui";

export default function InvoiceCreditNote() {
  return (
    <Invoice
      number="C-2027-003"
      kind="credit-note"
      status="refunded"
      currency="SEK"
      locale="en-SE"
      paper="none"
    >
      <InvoiceHeader>Harbour Studio</InvoiceHeader>
      <InvoiceFacts
        issued="2027-02-11"
        facts={[
          { label: "For invoice", value: "2027-014" },
          { label: "Refunded to", value: "Bank account, 5678" },
        ]}
      />
      <InvoiceLines
        lines={[
          {
            description: "Printed film",
            detail: "One roll came back unused",
            quantity: -2,
            unit: "m",
            unitPrice: "480.00",
            total: "-960.00",
          },
        ]}
      />
      <InvoiceTaxes
        taxes={[
          {
            net: "-960.00",
            tax: "0.00",
            note: "Reverse charge: the customer accounts for the VAT",
          },
        ]}
      />
      <InvoiceTotals total="-960.00" />
      <InvoiceNotes>The amount is on its way and takes up to three days.</InvoiceNotes>
    </Invoice>
  );
}
