"use client";

import { cn } from "cn";
import { Flag, FoldVertical } from "lucide-react";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useToday } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { formatDate } from "../../lib/date-format.js";
import { isPlainDate, type PlainDate } from "../../lib/date-utils.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { dayLabel } from "../../lib/relative-format.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { Button, type ButtonProps } from "./button.js";

export interface ConversationMarkerOwnProps {
  /** A line on both sides of the words, words on a round surface, or only words at the start. Default `"line"`. */
  variant?: "line" | "pill" | "note" | undefined;
  /**
   * What it marks: a new day, where the reader left off, something that happened, a point to go back to,
   * or messages that were folded away. It sets the colour and the icon. Default `"event"`.
   */
  kind?: "day" | "unread" | "event" | "checkpoint" | "summary" | undefined;
  /**
   * A day such as `"2026-12-24"`, or a moment in it. Without children it is written as Today, Yesterday,
   * a weekday or the date, and changes at midnight.
   */
  date?: PlainDate | InstantLike | null | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Whose today it is. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server, so that its HTML says Today already. Without it that has the date. */
  now?: InstantLike | undefined;
  /** In front of the words. Default: a flag for a checkpoint, a fold for a summary. `null` for none. */
  icon?: ReactNode | undefined;
  /**
   * Stays at the top of what scrolls while the messages of its part pass. Put each part in an element of
   * its own, so that the next marker pushes this one away. Default `false`.
   */
  sticky?: boolean | undefined;
}

export type ConversationMarkerProps = ConversationMarkerOwnProps & PartProps<"div">;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const said = new Set<string>();

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (said.has(message)) return;
  said.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

/** The day, or the moment in milliseconds. `null` for nothing, and for what is neither. */
function read(date: ConversationMarkerOwnProps["date"]): PlainDate | number | null {
  if (date === null || date === undefined) return null;
  if (isPlainDate(date)) return date;
  try {
    return epochOf(date);
  } catch (error) {
    warn(`ConversationMarker draws no date: ${(error as Error).message}.`);
    return null;
  }
}

interface DayProps extends Pick<ConversationMarkerOwnProps, "locale" | "timeZone" | "now"> {
  value: PlainDate | number;
}

/** Apart from the marker, so that only days ask for the time. */
function Day({ value, ...own }: DayProps) {
  const { locale, timeZone, now } = useDateSettings(own);
  const today = useToday({ timeZone, now });
  const day = typeof value === "string" ? value : toWallTime(value, timeZone).slice(0, 10);
  return (
    <time data-slot="conversation-marker-date" dateTime={day}>
      {/* A server doesn't know the reader's today, so its HTML has the whole date. */}
      {today ? dayLabel(day, { today, locale }) : formatDate(day, { locale, dateStyle: "long" })}
    </time>
  );
}

const icons: Partial<Record<NonNullable<ConversationMarkerOwnProps["kind"]>, ReactNode>> = {
  checkpoint: (
    <Flag
      data-slot="conversation-marker-flag"
      className="fill-transparent transition-[fill] duration-150 group-focus-within/marker:fill-current group-hover/marker:fill-current motion-reduce:transition-none"
    />
  ),
  summary: <FoldVertical />,
};

const stickyTop = "sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] z-1";

const line = (
  // As high as the first row of words, however many follow.
  <span
    aria-hidden="true"
    data-slot="conversation-marker-line"
    className="flex h-lh min-w-4 flex-1 items-center before:w-full before:border-border before:border-t group-data-[kind=unread]/marker:before:border-primary"
  />
);

/**
 * A line between the messages of a chat: a new day, where the reader left off, something that happened,
 * or a point to go back to. Its words are read in their place among the messages.
 */
export const ConversationMarker = forwardRef<HTMLElement, ConversationMarkerProps>(
  function ConversationMarker(
    {
      variant = "line",
      kind = "event",
      date,
      locale,
      timeZone,
      now,
      icon = icons[kind],
      sticky = false,
      children,
      ...props
    },
    ref,
  ) {
    const value = read(date);
    const words =
      children ?? (value === null ? null : <Day {...{ value, locale, timeZone, now }} />);
    const isPill = variant === "pill";
    const isEmpty = words === null || words === false || words === "";
    const root = usePart(
      "div",
      "conversation-marker",
      cn(
        "group/marker flex w-full min-w-0 items-start font-medium text-xs",
        kind === "unread" ? "text-primary" : "text-muted-foreground",
        variant === "line" && "gap-3",
        isPill && "justify-center",
        // What passes under it must not show between the words. On another surface pass its colour.
        sticky && [stickyTop, isPill ? "pointer-events-none py-2" : "bg-background py-2"],
      ),
      {
        ...props,
        children: (
          <>
            {variant === "line" && line}
            <span
              data-slot="conversation-marker-content"
              className={cn(
                "wrap-anywhere min-w-0",
                // In the middle the icon is in the row of words, or it would stand far from them once they wrap.
                variant === "note" ? "flex items-start gap-1.5" : "text-pretty text-center",
                isPill && [
                  // Round with one row, and with more no rounder than that.
                  "rounded-(--glowyx-conversation-marker-radius,min(calc(var(--radius)*4),0.875rem)) border border-transparent px-3 py-1",
                  kind === "unread"
                    ? "bg-[color-mix(in_oklab,--theme(--color-primary)_10%,--theme(--color-card))]"
                    : "bg-muted",
                ],
                isPill &&
                  sticky &&
                  "pointer-events-auto border-border bg-popover/92 shadow-xs backdrop-blur-md",
              )}
            >
              {icon && (
                <span
                  aria-hidden="true"
                  data-slot="conversation-marker-icon"
                  className={cn(
                    "inline-flex h-lh shrink-0 items-center [&_svg:not([class*='size-'])]:size-3.5 [&_svg]:shrink-0",
                    variant !== "note" && "me-1.5 align-top",
                  )}
                >
                  {icon}
                </span>
              )}
              <span data-slot="conversation-marker-text" className="min-w-0">
                {words}
              </span>
            </span>
            {variant === "line" && line}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-variant": variant, "data-kind": kind, "data-sticky": sticky || undefined },
    );
    return isEmpty ? null : root;
  },
);

export type ConversationMarkerActionProps = ButtonProps;

/**
 * A small button in a marker, such as Restore on a checkpoint. Say in its `aria-label` what it is
 * about: "Restore to 14:32".
 */
export const ConversationMarkerAction = forwardRef<HTMLElement, ConversationMarkerActionProps>(
  function ConversationMarkerAction({ className, ...props }, ref) {
    return (
      <Button
        ref={ref}
        data-slot="conversation-marker-action"
        variant="ghost"
        size="sm"
        className={mergeClassName(
          [
            // 24px to hit in a row of 16, which it doesn't make higher. At the end only its words count, so
            // that both lines keep the same distance.
            "last:-me-2 -my-1 ms-1.5 h-6 gap-1 px-2 align-top text-foreground text-xs [&_svg:not([class*='size-'])]:size-3.5",
            // Many checkpoints in a chat keep quiet until one is meant. A finger has no way to ask.
            "[:where([data-kind=checkpoint]:not(:hover,:focus-within))_&]:not-pointer-coarse:text-muted-foreground",
          ],
          className,
        )}
        {...props}
      />
    );
  },
);
