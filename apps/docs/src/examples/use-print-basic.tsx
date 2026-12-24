"use client";

import { Button, usePrint } from "glowyx-ui";
import { PrinterIcon } from "lucide-react";
import { useRef } from "react";

const lines = [
  { item: "Flat white", amount: "€3.80" },
  { item: "Cinnamon bun", amount: "€3.20" },
  { item: "Beans, 250 g", amount: "€9.50" },
];

export default function UsePrintBasic() {
  const receipt = useRef<HTMLElement>(null);
  const { print, printing } = usePrint(receipt, { title: "Receipt 2041", margin: "15mm" });
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <article
        ref={receipt}
        aria-labelledby="receipt-2041"
        className="rounded-lg border border-border bg-card p-5 text-card-foreground text-sm"
      >
        <h3 id="receipt-2041" className="font-semibold text-base">
          Receipt 2041
        </h3>
        <p className="text-muted-foreground">Corner Café, 24 December 2026</p>
        <dl className="mt-4 divide-y divide-border border-border border-y tabular-nums">
          {lines.map(({ item, amount }) => (
            <div key={item} className="flex justify-between gap-4 py-2">
              <dt>{item}</dt>
              <dd>{amount}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 flex justify-between gap-4 font-semibold tabular-nums">
          <span>Total, paid by card</span>
          <span>€16.50</span>
        </p>
      </article>
      <Button variant="outline" className="self-start" loading={printing} onClick={() => print()}>
        <PrinterIcon aria-hidden />
        Print the receipt
      </Button>
    </div>
  );
}
