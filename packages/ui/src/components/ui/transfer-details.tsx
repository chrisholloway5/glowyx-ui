"use client";

import { cn } from "cn";
import { Clock3Icon, QrCodeIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { formatDate } from "../../lib/date-format.js";
import type { PlainDate } from "../../lib/date-utils.js";
import { type MoneyAmount, sumMoney } from "../../lib/money.js";
import { encodeQr } from "../../lib/qr-encode.js";
import { isCreditorReference, transferCode } from "../../lib/transfer-code.js";
import { Button } from "./button.js";
import { CopyButton } from "./copy-button.js";
import { InlineMessage, type InlineMessageProps } from "./inline-message.js";

export type TransferStatus = "waiting" | "received" | "short" | "expired";

export interface TransferDetailsLabels {
  /** Names the whole. Default `"Bank transfer details"`. */
  title: string;
  /** Default `"Amount"`. */
  amount: string;
  /** In place of `amount` once too little has come. Default `"Still to pay"`. */
  rest: string;
  /** Default `"Recipient"`. */
  name: string;
  /** Default `"IBAN"`. */
  iban: string;
  /** Default `"BIC"`. */
  bic: string;
  /** Default `"Bank"`. */
  bank: string;
  /** Default `"Reference"`. */
  reference: string;
  /** Below the reference. Default `"Copy it exactly. We find your payment by it."` */
  referenceHint: ReactNode;
  /** Default `"Pay by"`. */
  due: string;
  /** The name of a copy button. Default `"Copy the IBAN"`, `"Copy the amount"`. */
  copy: (label: string) => string;
  /** Default `"Copied"`. */
  copied: string;
  /** Default `"We are waiting for your transfer."` */
  waiting: ReactNode;
  /** Default `"€64.90 has arrived. Thank you."` */
  received: (amount: string) => ReactNode;
  /** Default `"€50.00 has arrived. €14.90 is still missing."` */
  short: (amounts: { received: string; rest: string }) => ReactNode;
  /** Default `"This order has expired. Please don't pay it any more."` */
  expired: ReactNode;
  /** Names the drawn code. Default `"Code for your bank's app: €64.90 to Lindenhof"`. */
  code: (transfer: { amount: string; name: string }) => string;
  /** Below the code. Default `"Scan it with your bank's app."` */
  codeHint: ReactNode;
  /** The button where there is no room for the code. Default `"Show the code to scan"`. */
  showCode: string;
  /** Default `"Hide the code"`. */
  hideCode: string;
}

const defaultLabels: TransferDetailsLabels = {
  title: "Bank transfer details",
  amount: "Amount",
  rest: "Still to pay",
  name: "Recipient",
  iban: "IBAN",
  bic: "BIC",
  bank: "Bank",
  reference: "Reference",
  referenceHint: "Copy it exactly. We find your payment by it.",
  due: "Pay by",
  // "the amount", and still "the IBAN".
  copy: (label) =>
    `Copy the ${/^\p{Lu}\p{Ll}/u.test(label) ? label.charAt(0).toLowerCase() + label.slice(1) : label}`,
  copied: "Copied",
  waiting: "We are waiting for your transfer.",
  received: (amount) => `${amount} has arrived. Thank you.`,
  short: ({ received, rest }) => `${received} has arrived. ${rest} is still missing.`,
  expired: "This order has expired. Please don't pay it any more.",
  code: ({ amount, name }) => `Code for your bank's app: ${amount} to ${name}`,
  codeHint: "Scan it with your bank's app.",
  showCode: "Show the code to scan",
  hideCode: "Hide the code",
};

type Size = "sm" | "md";

interface TransferContextValue {
  size: Size;
  /** Received or expired: nothing is to be paid, so nothing is to be copied. */
  isClosed: boolean;
  words: TransferDetailsLabels;
}

const TransferContext = createContext<TransferContextValue | null>(null);

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warn(text: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(`Glowyx UI: ${text}`);
}

export interface TransferDetailsRowOwnProps {
  /** What it is: "Sort code". */
  label: string;
  /** What to type for it: `"12-34-56"`. */
  value: string;
  /** Whether it can be copied, or the bare text to copy where that differs: `"123456"`. Default `true`. */
  copy?: boolean | string | undefined;
  /** The name of its copy button. Default: from the label, as `"Copy the sort code"`. */
  copyLabel?: string | undefined;
  /** A sentence below the value. */
  hint?: ReactNode | undefined;
  /** How the value is shown, in place of its text. */
  children?: ReactNode | undefined;
}

export type TransferDetailsRowProps = TransferDetailsRowOwnProps & PartProps<"div">;

/** One more row, such as a purpose code. Put it in Transfer Details. */
export const TransferDetailsRow = forwardRef<HTMLDivElement, TransferDetailsRowProps>(
  function TransferDetailsRow(
    { label, value, copy = true, copyLabel, hint, children, ...props },
    ref,
  ) {
    const context = useContext(TransferContext);
    if (!context) throw new Error("TransferDetailsRow has to stand in Transfer Details.");
    const { size, isClosed, words } = context;
    return usePart(
      "div",
      "transfer-details-row",
      cn(
        "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] content-center items-center gap-x-2 border-border border-t first:border-t-0",
        "@min-[24rem]/transfer-rows:grid-cols-[7.5rem_minmax(0,1fr)_auto]",
        size === "sm" ? "min-h-9 py-1.5" : "min-h-12 py-2",
      ),
      {
        ...props,
        children: (
          <>
            <dt
              data-slot="transfer-details-label"
              className={cn(
                "col-start-1 min-w-0 text-muted-foreground text-xs leading-5 wrap-anywhere @min-[24rem]/transfer-rows:text-[0.8125rem]",
                hint && "self-baseline",
              )}
            >
              {label}
            </dt>
            <dd
              data-slot="transfer-details-value"
              className={cn(
                "col-start-1 m-0 min-w-0 font-medium tabular-nums wrap-anywhere @min-[24rem]/transfer-rows:col-start-2 @min-[24rem]/transfer-rows:row-start-1",
                // Two lines: the label stands beside the first.
                hint && "self-baseline",
                size === "sm" ? "text-[0.8125rem] leading-5" : "text-sm leading-6",
              )}
            >
              {children ?? <bdi suppressHydrationWarning>{value}</bdi>}
              {hint && (
                <span
                  data-slot="transfer-details-hint"
                  className="block font-normal text-muted-foreground text-xs leading-5"
                >
                  {hint}
                </span>
              )}
            </dd>
            {/* A list like this takes only labels and values, so the button is a value too. */}
            {copy !== false && !isClosed && (
              <dd
                data-slot="transfer-details-copy"
                className="col-start-2 row-span-2 row-start-1 m-0 @min-[24rem]/transfer-rows:col-start-3 @min-[24rem]/transfer-rows:row-span-1 print:hidden"
              >
                <CopyButton
                  size={size === "sm" ? "xs" : "sm"}
                  value={typeof copy === "string" ? copy : value}
                  label={copyLabel ?? words.copy(label)}
                  copiedLabel={words.copied}
                  className="text-muted-foreground"
                />
              </dd>
            )}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export interface TransferRow {
  label: string;
  value: string;
  copy?: boolean | string | undefined;
}

export interface TransferDetailsOwnProps extends Pick<MoneySettings, "currency" | "locale"> {
  /** Who gets the money, as their bank knows them. */
  name: string;
  /** What to pay in all: `64.9` or `"64.90"`. */
  amount: MoneyAmount;
  /** With or without spaces: it is shown in groups of four, and copied without them. */
  iban?: string | undefined;
  bic?: string | undefined;
  /** The name of the bank. */
  bank?: string | undefined;
  /** What tells you whose payment it is. It is copied exactly as it is. */
  reference?: string | undefined;
  /** What other countries need: an account number, a sort code, a routing number. */
  rows?: readonly TransferRow[] | undefined;
  /** The last day to pay: `"2027-06-14"`. */
  due?: PlainDate | undefined;
  /**
   * Whether the money has come. With `short` everything asks for the rest, and once it is `received`
   * or `expired` nothing can be copied or scanned. Default `"waiting"`.
   */
  status?: TransferStatus | undefined;
  /** What has come so far. */
  received?: MoneyAmount | undefined;
  /**
   * The code for a bank's app: drawn for euros to an IBAN, none, or a drawing of your own. Default
   * `"auto"`.
   */
  code?: "auto" | "none" | ReactNode | undefined;
  /** On a surface of its own, or without one. Default `"card"`. */
  variant?: "card" | "plain" | undefined;
  /** Default `"md"`. */
  size?: Size | undefined;
  /** The words, for another language. */
  labels?: Partial<TransferDetailsLabels> | undefined;
  /** More rows, as TransferDetailsRow. */
  children?: ReactNode | undefined;
}

export type TransferDetailsProps = TransferDetailsOwnProps &
  Omit<PartProps<"div">, keyof TransferDetailsOwnProps>;

const negative = (amount: MoneyAmount): MoneyAmount =>
  typeof amount === "number" ? -amount : `-${amount.trim()}`;

/** What is missing, or null when that can't be told or nothing is. */
function restOf(amount: MoneyAmount, received: MoneyAmount, currency: string): string | null {
  try {
    const rest = sumMoney([amount, negative(received)], currency);
    return Number(rest) > 0 ? rest : null;
  } catch {
    return null;
  }
}

/** The amount in the form that a bank's field takes: without a sign, a space or a point for thousands. */
function amountToType(amount: MoneyAmount, currency: string, locale: Intl.LocalesArgument): string {
  try {
    const exact = sumMoney([amount], currency);
    const point = new Intl.NumberFormat(locale)
      .formatToParts(1.5)
      .find(({ type }) => type === "decimal")?.value;
    // A bank's field takes no Arabic decimal sign, as it takes no Arabic digits.
    return exact.replace(".", point === "," ? "," : ".");
  } catch {
    return String(amount);
  }
}

const tones: Record<TransferStatus, InlineMessageProps> = {
  waiting: { tone: "default" },
  received: { tone: "success" },
  short: { tone: "warning", toneLabel: null },
  expired: { tone: "error", toneLabel: null },
};

/**
 * What to type for a bank transfer, each part to copy, with a code that a bank's app reads. It asks no
 * bank whether the money has come: pass `status`.
 */
export const TransferDetails = forwardRef<HTMLDivElement, TransferDetailsProps>(
  function TransferDetails(
    {
      name,
      amount,
      currency: givenCurrency,
      locale: givenLocale,
      iban,
      bic,
      bank,
      reference,
      rows,
      due,
      status = "waiting",
      received,
      code = "auto",
      variant = "card",
      size = "md",
      labels,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const id = useId();
    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs<HTMLDivElement>(root, forwardedRef);
    const {
      currency = "",
      locale,
      format,
    } = useMoney({ currency: givenCurrency, locale: givenLocale }, "TransferDetails");
    const words = { ...defaultLabels, ...labels };
    const [isOpen, setOpen] = useState(false);
    const isClosed = status === "received" || status === "expired";

    const rest =
      status === "short" && received !== undefined ? restOf(amount, received, currency) : null;
    const toPay = rest ?? amount;
    const shown = format(toPay);

    const canDraw = code === "auto" && !isClosed && iban !== undefined && currency === "EUR";
    const { drawing, problem } = useMemo(() => {
      if (!canDraw || iban === undefined) return { drawing: null, problem: "" };
      const isStructured = reference !== undefined && isCreditorReference(reference);
      try {
        const text = transferCode({
          name,
          iban,
          bic,
          amount: toPay,
          reference: isStructured ? reference.replace(/\s/g, "") : undefined,
          text: isStructured ? undefined : reference,
        });
        // The rules ask for level M, and for no higher one.
        return { drawing: encodeQr(text, { level: "M", boost: false }), problem: "" };
      } catch (error) {
        return { drawing: null, problem: error instanceof Error ? error.message : String(error) };
      }
    }, [canDraw, name, iban, bic, toPay, reference]);

    useEffect(() => {
      // A wrong code would be worse than none.
      if (problem) warn(`TransferDetails draws no code. ${problem}`);
    }, [problem]);

    // The button that had it may have gone when the money came.
    useFocusHandover(root, status, () => root.current);

    const hasOwn =
      !isClosed && code !== "auto" && code !== "none" && code != null && typeof code !== "boolean";
    const bareIban = iban?.replace(/\s/g, "").toUpperCase();

    let message: ReactNode = words.waiting;
    if (status === "received") message = words.received(format(received ?? amount));
    else if (status === "expired") message = words.expired;
    else if (rest !== null && received !== undefined) {
      message = words.short({ received: format(received), rest: shown });
    }

    return usePart(
      "div",
      "transfer-details",
      cn(
        "@container/transfer block w-full min-w-0 text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        variant === "card" &&
          "rounded-(--glowyx-transfer-details-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-(length:--glowyx-line,1px) border-border bg-card shadow-foreground/6 shadow-xs print:shadow-none",
        variant === "card" &&
          (size === "sm"
            ? "p-(--glowyx-transfer-details-pad,--spacing(3.5))"
            : "p-(--glowyx-transfer-details-pad,--spacing(5))"),
      ),
      {
        role: "group",
        "aria-label": props["aria-labelledby"] ? undefined : words.title,
        // Takes the focus when the button that had it goes.
        tabIndex: -1,
        ...props,
        children: (
          <TransferContext.Provider value={{ size, isClosed, words }}>
            <InlineMessage
              live="polite"
              size={size}
              suppressHydrationWarning
              icon={
                status === "waiting" ? (
                  <Clock3Icon data-slot="transfer-details-clock" className="size-4" />
                ) : undefined
              }
              {...tones[status]}
              data-slot="transfer-details-status"
              className={cn(
                status === "waiting" ? "text-muted-foreground" : "font-medium",
                size === "sm" ? "mb-1.5" : "mb-2",
              )}
            >
              {message}
            </InlineMessage>
            <div
              data-slot="transfer-details-body"
              className={cn(
                "flex min-w-0 flex-col @min-[36rem]/transfer:flex-row @min-[36rem]/transfer:items-start print:flex-row print:items-start",
                size === "sm" ? "gap-x-5" : "gap-x-8",
              )}
            >
              <div
                data-slot="transfer-details-rows"
                className="@container/transfer-rows min-w-0 flex-1"
              >
                <dl data-slot="transfer-details-list" className="m-0">
                  <TransferDetailsRow
                    label={rest === null ? words.amount : words.rest}
                    value={amountToType(toPay, currency, locale)}
                    copyLabel={words.copy(words.amount)}
                  >
                    <span
                      data-slot="transfer-details-amount"
                      className={cn(
                        "font-semibold tracking-tight",
                        size === "sm" ? "text-lg leading-6" : "text-xl leading-7",
                      )}
                      suppressHydrationWarning
                    >
                      {shown}
                    </span>
                  </TransferDetailsRow>
                  <TransferDetailsRow label={words.name} value={name} />
                  {bareIban && (
                    <TransferDetailsRow label={words.iban} value={bareIban}>
                      <bdi dir="ltr">{bareIban.replace(/.{4}(?=.)/g, "$& ")}</bdi>
                    </TransferDetailsRow>
                  )}
                  {rows?.map((row) => (
                    <TransferDetailsRow key={row.label} {...row} />
                  ))}
                  {bic && <TransferDetailsRow label={words.bic} value={bic} />}
                  {bank && <TransferDetailsRow label={words.bank} value={bank} />}
                  {reference && (
                    <TransferDetailsRow
                      label={words.reference}
                      value={reference}
                      hint={isClosed ? undefined : words.referenceHint}
                    />
                  )}
                  {due && !isClosed && (
                    <TransferDetailsRow
                      label={words.due}
                      value={formatDate(due, { dateStyle: "long", locale })}
                      copy={false}
                    />
                  )}
                  {children}
                </dl>
              </div>
              {(drawing || hasOwn) && (
                <div
                  data-slot="transfer-details-scan"
                  className="flex min-w-0 shrink-0 flex-col items-start gap-3 pt-2 @min-[36rem]/transfer:items-center @min-[36rem]/transfer:pt-1"
                >
                  <Button
                    variant="outline"
                    size="sm"
                    aria-expanded={isOpen}
                    aria-controls={`${id}-code`}
                    onClick={() => setOpen(!isOpen)}
                    className="max-w-full @min-[36rem]/transfer:hidden print:hidden"
                  >
                    <QrCodeIcon aria-hidden="true" />
                    {isOpen ? words.hideCode : words.showCode}
                  </Button>
                  <div
                    id={`${id}-code`}
                    data-slot="transfer-details-code"
                    className={cn(
                      "flex-col items-center gap-2 @min-[36rem]/transfer:flex print:flex",
                      isOpen ? "flex" : "hidden",
                    )}
                  >
                    {drawing ? (
                      <svg
                        role="img"
                        aria-label={words.code({ amount: shown, name })}
                        // Four empty squares on each side: readers need them.
                        viewBox={`-4 -4 ${drawing.size + 8} ${drawing.size + 8}`}
                        shapeRendering="crispEdges"
                        data-slot="transfer-details-drawing"
                        // Dark on white in a dark theme too, or many apps can't read it.
                        className="block size-(--glowyx-transfer-details-code-size,--spacing(40)) rounded-md bg-white text-black ring-1 ring-border [print-color-adjust:exact] forced-color-adjust-none"
                        suppressHydrationWarning
                      >
                        <path fill="currentColor" d={drawing.path} />
                      </svg>
                    ) : (
                      code
                    )}
                    <p
                      data-slot="transfer-details-code-hint"
                      className="m-0 max-w-40 text-center text-muted-foreground text-xs leading-4 wrap-anywhere"
                    >
                      {words.codeHint}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </TransferContext.Provider>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-variant": variant, "data-size": size, "data-status": status },
    );
  },
);
