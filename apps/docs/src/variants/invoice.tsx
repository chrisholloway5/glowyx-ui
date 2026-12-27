import {
  Invoice,
  InvoiceFacts,
  InvoiceHeader,
  InvoiceLines,
  InvoiceTaxes,
  InvoiceTotals,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type invoice from "../content/items/invoice.ts";

export default function InvoiceVariant({ kind, status, paper }: CombinationOf<typeof invoice>) {
  const sign = kind === "credit-note" ? "-" : "";
  return (
    <Invoice
      number={status === "draft" ? null : "2027-014"}
      kind={kind}
      status={status}
      paper={paper}
      currency="EUR"
      locale="en-IE"
    >
      <InvoiceHeader>Harbour Studio</InvoiceHeader>
      <InvoiceFacts issued="2027-01-06" due={kind === "receipt" ? undefined : "2027-02-05"} />
      <InvoiceLines
        lines={[
          {
            description: "Printed film",
            quantity: `${sign}3.5`,
            unit: "m",
            unitPrice: "42.00",
            total: `${sign}147.00`,
          },
        ]}
      />
      <InvoiceTaxes taxes={[{ rate: 23, net: `${sign}147.00`, tax: `${sign}33.81` }]} />
      <InvoiceTotals total={`${sign}180.81`} />
    </Invoice>
  );
}
