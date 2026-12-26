"use client";

import { cn } from "cn";
import { CheckIcon, EllipsisIcon, MinusIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
} from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsCut } from "../../hooks/use-is-cut.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import type { FormatDateOptions } from "../../lib/date-format.js";
import { isPlainDate } from "../../lib/date-utils.js";
import { epochOf, type InstantLike, type TimeZoneId } from "../../lib/time-zone.js";
import { Sparkline } from "../charts/sparkline.js";
import { AvatarName, type AvatarNameProps } from "./avatar-extras.js";
import { CopyButton } from "./copy-button.js";
import { IconButton } from "./icon-button.js";
import { Link, type LinkProps } from "./link.js";
import { LocalTime, type LocalTimeProps } from "./local-time.js";
import { Menu, MenuContent, MenuTrigger } from "./menu.js";
import { NumberText, type NumberTextProps } from "./number-text.js";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";
import { RelativeTime } from "./relative-time.js";
import { Status, type StatusProps } from "./status.js";
import { Tag, TagGroup } from "./tag.js";
import { Truncate } from "./truncate.js";

const NO_VALUE = "No value";
const muteds = "text-muted-foreground";

interface Mutable {
  /** Quieter, for what matters less than the rest of the row. Default `false`. */
  muted?: boolean | undefined;
  /** What a screen reader reads where nothing is known. Default "No value". */
  emptyLabel?: string | undefined;
}

// ---- Nothing.

export interface EmptyCellOwnProps {
  /** What a screen reader reads in place of the dash. Default "No value". */
  label?: string | undefined;
}
export type EmptyCellProps = EmptyCellOwnProps & Omit<PartProps<"span">, "children">;

/** A dash where nothing is known. All cells here draw it by themselves for null, undefined and NaN. */
export const EmptyCell = forwardRef<HTMLElement, EmptyCellProps>(function EmptyCell(
  { label = NO_VALUE, ...props },
  ref,
) {
  return usePart(
    "span",
    "empty-cell",
    cn("relative", muteds),
    {
      ...props,
      children: (
        <>
          <span aria-hidden="true" data-slot="empty-cell-dash">
            –
          </span>
          <span data-slot="empty-cell-label" className="sr-only select-none">
            {label}
          </span>
        </>
      ),
    },
    ref,
  );
});

const isMissing = (value: unknown) =>
  value === null || value === undefined || value === "" || Number.isNaN(value);

// ---- Text.

export interface TextCellOwnProps extends Mutable {
  /** The text. Null, undefined and an empty one are drawn as a dash. */
  children?: string | null | undefined;
  /**
   * How many lines it has. What is cut off after one shows in a tooltip, and after two or three in a
   * popover, by a press on the text. Default `1`.
   */
  lines?: 1 | 2 | 3 | undefined;
  /** The name of the button that shows all of it. Default "Show the whole text". */
  moreLabel?: string | undefined;
}
export type TextCellProps = TextCellOwnProps & Omit<PartProps<"span">, "children" | "render">;

const clamps = { 1: "", 2: "line-clamp-2", 3: "line-clamp-3" };

/** A text that takes no more lines than you give it. All of it can be read by mouse, finger and keyboard. */
export const TextCell = forwardRef<HTMLElement, TextCellProps>(function TextCell(
  { children, lines = 1, muted, emptyLabel, moreLabel = "Show the whole text", ...props },
  ref,
) {
  const { ref: measure, cut } = useIsCut({ axis: "block", disabled: lines === 1 });
  const text = children?.trim() ? children : null;
  return usePart(
    "span",
    "text-cell",
    cn("relative block min-w-0", muted && muteds),
    {
      ...props,
      children:
        text === null ? (
          <EmptyCell label={emptyLabel} />
        ) : lines === 1 ? (
          <Truncate className="align-bottom">{text}</Truncate>
        ) : (
          <>
            <span
              ref={measure}
              dir="auto"
              data-slot="text-cell-text"
              className={cn("wrap-anywhere whitespace-normal", clamps[lines])}
            >
              {text}
            </span>
            {cut && (
              <Popover>
                {/* Over the text and not around it, or the text would be drawn anew when it is cut. */}
                <PopoverTrigger
                  data-slot="text-cell-more"
                  aria-label={moreLabel}
                  className="absolute -inset-1 cursor-(--glowyx-cursor-action,pointer) rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                />
                <PopoverContent
                  size="auto"
                  aria-label={moreLabel}
                  className="wrap-anywhere max-w-[min(26rem,var(--available-width))] whitespace-pre-line text-sm"
                >
                  <span dir="auto" data-slot="text-cell-whole">
                    {text}
                  </span>
                </PopoverContent>
              </Popover>
            )}
          </>
        ),
    },
    ref,
  );
});

// ---- Numbers.

export interface NumberCellOwnProps extends Mutable {
  /** The number. Null, undefined, NaN and a text that is no number are drawn as a dash. Zero is a value. */
  value: NumberTextProps["value"];
  /**
   * Tints the cell in five steps by where the number is between the two, so that the eye finds the
   * highest ones. What lies outside takes the first or the last step.
   */
  scale?: { min: number; max: number } | undefined;
}
export type NumberCellProps = NumberCellOwnProps & Omit<NumberTextProps, "value" | "fallback">;

/** 6 to 30 per cent of the primary colour over what is below: text keeps 4.5:1 on all of them. */
const tints = [
  "bg-primary/6",
  "bg-primary/12",
  "bg-primary/18",
  "bg-primary/24",
  "bg-primary/30",
] as const;

/** From 0 to 4. Where all numbers are the same, none is high. */
function stepOf(value: number, { min, max }: { min: number; max: number }): number {
  if (!(max > min)) return 0;
  return Math.min(4, Math.max(0, Math.floor(((value - min) / (max - min)) * 5)));
}

/** A number, a price, a share or a size, with its digits below each other. Give the column `align: "end"`. */
export const NumberCell = forwardRef<HTMLSpanElement, NumberCellProps>(function NumberCell(
  { value, scale, muted, emptyLabel, className, ...props },
  ref,
) {
  const number = isMissing(typeof value === "string" ? value.trim() : value) ? null : Number(value);
  const step = scale && number !== null && !Number.isNaN(number) ? stepOf(number, scale) : null;
  return (
    <NumberText
      ref={ref}
      data-slot="number-cell"
      data-step={step === null ? undefined : step + 1}
      {...props}
      value={value}
      fallback={<EmptyCell label={emptyLabel} />}
      className={cn(
        // On the strongest tints quiet text would be hard to read.
        muted && step === null && muteds,
        // It stands where the cell puts it, as a number in a card stands at the start.
        step !== null && [
          "-my-1 block rounded-sm px-2 py-1 [print-color-adjust:exact]",
          tints[step],
        ],
        className,
      )}
    />
  );
});

// ---- Days and times.

export interface DateCellOwnProps extends Mutable {
  /**
   * A day such as `"2026-03-29"`, which is that day everywhere, or a moment: an ISO text with its zone,
   * milliseconds or a Date. What is no date is drawn as a dash.
   */
  value: InstantLike | null | undefined;
  /** Says how long ago it was, and writes the date after a week. Default `false`. */
  relative?: boolean | undefined;
  /** The parts of the date, as in Intl.DateTimeFormat. It wins over the two styles. */
  format?: LocalTimeProps["parts"] | undefined;
  /** How the date is written. Default `"medium"`: 29 Mar 2026. */
  dateStyle?: FormatDateOptions["dateStyle"] | undefined;
  /** Writes the time of a moment too. Default `"none"`. */
  timeStyle?: LocalTimeProps["timeStyle"] | undefined;
  /** Whose day it is. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The time on the server, for `relative`. With it the server's HTML says the words already. */
  now?: InstantLike | undefined;
}
export type DateCellProps = DateCellOwnProps &
  Omit<PartProps<"time">, keyof DateCellOwnProps | "children" | "dateTime">;

/** Whether it says a day or a moment. */
function isDate(value: InstantLike | null | undefined): value is InstantLike {
  if (isMissing(value)) return false;
  if (isPlainDate(value)) return true;
  try {
    return !Number.isNaN(epochOf(value as InstantLike));
  } catch {
    return false;
  }
}

/** A day or a moment in the reader's language. */
export const DateCell = forwardRef<HTMLElement, DateCellProps>(function DateCell(
  {
    value,
    relative = false,
    format,
    dateStyle,
    timeStyle = "none",
    muted,
    emptyLabel,
    now,
    className,
    ...props
  },
  ref,
) {
  const shared = {
    "data-slot": "date-cell",
    ...props,
    className: cn("whitespace-nowrap tabular-nums", muted && muteds, className),
  };
  if (!isDate(value))
    return (
      <EmptyCell ref={ref as ForwardedRef<HTMLElement>} label={emptyLabel} className={className} />
    );
  return relative ? (
    <RelativeTime
      ref={ref as ForwardedRef<HTMLTimeElement>}
      {...shared}
      value={value}
      dateStyle={dateStyle}
      now={now}
    />
  ) : (
    <LocalTime
      ref={ref}
      {...shared}
      value={value}
      parts={format}
      dateStyle={dateStyle}
      timeStyle={timeStyle}
      showZone="never"
    />
  );
});

// ---- People, states, words.

export interface PersonCellOwnProps extends Mutable {
  /** The name of the person, the company or the product. Without one there is a dash. */
  name: string | null | undefined;
  /** `"square"` for a company, a product or a file. Default `"circle"`. */
  shape?: AvatarNameProps["shape"] | undefined;
}
export type PersonCellProps = PersonCellOwnProps & Omit<AvatarNameProps, "name" | "shape" | "size">;

/** A picture or initials with a name, and a second line. With `href` or `render` it is a link. */
export const PersonCell = forwardRef<HTMLElement, PersonCellProps>(function PersonCell(
  { name, detail, muted, emptyLabel, className, ...props },
  ref,
) {
  if (!name?.trim())
    return (
      <EmptyCell ref={ref as ForwardedRef<HTMLElement>} label={emptyLabel} className={className} />
    );
  return (
    <AvatarName
      ref={ref}
      data-slot="person-cell"
      size={detail ? "sm" : "xs"}
      {...props}
      name={name}
      detail={detail}
      className={cn(muted && muteds, className)}
    />
  );
});

export interface StatusCellOwnProps {
  /** The word. Without one there is a dash. */
  children?: ReactNode | undefined;
  /** What a screen reader reads where nothing is known. Default "No value". */
  emptyLabel?: string | undefined;
}
export type StatusCellProps = StatusCellOwnProps & Omit<StatusProps, "children">;

/** A state as a word with a dot in its tone. */
export const StatusCell = forwardRef<HTMLSpanElement, StatusCellProps>(function StatusCell(
  { children, emptyLabel, className, ...props },
  ref,
) {
  if (isMissing(children) || children === false) {
    return (
      <EmptyCell ref={ref as ForwardedRef<HTMLElement>} label={emptyLabel} className={className} />
    );
  }
  return (
    <Status
      ref={ref}
      data-slot="status-cell"
      {...props}
      className={cn("whitespace-nowrap", className)}
    >
      {children}
    </Status>
  );
});

export interface TagsCellOwnProps {
  /** The words. None of them is there twice. */
  tags: readonly string[] | null | undefined;
  /** So many are seen, and the others behind a button. Default `2`. */
  max?: number | undefined;
  /** What they are, for screen readers, such as "Topics". Default "Tags". */
  label?: string | undefined;
  /** The name of the button. Default "3 more". */
  moreLabel?: ((count: number) => string) | undefined;
  /** What a screen reader reads when there are none. Default "No value". */
  emptyLabel?: string | undefined;
}
export type TagsCellProps = TagsCellOwnProps &
  Omit<PartProps<"span">, keyof TagsCellOwnProps | "children">;

const defaultMore = (count: number) => `${count} more`;

/** The first tags of a row, and the others behind "+3". */
export const TagsCell = forwardRef<HTMLElement, TagsCellProps>(function TagsCell(
  { tags, max = 2, label = "Tags", moreLabel = defaultMore, emptyLabel, ...props },
  ref,
) {
  const all = [...new Set(tags ?? [])];
  const shown = all.slice(0, Math.max(0, max));
  const rest = all.slice(shown.length);
  return usePart(
    "span",
    "tags-cell",
    "flex min-w-0 items-center gap-1",
    {
      ...props,
      children:
        all.length === 0 ? (
          <EmptyCell label={emptyLabel} />
        ) : (
          <>
            {shown.map((tag) => (
              <Tag key={tag} size="sm" className="min-w-0 shrink">
                {tag}
              </Tag>
            ))}
            {rest.length > 0 && (
              <Popover>
                <PopoverTrigger
                  data-slot="tags-cell-more"
                  aria-label={moreLabel(rest.length)}
                  className="relative h-5 shrink-0 cursor-(--glowyx-cursor-action,pointer) rounded-full px-1.5 text-muted-foreground text-xs tabular-nums after:absolute after:-inset-0.5 after:content-[''] hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring data-popup-open:bg-muted"
                >
                  <bdi>+{rest.length}</bdi>
                </PopoverTrigger>
                <PopoverContent size="auto" aria-label={label} className="max-w-72">
                  <TagGroup
                    label={label}
                    size="sm"
                    items={rest.map((tag) => ({ value: tag, label: tag }))}
                  />
                </PopoverContent>
              </Popover>
            )}
          </>
        ),
    },
    ref,
  );
});

// ---- Links and ids.

export interface LinkCellOwnProps extends Mutable {
  /** The words. Default: the address without its beginning, cut in its middle. */
  children?: string | null | undefined;
}
export type LinkCellProps = LinkCellOwnProps & Omit<LinkProps, "children">;

const bare = (href: string) =>
  href.replace(/^(?:https?:\/\/(?:www\.)?|mailto:|tel:)/i, "").replace(/\/$/, "");

/** A link on one line. For a router's link pass `render`. */
export const LinkCell = forwardRef<HTMLElement, LinkCellProps>(function LinkCell(
  { href, children, muted, emptyLabel, className, ...props },
  ref,
) {
  const words = children?.trim() ? children : null;
  if (words === null && !href)
    return (
      <EmptyCell ref={ref as ForwardedRef<HTMLElement>} label={emptyLabel} className={className} />
    );
  const text = (
    <Truncate at={words === null ? "middle" : "end"} className="align-bottom">
      {words ?? bare(href ?? "")}
    </Truncate>
  );
  return (
    <Link
      ref={ref as ForwardedRef<HTMLAnchorElement>}
      data-slot="link-cell"
      variant="quiet"
      tone={muted ? "muted" : undefined}
      {...props}
      href={href}
      className={cn("inline-flex min-w-0 max-w-full", className)}
    >
      {text}
    </Link>
  );
});

export interface CopyCellOwnProps extends Mutable {
  /** The whole of it is copied, however little is seen. */
  value: string | null | undefined;
  /** Shows only the beginning and the end of an id. Default `false`. */
  short?: boolean | undefined;
  /** The name of the button. Default "Copy" and the value. */
  copyLabel?: ((value: string) => string) | undefined;
}
export type CopyCellProps = CopyCellOwnProps &
  Omit<ComponentPropsWithoutRef<"span">, keyof CopyCellOwnProps | "children">;

const defaultCopy = (value: string) => `Copy ${value}`;

/** An id, a key or a number with a button that copies it. */
export const CopyCell = forwardRef<HTMLElement, CopyCellProps>(function CopyCell(
  { value, short = false, copyLabel = defaultCopy, muted, emptyLabel, className, ...props },
  ref,
) {
  if (!value)
    return (
      <EmptyCell ref={ref as ForwardedRef<HTMLElement>} label={emptyLabel} className={className} />
    );
  return (
    <span
      ref={ref}
      data-slot="copy-cell"
      {...props}
      className={cn("flex min-w-0 items-center gap-1", muted && muteds, className)}
    >
      <Truncate
        at="middle"
        keepEnd={4}
        className={cn("font-mono text-[0.9286em]", short && "max-w-[12ch]")}
      >
        {value}
      </Truncate>
      <CopyButton size="xs" value={value} label={copyLabel(value)} className="shrink-0" />
    </span>
  );
});

// ---- Yes and no, shares, trends.

export interface BooleanCellOwnProps extends Mutable {
  /** Null and undefined are neither, and are drawn as a dash. */
  value: boolean | null | undefined;
  /** The words. Default "Yes" and "No". */
  labels?: { true?: string | undefined; false?: string | undefined } | undefined;
}
export type BooleanCellProps = BooleanCellOwnProps &
  Omit<PartProps<"span">, keyof BooleanCellOwnProps | "children">;

/** Yes or no, as a word beside its sign. */
export const BooleanCell = forwardRef<HTMLElement, BooleanCellProps>(function BooleanCell(
  { value, labels, muted, emptyLabel, ...props },
  ref,
) {
  const Icon = value ? CheckIcon : MinusIcon;
  return usePart(
    "span",
    "boolean-cell",
    cn("inline-flex items-center gap-1.5", (muted || value === false) && muteds),
    {
      ...props,
      children:
        typeof value === "boolean" ? (
          <>
            <Icon
              aria-hidden="true"
              data-slot="boolean-cell-icon"
              className={cn("size-4 shrink-0", value && !muted && "text-primary")}
            />
            {(value ? labels?.true : labels?.false) ?? (value ? "Yes" : "No")}
          </>
        ) : (
          <EmptyCell label={emptyLabel} />
        ),
    },
    ref,
  );
});

/** For the eye: the number beside it says the same. */
function Bar({ share }: { share: number }) {
  return (
    <span
      aria-hidden="true"
      data-slot="cell-bar"
      className="block h-1.5 w-full min-w-8 overflow-hidden rounded-full bg-muted forced-colors:border"
    >
      <span
        data-slot="cell-bar-fill"
        className="block h-full rounded-full bg-primary [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
        style={{ width: `${Math.min(1, Math.max(0, share)) * 100}%` }}
      />
    </span>
  );
}

const isNumber = (value: number | null | undefined): value is number =>
  typeof value === "number" && !Number.isNaN(value);

export interface ProgressCellOwnProps {
  /** How much is done, from 0 to 1. Null, undefined and NaN are drawn as a dash. */
  value: number | null | undefined;
  /** Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** What a screen reader reads where nothing is known. Default "No value". */
  emptyLabel?: string | undefined;
}
export type ProgressCellProps = ProgressCellOwnProps &
  Omit<PartProps<"span">, keyof ProgressCellOwnProps | "children">;

/** How much is done, as a bar and in per cent. */
export const ProgressCell = forwardRef<HTMLElement, ProgressCellProps>(function ProgressCell(
  { value, locale, emptyLabel, ...props },
  ref,
) {
  return usePart(
    "span",
    "progress-cell",
    "flex min-w-24 items-center gap-2",
    {
      ...props,
      children: isNumber(value) ? (
        <>
          <Bar share={value} />
          {/* As wide in every row, or the bars couldn't be compared. */}
          <NumberText value={value} percent locale={locale} className="min-w-[4.5ch] text-end" />
        </>
      ) : (
        <EmptyCell label={emptyLabel} />
      ),
    },
    ref,
  );
});

export interface BarCellOwnProps extends Mutable {
  /** The number. Null, undefined and NaN are drawn as a dash. */
  value: number | null | undefined;
  /** What a full bar stands for: the highest number of the column. */
  max: number;
  /** How the number is written, as in Intl.NumberFormat. */
  format?: Intl.NumberFormatOptions | undefined;
  /** Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
}
export type BarCellProps = BarCellOwnProps &
  Omit<PartProps<"span">, keyof BarCellOwnProps | "children">;

/** A number over a bar that shows how it compares with the highest one. */
export const BarCell = forwardRef<HTMLElement, BarCellProps>(function BarCell(
  { value, max, format, locale, muted, emptyLabel, ...props },
  ref,
) {
  return usePart(
    "span",
    "bar-cell",
    cn("flex min-w-20 flex-col gap-1", muted && muteds),
    {
      ...props,
      children: isNumber(value) ? (
        <>
          <NumberText value={value} format={format} locale={locale} className="leading-none" />
          <Bar share={max > 0 ? value / max : 0} />
        </>
      ) : (
        <EmptyCell label={emptyLabel} />
      ),
    },
    ref,
  );
});

export interface TrendCellOwnProps extends Mutable {
  /** The values, oldest first. Null leaves a gap. With less than two there is no trend, but a dash. */
  values: readonly (number | null)[] | null | undefined;
  /** What a screen reader reads. Default "Up 12% over 7 points". */
  describe?:
    | ((trend: {
        direction: "up" | "down" | "flat";
        change: string | null;
        points: number;
      }) => string)
    | undefined;
  /** Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
}
export type TrendCellProps = TrendCellOwnProps &
  Omit<PartProps<"span">, keyof TrendCellOwnProps | "children">;

const defaultDescribe: NonNullable<TrendCellOwnProps["describe"]> = ({
  direction,
  change,
  points,
}) =>
  direction === "flat"
    ? `No change over ${points} points`
    : `${direction === "up" ? "Up" : "Down"}${change === null ? "" : ` ${change}`} over ${points} points`;

/** The way a number went as a small line, and its change from the first value to the last in per cent. */
export const TrendCell = forwardRef<HTMLElement, TrendCellProps>(function TrendCell(
  { values, describe = defaultDescribe, locale: ownLocale, muted, emptyLabel, ...props },
  ref,
) {
  const locale = useFormatLocale(ownLocale);
  const known = (values ?? []).filter(isNumber);
  const [first = 0] = known;
  const last = known.at(-1) ?? 0;
  // From nothing there is no share: ten is not so many per cent more than zero.
  const change = first === 0 ? (last === 0 ? 0 : null) : (last - first) / Math.abs(first);
  const direction = last > first ? "up" : last < first ? "down" : "flat";
  const words = describe({
    direction,
    change:
      change === null
        ? null
        : new Intl.NumberFormat(locale, { style: "percent" }).format(Math.abs(change)),
    points: known.length,
  });
  return usePart(
    "span",
    "trend-cell",
    cn("relative flex items-center gap-2", muted && muteds),
    {
      ...props,
      children:
        known.length < 2 ? (
          <EmptyCell label={emptyLabel} />
        ) : (
          <>
            <Sparkline data={values ?? []} size="sm" />
            {change !== null && (
              <span aria-hidden="true" data-slot="trend-cell-change" className="ms-auto">
                <NumberText value={change} percent signed label={null} locale={locale} />
              </span>
            )}
            <span
              data-slot="trend-cell-label"
              className="sr-only select-none"
              suppressHydrationWarning
            >
              {words}
            </span>
          </>
        ),
    },
    ref,
  );
});

// ---- What can be done.

export interface ActionsCellOwnProps {
  /** What the row is, such as "order 1042". It ends the button's name. */
  label: string;
  /** The items of the menu. They are drawn when it opens. */
  children?: ReactNode | undefined;
  /** Up to two buttons before the menu, for what is done most. */
  first?: ReactNode | undefined;
  /** The name of the menu's button. Default "Actions for order 1042". */
  menuLabel?: ((label: string) => string) | undefined;
}
export type ActionsCellProps = ActionsCellOwnProps &
  Omit<PartProps<"span">, keyof ActionsCellOwnProps>;

const defaultMenu = (label: string) => `Actions for ${label}`;

/** The menu of a row, and room for a button or two before it. */
export const ActionsCell = forwardRef<HTMLElement, ActionsCellProps>(function ActionsCell(
  { label, children, first, menuLabel = defaultMenu, ...props },
  ref,
) {
  return usePart(
    "span",
    "actions-cell",
    // As high as a line of text, so that the row doesn't grow by its buttons.
    "-my-1.5 flex items-center justify-end gap-1",
    {
      ...props,
      children: (
        <>
          {first}
          {children != null && (
            <Menu>
              <MenuTrigger
                render={
                  <IconButton size="sm" label={menuLabel(label)} tooltip={false}>
                    <EllipsisIcon />
                  </IconButton>
                }
              />
              <MenuContent align="end">{children}</MenuContent>
            </Menu>
          )}
        </>
      ),
    },
    ref,
  );
});
