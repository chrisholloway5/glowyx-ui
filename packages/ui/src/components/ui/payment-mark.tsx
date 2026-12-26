import { cn } from "cn";
import {
  ArrowLeftRightIcon,
  BanknoteIcon,
  CalendarClockIcon,
  CoinsIcon,
  CreditCardIcon,
  GiftIcon,
  LandmarkIcon,
  type LucideIcon,
  ReceiptTextIcon,
  WalletIcon,
} from "lucide-react";
import {
  Children,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export type PaymentKind =
  "card" | "bank" | "wallet" | "invoice" | "later" | "cash" | "gift-card" | "transfer" | "coin";

export interface PaymentMarkOwnProps {
  /**
   * The way to pay, which sets the icon. A word that isn't one of these, such as a new one from your
   * provider, is drawn as a card. Default `"card"`.
   */
  kind?: PaymentKind | undefined;
  /** Its name, for a mark that stands alone. Beside a written name leave it out: the mark is then hidden from screen readers. */
  label?: string | undefined;
  /** Two to four letters in place of the icon, such as `"GC"`. More are cut. */
  initials?: string | undefined;
  /**
   * An official mark that you may use, as an `<img alt="">` or an `<svg>`. It is fitted into the box on
   * white, and never tinted. While a picture is missing the icon shows.
   */
  children?: ReactNode | undefined;
  /**
   * A small card with a faint line, one with a clear line, or the icon alone in the colour of the text.
   * Your own mark keeps its white box in all of them. Default `"plain"`.
   */
  variant?: "plain" | "outline" | "mono" | undefined;
  /** The box: 28, 38 or 50px wide. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
}

export type PaymentMarkProps = PaymentMarkOwnProps & PartProps<"span">;

const icons: Record<PaymentKind, LucideIcon> = {
  card: CreditCardIcon,
  bank: LandmarkIcon,
  wallet: WalletIcon,
  invoice: ReceiptTextIcon,
  later: CalendarClockIcon,
  cash: BanknoteIcon,
  "gift-card": GiftIcon,
  transfer: ArrowLeftRightIcon,
  coin: CoinsIcon,
};

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

/** Says once for each text, in development, that it is too long for the mark. */
function warnOfLongInitials(initials: string) {
  try {
    if (warned.has(initials) || process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  warned.add(initials);
  console.warn(
    `Glowyx UI: PaymentMark has room for four letters, so "${initials}" is cut. Shorten \`initials\`, and give the whole name in \`label\`.`,
  );
}

/** In rem, so that a mark grows with the text beside it. Its corners go square in a square theme. */
const boxSizes = {
  sm: "h-4.5 w-7 rounded-(--glowyx-payment-mark-radius,calc(var(--radius)*0.1875))",
  md: "h-6 w-9.5 rounded-(--glowyx-payment-mark-radius,calc(var(--radius)*0.25))",
  lg: "h-8 w-12.5 rounded-(--glowyx-payment-mark-radius,calc(var(--radius)*0.375))",
};

const iconSizes = { sm: "size-3", md: "size-4", lg: "size-5" };

/** For up to two letters, three and four: four wide ones have to fit too. */
const letterSizes = {
  sm: ["text-[0.625rem]", "text-[0.5rem]", "text-[0.4375rem]"],
  md: ["text-xs", "text-[0.6875rem]", "text-[0.5625rem]"],
  lg: ["text-base", "text-sm", "text-xs"],
};

const variantClasses = {
  plain: "border border-border bg-card text-card-foreground",
  outline: "border bg-transparent text-foreground",
  mono: "text-current",
};

/**
 * Holds the caller's own mark, with the icon behind it in a row that wraps. The icon is as wide as the
 * box: so a mark of any width sends it to the next line, which is cut off. A picture that is missing or
 * still on its way has no width, and the icon stays. No script has to watch it.
 */
const ownMark = [
  "absolute inset-0 flex flex-wrap content-start items-center justify-center overflow-hidden [border-radius:inherit] before:h-full before:content-['']",
  "[&>svg]:size-full [&>svg]:shrink-0 [&_picture]:contents",
  // The ratio of its width and height attributes would give a missing picture a width.
  "[&_img]:aspect-auto [&_img]:h-full [&_img]:w-auto [&_img]:max-w-full [&_img]:shrink-0 [&_img]:object-contain",
];

/** A way to pay as a small card: an icon, some letters, or an official mark of yours in the same box. */
export const PaymentMark = forwardRef<HTMLSpanElement, PaymentMarkProps>(function PaymentMark(
  { kind = "card", label, initials, variant = "plain", size = "md", children, ...props },
  ref,
) {
  const known = Object.hasOwn(icons, kind) ? kind : "card";
  const Icon = icons[known];
  const letters = Array.from(initials?.trim() ?? "");
  if (letters.length > 4) warnOfLongInitials(initials ?? "");
  const hasOwn = Children.toArray(children).length > 0;

  const drawing =
    letters.length > 0 ? (
      <span
        data-slot="payment-mark-initials"
        className={cn(
          "font-semibold leading-none",
          letterSizes[size][Math.min(Math.max(letters.length, 2), 4) - 2],
        )}
      >
        {letters.slice(0, 4).join("")}
      </span>
    ) : (
      <Icon
        data-slot="payment-mark-icon"
        aria-hidden="true"
        strokeWidth={1.5}
        className={iconSizes[size]}
      />
    );

  return usePart(
    "span",
    "payment-mark",
    cn(
      "relative inline-flex shrink-0 select-none items-center justify-center align-middle",
      boxSizes[size],
      hasOwn
        ? // White in every mode, so what stands on it is dark in every mode.
          "border border-border bg-white text-neutral-800 [print-color-adjust:exact] forced-color-adjust-none"
        : variantClasses[variant],
      variant === "outline" && "border-input",
      variant === "mono" && !hasOwn && "w-auto",
    ),
    {
      ...props,
      children: hasOwn ? (
        <span data-slot="payment-mark-own" className={cn(ownMark)}>
          {children}
          <span
            data-slot="payment-mark-fallback"
            className="flex size-full shrink-0 items-center justify-center"
          >
            {drawing}
          </span>
        </span>
      ) : (
        drawing
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-kind": known,
      "data-variant": variant,
      "data-size": size,
      ...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true }),
    },
  );
});

export interface PaymentMarksOwnProps {
  /** The name of the list, for screen readers. Default `"We accept"`. */
  label?: string | undefined;
  /** At most so many are drawn, and the rest are a number: "+3". Default `6`. */
  max?: number | undefined;
  /**
   * What a screen reader says for the number, and what it shows under a mouse. It gets the labels of
   * the marks that aren't drawn. Default `"and 2 more: Cash, Invoice"`.
   */
  moreLabel?: ((count: number, names: string[]) => string) | undefined;
  /** The marks, each with its `label`. */
  children?: ReactNode | undefined;
}

export type PaymentMarksProps = PaymentMarksOwnProps & PartProps<"ul">;

const nameMore = (count: number, names: string[]) =>
  names.length > 0 ? `and ${count} more: ${names.join(", ")}` : `and ${count} more`;

const labelOf = (mark: ReactNode): string[] => {
  if (!isValidElement(mark)) return [];
  const { label } = (mark as ReactElement<{ label?: unknown }>).props;
  return typeof label === "string" && label !== "" ? [label] : [];
};

/** The ways to pay that a shop takes, in a row. */
export const PaymentMarks = forwardRef<HTMLUListElement, PaymentMarksProps>(function PaymentMarks(
  { label = "We accept", max = 6, moreLabel = nameMore, children, ...props },
  ref,
) {
  const marks = Children.toArray(children);
  const shown = marks.slice(0, Math.max(0, max));
  const rest = marks.slice(shown.length);
  const more = rest.length > 0 ? moreLabel(rest.length, rest.flatMap(labelOf)) : "";

  const list = usePart(
    "ul",
    "payment-marks",
    "m-0 flex list-none flex-wrap items-center gap-1.5 p-0",
    {
      ...props,
      children: (
        <>
          {shown.map((mark, index) => (
            <li
              key={isValidElement(mark) && mark.key !== null ? mark.key : index}
              data-slot="payment-marks-item"
              className="flex"
            >
              {mark}
            </li>
          ))}
          {rest.length > 0 && (
            <li
              data-slot="payment-marks-more"
              title={more}
              className="relative whitespace-nowrap px-0.5 font-medium text-muted-foreground text-xs tabular-nums"
            >
              {/* Or a page from right to left writes "3+". */}
              <span aria-hidden="true" dir="ltr">
                +{rest.length}
              </span>
              <span data-slot="payment-marks-names" className="sr-only">
                {more}
              </span>
            </li>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    // Safari takes a list without bullets for no list.
    { role: "list", "aria-label": label },
  );
  return marks.length === 0 ? null : list;
});
