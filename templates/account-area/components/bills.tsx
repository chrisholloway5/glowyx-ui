"use client";

import {
  Badge,
  Button,
  buttonVariants,
  formatDate,
  formatMoney,
  Invoice,
  InvoiceFacts,
  InvoiceHeader,
  InvoiceLines,
  InvoiceParties,
  InvoiceParty,
  InvoiceTotals,
} from "glowyx-ui";
import { PrinterIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { tax } from "@/content/plans";
import { inside, site } from "@/content/site";
import type { DataOf } from "@/lib/acts";
import { useFormats } from "@/lib/formats";
import { Brand } from "./brand";

type Of = DataOf<"bills">;
type One = Of["bills"][number];

export function Bills({ data }: { data: Of }) {
  return (
    // The address says which bill, and a page that was made before knows no address.
    <Suspense fallback={<List {...data} />}>
      <Chosen {...data} />
    </Suspense>
  );
}

function Chosen(data: Of) {
  const number = useSearchParams().get("number");
  const bill = data.bills.find((each) => each.number === number);
  const box = useRef<HTMLElement>(null);
  const last = useRef(number);
  // The page stays the same from the list to a bill and back, and the link that was pressed is gone.
  useEffect(() => {
    if (last.current !== number) box.current?.focus();
    last.current = number;
  }, [number]);
  return (
    <section
      ref={box}
      tabIndex={-1}
      aria-label={bill ? `Bill ${bill.number}` : inside.bills.title}
      className="flex min-w-0 flex-col gap-6 rounded-xs outline-offset-8 focus-visible:outline-2 focus-visible:outline-ring"
    >
      {bill ? (
        <Sheet bill={bill} />
      ) : (
        <>
          {number && (
            <p role="status" className="wrap-anywhere">
              There is no bill with the number {number.slice(0, 40)} here. These are all of them.
            </p>
          )}
          <List {...data} />
        </>
      )}
    </section>
  );
}

const states: Record<One["status"], { text: string; look: "success" | "error" | "outline" }> = {
  paid: { text: "Paid", look: "success" },
  open: { text: "Open", look: "outline" },
  failed: { text: "Not paid", look: "error" },
  refunded: { text: "Paid back", look: "outline" },
};

function List({ bills }: Of) {
  const { locale } = useFormats();
  if (bills.length === 0) {
    return (
      <p>
        There are no bills yet. The first one comes with the first payment, and by mail too.{" "}
        <a href={inside.billing.href} className="underline underline-offset-4">
          Back to {inside.billing.title}
        </a>
      </p>
    );
  }
  return (
    <ul className="border-border border-t">
      {bills.map(({ number, date, amount, currency, status, href }) => (
        <li key={number} className="relative border-border border-b hover:bg-muted">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 px-2 py-3">
            <a
              href={href}
              className="font-medium underline underline-offset-4 after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring"
            >
              {number}
            </a>
            <span className="me-auto text-muted-foreground">
              {formatDate(date, { locale, dateStyle: "long" })}
            </span>
            <Badge variant={states[status].look}>{states[status].text}</Badge>
            <span className="min-w-20 text-end tabular-nums max-sm:ms-auto">
              {formatMoney(amount, { currency, locale })}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

const words = { failed: "overdue", open: "open", paid: "paid", refunded: "refunded" } as const;

function Sheet({ bill }: { bill: One }) {
  const { number, date, billTo, lines, amount, currency, status } = bill;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <a href={inside.bills.href} className="underline underline-offset-4">
          Back to all bills
        </a>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => window.print()} className="noscript:hidden">
            <PrinterIcon /> Print or keep as a file
          </Button>
          {status === "failed" && (
            <a href={inside.payBill.href} className={buttonVariants()}>
              Pay it
            </a>
          )}
        </div>
      </div>
      <Invoice
        data-sheet=""
        number={number}
        currency={currency}
        locale={site.locale}
        status={words[status]}
      >
        <InvoiceHeader>
          <Brand />
        </InvoiceHeader>
        <InvoiceParties>
          <InvoiceParty title="From" taxId={site.taxNumber || undefined}>
            {site.address.split(", ").map((line) => (
              <div key={line}>{line}</div>
            ))}
          </InvoiceParty>
          <InvoiceParty title="Billed to" taxId={billTo.taxNumber || undefined}>
            <div>{billTo.company}</div>
            <div className="whitespace-pre-line">{billTo.address}</div>
          </InvoiceParty>
        </InvoiceParties>
        <InvoiceFacts issued={date as `${number}-${number}-${number}`} />
        <InvoiceLines
          lines={lines.map(({ text, amount: total }) => ({ description: text, total }))}
        />
        <InvoiceTotals total={amount} />
        <p className="text-muted-foreground text-sm">{tax}</p>
      </Invoice>
    </>
  );
}
