"use client";

import { cn } from "cn";
import {
  CheckIcon,
  ChevronDownIcon,
  CircleStopIcon,
  CircleXIcon,
  HourglassIcon,
  InfoIcon,
  type LucideIcon,
  MessageCircleOffIcon,
  ScissorsIcon,
  WifiOffIcon,
  XIcon,
} from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type UseConnectionReturn, useConnection } from "../../hooks/use-connection.js";
import { useDeadline } from "../../hooks/use-deadline.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { changeDetails } from "../../lib/change-details.js";
import { formatDuration } from "../../lib/duration-format.js";
import { handFocusOn } from "../../lib/hand-focus-on.js";
import { runStatusIconClasses } from "../../lib/run-status.js";
import { type Status, statusChip, statusClasses } from "../../lib/status-styles.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { CopyButton } from "./copy-button.js";
import { ScrollBox } from "./scroll-box.js";

export type ChatNoticeKind =
  "error" | "stopped" | "offline" | "limit" | "declined" | "cut-off" | "info";

/** All words that a Chat Notice writes. */
export interface ChatNoticeLabels {
  /** The title of a kind, where ChatNoticeTitle has no text of its own. */
  title: (kind: ChatNoticeKind) => string;
  /** The title of `offline` for the three seconds after it. Default `"Back online"`. */
  back: string;
  /** Beside the title from the second time on. Default `"5th try"`. */
  attempt: (count: number) => string;
  /**
   * What a ChatNoticeCountdown shows. The seconds are whole minutes from one minute on, and whole hours
   * from one day on. Default `"Try again in 24 sec"`.
   */
  retryIn: (seconds: number) => string;
  /** What is read when the time is over, and shown in its place. Default `"You can try again now"`. */
  ready: string;
  /** What unfolds `details`, and the name of its box. Default `"Details"`. */
  details: string;
  /** The button in that box. Default `"Copy the details"`. */
  copy: string;
  /** Default `"Copied"`. */
  copied: string;
  /** Default `"Not copied"`. */
  notCopied: string;
  /** The button of `showCloseButton`. Default `"Dismiss"`. */
  close: string;
}

const titles: Record<ChatNoticeKind, string> = {
  error: "The answer couldn't be finished",
  stopped: "Answer stopped",
  offline: "You are offline",
  limit: "You have reached the limit",
  declined: "This can't be answered here",
  "cut-off": "The answer was cut off",
  info: "Please note",
};

const endings: Record<string, string> = { one: "st", two: "nd", few: "rd" };

const english: ChatNoticeLabels = {
  title: (kind) => titles[kind],
  back: "Back online",
  attempt: (count) =>
    `${count}${endings[new Intl.PluralRules("en", { type: "ordinal" }).select(count)] ?? "th"} try`,
  retryIn: (seconds) => `Try again in ${formatDuration(seconds, { style: "short", locale: "en" })}`,
  ready: "You can try again now",
  details: "Details",
  copy: "Copy the details",
  copied: "Copied",
  notCopied: "Not copied",
  close: "Dismiss",
};

/** What `onOpenChange` hears beside the new state. */
export interface ChatNoticeOpenChangeDetails {
  reason: "close-press";
  /** The press on the close button. */
  event: globalThis.MouseEvent;
  /** Keeps the notice open. */
  cancel(): void;
  readonly isCanceled: boolean;
}

export interface ChatNoticeOwnProps {
  /**
   * What has happened. It sets the icon, the title and how a screen reader is told. `"offline"` comes
   * and goes with the connection by itself, unless you pass `open`. Default `"info"`.
   */
  kind?: ChatNoticeKind | undefined;
  /**
   * One line under the answer, a card, or a bar that is joined to the prompt right below it. Default
   * `"inline"`.
   */
  variant?: "inline" | "card" | "bar" | undefined;
  /** An icon in place of the kind's. `null` shows none. */
  icon?: ReactNode | undefined;
  /** What the server said, word for word. It is folded away, shown as text and can be copied. */
  details?: string | undefined;
  /** How many times it was tried by now. From 2 on the title says so. Default `1`. */
  attempt?: number | undefined;
  /**
   * Whether a screen reader is told when the notice comes. `false` for those of an older conversation.
   * One that was in your server's HTML is never read out. Default `true`.
   */
  live?: boolean | undefined;
  /**
   * For `offline`: the answer of a `useConnection` of your own, or what you know from a WebSocket. Without
   * it the browser is asked.
   */
  connection?: Pick<UseConnectionReturn, "status"> | undefined;
  /** Whether it shows, when you hold that state yourself. */
  open?: boolean | undefined;
  /** Whether it shows at first. Default `true`. */
  defaultOpen?: boolean | undefined;
  /** Called when the close button is pressed. `details.cancel()` keeps it open. */
  onOpenChange?: ((open: boolean, details: ChatNoticeOpenChangeDetails) => void) | undefined;
  /** Shows a button at its end that closes it. Default `false`. */
  showCloseButton?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<ChatNoticeLabels> | undefined;
}

export type ChatNoticeProps = ChatNoticeOwnProps & PartProps<"div">;

interface Notice {
  kind: ChatNoticeKind;
  variant: NonNullable<ChatNoticeOwnProps["variant"]>;
  /** The connection was gone and is there again. */
  isBack: boolean;
  attempt: number;
  labels: ChatNoticeLabels;
  announce: ((message: string) => void) | undefined;
}

const NoticeContext = createContext<Notice | null>(null);

function useNotice(part: string): Notice {
  const notice = useContext(NoticeContext);
  if (!notice) throw new Error(`Glowyx UI: ${part} must be used inside a ChatNotice.`);
  return notice;
}

const icons: Record<ChatNoticeKind, LucideIcon> = {
  error: CircleXIcon,
  stopped: CircleStopIcon,
  offline: WifiOffIcon,
  limit: HourglassIcon,
  declined: MessageCircleOffIcon,
  "cut-off": ScissorsIcon,
  info: InfoIcon,
};

/** What isn't here needs no colour: nothing went wrong. */
const tones: Partial<Record<ChatNoticeKind, Status>> = {
  error: "error",
  offline: "warning",
  limit: "warning",
  info: "info",
};

const iconColors: Record<Status, string> = {
  default: "text-muted-foreground",
  info: "text-info",
  success: "text-success",
  warning: runStatusIconClasses.waiting,
  error: runStatusIconClasses.error,
};

/** Those that keep people from going on are said at once, the others when a sentence is over. */
const urgent: readonly ChatNoticeKind[] = ["error", "offline", "limit"];

const looks = {
  inline: "gap-2 py-1 text-[0.8125rem] text-muted-foreground",
  // The Alert's surface, by its variables too.
  card: "gap-(--glowyx-alert-gap,--spacing(3)) rounded-(--glowyx-alert-radius,--theme(--radius-lg)) border-(length:--glowyx-alert-line,var(--glowyx-line,1px)) border-border bg-card p-(--glowyx-alert-pad,--spacing(4)) text-card-foreground text-sm",
  // The prompt lies over its lower end and closes the shape.
  bar: "-mb-3 mx-2 gap-2.5 rounded-t-xl border border-border border-b-0 bg-muted px-3 pt-2 pb-5 text-foreground text-sm",
};

/** A button without an edge begins where its word does, below the text and beside it. */
const ghostEdge = "-ms-3.5";
const ghostFirst = "has-[>[data-variant=ghost]:first-child]:-ms-3.5";

/** How long a connection is gone before it is said, and how long its return is, in milliseconds. */
const GRACE = 2000;
const STAYS = 3000;

/** A short gap passes in silence. After a longer one it is news that the connection is back. */
function useOutage(
  enabled: boolean,
  given: ChatNoticeOwnProps["connection"],
  onOver: () => void,
): "none" | "out" | "back" {
  const found = useConnection({ enabled: enabled && !given });
  const isOut = enabled && (given ?? found).status === "offline";
  const [isNews, setNews] = useState(false);
  const over = useStableCallback(onOver);
  useEffect(() => {
    if (isOut === isNews) return;
    const settle = () => {
      setNews(isOut);
      if (!isOut) over();
    };
    const timer = setTimeout(settle, isOut ? GRACE : STAYS);
    return () => clearTimeout(timer);
  }, [isOut, isNews, over]);
  if (!enabled || !isNews) return "none";
  return isOut ? "out" : "back";
}

const spoken =
  "[data-slot=chat-notice-title],[data-slot=chat-notice-description],[data-slot=chat-notice-countdown]";

/** What the notice says, each part as a sentence. Of the buttons only one that waits is in it. */
function wordsIn(content: HTMLElement | null): string {
  return (
    Array.from(content?.querySelectorAll(spoken) ?? [])
      // A countdown in a sentence is read with it.
      .filter((part) => !part.parentElement?.closest(spoken))
      .map((part) => (part.textContent ?? "").trim())
      .filter(Boolean)
      .map((text) => (/\p{P}$/u.test(text) ? text : `${text}.`))
      .join(" ")
  );
}

/**
 * Says in a chat that an answer failed, stopped or hit a limit, and what to do next. It stands below
 * what had arrived of the answer, or over the prompt. Without children it shows the kind's title.
 */
export const ChatNotice = forwardRef<HTMLDivElement, ChatNoticeProps>(function ChatNotice(
  {
    kind: asked = "info",
    variant = "inline",
    details,
    attempt = 1,
    live = true,
    connection,
    open,
    defaultOpen = true,
    onOpenChange,
    showCloseButton = false,
    labels: ownLabels,
    ...props
  },
  ref,
) {
  const labels = { ...english, ...ownLabels };
  // It may come from the network, and React fails on an icon that isn't there.
  const kind = Object.hasOwn(icons, asked) ? asked : "info";
  // Closed is this one: the next failure is another.
  const what = `${kind} ${attempt}`;
  const [closed, setClosed] = useState(defaultOpen ? "" : what);
  const watches = kind === "offline" && open === undefined;
  const outage = useOutage(watches, connection, () => setClosed(""));
  const isBack = outage === "back";
  const isShown = open ?? (closed !== what && (!watches || outage !== "none"));

  const { announce, region } = useAnnounce({
    politeness: urgent.includes(kind) ? "assertive" : "polite",
  });
  const content = useRef<HTMLDivElement>(null);
  const news = live && isShown ? `${what} ${outage}` : "";
  // What was in the page from the start is none.
  const [old] = useState(useHydrated() ? "" : news);
  const say = useStableCallback(() => announce(wordsIn(content.current) || labels.title(kind)));
  useEffect(() => {
    if (news && news !== old) say();
  }, [news, old, say]);

  const close = ({ nativeEvent: event }: MouseEvent) => {
    const change = changeDetails<ChatNoticeOpenChangeDetails>("close-press", event);
    onOpenChange?.(false, change);
    if (!change.isCanceled) setClosed(what);
  };

  const notice: Notice = {
    ...{ kind, variant, isBack, attempt, labels },
    announce: live ? announce : undefined,
  };
  return (
    <NoticeContext.Provider value={notice}>
      {isShown && (
        <Box
          ref={ref}
          {...props}
          contentRef={content as RefObject<HTMLDivElement>}
          details={isBack ? undefined : details}
          onClose={showCloseButton && !isBack ? close : undefined}
        />
      )}
      {live && (
        <span data-slot="chat-notice-status" style={{ position: "fixed" }}>
          {region}
        </span>
      )}
    </NoticeContext.Provider>
  );
});

type BoxProps = Pick<ChatNoticeOwnProps, "icon" | "details"> &
  PartProps<"div"> & {
    contentRef: RefObject<HTMLDivElement>;
    onClose: ((event: MouseEvent) => void) | undefined;
  };

/** What is seen of a notice. It goes as a whole, which only a part of its own hears before it is gone. */
const Box = forwardRef<HTMLDivElement, BoxProps>(function ChatNoticeBox(
  { icon, details, contentRef, onClose, children, ...props },
  forwardedRef,
) {
  const { kind, variant, isBack, labels } = useNotice("ChatNotice");
  const box = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(box, forwardedRef);
  useIsomorphicLayoutEffect(() => {
    const element = box.current;
    // Such as after a press on Try again.
    if (element) return () => handFocusOn(element);
  }, []);

  const isCard = variant === "card";
  const tone = isBack ? "success" : (tones[kind] ?? "default");
  const Icon = isBack ? CheckIcon : icons[kind];
  const mark = icon === undefined || isBack ? <Icon /> : icon;
  const text = isBack ? undefined : children;
  return usePart(
    "div",
    "chat-notice",
    cn("relative flex min-w-0 items-start text-start", looks[variant], "leading-6"),
    {
      ...props,
      children: (
        <>
          {mark != null && (
            <span
              data-slot="chat-notice-icon"
              aria-hidden="true"
              className={
                isCard
                  ? cn(statusChip, statusClasses[tone])
                  : cn("flex h-6 shrink-0 items-center [&>svg]:size-4", iconColors[tone])
              }
            >
              {mark}
            </span>
          )}
          <Collapsible data-slot="chat-notice-body" className="min-w-0 flex-1">
            <div
              ref={contentRef}
              data-slot="chat-notice-content"
              className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-1"
            >
              {text === undefined || typeof text === "string" ? (
                <ChatNoticeTitle>{text}</ChatNoticeTitle>
              ) : (
                text
              )}
              {details && (
                <CollapsibleTrigger
                  render={<Button variant="ghost" size="sm" />}
                  className={cn("text-muted-foreground", ghostEdge, isCard ? "mt-2" : "-my-1")}
                >
                  {labels.details}
                  <ChevronDownIcon
                    aria-hidden="true"
                    data-slot="chat-notice-chevron"
                    className="in-data-panel-open:rotate-180 transition-transform duration-150 motion-reduce:transition-none"
                  />
                </CollapsibleTrigger>
              )}
            </div>
            {details && (
              <CollapsibleContent>
                <div
                  data-slot="chat-notice-details"
                  className="relative mt-2 rounded-md border border-border bg-background text-foreground"
                >
                  <ScrollBox axis="y" label={labels.details} className="max-h-40 rounded-[inherit]">
                    <pre
                      data-slot="chat-notice-text"
                      className="wrap-anywhere whitespace-pre-wrap p-3 pe-10 font-mono text-xs leading-5"
                    >
                      {details}
                    </pre>
                  </ScrollBox>
                  <CopyButton
                    size="xs"
                    value={details}
                    label={labels.copy}
                    copiedLabel={labels.copied}
                    errorLabel={labels.notCopied}
                    className="absolute end-1.5 top-1.5 bg-background"
                  />
                </div>
              </CollapsibleContent>
            )}
          </Collapsible>
          {onClose && (
            <Button
              data-slot="chat-notice-close"
              variant="ghost"
              size="icon-xs"
              aria-label={labels.close}
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground"
            >
              <XIcon aria-hidden="true" />
            </Button>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-kind": kind, "data-variant": variant },
  );
});

export type ChatNoticeTitleProps = PartProps<"div">;

/** What has happened, in a few words. Without children it says the title of the kind. */
export const ChatNoticeTitle = forwardRef<HTMLDivElement, ChatNoticeTitleProps>(
  function ChatNoticeTitle({ children, ...props }, ref) {
    const { kind, variant, isBack, attempt, labels } = useNotice("ChatNoticeTitle");
    return usePart(
      "div",
      "chat-notice-title",
      cn("wrap-break-word min-w-0 font-medium", variant === "card" && "w-full"),
      {
        ...props,
        children: (
          <>
            {children ?? (isBack ? labels.back : labels.title(kind))}
            {attempt > 1 && !isBack && (
              <>
                {" "}
                <span
                  data-slot="chat-notice-attempt"
                  className="ms-1 inline-block font-normal text-muted-foreground"
                >
                  {labels.attempt(attempt)}
                </span>
              </>
            )}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type ChatNoticeDescriptionProps = PartProps<"div">;

/** Why, and what is possible now. What a server sent goes into `details` instead. */
export const ChatNoticeDescription = forwardRef<HTMLDivElement, ChatNoticeDescriptionProps>(
  function ChatNoticeDescription(props, ref) {
    const { variant } = useNotice("ChatNoticeDescription");
    return usePart(
      "div",
      "chat-notice-description",
      cn(
        "wrap-break-word min-w-0 text-muted-foreground",
        variant === "card" ? "w-full leading-5" : "",
      ),
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type ChatNoticeActionsProps = PartProps<"div">;

/** A row for the Buttons: Try again, Continue, See plans. They come right after the text. */
export const ChatNoticeActions = forwardRef<HTMLDivElement, ChatNoticeActionsProps>(
  function ChatNoticeActions(props, ref) {
    const { variant } = useNotice("ChatNoticeActions");
    return usePart(
      "div",
      "chat-notice-actions",
      cn(
        "flex min-w-0 flex-wrap items-center empty:hidden",
        ghostFirst,
        // In a line the buttons reach over it, so that it is as high as without them.
        variant === "card" ? "mt-2 gap-2" : "-my-1 gap-1",
      ),
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export interface ChatNoticeCountdownOwnProps {
  /** When it can be tried again: a time stamp in milliseconds, or a Date. */
  until: number | Date;
  /** Runs once when the time is over, and at once for a time in the past. */
  onEnd?: (() => void) | undefined;
}

export type ChatNoticeCountdownProps = ChatNoticeCountdownOwnProps &
  Omit<PartProps<"span">, keyof ChatNoticeCountdownOwnProps>;

const MINUTE = 60_000;
/** Seconds in the last minute, then minutes, and hours from a day on. */
const stepOf = (left: number) =>
  left <= MINUTE ? 1000 : left <= 1440 * MINUTE ? MINUTE : 60 * MINUTE;

/** In figures of one width "in 24 s" takes the same room as "in 17 s", and "in 9 s" less. */
const shapeOf = (text: string) => text.replace(/\p{Nd}/gu, "0");

/**
 * How long until it can be tried again. In a text it says so, and at the end that it can be done. With
 * `render={<Button />}` it is that button: it waits, and is then ready with its own words.
 */
export const ChatNoticeCountdown = forwardRef<HTMLSpanElement, ChatNoticeCountdownProps>(
  function ChatNoticeCountdown({ until, onEnd, children, ...props }, ref) {
    const { labels, announce } = useNotice("ChatNoticeCountdown");
    // Another element would get attributes that it doesn't know.
    const isButton = props.render && typeof (props.render as { type?: unknown }).type !== "string";
    const hasWaited = useRef(false);
    const { remaining } = useDeadline(until, {
      tick: stepOf,
      onExpire: () => {
        if (hasWaited.current) announce?.(labels.ready);
        onEnd?.();
      },
    });
    // The server doesn't know what is left, and a time that is none has nothing to wait for.
    const waits = remaining === null ? !Number.isNaN(Number(until)) : remaining > 0;
    useEffect(() => {
      hasWaited.current ||= waits;
    }, [waits]);

    let text: ReactNode = children ?? labels.ready;
    if (remaining) {
      const step = stepOf(remaining);
      text = labels.retryIn((Math.ceil(remaining / step) * step) / 1000);
    } else if (waits && !isButton) text = null;

    // What it has said keeps its room, so that nothing beside it moves away from under a finger.
    const words = typeof text === "string" ? text : undefined;
    const [said, setSaid] = useState<readonly string[]>(() => (words ? [words] : []));
    if (words) {
      const others = said.filter((one) => shapeOf(one) !== shapeOf(words));
      if (others.length === said.length) setSaid([...said, words]);
      text = (
        <span className={cn("glowyx inline-grid", isButton && "justify-items-center")}>
          <span className="glowyx min-w-0 [grid-area:1/1]">{words}</span>
          {others.map((one) => (
            <span
              key={shapeOf(one)}
              aria-hidden="true"
              data-text={one}
              className="glowyx invisible h-0 min-w-0 [grid-area:1/1] before:content-[attr(data-text)]"
            />
          ))}
        </span>
      );
    }
    return usePart(
      "span",
      "chat-notice-countdown",
      cn("tabular-nums", waits && "data-disabled:not-aria-busy:opacity-70"),
      // The focus stays on a button that has to wait again.
      {
        ...(isButton && { disabled: waits, focusableWhenDisabled: true }),
        ...props,
        children: text,
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-waiting": waits ? "" : undefined },
    );
  },
);
