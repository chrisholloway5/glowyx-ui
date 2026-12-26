import {
  Invoice,
  InvoiceFacts,
  InvoiceHeader,
  InvoiceLines,
  InvoiceNotes,
  InvoiceParties,
  InvoiceParty,
  InvoicePayment,
  InvoiceTotals,
} from "glowyx-ui";

export default function InvoiceBasic() {
  return (
    <Invoice number="2027-014" status="open" currency="EUR" locale="en-IE">
      <InvoiceHeader>Harbour Studio</InvoiceHeader>
      <InvoiceParties>
        <InvoiceParty
          title="From"
          address={{
            name: "Harbour Studio Ltd",
            line1: "12 Quay Street",
            city: "Galway",
            postalCode: "H91 E2K3",
            country: "IE",
          }}
          from="IE"
          taxId="IE1234567FA"
        />
        <InvoiceParty
          title="Billed to"
          address={{
            name: "Linnet Books",
            line1: "4 Fade Street",
            city: "Dublin",
            postalCode: "D02 X285",
            country: "IE",
          }}
          from="IE"
          taxId="IE0123456A"
        />
      </InvoiceParties>
      <InvoiceFacts
        issued="2027-01-06"
        due="2027-02-05"
        facts={[{ label: "Order", value: "LB-2291" }]}
      />
      <InvoiceLines
        lines={[
          {
            description: "Design of the shop window",
            detail: "Two drafts and one round of changes",
            quantity: 12,
            unit: "h",
            unitPrice: "85.00",
            total: "1020.00",
          },
          {
            description: "Printed film",
            quantity: 3.5,
            unit: "m",
            unitPrice: "42.00",
            total: "147.00",
          },
          { description: "Fitting", quantity: 1, unitPrice: "180.00", total: "180.00" },
        ]}
      />
      <InvoiceTotals
        rows={[
          { label: "Net", amount: "1347.00" },
          { label: "VAT 23%", amount: "309.81" },
        ]}
        total="1656.81"
        paid="400.00"
        due="1256.81"
      />
      <InvoicePayment
        details={[
          { label: "IBAN", value: "IE29 AIBK 9311 5212 3456 78" },
          { label: "Reference", value: "2027-014" },
        ]}
      >
        Please pay by bank transfer and give the number of the invoice.
      </InvoicePayment>
      <InvoiceNotes>Thank you for your order.</InvoiceNotes>
    </Invoice>
  );
}
