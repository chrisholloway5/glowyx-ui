"use client";

import { cn } from "cn";
import { CalendarXIcon, SnowflakeIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, type ReactNode, useId } from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useToday } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import type { InstantLike } from "../../lib/time-zone.js";
import { Skeleton } from "./skeleton.js";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

let warned = false;

/** Once, and without the number: it would go on into the logs. */
function warnOfLongNumber() {
  try {
    if (warned || process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  warned = true;
  console.warn(
    "Glowyx UI: PaymentCard was given more than four digits in `last4`, and drew the last four. Cut the number on your server: what a page is given can be read there.",
  );
}

function lastFour(given: string): string {
  const digits = given.replace(/\D/g, "");
  if (digits.length > 4) warnOfLongNumber();
  return digits.slice(-4);
}

/** How the digits stand on cards of this length: 4-6-5 for fifteen, 4-6-4 for fourteen, else by fours. */
function groupsOf(length: number, grouping: string | undefined): number[] {
  const own = (grouping ?? "").split("-").map(Number);
  if (own.every((count) => Number.isInteger(count) && count > 0)) return own;
  const whole = Math.min(Math.max(Math.round(length) || 16, 4), 19);
  if (whole === 15) return [4, 6, 5];
  if (whole === 14) return [4, 6, 4];
  const groups = Array<number>(Math.floor(whole / 4)).fill(4);
  return whole % 4 ? [...groups, whole % 4] : groups;
}

export interface PaymentCardNumberOwnProps {
  /** The last four digits. Of more only the last four are drawn. */
  last4: string;
  /** How many digits the number has. Default `16`. */
  numberLength?: number | undefined;
  /** How they are grouped, such as `"4-4-4-4"`. Default: as cards of that length have them, 4-6-5 for fifteen. */
  grouping?: string | undefined;
  /** Four dots and the last four digits alone, for a line of text. Default `false`. */
  short?: boolean | undefined;
  /** What it says to screen readers. Default `"ending in 4242"`. */
  label?: string | undefined;
}

export type PaymentCardNumberProps = PaymentCardNumberOwnProps &
  Omit<PartProps<"span">, keyof PaymentCardNumberOwnProps | "children">;

/** Dots for the digits that nobody may see, and the last four. It reads from left to right everywhere. */
export const PaymentCardNumber = forwardRef<HTMLSpanElement, PaymentCardNumberProps>(
  function PaymentCardNumber(
    { last4, numberLength = 16, grouping, short = false, label, ...props },
    ref,
  ) {
    const digits = lastFour(last4);
    const groups = groupsOf(numberLength, grouping);
    const total = groups.reduce((sum, count) => sum + count, 0);
    // One text with a dot for each hidden digit, cut into its groups.
    const all = short ? digits.padStart(8, "•") : digits.padStart(total, "•");
    let at = 0;
    const pieces = (short ? [4, 4] : groups).map((count) => {
      const start = at;
      at += count;
      return { start, text: all.slice(start, at) };
    });
    return usePart(
      "span",
      "payment-card-number",
      "inline-flex gap-[0.6em] whitespace-nowrap tabular-nums",
      {
        ...props,
        children: pieces.map(({ start, text }) => (
          <span key={start} data-slot="payment-card-digits">
            {text}
          </span>
        )),
      },
      ref as ForwardedRef<HTMLElement>,
      { dir: "ltr", role: "img", "aria-label": label ?? `ending in ${digits}` },
    );
  },
);

export type PaymentCardChipProps = Omit<PartProps<"svg">, "children">;

/** The contacts of a card, as a drawing. It is as high as the text around it unless a class says more. */
export const PaymentCardChip = forwardRef<SVGSVGElement, PaymentCardChipProps>(
  function PaymentCardChip(props, ref) {
    return usePart(
      "svg",
      "payment-card-chip",
      "h-[1em] w-auto shrink-0 [print-color-adjust:exact]",
      {
        ...props,
        children: (
          <>
            <rect
              x="1"
              y="1"
              width="38"
              height="28"
              rx="5"
              fill="color-mix(in oklab, var(--glow-3, oklch(0.87 0.16 95)) 40%, oklch(0.86 0.01 90))"
            />
            <path
              d="M1 10h12M1 20h12M27 10h12M27 20h12M13 1v28M27 1v28M13 15h14"
              fill="none"
              stroke="oklch(0.45 0.03 85)"
              strokeWidth="1.2"
            />
          </>
        ),
      },
      ref as unknown as ForwardedRef<HTMLElement>,
      { viewBox: "0 0 40 30", "aria-hidden": true },
    );
  },
);

export type PaymentCardStatus = "active" | "expired" | "frozen" | "loading";
export type PaymentCardSide = "front" | "back";

export interface PaymentCardFacts {
  /** `label` as you gave it. */
  label: string;
  issuer: string | undefined;
  last4: string;
  name: string | undefined;
  /** "04/2027" */
  expires: string | undefined;
  status: PaymentCardStatus;
}

/** The words that the card writes itself. */
export interface PaymentCardLabels {
  /** All that a screen reader says. Default "Debit card, Fjord Bank, ending in 4242, Mara Klein, expires 04/2027, expired". */
  describe: (card: PaymentCardFacts) => string;
  /** Over the date. Default "Valid thru". */
  expires: string;
  /** Default "Expired". */
  expired: string;
  /** Default "Frozen". */
  frozen: string;
  /** The whole name while it loads. Default "Loading card". */
  loading: string;
  /** Said after the name of a card that turns. Default "Show the back". */
  showBack: string;
  /** Default "Show the front". */
  showFront: string;
}

const defaultLabels: PaymentCardLabels = {
  describe: ({ label, issuer, last4, name, expires, status }) =>
    [
      label,
      issuer,
      last4 && `ending in ${last4}`,
      name,
      expires && `expires ${expires}`,
      status === "active" ? "" : status,
    ]
      .filter(Boolean)
      .join(", "),
  expires: "Valid thru",
  expired: "Expired",
  frozen: "Frozen",
  loading: "Loading card",
  showBack: "Show the back",
  showFront: "Show the front",
};

export interface PaymentCardOwnProps {
  /** The last four digits, and never more: this shows a card and takes no data. */
  last4: string;
  /** Who it belongs to. */
  name?: string | undefined;
  /** The month it is good to, with its last day: `"2027-04"` or `{ month: 4, year: 2027 }`. */
  expires?: string | { month: number; year: number } | undefined;
  /** The bank, or your own name for the card. */
  issuer?: string | undefined;
  /** What kind of card it is, for screen readers, such as `"Debit card"`. Default `"Card"`. */
  label?: string | undefined;
  /** Stands in the corner, normally a PaymentMark. */
  mark?: ReactNode | undefined;
  /** Default `"surface"`. */
  variant?: "surface" | "primary" | "gradient" | "dark" | "outline" | undefined;
  /** 200, 300 or 380px on its long side, and never wider than its place. What is on it grows with it. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Default `"landscape"`. */
  orientation?: "landscape" | "portrait" | undefined;
  /** Which side shows, when you hold that yourself. */
  side?: PaymentCardSide | undefined;
  /** Which side shows at first. Default `"front"`. */
  defaultSide?: PaymentCardSide | undefined;
  /** Puts a button over the card that turns it, and runs with the side that shows then. */
  onSideChange?: ((side: PaymentCardSide) => void) | undefined;
  /** A word for the back, such as where to call. Never a code. */
  backText?: string | undefined;
  /** Past its month an active card is expired by itself. Default `"active"`. */
  status?: PaymentCardStatus | undefined;
  /** How many digits the number has. Default `16`. */
  numberLength?: number | undefined;
  /** How they are grouped, such as `"4-4-4-4"`. Default: as cards of that length have them. */
  grouping?: string | undefined;
  /** Lies behind the words, such as Aurora. A veil over it keeps them readable. */
  background?: ReactNode | undefined;
  /** The time on the server, to know there already whether the card has expired. */
  now?: InstantLike | undefined;
  /** The words, for another language. */
  labels?: Partial<PaymentCardLabels> | undefined;
}

export type PaymentCardProps = PaymentCardOwnProps &
  Omit<PartProps<"div">, keyof PaymentCardOwnProps | "children">;

function monthOf(expires: PaymentCardOwnProps["expires"]) {
  const [year, month] =
    typeof expires === "string"
      ? (/^(\d{4})-(\d{1,2})/.exec(expires)?.slice(1).map(Number) ?? [])
      : [expires?.year, expires?.month];
  if (!year || !month || month < 1 || month > 12) return undefined;
  const text = String(month).padStart(2, "0");
  // Somebody's 27 is 2027.
  const full = String(year < 100 ? 2000 + year : year);
  return { iso: `${full}-${text}`, short: `${text}/${full.slice(-2)}`, long: `${text}/${full}` };
}

const widths = {
  landscape: {
    sm: "w-(--glowyx-payment-card-width,--spacing(50))",
    md: "w-(--glowyx-payment-card-width,--spacing(75))",
    lg: "w-(--glowyx-payment-card-width,--spacing(95))",
  },
  portrait: {
    sm: "w-[calc(var(--glowyx-payment-card-width,7.885rem*1.5858)/1.5858)]",
    md: "w-[calc(var(--glowyx-payment-card-width,11.83rem*1.5858)/1.5858)]",
    lg: "w-[calc(var(--glowyx-payment-card-width,14.98rem*1.5858)/1.5858)]",
  },
};

/** The colours of the words, and those of the ground below them. */
const looks = {
  surface: {
    text: "text-card-foreground",
    ground: "border-border bg-card",
    veil: "bg-card/70",
  },
  primary: {
    text: "text-primary-foreground",
    ground: "border-transparent bg-primary",
    veil: "bg-primary/70",
  },
  // White has 5.8:1 or more on it in light and in dark mode, measured in Chromium with the default colours.
  gradient: {
    text: "text-white",
    ground:
      "border-transparent bg-[linear-gradient(115deg,color-mix(in_oklab,var(--glow-1,oklch(0.58_0.22_265))_calc(84%_-_var(--glow-dark,0)*16%),black),color-mix(in_oklab,var(--glow-2,oklch(0.7_0.19_30))_calc(74%_-_var(--glow-dark,0)*6%),black))]",
    veil: "bg-black/55",
  },
  // Dark in both modes: the text's colour by day, and by night the muted one, on which the text is light.
  dark: {
    text: "text-[color-mix(in_oklab,var(--background)_calc((1_-_var(--glow-dark,0))*100%),var(--foreground))]",
    ground:
      "border-[color-mix(in_oklab,var(--border)_calc(var(--glow-dark,0)*100%),transparent)] bg-[color-mix(in_oklab,var(--foreground)_calc((1_-_var(--glow-dark,0))*100%),var(--muted))]",
    veil: "bg-[color-mix(in_oklab,color-mix(in_oklab,var(--foreground)_calc((1_-_var(--glow-dark,0))*100%),var(--muted))_70%,transparent)]",
  },
  outline: {
    text: "text-foreground",
    ground: "border-input bg-transparent",
    veil: "bg-background/70",
  },
};

const corners = "rounded-[min(var(--glowyx-payment-card-radius,var(--radius)),6cqmax)]";

/** A side turns about its middle, by a perspective of its own, so that nothing around it has to be 3D. */
const turning =
  "transition-[transform,visibility] duration-400 ease-in-out [backface-visibility:hidden] motion-reduce:transition-[opacity,visibility] motion-reduce:duration-200 motion-reduce:transform-none";
const turned = {
  shown: "[transform:perspective(60rem)_rotateY(0deg)]",
  // Hidden, and not only turned away: what is in it can't be reached either.
  front: "invisible [transform:perspective(60rem)_rotateY(180deg)] motion-reduce:opacity-0",
  back: "invisible [transform:perspective(60rem)_rotateY(-180deg)] motion-reduce:opacity-0",
};

/** Capitals where a script has them. Spread letters would tear Arabic ones apart. */
const hasCapitals = (name: string) =>
  !/[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\P{L}]/u.test(name);

/** Shows a saved bank card. It is one picture to a screen reader, and takes no number and no code. */
export const PaymentCard = forwardRef<HTMLElement, PaymentCardProps>(function PaymentCard(
  {
    last4,
    name,
    expires,
    issuer,
    label = "Card",
    mark,
    variant = "surface",
    size = "md",
    orientation = "landscape",
    side: ownSide,
    defaultSide = "front",
    onSideChange,
    backText,
    status: given = "active",
    numberLength = 16,
    grouping,
    background,
    now,
    labels,
    "aria-label": ownLabel,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const digits = lastFour(last4);
  const month = monthOf(expires);
  const today = useToday({ now });
  const isPast = month !== undefined && today !== null && month.iso < today.slice(0, 7);
  const status = given === "active" && isPast ? "expired" : given;
  const isLoading = status === "loading";
  const [wanted, setSide] = useControllableState({
    value: ownSide,
    defaultValue: defaultSide,
    onValueChange: onSideChange,
    name: "side",
  });
  const canTurn = onSideChange !== undefined && !isLoading;
  const side = isLoading ? "front" : wanted;
  const hint = useId();
  const backId = useId();

  const look = looks[variant];
  const isPortrait = orientation === "portrait";
  const Icon = status === "expired" ? CalendarXIcon : SnowflakeIcon;
  const owner = name?.trim() ?? "";

  const face = (own: PaymentCardSide, content: ReactNode) => (
    <span
      data-slot={`payment-card-${own}`}
      className={cn(
        "absolute inset-0 isolate flex flex-col text-start",
        corners,
        look.text,
        "shadow-[0_1.5cqmax_7cqmax_-1cqmax_color-mix(in_oklab,var(--glow-1,oklch(0.58_0.22_265))_calc(var(--glow-dark,0)*38%),transparent)]",
        canTurn && [turning, own === side ? turned.shown : turned[own]],
      )}
    >
      <span
        data-slot="payment-card-ground"
        className={cn(
          "absolute inset-0 -z-1 overflow-hidden rounded-[inherit] border [print-color-adjust:exact]",
          look.ground,
          (status === "expired" || status === "frozen") && "saturate-25",
        )}
      >
        {background !== undefined && own === "front" && (
          <>
            {background}
            <span
              data-slot="payment-card-veil"
              className={cn("absolute inset-0 forced-colors:hidden", look.veil)}
            />
          </>
        )}
        <span
          data-slot="payment-card-sheen"
          className="absolute inset-0 rounded-[inherit] inset-shadow-[0_1px_0_rgb(255_255_255/0.22)]"
        />
      </span>
      {content}
    </span>
  );

  const bar = (classes: string) => <Skeleton className={cn("bg-current/20", classes)} />;
  const front = isLoading ? (
    <span
      data-slot="payment-card-content"
      className="flex size-full flex-col justify-between p-[6.5cqmax]"
    >
      {bar("h-[4.5cqmax] w-2/5")}
      <span data-slot="payment-card-bars" className="flex flex-col gap-[5cqmax]">
        {bar("h-[6.5cqmax] w-4/5")}
        {bar("h-[4cqmax] w-1/2")}
      </span>
    </span>
  ) : (
    <span
      data-slot="payment-card-content"
      className="flex size-full min-w-0 flex-col p-[6cqmax] text-[4.2cqmax]/[1.25]"
    >
      <span
        data-slot="payment-card-top"
        className="flex min-h-[8cqmax] items-start justify-between gap-[3cqmax]"
      >
        <span
          dir="auto"
          data-slot="payment-card-issuer"
          className="min-w-0 truncate font-semibold text-[4.8cqmax]"
        >
          {issuer}
        </span>
        {mark !== undefined && (
          <span data-slot="payment-card-mark" className="flex shrink-0">
            {mark}
          </span>
        )}
      </span>
      <span
        data-slot="payment-card-middle"
        className={cn(
          "flex items-center justify-between gap-[3cqmax]",
          isPortrait ? "mt-[6cqmax]" : "mt-[1.5cqmax]",
        )}
      >
        <PaymentCardChip className="h-[9cqmax]" />
        {(status === "expired" || status === "frozen") && (
          <span
            data-slot="payment-card-status"
            className="inline-flex min-w-0 items-center gap-[1.2cqmax] rounded-full border bg-background px-[2.4cqmax] py-[0.8cqmax] font-medium text-[3.8cqmax] text-foreground [&>svg]:size-[4cqmax] [&>svg]:shrink-0"
          >
            <Icon aria-hidden="true" />
            <span data-slot="payment-card-status-text" className="truncate">
              {words[status]}
            </span>
          </span>
        )}
      </span>
      <PaymentCardNumber
        last4={digits}
        numberLength={numberLength}
        grouping={grouping}
        short={isPortrait}
        className="mt-auto self-start font-medium text-[6.4cqmax]"
      />
      <span
        data-slot="payment-card-foot"
        className={cn(
          "flex min-w-0 justify-between gap-[3cqmax]",
          isPortrait
            ? "mt-[4cqmax] flex-col items-start gap-[2.5cqmax]"
            : "mt-[3.5cqmax] items-end",
        )}
      >
        <span
          dir="auto"
          data-slot="payment-card-name"
          className={cn(
            "min-w-0 max-w-full truncate",
            hasCapitals(owner) && "uppercase tracking-[0.04em]",
            // Once smaller, and what doesn't fit then ends in dots. The accessible name has all of it.
            Array.from(owner).length > (isPortrait ? 16 : 22) && "text-[max(3.5cqmax,0.5rem)]",
          )}
        >
          {owner}
        </span>
        {month && (
          <span
            data-slot="payment-card-date"
            className="flex shrink-0 items-baseline gap-[1.5cqmax] whitespace-nowrap"
          >
            <span data-slot="payment-card-date-label" className="text-[max(3.2cqmax,0.5rem)]">
              {words.expires}
            </span>
            <span dir="ltr" data-slot="payment-card-month" className="tabular-nums">
              {month.short}
            </span>
          </span>
        )}
      </span>
    </span>
  );

  const back = (
    <span
      data-slot="payment-card-content"
      className="flex size-full min-w-0 flex-col pt-[7cqmax] pb-[6cqmax] text-[4.2cqmax]/[1.35]"
    >
      <span
        data-slot="payment-card-stripe"
        className="block h-[11cqmax] shrink-0 border-y border-transparent bg-black/85 [print-color-adjust:exact]"
      />
      <span
        id={backId}
        dir="auto"
        data-slot="payment-card-back-text"
        className="mt-[5cqmax] line-clamp-4 min-h-0 px-[6cqmax] wrap-anywhere"
      >
        {backText}
      </span>
      <span
        data-slot="payment-card-foot"
        className="mt-auto flex items-end justify-between gap-[3cqmax] px-[6cqmax]"
      >
        <span dir="auto" data-slot="payment-card-issuer" className="min-w-0 truncate font-semibold">
          {issuer}
        </span>
        <PaymentCardNumber last4={digits} short />
      </span>
    </span>
  );

  const accessibleName =
    ownLabel ??
    (isLoading
      ? words.loading
      : words.describe({
          label,
          issuer,
          last4: digits,
          name: owner || undefined,
          expires: month?.long,
          status,
        }));

  return usePart(
    "div",
    "payment-card",
    cn(
      "relative block max-w-full shrink-0 [container-type:size]",
      widths[orientation][size],
      isPortrait ? "aspect-[54/85.6]" : "aspect-[85.6/54]",
    ),
    {
      ...props,
      children: (
        <>
          <span aria-hidden="true" data-slot="payment-card-sides" className="contents">
            {(canTurn || side === "front") && face("front", front)}
            {(canTurn || side === "back") && face("back", back)}
          </span>
          {canTurn && (
            <>
              {/* Over the card and not around it: a button's words are its name, and these are dots. */}
              <button
                type="button"
                data-slot="payment-card-turn"
                aria-label={accessibleName}
                aria-describedby={hint}
                className={cn(
                  "absolute inset-0 size-full cursor-(--glowyx-cursor-action,pointer) focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background focus-visible:outline-hidden",
                  corners,
                )}
                onClick={() => setSide(side === "front" ? "back" : "front")}
              />
              <span id={hint} hidden>
                {side === "front" ? words.showBack : words.showFront}
              </span>
              {/* The sides are hidden from screen readers, and the name says what is on the front. */}
              <span role="status" data-slot="payment-card-said" className="sr-only">
                {side === "back" ? backText : null}
              </span>
            </>
          )}
        </>
      ),
    },
    ref,
    {
      ...(!canTurn && {
        role: "img",
        "aria-label": accessibleName,
        "aria-describedby": side === "back" && backText ? backId : undefined,
      }),
      "aria-busy": isLoading || undefined,
      "data-variant": variant,
      "data-size": size,
      "data-orientation": orientation,
      "data-side": side,
      "data-status": status,
    },
  );
});
