import { cn } from "cn";
import {
  CalendarClockIcon,
  CalendarIcon,
  CircleCheckIcon,
  CircleOffIcon,
  CircleXIcon,
  ClockIcon,
  type LucideIcon,
} from "lucide-react";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";
import { Badge, type BadgeProps } from "./badge.js";

/** Whether something can be bought. The middle two can be ordered, and come later. */
export type StockStatusValue =
  "in-stock" | "low" | "pre-order" | "back-order" | "out-of-stock" | "discontinued";

/**
 * The words for each state. A function is given the number where one is shown, else `null`, and
 * writes it in the way of its language, with as many plurals as that has.
 */
export type StockStatusLabels = Record<
  StockStatusValue,
  string | ((count: number | null) => string)
>;

export interface StockStatusOwnProps {
  /**
   * The state. It wins over `count`, whose number is then shown for `"low"` alone, or with `exact`.
   * A word that isn't one of these counts as none.
   */
  status?: StockStatusValue | null | undefined;
  /**
   * How many there are: works out `in-stock`, `low` or `out-of-stock`. Less than 0 is out of stock too.
   * Without a number and without a `status` nothing is drawn, as unknown isn't in stock.
   */
  count?: number | null | undefined;
  /** From this number down it says how few are left. `0` turns that off. Default `5`. */
  lowAt?: number | undefined;
  /** Shows the number above `lowAt` too. Default `false`. */
  exact?: boolean | undefined;
  /** More words after the state, such as "Ships on 12 January". The dot keeps them for screen readers. */
  detail?: ReactNode | undefined;
  /**
   * An icon with words, a chip with words, or a dot whose words are read and shown under a mouse.
   * Default `"text"`.
   */
  variant?: "text" | "badge" | "dot" | undefined;
  /** Text of 12 or 14px, and the icon or dot that goes with it. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language or another voice. */
  labels?: Partial<StockStatusLabels> | undefined;
}

export type StockStatusProps = StockStatusOwnProps & Omit<PartProps<"span">, "children">;

/** The default words are English, and so is the way they write a number. */
const written = (count: number) => new Intl.NumberFormat("en").format(count);

const defaultLabels: StockStatusLabels = {
  "in-stock": (count) => (count === null ? "In stock" : `${written(count)} in stock`),
  low: (count) => (count === null ? "Only a few left" : `Only ${written(count)} left`),
  "pre-order": "Pre-order",
  "back-order": "Back-order",
  "out-of-stock": "Out of stock",
  discontinued: "Discontinued",
};

const looks: Record<
  StockStatusValue,
  { icon: LucideIcon; tone: Tone; badge: BadgeProps["variant"]; dot: string }
> = {
  "in-stock": { icon: CircleCheckIcon, tone: "success", badge: "success", dot: "full" },
  low: { icon: ClockIcon, tone: "warning", badge: "warning", dot: "half" },
  "pre-order": { icon: CalendarIcon, tone: "info", badge: "info", dot: "ring" },
  "back-order": { icon: CalendarClockIcon, tone: "info", badge: "info", dot: "ring" },
  "out-of-stock": { icon: CircleXIcon, tone: "default", badge: "secondary", dot: "bar" },
  discontinued: { icon: CircleOffIcon, tone: "default", badge: "outline", dot: "bar" },
};

/**
 * Four forms, so that a column of dots can be read without its colours: there, few, to order, gone.
 * Each is a border or a fill in one colour, which forced colours draw in the text's.
 */
const dotForms: Record<string, string> = {
  full: "size-(--stock-status-dot) rounded-full border-[length:calc(var(--stock-status-dot)/2)]",
  // Its fill is a picture, which forced colours would keep in the state's own colour.
  half: "size-(--stock-status-dot) rounded-full border-[1.5px] bg-[linear-gradient(to_top,var(--glowyx-tone)_50%,transparent_50%)] forced-colors:bg-[linear-gradient(to_top,CanvasText_50%,transparent_50%)] forced-color-adjust-none",
  ring: "size-(--stock-status-dot) rounded-full border-[1.5px]",
  bar: "w-(--stock-status-dot) rounded-full border-t-2",
};

const dotSizes = {
  sm: "[--stock-status-dot:var(--glowyx-stock-status-dot-size,0.375rem)]",
  md: "[--stock-status-dot:var(--glowyx-stock-status-dot-size,0.5rem)]",
};

function stateOf(
  status: StockStatusValue | null | undefined,
  count: number | null,
  lowAt: number,
): StockStatusValue | null {
  if (status != null && Object.hasOwn(looks, status)) return status;
  if (count === null) return null;
  if (count <= 0) return "out-of-stock";
  return count <= lowAt ? "low" : "in-stock";
}

const isWord = (detail: ReactNode) =>
  detail != null && typeof detail !== "boolean" && detail !== "";

/** Says whether something can be bought, from a state or from a number. */
export const StockStatus = forwardRef<HTMLSpanElement, StockStatusProps>(function StockStatus(
  {
    status,
    count,
    lowAt = 5,
    exact = false,
    detail,
    variant = "text",
    size = "md",
    labels,
    ...props
  },
  ref,
) {
  const number = typeof count === "number" && !Number.isNaN(count) ? count : null;
  const state = stateOf(status, number, lowAt);
  const known = state ?? "out-of-stock";
  const { icon: Icon, tone, badge, dot } = looks[known];

  const isShown =
    number !== null && number > 0 && (known === "low" || (exact && known === "in-stock"));
  const label = labels?.[known] ?? defaultLabels[known];
  const words = typeof label === "function" ? label(isShown ? number : null) : label;
  const hasDetail = isWord(detail);
  const isDot = variant === "dot";

  const wordsAndDetail = (
    <>
      <span
        data-slot="stock-status-label"
        className="font-medium text-foreground"
        suppressHydrationWarning
      >
        {words}
      </span>{" "}
      {hasDetail && (
        // The spaces stand outside the dot, or a name made of both would run the words together.
        <span>
          <span aria-hidden="true">·</span> <span data-slot="stock-status-detail">{detail}</span>
        </span>
      )}
    </>
  );

  const element = usePart(
    "span",
    "stock-status",
    cn(
      "relative inline-flex max-w-full text-start text-muted-foreground",
      size === "sm" ? "text-xs/4" : "text-sm/5",
      toneRing[tone],
      // As high as a line, so that it stands beside a word as a word would.
      isDot ? "h-[1lh] items-center" : "items-start gap-x-1.5",
      variant === "badge" && "flex-wrap items-center gap-y-1",
    ),
    {
      ...(isDot && {
        title: typeof detail === "string" && hasDetail ? `${words}, ${detail}` : words,
        suppressHydrationWarning: true,
      }),
      ...props,
      children: isDot ? (
        <>
          <span
            data-slot="stock-status-dot"
            aria-hidden="true"
            className={cn(
              // The mouse finds it 8px around, for its title.
              "relative block shrink-0 border-(--glowyx-tone) after:absolute after:-inset-2",
              "[print-color-adjust:exact] forced-colors:border-[CanvasText]",
              dotSizes[size],
              dotForms[dot],
              dot !== "bar" &&
                "shadow-[0_0_6px_color-mix(in_oklab,var(--glowyx-tone)_calc(var(--glow-dark,0)*70%),transparent)]",
            )}
          />
          <span data-slot="stock-status-words" className="sr-only">
            <span suppressHydrationWarning>{words}</span>
            {hasDetail && (
              <span>
                , <span>{detail}</span>
              </span>
            )}
          </span>
        </>
      ) : variant === "badge" ? (
        <>
          <Badge
            data-slot="stock-status-badge"
            variant={badge}
            className={cn(
              "max-w-full whitespace-normal wrap-anywhere",
              size === "md" && "px-2.5 text-[0.8125rem]/4.5 [&>svg]:size-3.5",
            )}
          >
            <Icon aria-hidden="true" />
            {/* In an element of its own, or a page translator breaks it when the icon changes. */}
            <span data-slot="stock-status-label" className="min-w-0">
              {words}
            </span>
          </Badge>{" "}
          {hasDetail && (
            <span data-slot="stock-status-detail" className="wrap-break-word min-w-0">
              {detail}
            </span>
          )}
        </>
      ) : (
        <>
          <span
            data-slot="stock-status-icon"
            aria-hidden="true"
            className={cn(
              "flex h-[1lh] shrink-0 items-center text-(--glowyx-tone)",
              size === "sm" ? "[&>svg]:size-3.5" : "[&>svg]:size-4",
            )}
          >
            <Icon />
          </span>
          <span data-slot="stock-status-words" className="wrap-break-word min-w-0">
            {wordsAndDetail}
          </span>
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-status": known, "data-variant": variant, "data-size": size },
  );
  return state === null ? null : element;
});
