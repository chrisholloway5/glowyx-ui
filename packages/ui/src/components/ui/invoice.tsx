"use client";

import { cn } from "cn";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import type { Address } from "../../lib/address-formats.js";
import { formatDate, formatDateRange } from "../../lib/date-format.js";
import { directionOf } from "../../lib/date-segments.js";
import { type DateRange, localeOf, type PlainDate } from "../../lib/date-utils.js";
import { formatDecimal } from "../../lib/decimal-text.js";
import { checkInvoice, type InvoiceFigures } from "../../lib/invoice-check.js";
import { formatMoney, type MoneyAmount, minorDigits } from "../../lib/money.js";
import { AddressDisplay } from "./address-display.js";
import { Badge, type BadgeOwnProps } from "./badge.js";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  type TableOwnProps,
  type TableProps,
  TableRow,
} from "./table.js";

export type InvoiceKind = "invoice" | "quote" | "credit-note" | "receipt";
export type InvoiceStatus = "draft" | "open" | "paid" | "overdue" | "void" | "refunded";
export type InvoicePaper = "a4" | "letter" | "none";

/** The words that a bill writes itself, in the language of the one who gets it. */
export interface InvoiceLabels {
  /** The titles. Default "Invoice", "Quote", "Credit note" and "Receipt". */
  kinds: Readonly<Partial<Record<InvoiceKind, string>>>;
  /** Default "Draft", "Open", "Paid", "Overdue", "Void" and "Refunded". */
  statuses: Readonly<Partial<Record<InvoiceStatus, string>>>;
  /** The name of the whole. Default "Invoice 2027-014", or "Invoice, Draft" for one without a number. */
  name: (kind: string, number: string | null, status: string) => string;
  /** Default "Issued". */
  issued: string;
  /** Default "Delivered". */
  delivered: string;
  /** Default "Due". */
  due: string;
  /** In place of "Due" on a quote. Default "Valid until". */
  validUntil: string;
  /** Below an address. Default "Tax ID IE1234567FA". */
  taxId: (id: string) => string;
  /** The name of the table of lines. Default "Items". */
  lines: string;
  /** Its heads. Default "Description", "Quantity", "Unit price", "Tax", "Discount" and "Amount". */
  description: string;
  quantity: string;
  unitPrice: string;
  taxRate: string;
  discount: string;
  amount: string;
  /** The name of the table of taxes. Default "Taxes". */
  taxes: string;
  /** Its heads. Default "Rate", "Net" and "Tax". */
  rate: string;
  net: string;
  tax: string;
  /** Default "Total". */
  total: string;
  /** Default "Paid". */
  paid: string;
  /** Default "Amount due". */
  amountDue: string;
  /** The title of InvoicePayment. Default "Payment". */
  payment: string;
}

const english: InvoiceLabels = {
  kinds: {},
  statuses: {},
  name: (kind, number, status) => (number === null ? `${kind}, ${status}` : `${kind} ${number}`),
  issued: "Issued",
  delivered: "Delivered",
  due: "Due",
  validUntil: "Valid until",
  taxId: (id) => `Tax ID ${id}`,
  lines: "Items",
  description: "Description",
  quantity: "Quantity",
  unitPrice: "Unit price",
  taxRate: "Tax",
  discount: "Discount",
  amount: "Amount",
  taxes: "Taxes",
  rate: "Rate",
  net: "Net",
  tax: "Tax",
  total: "Total",
  paid: "Paid",
  amountDue: "Amount due",
  payment: "Payment",
};
const kinds: Record<InvoiceKind, string> = {
  invoice: "Invoice",
  quote: "Quote",
  "credit-note": "Credit note",
  receipt: "Receipt",
};
const statuses: Record<InvoiceStatus, string> = {
  draft: "Draft",
  open: "Open",
  paid: "Paid",
  overdue: "Overdue",
  void: "Void",
  refunded: "Refunded",
};
const statusLooks: Record<InvoiceStatus, BadgeOwnProps["variant"]> = {
  draft: "outline",
  open: "secondary",
  paid: "success",
  overdue: "warning",
  void: "error",
  refunded: "secondary",
};

interface Bill {
  title: string;
  number: string | null;
  kind: InvoiceKind;
  status: InvoiceStatus | undefined;
  statusWord: string;
  locale: Intl.LocalesArgument;
  words: InvoiceLabels;
  headingLevel: 2 | 3 | 4 | 5 | 6;
  money: (amount: MoneyAmount) => string;
  day: (day: PlainDate) => string;
  report: (figures: Partial<InvoiceFigures>) => void;
}

const BillContext = createContext<Bill | null>(null);

function useBill(part: string): Bill {
  const bill = useContext(BillContext);
  if (!bill) throw new Error(`Glowyx UI: ${part} must stand inside Invoice.`);
  return bill;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function inDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    // No bundler, so no process: nobody is developing here.
    return false;
  }
}

const isThere = (node: ReactNode) => node !== undefined && node !== null && node !== "";

/** `"none"` has no frame and no margin: for a card or a dialog that has its own. */
const sheets: Record<InvoicePaper, { root: string; inner: string }> = {
  a4: { root: "max-w-[210mm]", inner: "@min-[40rem]/invoice:aspect-[210/297]" },
  letter: { root: "max-w-[8.5in]", inner: "@min-[40rem]/invoice:aspect-[8.5/11]" },
  none: { root: "", inner: "" },
};
const frame =
  "rounded-(--glowyx-invoice-radius,var(--glowyx-card-radius,var(--glowyx-radius-card,--theme(--radius-xl)))) border-(length:--glowyx-card-line,var(--glowyx-line,1px)) border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs";

/**
 * Paper is white, from a dark page too, whoever prints it: the browser's own menu, or usePrint, which
 * takes away the rest of the page.
 */
const onPaper =
  "print:max-w-none print:rounded-none print:border-0 print:bg-[white] print:text-[black] print:shadow-none print:[--border:#bbb] print:[--card-foreground:#000] print:[--card:#fff] print:[--foreground:#000] print:[--muted-foreground:#444]";

export interface InvoiceOwnProps {
  /** Its number, as your books have it. A draft has none yet, and says "Draft". */
  number?: string | null | undefined;
  /** Default `"invoice"`. */
  kind?: InvoiceKind | undefined;
  /** A word beside the number. Default: none, or `"draft"` without a number. */
  status?: InvoiceStatus | undefined;
  /** The currency of every amount, as an ISO 4217 code such as "EUR". */
  currency: string;
  /**
   * The language of its dates and amounts. It is the bill's own, not that of the page or the visitor.
   * Default `"en"`, as the words have it.
   */
  locale?: Intl.LocalesArgument | undefined;
  /** The sheet it stands on. `"none"` is as wide as its place and has no frame. Default `"a4"`. */
  paper?: InvoicePaper | undefined;
  /** The level of the title. Those of the parts are one below it. Default `2`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** The words, for another language. */
  labels?: Partial<InvoiceLabels> | undefined;
}

export type InvoiceProps = InvoiceOwnProps & Omit<PartProps<"article">, keyof InvoiceOwnProps>;

/**
 * A bill, a quote, a credit note or a receipt. It reckons nothing and shows the figures that your books
 * have. While you develop, it warns when they don't agree.
 */
export const Invoice = forwardRef<HTMLElement, InvoiceProps>(function Invoice(
  {
    number: givenNumber,
    kind = "invoice",
    status: givenStatus,
    currency,
    locale = "en",
    paper = "a4",
    headingLevel = 2,
    labels,
    children,
    ...props
  },
  ref,
) {
  const words = { ...english, ...labels };
  const number = givenNumber || null;
  const title = words.kinds[kind] ?? kinds[kind];
  const status = givenStatus ?? (number === null ? "draft" : undefined);
  const statusWord = status ? (words.statuses[status] ?? statuses[status]) : "";
  const name = words.name(title, number, statusWord);

  // The parts hand their figures over in their effects, and all of them are there a moment later.
  const figures = useRef<Partial<InvoiceFigures>>({});
  const warned = useRef("");
  const waits = useRef(false);
  const check = useStableCallback(() => {
    waits.current = false;
    const fault = checkInvoice({ ...figures.current, currency }) ?? "";
    if (fault && fault !== warned.current) console.warn(`Glowyx UI: ${name}: ${fault}.`);
    warned.current = fault;
  });
  const report = useStableCallback((more: Partial<InvoiceFigures>) => {
    if (!inDevelopment()) return;
    Object.assign(figures.current, more);
    if (waits.current) return;
    waits.current = true;
    queueMicrotask(check);
  });

  const bill: Bill = {
    title,
    number,
    kind,
    status,
    statusWord,
    locale,
    words,
    headingLevel,
    money(amount) {
      const digits = decimals(amount);
      // A price of less than a cent, such as that of one message, keeps its digits.
      const more = digits > minorDigits(currency) ? { digits } : undefined;
      // What isn't an amount, such as "on request", stands there as it is.
      return formatMoney(amount, { currency, locale, ...more }) || String(amount);
    },
    day: (day) => formatDate(day, { locale, parts: long }),
    report,
  };
  const sheet = sheets[paper];
  return (
    <BillContext.Provider value={bill}>
      {usePart(
        "article",
        "invoice",
        cn(
          "@container/invoice relative isolate mx-auto block w-full min-w-0 text-start text-foreground text-sm wrap-anywhere [contain-intrinsic-inline-size:min(16rem,75vw)]",
          paper !== "none" && frame,
          sheet.root,
          onPaper,
        ),
        {
          ...props,
          children: (
            <>
              {status === "void" && <Watermark word={statusWord} />}
              <div
                data-slot="invoice-sheet"
                className={cn(
                  // Blocks one after the other, for a page can't end inside of anything else.
                  "[:where(&)>:not(br):where(:not(:last-child))]:mb-(--glowyx-invoice-gap,--spacing(7)) @min-[34rem]/invoice:[:where(&)>:not(br):where(:not(:last-child))]:mb-(--glowyx-invoice-gap,--spacing(10)) print:aspect-auto print:p-0",
                  paper !== "none" &&
                    "p-(--glowyx-invoice-pad,--spacing(4)) @min-[20rem]/invoice:p-(--glowyx-invoice-pad,--spacing(5)) @min-[34rem]/invoice:p-(--glowyx-invoice-pad,--spacing(12))",
                  sheet.inner,
                )}
              >
                {children}
              </div>
            </>
          ),
        },
        ref,
        {
          "aria-label": name,
          lang: localeOf(locale).baseName,
          dir: directionOf(locale),
          "data-kind": kind,
          "data-status": status,
          "data-paper": paper,
        },
      )}
    </BillContext.Provider>
  );
});

const long = { day: "numeric", month: "long", year: "numeric" } as const;

/** How many digits an amount has after the point, without zeros at the end. */
const decimals = (amount: MoneyAmount) =>
  /\.(\d*[1-9])0*$/.exec(String(amount).trim())?.[1]?.length ?? 0;

/**
 * The word across the sheet, once for about each page. The chip in the header says it to everybody. No page ends
 * inside of a drawing: one that is higher than Letter paper between its margins leaves out every second page. So on
 * paper each is lower, which also leaves room for what stands above the sheet.
 */
function Watermark({ word }: { word: string }) {
  return (
    <div
      aria-hidden="true"
      data-slot="invoice-watermark"
      className="pointer-events-none absolute inset-0 -z-1 select-none overflow-hidden rounded-[inherit] forced-colors:hidden"
    >
      {Array.from({ length: PAGES }, (_, page) => (
        <svg
          // biome-ignore lint/suspicious/noArrayIndexKey: they are all the same
          key={page}
          aria-hidden="true"
          viewBox="0 0 100 100"
          data-slot="invoice-watermark-page"
          className="block h-240 w-full fill-destructive/15 font-bold uppercase first:max-h-full print:h-160"
        >
          <text
            x="50"
            y="50"
            transform="rotate(-30 50 50)"
            textAnchor="middle"
            dominantBaseline="central"
            // In hundredths of the sheet's width. A long word is smaller, so that all of it is there.
            fontSize={Math.min(24, Math.floor(110 / Math.max(1, word.length)))}
          >
            {word}
          </text>
        </svg>
      ))}
    </div>
  );
}
/** More than these are cut off with the sheet, and most sheets show one. */
const PAGES = 20;

export interface InvoiceHeaderOwnProps {
  /** The one who sends it: a logo, a name. */
  children?: ReactNode | undefined;
}

export type InvoiceHeaderProps = InvoiceHeaderOwnProps &
  Omit<PartProps<"header">, keyof InvoiceHeaderOwnProps>;

/** The sender, and at the other end what this is, its number and its status. */
export const InvoiceHeader = forwardRef<HTMLElement, InvoiceHeaderProps>(function InvoiceHeader(
  { children, ...props },
  ref,
) {
  const { title, number, status, statusWord, headingLevel } = useBill("InvoiceHeader");
  const Heading = `h${headingLevel}` as const;
  return usePart(
    "header",
    "invoice-header",
    "flex flex-wrap items-start justify-between gap-x-8 gap-y-5",
    {
      ...props,
      children: (
        <>
          {isThere(children) && (
            <div
              data-slot="invoice-sender"
              className="min-w-0 flex-[1_1_10rem] font-semibold text-base"
            >
              {children}
            </div>
          )}
          <div
            data-slot="invoice-heading"
            className="flex min-w-0 max-w-full flex-col gap-1.5 @min-[34rem]/invoice:ms-auto @min-[34rem]/invoice:items-end @min-[34rem]/invoice:text-end"
          >
            <Heading
              data-slot="invoice-title"
              className="font-light text-3xl leading-none tracking-tight"
            >
              {title}
            </Heading>
            <p
              data-slot="invoice-number-line"
              className="flex min-h-5.5 flex-wrap items-center gap-x-2 gap-y-1 @min-[34rem]/invoice:justify-end"
            >
              {number !== null && (
                <bdi data-slot="invoice-number" className="font-medium tabular-nums">
                  {number}
                </bdi>
              )}{" "}
              {status && (
                <Badge
                  variant={statusLooks[status]}
                  data-slot="invoice-status"
                  className="print:border-current print:bg-transparent print:text-[black]"
                >
                  {statusWord}
                </Badge>
              )}
            </p>
          </div>
        </>
      ),
    },
    ref,
  );
});

export type InvoicePartiesProps = PartProps<"div">;

/** The parties beside each other, or below each other on a phone. */
export const InvoiceParties = forwardRef<HTMLElement, InvoicePartiesProps>(
  function InvoiceParties(props, ref) {
    useBill("InvoiceParties");
    return usePart(
      "div",
      "invoice-parties",
      "grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-6 print:break-inside-avoid",
      props,
      ref,
    );
  },
);

export interface InvoicePartyOwnProps {
  /** Who it is in this bill: "Billed to". */
  title: ReactNode;
  /** Its name and address, written the way its country does. */
  address?: Address | null | undefined;
  /** The country the bill is sent from: `"IE"`. Its own name is left out, as on a letter. */
  from?: string | undefined;
  /** Its number at the tax office. */
  taxId?: string | undefined;
  /** What else belongs to it, such as a mail address or a department. */
  children?: ReactNode | undefined;
}

export type InvoicePartyProps = InvoicePartyOwnProps &
  Omit<PartProps<"div">, keyof InvoicePartyOwnProps>;

/** One of the parties. */
export const InvoiceParty = forwardRef<HTMLElement, InvoicePartyProps>(function InvoiceParty(
  { title, address, from, taxId, children, ...props },
  ref,
) {
  const { words, locale } = useBill("InvoiceParty");
  return usePart(
    "div",
    "invoice-party",
    "min-w-0",
    {
      ...props,
      children: (
        <>
          <PartTitle>{title}</PartTitle>
          {address && <AddressDisplay address={address} from={from} locale={locale} size="sm" />}
          {taxId && (
            <p data-slot="invoice-tax-id" className="mt-1 text-muted-foreground">
              <bdi>{words.taxId(taxId)}</bdi>
            </p>
          )}
          {children}
        </>
      ),
    },
    ref,
  );
});

const smallTitle = "text-muted-foreground text-xs/5";

function PartTitle({ children }: { children: ReactNode }) {
  const { headingLevel } = useBill("A title");
  const Heading = `h${Math.min(6, headingLevel + 1) as 3 | 4 | 5 | 6}` as const;
  return (
    <Heading data-slot="invoice-part-title" className={cn(smallTitle, "mb-1 font-medium")}>
      {children}
    </Heading>
  );
}

/** A pair of a word and what it stands for. */
export interface InvoiceFact {
  label: ReactNode;
  value: ReactNode;
}

const Facts = ({ facts }: { facts: readonly InvoiceFact[] }) =>
  facts.map(({ label, value }, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: two facts may have the same word
    <div key={index} data-slot="invoice-fact" className="min-w-0">
      <dt data-slot="invoice-fact-label" className={smallTitle}>
        {label}
      </dt>
      <dd data-slot="invoice-fact-value" className="font-medium">
        {typeof value === "string" ? <bdi suppressHydrationWarning>{value}</bdi> : value}
      </dd>
    </div>
  ));

export interface InvoiceFactsOwnProps {
  /** The day it was written: `"2027-01-06"`. */
  issued?: PlainDate | undefined;
  /** When it was delivered or done, which many countries ask for: a day, or the first and the last. */
  delivered?: PlainDate | DateRange | undefined;
  /** The last day to pay. On a quote, the last day it holds. */
  due?: PlainDate | undefined;
  /** What else there is to know, such as an order number. */
  facts?: readonly InvoiceFact[] | undefined;
}

export type InvoiceFactsProps = InvoiceFactsOwnProps &
  Omit<PartProps<"dl">, keyof InvoiceFactsOwnProps | "children">;

/** Its days, written in the bill's language, and other facts. Without any it draws nothing. */
export const InvoiceFacts = forwardRef<HTMLElement, InvoiceFactsProps>(function InvoiceFacts(
  { issued, delivered, due, facts = [], ...props },
  ref,
) {
  const { words, day, locale, kind } = useBill("InvoiceFacts");
  const time = (date: PlainDate) => (
    <time dateTime={date} suppressHydrationWarning>
      {day(date)}
    </time>
  );
  const all: InvoiceFact[] = [
    ...(issued ? [{ label: words.issued, value: time(issued) }] : []),
    ...(delivered
      ? [
          {
            label: words.delivered,
            value:
              typeof delivered === "string"
                ? time(delivered)
                : formatDateRange(delivered, { locale, parts: long }),
          },
        ]
      : []),
    ...(due ? [{ label: kind === "quote" ? words.validUntil : words.due, value: time(due) }] : []),
    ...facts,
  ];
  const element = usePart(
    "dl",
    "invoice-facts",
    "grid grid-cols-[repeat(auto-fill,minmax(min(100%,6.5rem),1fr))] gap-x-6 gap-y-3 @min-[34rem]/invoice:grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] print:break-inside-avoid",
    { ...props, children: <Facts facts={all} /> },
    ref,
  );
  return all.length > 0 ? element : null;
});

interface Column<Row> {
  id: string;
  head: string;
  /** What a row has there, or nothing. */
  cell: (row: Row) => ReactNode;
  /** Its head goes before it in the list of a phone, which shows no heads. */
  named?: boolean | undefined;
}

/** The head of a column in the list of a phone. A screen reader has the head itself. */
const ColumnName = ({ children }: { children: string }) => (
  <span aria-hidden="true" data-slot="invoice-column-name" className="@min-[34rem]/invoice:hidden">
    {children}{" "}
  </span>
);

/**
 * A table that is a list where it has less than 34rem: the first cell and the last in one line, the
 * others in the next. The roles are written out, since browsers take them from a table that is drawn
 * as something else.
 */
function Rows<Row>({
  caption,
  first,
  others,
  last,
  rows,
  size,
  props,
  tableRef,
}: {
  caption: string;
  first: Column<Row>;
  others: readonly Column<Row>[];
  last: Column<Row>;
  rows: readonly Row[];
  size: TableOwnProps["size"];
  props: Omit<TableProps, "children">;
  tableRef: ForwardedRef<HTMLElement>;
}): ReactElement {
  return (
    <Table
      role="table"
      size={size}
      containerClassName="rounded-none print:break-after-avoid print:overflow-visible"
      {...props}
      ref={tableRef}
      className={cn("@max-[34rem]/invoice:block", props.className)}
    >
      <TableCaption className="p-0 @max-[34rem]/invoice:block">
        <span data-slot="invoice-caption" className="sr-only">
          {caption}
        </span>
      </TableCaption>
      <TableHeader
        role="rowgroup"
        className="@max-[34rem]/invoice:block @min-[34rem]/invoice:print:table-header-group"
      >
        <TableRow role="row" className="@max-[34rem]/invoice:block">
          {[first, ...others, last].map(({ id, head }) => (
            <TableHead
              key={id}
              role="columnheader"
              scope="col"
              numeric={id !== first.id}
              className={cn(
                "first:ps-0 last:pe-0 @max-[34rem]/invoice:block @max-[34rem]/invoice:h-0 @max-[34rem]/invoice:p-0",
                id === first.id && "w-full",
              )}
            >
              <span data-slot="invoice-column" className="@max-[34rem]/invoice:sr-only">
                {head}
              </span>
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody role="rowgroup" className="@max-[34rem]/invoice:block">
        {rows.map((row, index) => (
          <TableRow
            // biome-ignore lint/suspicious/noArrayIndexKey: two lines may be the same, and none moves
            key={index}
            role="row"
            className={cn(
              "print:break-inside-avoid print:last:break-after-avoid",
              // The line break after the last cell, which stands beside the first.
              "@max-[34rem]/invoice:flex @max-[34rem]/invoice:flex-wrap @max-[34rem]/invoice:gap-x-1 @max-[34rem]/invoice:py-2.5 @max-[34rem]/invoice:after:order-1 @max-[34rem]/invoice:after:basis-full @max-[34rem]/invoice:after:content-['']",
            )}
          >
            <TableCell
              role="rowheader"
              render={<th scope="row" />}
              className="ps-0 text-start align-top font-medium @max-[34rem]/invoice:min-w-2/5 @max-[34rem]/invoice:flex-1 @max-[34rem]/invoice:p-0"
            >
              {first.cell(row)}
            </TableCell>
            {others.map(({ id, head, cell, named }) => {
              const content = cell(row);
              return (
                <TableCell
                  key={id}
                  role="cell"
                  numeric
                  data-column={id}
                  className="align-top @max-[34rem]/invoice:order-2 @max-[34rem]/invoice:p-0 @max-[34rem]/invoice:text-start @max-[34rem]/invoice:text-muted-foreground @max-[34rem]/invoice:empty:hidden @max-[34rem]/invoice:data-[column=discount]:ms-2 @max-[34rem]/invoice:data-[column=tax]:ms-2"
                >
                  {isThere(content) && named && <ColumnName>{head}</ColumnName>}
                  {content}
                </TableCell>
              );
            })}
            <TableCell
              role="cell"
              numeric
              className="whitespace-nowrap pe-0 align-top @max-[34rem]/invoice:max-w-[calc(60%-0.25rem)] @max-[34rem]/invoice:p-0"
            >
              {last.cell(row)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** What stands on a bill. */
export interface InvoiceLine {
  description: ReactNode;
  /** More about it, smaller below. */
  detail?: ReactNode | undefined;
  /** `1.5`, or a text such as `"1.50"`, whose digits all stay. */
  quantity?: number | string | undefined;
  /** What is counted, in the bill's language: `"h"`, `"boxes"`. */
  unit?: string | undefined;
  unitPrice?: MoneyAmount | undefined;
  /** In per cent: `23`. */
  taxRate?: number | string | undefined;
  /** An amount, `"5.00"`, or a part of the price, `"10%"`. */
  discount?: MoneyAmount | undefined;
  /** What the line comes to. */
  total: MoneyAmount;
}

/** The columns between the description and the amount, which are always there. */
export type InvoiceColumn = "quantity" | "unitPrice" | "taxRate" | "discount";

export interface InvoiceLinesOwnProps {
  /** What is on the bill. Without any it draws nothing. */
  lines: readonly InvoiceLine[];
  /** What stands between the description and the amount. Default: what any of the lines has. */
  columns?: readonly InvoiceColumn[] | undefined;
  /** Rows of 40px, or of 32px for a long bill. Default `"md"`. */
  size?: "sm" | "md" | undefined;
}

export type InvoiceLinesProps = InvoiceLinesOwnProps &
  Omit<TableProps, keyof InvoiceLinesOwnProps | keyof TableOwnProps | "children">;

const COLUMNS: readonly InvoiceColumn[] = ["quantity", "unitPrice", "taxRate", "discount"];
/** A longer unit gets lines of its own rather than the room of the description. */
const SHORT_UNIT = 12;

/** What is billed: a table, and on a phone a list with the quantity and the price below each line. */
export const InvoiceLines = forwardRef<HTMLElement, InvoiceLinesProps>(function InvoiceLines(
  { lines, columns, size = "md", ...props },
  ref,
) {
  const { words, money, locale, report } = useBill("InvoiceLines");
  useEffect(() => {
    report({ lines: lines.map(({ total }) => total) });
  });
  useEffect(() => () => report({ lines: undefined }), [report]);

  const shown = columns ?? COLUMNS.filter((id) => lines.some((line) => line[id] !== undefined));
  const cells: Record<InvoiceColumn, Column<InvoiceLine>> = {
    quantity: {
      id: "quantity",
      head: words.quantity,
      cell({ quantity, unit = "", unitPrice }) {
        if (quantity === undefined) return null;
        const written = formatDecimal(String(quantity).trim(), { locale }) || String(quantity);
        const isShort = unit.length <= SHORT_UNIT;
        return (
          <>
            <bdi
              data-slot="invoice-quantity"
              className={isShort ? "whitespace-nowrap" : "inline-block w-32 max-w-full"}
              suppressHydrationWarning
            >
              {unit ? `${written}\u00a0${unit}` : written}
            </bdi>
            {unitPrice !== undefined && shown.includes("unitPrice") && (
              <span
                aria-hidden="true"
                data-slot="invoice-times"
                className="@min-[34rem]/invoice:hidden"
              >
                {" ×"}
              </span>
            )}
          </>
        );
      },
    },
    unitPrice: {
      id: "price",
      head: words.unitPrice,
      cell: ({ unitPrice }) =>
        unitPrice === undefined ? null : <Amount>{money(unitPrice)}</Amount>,
    },
    taxRate: {
      id: "tax",
      head: words.taxRate,
      named: true,
      cell: ({ taxRate }) =>
        taxRate === undefined ? null : <Amount>{percent(taxRate, locale)}</Amount>,
    },
    discount: {
      id: "discount",
      head: words.discount,
      named: true,
      cell({ discount }) {
        if (discount === undefined) return null;
        const part = /^(.*)%$/.exec(String(discount).trim())?.[1];
        return (
          <Amount>{part === undefined ? money(discount) : percent(part.trim(), locale)}</Amount>
        );
      },
    },
  };
  if (lines.length === 0) return null;
  return (
    <Rows<InvoiceLine>
      caption={words.lines}
      first={{
        id: "description",
        head: words.description,
        cell: ({ description, detail }) => (
          <>
            {description}
            {isThere(detail) && (
              <span
                data-slot="invoice-detail"
                className="block whitespace-pre-line font-normal text-muted-foreground"
              >
                {detail}
              </span>
            )}
          </>
        ),
      }}
      others={shown.map((id) => cells[id])}
      last={{
        id: "amount",
        head: words.amount,
        cell: ({ total }) => <Amount>{money(total)}</Amount>,
      }}
      rows={lines}
      size={size}
      props={{ "data-slot": "invoice-lines", ...props } as TableProps}
      tableRef={ref}
    />
  );
});

const Amount = ({ children }: { children: ReactNode }) => (
  <bdi data-slot="invoice-amount" className="whitespace-nowrap" suppressHydrationWarning>
    {children}
  </bdi>
);

/** Versions of the locale data differ in the narrow space before the sign, and hydration would notice. */
function percent(rate: number | string, locale: Intl.LocalesArgument): string {
  const share = Number(rate) / 100;
  if (!Number.isFinite(share)) return String(rate);
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 3 })
    .format(share)
    .replace(/\u202f/g, "\u00a0");
}

/** What is taxed at one rate, or not at all. */
export interface InvoiceTax {
  /** In per cent: `23`. Leave it out where no tax is charged, and say why in `note`. */
  rate?: number | string | null | undefined;
  net: MoneyAmount;
  tax: MoneyAmount;
  /** Such as "Reverse charge: the customer accounts for the VAT". */
  note?: ReactNode | undefined;
}

export interface InvoiceTaxesOwnProps {
  /** A row for each rate. Without any it draws nothing. */
  taxes: readonly InvoiceTax[];
}

export type InvoiceTaxesProps = InvoiceTaxesOwnProps &
  Omit<TableProps, keyof InvoiceTaxesOwnProps | keyof TableOwnProps | "children">;

/** The taxes by their rates, for a bill with more than one. */
export const InvoiceTaxes = forwardRef<HTMLElement, InvoiceTaxesProps>(function InvoiceTaxes(
  { taxes, ...props },
  ref,
) {
  const { words, money, locale, report } = useBill("InvoiceTaxes");
  useEffect(() => {
    report({ taxes });
  });
  useEffect(() => () => report({ taxes: undefined }), [report]);
  if (taxes.length === 0) return null;
  return (
    <Rows<InvoiceTax>
      caption={words.taxes}
      first={{
        id: "rate",
        head: words.rate,
        cell({ rate, note }) {
          const hasRate = rate !== undefined && rate !== null;
          return (
            <>
              {hasRate && (
                <>
                  <ColumnName>{words.tax}</ColumnName>
                  <Amount>{percent(rate, locale)}</Amount>
                </>
              )}
              {isThere(note) && (
                <span
                  data-slot="invoice-tax-note"
                  className={cn("block", hasRate && "font-normal text-muted-foreground")}
                >
                  {note}
                </span>
              )}
            </>
          );
        },
      }}
      others={[
        {
          id: "net",
          head: words.net,
          named: true,
          cell: ({ net }) => <Amount>{money(net)}</Amount>,
        },
      ]}
      last={{ id: "tax-amount", head: words.tax, cell: ({ tax }) => <Amount>{money(tax)}</Amount> }}
      rows={taxes}
      size="sm"
      props={{ "data-slot": "invoice-taxes", ...props } as TableProps}
      tableRef={ref}
    />
  );
});

/** A row above the total, such as the net amount, a tax or shipping. */
export interface InvoiceTotalsRow {
  label: ReactNode;
  /** Below 0 for what is taken off. */
  amount: MoneyAmount;
}

export interface InvoiceTotalsOwnProps {
  /** What stands above the total. */
  rows?: readonly InvoiceTotalsRow[] | undefined;
  total: MoneyAmount;
  /** What was paid already. */
  paid?: MoneyAmount | undefined;
  /** What is left to pay. It is the large one, and the total is without it. */
  due?: MoneyAmount | undefined;
}

export type InvoiceTotalsProps = InvoiceTotalsOwnProps &
  Omit<PartProps<"dl">, keyof InvoiceTotalsOwnProps | "children">;

/** What it comes to. On paper it stays with the last line. */
export const InvoiceTotals = forwardRef<HTMLElement, InvoiceTotalsProps>(function InvoiceTotals(
  { rows = [], total, paid, due, ...props },
  ref,
) {
  const { words, money, report } = useBill("InvoiceTotals");
  useEffect(() => {
    report({ rows: rows.map(({ amount }) => amount), total, paid, due });
  });
  useEffect(
    () => () => report({ rows: undefined, total: undefined, paid: undefined, due: undefined }),
    [report],
  );
  const row = (id: string, label: ReactNode, amount: MoneyAmount, look = "") => (
    <div
      key={id}
      data-slot="invoice-totals-row"
      data-row={id}
      className={cn("flex flex-wrap items-baseline justify-between gap-x-6", look)}
    >
      <dt data-slot="invoice-totals-label" className="min-w-0">
        {label}
      </dt>
      <dd data-slot="invoice-totals-amount" className="ms-auto">
        <Amount>{money(amount)}</Amount>
      </dd>
    </div>
  );
  // On a phone with large text an amount can't break, so it is written smaller.
  const large =
    "border-border border-t-(length:--glowyx-table-line,var(--glowyx-line,1px)) pt-3 font-semibold [&>dd]:text-[min(1.5rem,8cqi)] [&>dd]:leading-8";
  return usePart(
    "dl",
    "invoice-totals",
    "ms-auto flex w-full max-w-full flex-col gap-2 tabular-nums @min-[34rem]/invoice:w-80 print:break-before-avoid print:break-inside-avoid",
    {
      ...props,
      children: (
        <>
          {rows.map(({ label, amount }, index) => row(`row-${index}`, label, amount))}
          {row("total", words.total, total, due === undefined ? large : "font-semibold")}
          {paid !== undefined && row("paid", words.paid, paid)}
          {due !== undefined && row("due", words.amountDue, due, large)}
        </>
      ),
    },
    ref,
  );
});

export interface InvoicePaymentOwnProps {
  /** Default "Payment", from `labels`. */
  title?: ReactNode | undefined;
  /** What a bank needs, such as an IBAN and a reference. */
  details?: readonly InvoiceFact[] | undefined;
  /** A QR code of yours. */
  code?: ReactNode | undefined;
  /** A sentence, or a piece of your own, such as TransferDetails. */
  children?: ReactNode | undefined;
}

export type InvoicePaymentProps = InvoicePaymentOwnProps &
  Omit<PartProps<"div">, keyof InvoicePaymentOwnProps>;

/** How to pay it, or how it was paid. */
export const InvoicePayment = forwardRef<HTMLElement, InvoicePaymentProps>(function InvoicePayment(
  { title, details = [], code, children, ...props },
  ref,
) {
  const { words } = useBill("InvoicePayment");
  return usePart(
    "div",
    "invoice-payment",
    "flex flex-wrap items-start justify-between gap-x-8 gap-y-4 print:break-inside-avoid",
    {
      ...props,
      children: (
        <>
          <div data-slot="invoice-payment-text" className="min-w-0 flex-[1_1_12rem]">
            <PartTitle>{title ?? words.payment}</PartTitle>
            {children}
            {details.length > 0 && (
              <dl
                data-slot="invoice-payment-details"
                className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-x-6 gap-y-3 tabular-nums"
              >
                <Facts facts={details} />
              </dl>
            )}
          </div>
          {isThere(code) && (
            <div data-slot="invoice-payment-code" className="shrink-0">
              {code}
            </div>
          )}
        </>
      ),
    },
    ref,
  );
});

export interface InvoiceNotesOwnProps {
  /** Such as "Terms". Default: none. */
  title?: ReactNode | undefined;
  /** Its line breaks stay. */
  children?: ReactNode | undefined;
}

export type InvoiceNotesProps = InvoiceNotesOwnProps &
  Omit<PartProps<"div">, keyof InvoiceNotesOwnProps>;

/** What else has to be said: thanks, terms, a company's register number. */
export const InvoiceNotes = forwardRef<HTMLElement, InvoiceNotesProps>(function InvoiceNotes(
  { title, children, ...props },
  ref,
) {
  useBill("InvoiceNotes");
  return usePart(
    "div",
    "invoice-notes",
    "whitespace-pre-line text-muted-foreground",
    {
      ...props,
      children: (
        <>
          {isThere(title) && <PartTitle>{title}</PartTitle>}
          {children}
        </>
      ),
    },
    ref,
  );
});
