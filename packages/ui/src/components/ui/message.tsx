"use client";

import { Avatar as BaseAvatar } from "@base-ui/react/avatar";
import { cn } from "cn";
import { Children, createContext, forwardRef, type ReactNode, useContext, useMemo } from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type FormatDateOptions, formatDate, formatTimeOfDay } from "../../lib/date-format.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import {
  isActive,
  type RunStatus,
  runStatusIconClasses,
  runStatusIcons,
  runStatusLabels,
  toRunStatus,
} from "../../lib/run-status.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";

type From = "user" | "assistant" | "system";
type Size = "sm" | "md";

interface MessageState {
  from: From;
  author: string;
  size: Size;
  grouped: boolean;
  /** Whether it stands at the end side, as the reader's own words do. */
  atEnd: boolean;
  active: boolean;
}

const MessageContext = createContext<MessageState>({
  from: "assistant",
  author: "",
  size: "md",
  grouped: false,
  atEnd: false,
  active: false,
});

export interface MessageOwnProps {
  /** Who said it: the reader, the assistant or other people, or the app itself. */
  from: From;
  /** Its id in your data. It is written to `data-message-id`, by which a conversation finds it. */
  messageId?: string | undefined;
  /** The author's name, for screen readers and MessageAuthor. Default `"You"`, `"Assistant"` or `"System"`. */
  author?: string | undefined;
  /** How far it is. An error, a stop and a wait are shown below it, in words. Default `"done"`. */
  status?: RunStatus | undefined;
  /** Your own words for the states. Those you leave out stay in English. */
  statusLabels?: { readonly [Status in RunStatus]?: string | undefined } | undefined;
  /**
   * `"auto"` puts the user's messages at the end side and all others at the start. `"start"` puts all
   * in one column, for a group or a log. Default `"auto"`.
   */
  align?: "auto" | "start" | undefined;
  /** The size of the text and the avatar: `sm` 14px and 24px, `md` 15px and 32px. Default `"md"`. */
  size?: Size | undefined;
  /**
   * Follows a message of the same author: closer to it, without avatar and header, but in line with
   * it. Default `false`.
   */
  grouped?: boolean | undefined;
  /** The level of the heading that screen readers jump by. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** That heading, from the author's name. Default `"Assistant said"`. */
  headingLabel?: ((author: string) => string) | undefined;
}

export type MessageProps = MessageOwnProps & PartProps<"article">;

const authors: Record<From, string> = { user: "You", assistant: "Assistant", system: "System" };

/** The states that a reader has to see. Of the others a screen reader alone is told. */
const shown: readonly RunStatus[] = ["waiting", "error", "stopped"];

/** A ChatNotice in the message says more of it, unless it is about something else. */
const besideNotice =
  "group-has-[>[data-slot=chat-notice]:not([data-kind=info],[data-kind=cut-off])]/message:sr-only";

const defaultHeading = (author: string) => `${author} said`;

/**
 * One turn of a chat. It brings its own distance to the message before it, so put the messages below
 * each other without a gap.
 */
export const Message = forwardRef<HTMLElement, MessageProps>(function Message(
  {
    from,
    messageId,
    author = authors[from],
    status: asked = "done",
    statusLabels,
    align = "auto",
    size = "md",
    grouped = false,
    headingLevel = 3,
    headingLabel = defaultHeading,
    children,
    ...props
  },
  ref,
) {
  const status = toRunStatus(asked);
  const active = isActive(status);
  const atEnd = align === "auto" && from === "user";
  const Heading = `h${headingLevel}` as const;
  const isShown = shown.includes(status);
  const Icon = runStatusIcons[status];
  const state = useMemo(
    () => ({ from, author, size, grouped, atEnd, active }),
    [from, author, size, grouped, atEnd, active],
  );
  return usePart(
    "article",
    "message",
    cn(
      "group/message relative flex min-w-0 flex-col gap-1.5",
      size === "sm"
        ? ["not-first:mt-4", grouped && "not-first:mt-1.5"]
        : ["not-first:mt-6", grouped && "not-first:mt-2"],
      // The room for the footer of the one before is a distance already.
      "[[data-slot=message]:has(>[data-slot=message-footer])+&]:mt-2",
      atEnd ? "items-end" : "items-start",
      // The avatar stands in a column of its own, whatever comes in which order beside it.
      size === "sm"
        ? atEnd
          ? "has-[>[data-slot=message-avatar]]:pe-8"
          : "has-[>[data-slot=message-avatar]]:ps-8"
        : atEnd
          ? "has-[>[data-slot=message-avatar]]:pe-11"
          : "has-[>[data-slot=message-avatar]]:ps-11",
      !grouped && [
        size === "sm"
          ? "has-[>[data-slot=message-avatar]]:min-h-6"
          : "has-[>[data-slot=message-avatar]]:min-h-8",
        // Without a header, the first line of plain text is level with the middle of the avatar.
        size === "md" &&
          "[&:has(>[data-slot=message-avatar]):not(:has(>[data-slot=message-header]))>[data-variant=plain]]:pt-1",
      ],
    ),
    {
      ...props,
      children: (
        <MessageContext.Provider value={state}>
          <Heading data-slot="message-heading" className="sr-only">
            {headingLabel(author)}
          </Heading>
          {/* Said before the words, seen below them: whoever listens knows at once that they broke off. */}
          {status !== "done" && (
            <p
              data-slot="message-status"
              className={
                isShown
                  ? cn(
                      "order-1 flex max-w-full items-start gap-1.5 text-[0.8125rem] text-muted-foreground leading-5",
                      status !== "waiting" && besideNotice,
                    )
                  : "sr-only"
              }
            >
              {isShown && (
                <Icon
                  aria-hidden="true"
                  data-slot="message-status-icon"
                  className={cn("mt-0.5 size-4 shrink-0", runStatusIconClasses[status])}
                />
              )}
              <span data-slot="message-status-label" className="wrap-break-word min-w-0">
                {statusLabels?.[status] ?? runStatusLabels[status]}
              </span>
            </p>
          )}
          {children}
        </MessageContext.Provider>
      ),
    },
    ref,
    {
      "aria-label": author,
      "aria-busy": status === "running" || undefined,
      "data-from": from,
      "data-align": atEnd ? "end" : "start",
      "data-size": size,
      "data-status": status,
      "data-grouped": grouped ? "" : undefined,
      "data-message-id": messageId,
    },
  );
});

export type MessageAvatarProps = BaseAvatar.Root.Props & {
  /** A circle for people, a square with round corners for companies, teams and apps. Default "circle". */
  shape?: "circle" | "square" | undefined;
};

/**
 * The author's picture or initials: an AvatarImage and an AvatarFallback go inside. A screen reader
 * passes it by, since the message is named by its author.
 */
export const MessageAvatar = forwardRef<HTMLSpanElement, MessageAvatarProps>(function MessageAvatar(
  { shape = "circle", className, render, ...props },
  ref,
) {
  const { size, atEnd, grouped } = useContext(MessageContext);
  return (
    // Not our Avatar: a copied project may keep an avatar of its own, whose sizes are others.
    <BaseAvatar.Root
      ref={ref}
      data-slot="message-avatar"
      data-size={size === "sm" ? "xs" : "sm"}
      data-shape={shape}
      // With `render` it may be a link, which has to be found.
      aria-hidden={render ? undefined : true}
      render={render}
      className={mergeClassName(
        [
          "absolute top-0 flex shrink-0 select-none overflow-hidden forced-colors:border",
          shape === "square" ? "rounded-[25%]" : "rounded-full",
          size === "sm" ? "size-6 text-[0.625rem]" : "size-8 text-xs",
          atEnd ? "end-0" : "start-0",
          grouped ? "invisible" : "",
        ],
        className,
      )}
      {...props}
    />
  );
});

export type MessageHeaderProps = PartProps<"div">;

/** The line above the message, with a MessageAuthor and a MessageTime. */
export const MessageHeader = forwardRef<HTMLElement, MessageHeaderProps>(
  function MessageHeader(props, ref) {
    const { grouped } = useContext(MessageContext);
    return usePart(
      "div",
      "message-header",
      grouped
        ? "sr-only"
        : "flex max-w-full flex-wrap items-baseline gap-x-2 text-[0.8125rem] leading-5",
      props,
      ref,
    );
  },
);

export type MessageAuthorProps = PartProps<"span">;

/** The author's name. Without children it is the message's `author`. */
export const MessageAuthor = forwardRef<HTMLElement, MessageAuthorProps>(function MessageAuthor(
  { children, ...props },
  ref,
) {
  const { author } = useContext(MessageContext);
  return usePart(
    "span",
    "message-author",
    "wrap-break-word min-w-0 font-medium text-foreground",
    { ...props, children: children ?? author },
    ref,
    // The heading has said it.
    { "aria-hidden": children === undefined && !props.render ? true : undefined },
  );
});

export interface MessageTimeOwnProps {
  /**
   * When it was said: an ISO text with its zone, milliseconds or a Date. Null and undefined draw
   * nothing, as for a message that is still on its way.
   */
  value: InstantLike | null | undefined;
  /** The parts to write, such as `{ weekday: "short", hour: "numeric", minute: "2-digit" }`. Default: the time of day. */
  format?: FormatDateOptions["parts"] | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
}

export type MessageTimeProps = MessageTimeOwnProps &
  Omit<PartProps<"time">, "children" | "dateTime">;

function readMoment(value: MessageTimeOwnProps["value"]): number | null {
  if (value == null) return null;
  try {
    const ms = epochOf(value);
    // Throws outside the years 1 to 9999.
    toWallTime(ms, "UTC");
    return ms;
  } catch {
    // One wrong date must not take the whole chat with it.
    return null;
  }
}

/** The time of day, with the full date for a pointer that rests on it. */
export const MessageTime = forwardRef<HTMLElement, MessageTimeProps>(function MessageTime(
  { value, format, locale: ownLocale, timeZone: ownZone, ...props },
  ref,
) {
  const { locale, timeZone, hourCycle } = useDateSettings({ locale: ownLocale, timeZone: ownZone });
  const moment = readMoment(value);
  const wall = moment === null ? "" : toWallTime(moment, timeZone);
  const time = usePart(
    "time",
    "message-time",
    "text-muted-foreground tabular-nums",
    {
      ...props,
      children:
        wall &&
        (format
          ? formatDate(wall, { locale, hourCycle, parts: format })
          : formatTimeOfDay(wall, { locale, hourCycle })),
    },
    ref,
    {
      dateTime: moment === null ? undefined : new Date(moment).toISOString(),
      suppressHydrationWarning: true,
      title: wall && formatDate(wall, { locale, hourCycle, dateStyle: "full", timeStyle: "short" }),
    },
  );
  return moment === null ? null : time;
});

export interface MessageContentOwnProps {
  /**
   * `"bubble"` is as wide as its text, up to 80% of the column. `"soft"` is a panel over the whole
   * column. `"plain"` reads like a page, without a fill. Default: a bubble for the user, plain for all others.
   */
  variant?: "bubble" | "soft" | "plain" | undefined;
}

export type MessageContentProps = MessageContentOwnProps & PartProps<"div">;

/** Text of its own keeps its line breaks. The blank text between two elements of a page isn't any. */
const hasText = (children: ReactNode) =>
  Children.toArray(children).some((child) => typeof child === "string" && child.trim() !== "");

/** What was said: text, or anything else. */
export const MessageContent = forwardRef<HTMLElement, MessageContentProps>(function MessageContent(
  { variant: ownVariant, ...props },
  ref,
) {
  const { from, size, atEnd, grouped, active } = useContext(MessageContext);
  const variant = ownVariant ?? (from === "user" ? "bubble" : "plain");
  return usePart(
    "div",
    "message-content",
    cn(
      "wrap-break-word min-w-0",
      size === "sm" ? "text-sm/[1.6]" : "text-[0.9375rem]/[1.6]",
      // Each line goes the way of its own language: Arabic on an English page, and the other way round.
      hasText(props.children) && "whitespace-pre-wrap [unicode-bidi:plaintext]",
      variant === "plain"
        ? [
            atEnd ? "w-fit max-w-(--glowyx-message-width,80%)" : "w-full",
            from === "system" ? "text-muted-foreground" : "text-foreground",
          ]
        : [
            "rounded-(--glowyx-message-radius,--theme(--radius-lg)) forced-colors:border",
            size === "sm" ? "px-3 py-2" : "px-4 py-2.5",
            variant === "soft"
              ? "w-full bg-muted text-foreground"
              : [
                  "w-fit max-w-(--glowyx-message-width,80%) bg-secondary text-secondary-foreground",
                  // The corner next to its author.
                  !grouped &&
                    (atEnd
                      ? "rounded-se-[calc(var(--radius)*0.25)]"
                      : "rounded-ss-[calc(var(--radius)*0.25)]"),
                ],
          ],
      // One line high before the first word, so that nothing jumps when it comes. A message that is
      // done and has no words, only a picture beside them, has no empty bubble.
      !active
        ? "empty:hidden"
        : variant === "plain"
          ? "min-h-[1.6em]"
          : size === "sm"
            ? "min-h-[calc(1.6em+1rem)] min-w-[calc(1.6em+1rem)]"
            : "min-h-[calc(1.6em+1.25rem)] min-w-[calc(1.6em+1.25rem)]",
      // What people write in Markdown can be wider than the column.
      "[:where(&)_:where(pre)]:overflow-x-auto [:where(&)_:where(img,video)]:max-w-full",
    ),
    props,
    ref,
    { "data-variant": variant },
  );
});

export type MessageFooterProps = PartProps<"div">;

/**
 * The line below the message, for its actions. It shows under the pointer, with the focus in it, on a
 * touch screen, and always at the last message. Its room is always there.
 */
export const MessageFooter = forwardRef<HTMLElement, MessageFooterProps>(
  function MessageFooter(props, ref) {
    return usePart(
      "div",
      "message-footer",
      cn(
        "order-2 flex min-h-8 max-w-full flex-wrap items-center gap-1 text-[0.8125rem] text-muted-foreground",
        "opacity-0 transition-opacity duration-150 motion-reduce:transition-none",
        "group-hover/message:opacity-100 focus-within:opacity-100 has-aria-expanded:opacity-100",
        "pointer-coarse:opacity-100 [@media(hover:none)]:opacity-100",
        "[:where([data-slot=message]:last-of-type)>&]:opacity-100",
      ),
      props,
      ref,
    );
  },
);
