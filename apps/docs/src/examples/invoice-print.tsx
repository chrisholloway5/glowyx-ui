"use client";

import {
  Button,
  Invoice,
  InvoiceFacts,
  InvoiceHeader,
  InvoiceLines,
  InvoiceTotals,
  usePrint,
} from "glowyx-ui";
import { PrinterIcon } from "lucide-react";
import { useRef } from "react";

export default function InvoicePrint() {
  const sheet = useRef<HTMLElement>(null);
  const { print, printing } = usePrint(sheet, {
    title: "Quote Q-88",
    page: "A4",
    margin: "15mm",
  });
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" loading={printing} onClick={() => print()}>
          <PrinterIcon aria-hidden="true" />
          Print the quote
        </Button>
        <p className="text-muted-foreground text-sm">Or save it as a PDF in the same dialog.</p>
      </div>
      <Invoice ref={sheet} number="Q-88" kind="quote" status="open" currency="GBP" locale="en-GB">
        <InvoiceHeader>Fern &amp; Field Gardens</InvoiceHeader>
        <InvoiceFacts issued="2027-03-01" due="2027-03-31" />
        <InvoiceLines
          lines={[
            {
              description: "Hedge of hornbeam",
              detail: "Plants of 120 cm, planted and watered in",
              quantity: 24,
              unit: "m",
              unitPrice: "38.00",
              total: "912.00",
            },
            {
              description: "Path of reclaimed brick",
              quantity: 11.5,
              unit: "m²",
              unitPrice: "96.00",
              total: "1104.00",
            },
            { description: "Removal of old turf", total: "240.00" },
          ]}
        />
        <InvoiceTotals
          rows={[
            { label: "Subtotal", amount: "2256.00" },
            { label: "VAT 20%", amount: "451.20" },
          ]}
          total="2707.20"
        />
      </Invoice>
    </div>
  );
}
