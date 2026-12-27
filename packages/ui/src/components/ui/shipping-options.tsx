"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import {
  Children,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type HTMLAttributes,
  isValidElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type MoneySettings, type UseMoneyReturn, useMoney } from "../../hooks/use-money.js";
import { useToday } from "../../hooks/use-now.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import { formatDate, formatDateRange } from "../../lib/date-format.js";
import { daysBetween, isPlainDate, type PlainDate } from "../../lib/date-utils.js";
import type { MoneyAmount } from "../../lib/money.js";
import { dayLabel } from "../../lib/relative-format.js";
import { type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { typeOf } from "../../lib/unwrap-element.js";
import { Button } from "./button.js";
import {
  ChoiceCardDescription,
  ChoiceCardMedia,
  ChoiceCardTitle,
  RadioCard,
} from "./choice-card.js";
import { Collapsible, CollapsibleContent } from "./collapsible.js";
import { FormValue } from "./form-value.js";
import { InlineMessage } from "./inline-message.js";
import { Price } from "./price.js";
import { RadioGroup } from "./radio-group.js";
import { Skeleton } from "./skeleton.js";

/** A day such as `"2027-01-06"`, or a moment in it: a Date, milliseconds or a text with its zone. */
export type ShippingDay = PlainDate | InstantLike;

export interface ShippingOptionOwnProps {
  /** What `onValueChange` gets and the form sends. */
  value: string;
  /** What the service is called, such as "Standard". It stands below the day, which people ask for first. */
  title: string;
  /** The day it arrives, or the first and the last of several. A moment is read in `timeZone`. */
  arrives?: ShippingDay | readonly [from: ShippingDay, to: ShippingDay] | undefined;
  /** Words of your own in its place, such as "Ready in two hours". */
  arrivesText?: string | undefined;
  /** What it costs. 0 is written as "Free", and without a price there is none. */
  price?: MoneyAmount | undefined;
  /** What it cost before, struck through beside the price. */
  was?: MoneyAmount | undefined;
  /** An icon in a quiet square, before the text. */
  icon?: ReactNode | undefined;
  /** One more line, such as "With a signature". */
  note?: ReactNode | undefined;
  /** It can't be chosen. Say why in `reason`. Default `false`. */
  disabled?: boolean | undefined;
  /** Why it can't be: "Not for parcels over 30 kg". It shows while the option is disabled. */
  reason?: ReactNode | undefined;
  /** What belongs to it, such as the shop to collect from. It is there only while it is chosen. */
  children?: ReactNode | undefined;
}

export interface ShippingOptionsLabels {
  /** The name of the choice, for a screen reader. Default "Delivery". */
  name: string;
  /** What stands for a price of 0. Default "Free". */
  free: string;
  /** A day that is today or tomorrow. Both are written already. Default "Tomorrow, 6 Jan". */
  near: (day: string, date: string) => string;
  /**
   * What a screen reader reads for two days. Default "Wednesday 6 January to Friday 8 January", or
   * what DateSettingsProvider says.
   */
  range: (from: string, to: string) => string;
  /** The name of a radio button. Default "Tuesday 5 January, Express, €9.90". */
  option: (option: { day: string | undefined; title: string; price: string | undefined }) => string;
  /** Read once others have come. Default "3 ways to get it". */
  found: (count: number) => string;
  /** Default "Looking for the ways to get it". */
  loading: string;
  /** Default "We can't deliver to this address." */
  none: string;
  /** Default "The ways to get it couldn't be loaded." */
  failed: string;
  /** Default "Try again". */
  retry: string;
  /** What was chosen is gone. Default "Express isn't available any more. Please choose again." */
  gone: (before: string | undefined) => string;
  /** The same, with another in its place. Default "Express isn't available any more. Standard is chosen now." */
  replaced: (now: string, before: string | undefined) => string;
}

const isGone = (before = "Your choice") => `${before} isn't available any more.`;

const defaultLabels: Omit<ShippingOptionsLabels, "range"> = {
  name: "Delivery",
  free: "Free",
  near: (day, date) => `${day}, ${date}`,
  option: ({ day, title, price }) => [day, title, price].filter(Boolean).join(", "),
  found: (count) => `${count} ${count === 1 ? "way" : "ways"} to get it`,
  loading: "Looking for the ways to get it",
  none: "We can't deliver to this address.",
  failed: "The ways to get it couldn't be loaded.",
  retry: "Try again",
  gone: (before) => `${isGone(before)} Please choose again.`,
  replaced: (now, before) => `${isGone(before)} ${now} is chosen now.`,
};

export interface ShippingOptionsOwnProps extends Pick<MoneySettings, "currency"> {
  /** The chosen option, when you hold it. `null` is none. */
  value?: string | null | undefined;
  /** The one at the start, and after a form's reset. Default `null`: nothing is chosen for people. */
  defaultValue?: string | null | undefined;
  /**
   * Called with what people choose. And with `null` when the options change and the chosen one isn't
   * among them, so that its price leaves your total.
   */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The options, when nothing has to stand between them. Each takes the props of ShippingOption. */
  options?: readonly ShippingOptionOwnProps[] | undefined;
  /**
   * Where the options stand. While they load, those of the last address stay, faded, if you go on
   * passing them. `"no-options"` is the same as none. Default `"ready"`.
   */
  status?: "ready" | "loading" | "error" | "no-options" | undefined;
  /** Adds a button to a failed list. Set `status` to `"loading"` in it. */
  onRetry?: (() => void) | undefined;
  /** What people can do when there is no way to their address, such as a link to your shops. */
  empty?: ReactNode | undefined;
  /**
   * Chooses the first option that can be had while nothing is chosen, and in place of one that is gone,
   * which a message says. Default `false`.
   */
  autoSelect?: boolean | undefined;
  /** Frames of their own, or rows in one. Default `"cards"`. */
  variant?: "cards" | "rows" | undefined;
  /** The room inside, and the text. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The name in the form's data. */
  name?: string | undefined;
  /** Whether the form needs a choice. Default `false`. */
  required?: boolean | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /**
   * Where it is delivered. Moments are read there, and it decides what is tomorrow. Default: that of
   * DateSettingsProvider, else the visitor's.
   */
  timeZone?: TimeZoneId | undefined;
  /** The language of days and prices. Default: that of the providers, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The time on the server, so that its HTML says already what is tomorrow. */
  now?: InstantLike | undefined;
  /** The words, for another language. */
  labels?: Partial<ShippingOptionsLabels> | undefined;
  /** ShippingOptions, in groups or not, in place of `options`. */
  children?: ReactNode | undefined;
}

export type ShippingOptionsProps = ShippingOptionsOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof ShippingOptionsOwnProps>;

interface Looks {
  variant: "cards" | "rows";
  size: "sm" | "md";
}

interface Shared extends Looks, Pick<ShippingOptionsOwnProps, "currency" | "locale"> {
  /** What shows as chosen. */
  current: string | null;
  /** There is one way only, and nothing to choose. */
  isOnly: boolean;
  dates: { locale: Intl.LocalesArgument; timeZone: TimeZoneId };
  /** The day it is where it is delivered, once that is known. */
  today: PlainDate | null;
  money: UseMoneyReturn;
  words: ShippingOptionsLabels;
}

const ShippingOptionsContext = createContext<Shared | null>(null);

function useShippingOptions(part: string): Shared {
  const shared = useContext(ShippingOptionsContext);
  if (!shared) throw new Error(`Glowyx UI: ${part} must stand inside ShippingOptions.`);
  return shared;
}

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/** `isHeavy && "With two people"` is false for all others. */
const isThere = (node: ReactNode) => node != null && typeof node !== "boolean" && node !== "";

/**
 * The options among the children, so that a server knows already whether there is a choice at all.
 * `null` stands for a component of the page's own, which can't be looked into.
 */
function optionsIn(children: ReactNode): (ShippingOptionOwnProps | null)[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement(child)) return [];
    const type = typeOf(child);
    if (type === ShippingOption) return [child.props as ShippingOptionOwnProps];
    const isAround = type === ShippingOptionsGroup || type === Fragment || typeof type === "string";
    return isAround ? optionsIn((child.props as { children?: ReactNode }).children) : [null];
  });
}

const lists = { cards: "gap-(--glowyx-shipping-options-gap,--spacing(3))", rows: "gap-0" };

/**
 * How an order gets to people: each way with the day it arrives, first, and what it costs. The options
 * come from you, and so does what they cost.
 */
export const ShippingOptions = forwardRef<HTMLDivElement, ShippingOptionsProps>(
  function ShippingOptions(
    {
      value: givenValue,
      defaultValue = null,
      onValueChange,
      options,
      status = "ready",
      onRetry,
      empty,
      autoSelect = false,
      variant = "cards",
      size = "md",
      name,
      required,
      disabled = false,
      currency,
      timeZone: givenZone,
      locale,
      now,
      labels,
      className,
      children = options?.map((option) => <ShippingOption key={option.value} {...option} />),
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    forwardedRef,
  ) {
    const dates = useDateSettings({ locale, timeZone: givenZone, now });
    const today = useToday({ timeZone: dates.timeZone, now: dates.now });
    const money = useMoney({ currency, locale }, "ShippingOptions");
    const words = { ...defaultLabels, range: dates.labels.range, ...labels };
    const { key, ref } = useFormReset(forwardedRef);
    const [value, setValue] = useResetValue(key, givenValue, defaultValue);
    const root = useRef<HTMLDivElement>(null);

    // After an error, the button stays until there is an answer.
    const [answered, setAnswered] = useState(status);
    if (status !== "loading" && status !== answered) setAnswered(status);
    const isLoading = status === "loading";
    const list = optionsIn(children);
    const phase =
      answered === "error"
        ? "error"
        : isLoading
          ? "loading"
          : status === "no-options" || list.length === 0
            ? "none"
            : "ready";
    const isSettled = phase === "ready" || phase === "none";

    // What is chosen can be gone, or be out of reach by now.
    const free = phase === "ready" ? list.filter((option) => option && !option.disabled) : [];
    const isKept = !isSettled || list.includes(null) || free.some((each) => each?.value === value);
    const first = autoSelect && !disabled ? free[0] : undefined;
    const current = isKept ? value : (first?.value ?? null);
    const chosen = list.find((option) => option?.value === current);
    const [last, setLast] = useState(chosen?.title);
    if (chosen && chosen.title !== last) setLast(chosen.title);

    const isOnly = list.length === 1 && list[0] !== null;
    const offer = list.map((option) => `${option?.value} ${option?.disabled ?? false}`).join("\n");
    /** What to say about these options: that the choice is not among them. */
    const judge = () => {
      // Where nothing can be had, each option says why.
      if (value === null || current === value || free.length === 0) return "";
      const next = isOnly ? free[0] : first;
      return next ? words.replaced(next.title, last) : words.gone(last);
    };
    const [verdict, setVerdict] = useState(() => ({ offer, text: judge() }));
    if (isSettled && verdict.offer !== offer) setVerdict({ offer, text: judge() });

    const choose = (next: string | null) => {
      setValue(next);
      onValueChange?.(next);
    };
    /** The last change that was told, for an owner who doesn't take it over. */
    const told = useRef("");
    const change = isSettled && current !== value ? `${value}\n${current}` : "";
    const tell = useStableCallback(() => choose(current));
    useEffect(() => {
      if (change && change !== told.current) tell();
      told.current = change;
    }, [change, tell]);

    const { announce, region } = useAnnounce();
    const news = `${phase}\n${offer}`;
    const heard = useRef(news);
    const says = {
      ready: verdict.text || words.found(list.filter((option) => !option?.disabled).length),
      none: words.none,
      error: words.failed,
      loading: "",
    }[phase];
    useEffect(() => {
      // Not what was there when the page came.
      if (heard.current !== news) announce(says);
      heard.current = news;
    }, [announce, news, says]);

    useFocusHandover(root, news, () => {
      const find = (selector: string) => root.current?.querySelector<HTMLElement>(selector);
      return find("[role=radio][data-checked]") ?? find("[role=radio]:not([data-disabled]),button");
    });
    const mergedRef = useMergedRefs(root, ref);

    const fade = cn(
      "transition-opacity duration-150 motion-reduce:transition-none",
      // Not for an answer that comes at once.
      isLoading && "opacity-60 delay-200",
    );
    const names = ariaLabelledBy
      ? { "aria-labelledby": ariaLabelledBy }
      : { "aria-label": ariaLabel ?? words.name };

    let content: ReactNode;
    if (phase === "error" || phase === "none") {
      const hasFailed = phase === "error";
      content = (
        <div
          data-slot="shipping-options-notice"
          className={cn(
            "flex min-w-0 flex-col items-start gap-3 rounded-lg border border-border",
            size === "sm" ? "p-3 text-[0.8125rem]" : "p-4 text-sm",
          )}
        >
          <InlineMessage size={size} tone={hasFailed ? "error" : "default"}>
            {hasFailed ? words.failed : words.none}
          </InlineMessage>
          {hasFailed
            ? onRetry && (
                <Button size="sm" variant="outline" loading={isLoading} onClick={onRetry}>
                  {words.retry}
                </Button>
              )
            : empty}
        </div>
      );
    } else if (list.length === 0) {
      content = <Placeholder variant={variant} size={size} label={words.loading} />;
    } else if (isOnly) {
      content = (
        <FormValue
          value={list[0]?.value ?? null}
          name={name}
          disabled={disabled || list[0]?.disabled}
          focusRef={root}
        >
          {(field) => (
            // biome-ignore lint/a11y/useSemanticElements: a fieldset has a look and a least width of its own
            <div
              role="group"
              {...names}
              {...(!ariaLabelledBy &&
                field["aria-labelledby"] && { "aria-labelledby": field["aria-labelledby"] })}
              aria-describedby={
                [ariaDescribedBy, field["aria-describedby"]].filter(Boolean).join(" ") || undefined
              }
              data-slot="shipping-options-only"
              data-disabled={field.disabled ? "" : undefined}
              className={cn("min-w-0", fade)}
              onFocus={field.onFocus}
              onBlur={field.onBlur}
            >
              <BaseField.Root render={contentsOnly}>{children}</BaseField.Root>
            </div>
          )}
        </FormValue>
      );
    } else {
      content = (
        <RadioGroup<string | null>
          // The label of a Field goes before the name, but not before undefined.
          {...names}
          {...(ariaDescribedBy && { "aria-describedby": ariaDescribedBy })}
          name={name}
          required={required}
          disabled={disabled}
          value={current}
          onValueChange={(next) => {
            setVerdict({ offer, text: "" });
            choose(next);
          }}
          className={cn("w-full", lists[variant], fade)}
        >
          {children}
        </RadioGroup>
      );
    }

    return (
      <ShippingOptionsContext.Provider
        value={{
          current,
          isOnly,
          variant,
          size,
          currency,
          locale,
          dates,
          today,
          money,
          words,
        }}
      >
        <div
          ref={mergedRef}
          data-slot="shipping-options"
          data-variant={variant}
          data-size={size}
          data-status={phase}
          aria-busy={isLoading || undefined}
          className={cn("relative flex w-full min-w-0 flex-col gap-3 text-foreground", className)}
          {...props}
        >
          {content}
          {phase === "ready" && verdict.text && (
            <InlineMessage tone="info" data-slot="shipping-options-message">
              {verdict.text}
            </InlineMessage>
          )}
          {region}
        </div>
      </ShippingOptionsContext.Provider>
    );
  },
);

/** One frame out of several rows, with one line between them. The chosen one's border lies on top. */
const rowClasses =
  "[[data-slot=choice-card]+&]:-mt-px [[data-slot=choice-card]+&]:rounded-t-none [&:has(+[data-slot=choice-card])]:rounded-b-none after:hidden has-[>[data-checked]]:z-1";

/** Rows of the size that the options will have. */
function Placeholder({ variant, size, label }: Looks & { label: string }) {
  const line = "flex h-lh items-center";
  return (
    <>
      <span data-slot="shipping-options-loading" className="sr-only">
        {label}
      </span>
      <div
        data-slot="shipping-options-placeholder"
        aria-hidden="true"
        className={cn("flex flex-col", lists[variant])}
      >
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            data-slot="shipping-options-row"
            className={cn(
              choiceClasses.surface,
              choiceClasses.size[size],
              "cursor-default gap-3 border-border shadow-none",
              variant === "rows" &&
                "not-first:-mt-px not-first:rounded-t-none not-last:rounded-b-none",
            )}
          >
            <span data-slot="shipping-options-line" className={line}>
              <Skeleton className="size-4 rounded-full" />
            </span>
            <span data-slot="shipping-options-lines" className="flex-1">
              <span data-slot="shipping-options-line" className={line}>
                <Skeleton className="h-3.5 w-24" />
              </span>
              <span data-slot="shipping-options-line" className={line}>
                <Skeleton className="h-3 w-16" />
              </span>
            </span>
            <span data-slot="shipping-options-line" className={line}>
              <Skeleton className="h-3.5 w-12" />
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

/** What can't be had stays readable, since its day and its price still say something. */
const disabledClasses =
  "has-[>[data-disabled]]:text-muted-foreground [&:has(>[data-disabled])>[data-slot]:not([role=radio])]:opacity-100!";

/** The days as they show, and in full for a screen reader. */
function writeDays(
  arrives: NonNullable<ShippingOptionOwnProps["arrives"]>,
  { dates: { locale, timeZone }, today, words }: Shared,
): { seen: string; read: string } {
  const given = (Array.isArray(arrives) ? arrives : [arrives]) as readonly ShippingDay[];
  const [start = "", end = start] = given.map((day) =>
    isPlainDate(day) ? day : toWallTime(day, timeZone).slice(0, 10),
  );
  const short = { day: "numeric", month: "short" } as const;
  const inFull = (day: PlainDate) =>
    formatDate(day, { locale, parts: { weekday: "long", day: "numeric", month: "long" } });
  if (start !== end) {
    return {
      seen: formatDateRange({ start, end }, { locale, parts: short }),
      read: words.range(inFull(start), inFull(end)),
    };
  }
  const away = today === null ? null : daysBetween(today, start);
  if (today !== null && (away === 0 || away === 1)) {
    const day = dayLabel(start, { today, locale });
    return {
      seen: words.near(day, formatDate(start, { locale, parts: short })),
      read: words.near(day, inFull(start)),
    };
  }
  const seen = formatDate(start, { locale, parts: { ...short, weekday: "short" } });
  return { seen, read: inFull(start) };
}

/** What belongs to an option, in its frame. It is no part of what a press on the frame chooses. */
function Panel({ children }: { children: ReactNode }) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it does nothing itself, and keeps from the frame what is meant for its content
    <div
      data-slot="shipping-option-panel"
      className="mt-4 cursor-auto border-border border-t pt-4 text-foreground"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        // The arrows of the radio group would choose another option from a field or a list in here.
        if (event.key.startsWith("Arrow")) event.stopPropagation();
      }}
    >
      {children}
    </div>
  );
}

export type ShippingOptionProps = ShippingOptionOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof ShippingOptionOwnProps>;

/**
 * One way to get an order. `className` and `style` are its frame's, and every other prop goes to the
 * radio button. The only way there is has no radio button, and its frame takes them all.
 */
export const ShippingOption = forwardRef<HTMLElement, ShippingOptionProps>(function ShippingOption(
  {
    value,
    title,
    arrives,
    arrivesText,
    price,
    was,
    icon,
    note,
    disabled = false,
    reason,
    className,
    style,
    children,
    ...props
  },
  ref,
) {
  const shared = useShippingOptions("ShippingOption");
  const { current, isOnly, variant, size, currency, locale, money, words } = shared;
  const day = arrivesText
    ? { seen: arrivesText, read: arrivesText }
    : arrives !== undefined
      ? writeDays(arrives, shared)
      : undefined;
  const cost =
    price === undefined ? undefined : Number(price) === 0 ? words.free : money.format(price);
  const why = disabled ? reason : undefined;
  const isSmall = size === "sm";
  const hasPanel = isThere(children);

  const body = (
    <>
      {isThere(icon) && <ChoiceCardMedia>{icon}</ChoiceCardMedia>}
      <div
        data-slot="shipping-option-head"
        // Where there is no room for both, the price goes below the name.
        className="col-start-3 col-end-5 flex min-w-0 flex-wrap justify-between gap-x-3"
      >
        <ChoiceCardTitle className="flex flex-1 basis-16 flex-col">
          {day && (
            <span data-slot="shipping-option-day">
              {/* On a page from right to left an English "6 Jan" would turn into "Jan 6". */}
              <bdi suppressHydrationWarning>{day.seen}</bdi>
            </span>
          )}
          <span
            data-slot="shipping-option-title"
            className={cn(day && "font-normal text-muted-foreground")}
          >
            {title}
          </span>
        </ChoiceCardTitle>
        {price !== undefined && (
          <Price
            value={price}
            was={was}
            free={words.free}
            size={size}
            {...{ currency, locale }}
            // As high as the line of the day beside it.
            className="in-data-disabled:text-muted-foreground min-w-0 leading-5 [[data-slot=choice-card]:has(>[data-disabled])_&]:text-muted-foreground"
          />
        )}
      </div>
      {(isThere(why) || isThere(note)) && (
        <ChoiceCardDescription
          render={<div />}
          className={cn("col-end-5 mt-1", isSmall ? "text-xs" : "text-[0.8125rem]")}
        >
          {isThere(why) && <div data-slot="shipping-option-reason">{why}</div>}
          {isThere(note) && <div data-slot="shipping-option-note">{note}</div>}
        </ChoiceCardDescription>
      )}
    </>
  );

  if (isOnly) {
    return (
      <div
        {...props}
        ref={ref as ForwardedRef<HTMLDivElement>}
        data-slot="shipping-option"
        className={cn(
          choiceClasses.surface,
          choiceClasses.size[size],
          "in-data-disabled:text-muted-foreground grid cursor-auto grid-cols-[auto_auto_minmax(0,1fr)_fit-content(50%)] items-start gap-0",
          className,
        )}
        style={style}
      >
        {body}
        {hasPanel && (
          <div data-slot="shipping-option-more" className="col-span-full min-w-0">
            <Panel>{children}</Panel>
          </div>
        )}
      </div>
    );
  }
  return (
    <RadioCard
      ref={ref}
      aria-label={words.option({ day: day?.read, title, price: cost })}
      {...props}
      value={value}
      size={size}
      disabled={disabled}
      className={cn(
        disabledClasses,
        variant === "rows" && rowClasses,
        // The radio button stands beside the day, whether or not there are more lines.
        "not-has-[>[data-slot=choice-card-description]]:items-start not-has-[>[data-slot=choice-card-description]]:*:row-end-auto",
        className,
      )}
      style={style}
      suppressHydrationWarning
    >
      {body}
      {hasPanel && (
        <Collapsible open={value === current} className="col-span-full min-w-0">
          <CollapsibleContent className="text-[length:inherit]">
            <Panel>{children}</Panel>
          </CollapsibleContent>
        </Collapsible>
      )}
    </RadioCard>
  );
});

export interface ShippingOptionsGroupOwnProps {
  /** What these ways have in common: "To your door", "Collect it yourself". */
  label: ReactNode;
}

export type ShippingOptionsGroupProps = ShippingOptionsGroupOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof ShippingOptionsGroupOwnProps>;

/** Some of the options under a name of their own. It is one choice all the same. */
export const ShippingOptionsGroup = forwardRef<HTMLDivElement, ShippingOptionsGroupProps>(
  function ShippingOptionsGroup({ label, className, children, ...props }, ref) {
    const { variant, size } = useShippingOptions("ShippingOptionsGroup");
    const id = useId();
    return (
      // biome-ignore lint/a11y/useSemanticElements: a fieldset has a look and a least width of its own
      <div
        ref={ref}
        role="group"
        aria-labelledby={id}
        data-slot="shipping-options-group"
        className={cn(
          "flex min-w-0 flex-col gap-2",
          variant === "rows" ? "not-first:mt-5" : "not-first:mt-2",
          className,
        )}
        {...props}
      >
        <span
          id={id}
          data-slot="shipping-options-group-label"
          className={cn(
            "font-medium text-muted-foreground wrap-break-word",
            size === "sm" ? "text-[0.8125rem]" : "text-sm",
          )}
        >
          {label}
        </span>
        <div
          data-slot="shipping-options-list"
          className={cn("flex min-w-0 flex-col", lists[variant])}
        >
          {children}
        </div>
      </div>
    );
  },
);
