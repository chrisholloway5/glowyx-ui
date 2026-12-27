"use client";

import { ScrollArea as BaseScrollArea } from "@base-ui/react/scroll-area";
import { cn } from "cn";
import { ArrowDownIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  type Ref,
  type RefCallback,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type ScrollToEndOptions, useStickToBottom } from "../../hooks/use-stick-to-bottom.js";
import {
  type ConversationNews,
  type ConversationRide,
  createConversationKeeper,
} from "../../lib/conversation-keeper.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import type { ChatStatus } from "../../lib/run-status.js";
import { Button, type ButtonProps } from "./button.js";
import { LoadMore, type LoadMoreLabels, type LoadMoreOwnProps } from "./load-more.js";
import { ScrollFade } from "./scroll-fade.js";

export interface ConversationLabels {
  /** Said as the first words of an answer come. Default `"Answer started"`. */
  started: string;
  /** Said when it is complete. Default `"Answer complete"`. */
  finished: string;
  /** Said when the last message has the status `stopped`. Default `"Answer stopped"`. */
  stopped: string;
  /** Default `"The answer failed"`. */
  failed: string;
  /** With `announce="answer"`: what is read in place of a code block. Default `"Code, 12 lines"`. */
  code: (lines: number) => string;
  /** With `announce="answer"`: what is read in place of a table. Default `"Table, 4 rows"`. */
  table: (rows: number) => string;
}

export interface ConversationScrollOptions extends ScrollToEndOptions {
  /** Where in the view the message comes to stand. Default `"start"`. */
  block?: "start" | "center" | "nearest" | undefined;
  /** Gives the message the focus, so that Tab and a screen reader go on from there. Default `false`. */
  focus?: boolean | undefined;
}

export interface UseConversationReturn {
  /** Whether the end is in view, or nearly. `true` on a server. */
  atEnd: boolean;
  /** Goes to the end, and follows what comes unless `follow` is `false`. */
  scrollToEnd: (options?: ScrollToEndOptions) => void;
  /**
   * Goes to the Message with this `messageId` and stays there. It gives `false` when there is no such
   * message, and when somebody scrolled in between.
   */
  scrollToMessage: (id: string, options?: ConversationScrollOptions) => Promise<boolean>;
}

export interface ConversationOwnProps {
  /** What the assistant is doing. Its changes are what is said aloud. Default `"idle"`. */
  status?: ChatStatus | undefined;
  /** Its name for screen readers. Default `"Conversation"`. */
  label?: string | undefined;
  /**
   * `"end"` stays at the end while an answer grows, until the reader scrolls away. `"turn"` moves each
   * new question to the top, and its answer grows below it. `false` never moves the view, and opens at
   * the start. Default `"end"`.
   */
  follow?: "end" | "turn" | false | undefined;
  /**
   * What a screen reader is told by itself: that an answer has started and is complete, or, with
   * `"answer"`, all of the answer once it is there. `false` for nothing. Default `"status"`.
   */
  announce?: "status" | "answer" | false | undefined;
  /** The words it says. */
  labels?: Partial<ConversationLabels> | undefined;
  /** A ref to the element that scrolls. */
  viewportRef?: Ref<HTMLElement> | undefined;
}

export type ConversationProps = ConversationOwnProps & PartProps<"div">;

const words: ConversationLabels = {
  started: "Answer started",
  finished: "Answer complete",
  stopped: "Answer stopped",
  failed: "The answer failed",
  code: (lines) => (lines === 1 ? "Code, 1 line" : `Code, ${lines} lines`),
  table: (rows) => (rows === 1 ? "Table, 1 row" : `Table, ${rows} rows`),
};

interface ConversationState extends UseConversationReturn {
  label: string;
  /** Laid out from its end, until the script has taken over. */
  isReversed: boolean;
  viewport: RefObject<HTMLElement | null>;
  viewportRef: RefCallback<HTMLElement>;
  columnRef: RefCallback<HTMLElement>;
}

const ConversationContext = createContext<ConversationState | null>(null);

function useParts(name: string): ConversationState {
  const state = useContext(ConversationContext);
  if (!state) throw new Error(`Glowyx UI: ${name} must be used inside a Conversation.`);
  return state;
}

/** What is in the page for the ears alone, or not for them. */
const UNREAD = "[aria-hidden=true],button,select,input,textarea,svg,style,script";
/** The notices that end an answer. The other two stand below one that is there. */
const NOTICE = "[data-slot=chat-notice]:not([data-kind=info],[data-kind=cut-off])";

/** An answer as text. Code and tables are only named: nobody can follow them by ear. */
function readAloud(node: Node, labels: ConversationLabels): string {
  if (node.nodeType === 3) return node.nodeValue ?? "";
  if (node.nodeType !== 1) return "";
  const element = node as HTMLElement;
  if (element.matches(UNREAD)) return "";
  if (element.matches("pre")) {
    return `\n${labels.code((element.textContent ?? "").trimEnd().split("\n").length)}\n`;
  }
  if (element.matches("table"))
    return `\n${labels.table((element as HTMLTableElement).rows.length)}\n`;
  const text = Array.from(element.childNodes, (child) => readAloud(child, labels)).join("");
  return /^(inline|contents)/.test(getComputedStyle(element).display) ? text : `\n${text}\n`;
}

/** One line for each paragraph, each with an end, or a screen reader runs them together. */
const asSentences = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => (/[.!?:;…。！？]$/.test(line) ? line : `${line}.`))
    .join(" ");

/**
 * Holds the messages of a chat. It takes the height you give it, scrolls, follows the answer as it grows,
 * and says when one starts and is complete. A ConversationContent goes inside, and a ConversationJump.
 */
export const Conversation = forwardRef<HTMLElement, ConversationProps>(function Conversation(
  {
    status = "idle",
    label = "Conversation",
    follow = "end",
    announce: spoken = "status",
    labels,
    viewportRef,
    children,
    ...props
  },
  ref,
) {
  /** A place other than the end that the view keeps to. */
  const [ride, setRide] = useState<ConversationRide | null>(null);
  const stick = useStickToBottom({ enabled: follow !== false && ride === null });
  const { atEnd, following, scrollToEnd: goToEnd } = stick;

  const [keeper] = useState(createConversationKeeper);
  const wanted = useRef<ScrollToEndOptions | null>(null);
  const scrollToEnd = useStableCallback((options: ScrollToEndOptions = {}) => {
    keeper.release();
    goToEnd(options);
    if (!ride) return;
    // Once more when it follows again, or it would stop where the end is now.
    wanted.current = options;
    setRide(null);
  });
  const tell = useStableCallback((news: ConversationNews, question?: HTMLElement) => {
    if (follow === false) return;
    if (news === "back") setRide(null);
    else if (news === "asked" && follow === "turn" && question) {
      // Before the next frame, in which the end would be followed once more, with a jump.
      flushSync(() => setRide({ to: question, isTurn: true }));
    } else scrollToEnd({ behavior: news === "asked" ? "smooth" : "instant" });
  });
  const scrollToMessage = useStableCallback(
    (id: string, { behavior = "smooth", ...options }: ConversationScrollOptions = {}) => {
      const to = keeper.find(id);
      if (!to) return Promise.resolve(false);
      return new Promise<boolean>((done) => {
        setRide({ to, done, options: { ...options, smooth: behavior === "smooth" } });
      });
    },
  );
  useIsomorphicLayoutEffect(() => keeper.listen(tell), [keeper, tell]);
  useIsomorphicLayoutEffect(() => keeper.follow(following), [keeper, following]);
  useIsomorphicLayoutEffect(() => {
    if (ride?.to) void keeper.go(ride);
    else if (wanted.current) goToEnd(wanted.current);
    wanted.current = null;
  }, [ride, keeper, goToEnd]);

  // A server's page is laid out from its end, so that it opens there before any script has run.
  const hydrated = useHydrated();
  const isReversed = !hydrated && follow !== false;
  const viewport = useRef<HTMLElement>(null);
  const early = useRef(0);
  useIsomorphicLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    if (isReversed) early.current = element.scrollTop;
    // Whoever has scrolled up by then stays there.
    else if (early.current < 0) {
      element.scrollTop = element.scrollHeight - element.clientHeight + early.current;
      setRide({});
      early.current = 0;
    }
  }, [isReversed]);
  const mergedViewport = useMergedRefs<HTMLElement>(
    viewport,
    // The keeper first: it makes the room for an answer smaller before the end is looked for.
    isReversed ? undefined : keeper.viewportRef,
    isReversed ? undefined : stick.viewportRef,
    viewportRef,
  );
  const columnRef = useMergedRefs<HTMLElement>(keeper.columnRef, stick.contentRef);

  const { announce, region } = useAnnounce();
  const said = useRef(status);
  const drawing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const speakAnswer = (message: HTMLElement) => {
    let tries = 20;
    const look = () => {
      // A StreamingText draws the last words a moment after they have come, and half an answer is none.
      // It has another part's data-slot when it is that part's `render`, as in Prose.
      if (tries-- > 0 && message.querySelector("[data-streaming]")) {
        drawing.current = setTimeout(look, 50);
        return;
      }
      const text = { ...words, ...labels };
      const contents = message.querySelectorAll("[data-slot=message-content]");
      const answer = Array.from(contents, (content) => readAloud(content, text)).join("\n");
      announce(asSentences(answer) || text.finished);
    };
    look();
  };
  const speak = useStableCallback(() => {
    const before = said.current;
    said.current = status;
    if (before === status || !spoken) return;
    const text = { ...words, ...labels };
    if (status === "streaming") announce(text.started);
    if (status !== "idle" && status !== "error") return;
    const message = keeper.last();
    // A ChatNotice below the answer says more about what went wrong, and says it by itself.
    if (message?.querySelector(NOTICE)) return;
    if (status === "error") {
      announce(text.failed);
      return;
    }
    if (message?.dataset.status === "stopped") announce(text.stopped);
    else if (spoken === "answer" && message) speakAnswer(message);
    else announce(text.finished);
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: it speaks when the status changes, and then only
  useEffect(() => {
    speak();
    return () => clearTimeout(drawing.current);
  }, [status, speak]);

  const state = useMemo(
    () => ({
      atEnd,
      scrollToEnd,
      scrollToMessage,
      label,
      isReversed,
      viewport,
      viewportRef: mergedViewport,
      columnRef,
    }),
    [atEnd, scrollToEnd, scrollToMessage, label, isReversed, mergedViewport, columnRef],
  );
  return usePart(
    "div",
    "conversation",
    "relative flex min-h-0 min-w-0 flex-col print:h-auto",
    {
      ...props,
      children: (
        <ConversationContext.Provider value={state}>
          {children}
          {region}
        </ConversationContext.Provider>
      ),
    },
    ref,
    { "data-status": status },
  );
});

/**
 * Where the view of the Conversation around it is, and how to move it: for a button of your own, a search
 * or a list of the questions.
 */
export function useConversation(): UseConversationReturn {
  const { atEnd, scrollToEnd, scrollToMessage } = useParts("useConversation");
  return { atEnd, scrollToEnd, scrollToMessage };
}

export interface ConversationContentOwnProps {
  /** How wide the column gets: 48rem, 64rem, or as wide as there is room. Default `"narrow"`. */
  width?: "narrow" | "wide" | "full" | undefined;
}

export type ConversationContentProps = ConversationContentOwnProps & PartProps<"div">;

const widths = {
  narrow: "max-w-(--glowyx-conversation-width,48rem)",
  wide: "max-w-[calc(var(--glowyx-conversation-width,48rem)*4/3)]",
  full: "max-w-none",
};

/**
 * The part that scrolls, with the messages in one column. Without a Message in it, what it holds, such
 * as a greeting, stands in the middle.
 */
export const ConversationContent = forwardRef<HTMLElement, ConversationContentProps>(
  function ConversationContent({ width = "narrow", ...props }, ref) {
    const { label, isReversed, viewportRef, columnRef } = useParts("ConversationContent");
    const column = usePart(
      "div",
      "conversation-content",
      cn(
        "relative mx-auto flex w-full min-w-0 flex-none flex-col px-4 py-6 print:mb-0!",
        "[&:not(:has([data-slot=message],[data-message-id]))]:flex-[1_0_auto] [&:not(:has([data-slot=message],[data-message-id]))]:justify-center",
        // Those far from the end are laid out only as they come near the view. The browser's search finds
        // them. Not in Safari: it waits until they are in view, and then they'd move what is below them.
        "[&>[data-slot=message]]:[contain-intrinsic-size:auto_8rem] [&>[data-slot=message]]:[overflow-clip-margin:1rem]",
        "supports-[overflow-clip-margin:1rem]:[&>[data-slot=message]:nth-last-of-type(n+20)]:[content-visibility:auto]",
        widths[width],
      ),
      props,
      useMergedRefs(ref, columnRef),
      { "data-width": width },
    );
    return (
      <BaseScrollArea.Root
        data-slot="conversation-scroll"
        className="relative flex min-h-0 flex-auto flex-col"
      >
        <BaseScrollArea.Viewport
          ref={viewportRef}
          data-slot="conversation-viewport"
          render={<ScrollFade edges="end" />}
          role="log"
          // A live one is read in crumbs by some screen readers, and over the reader's typing by others.
          aria-live="off"
          aria-label={label}
          className={cn(
            "flex min-h-0 flex-auto scroll-pt-[16px] rounded-[inherit] [overflow-anchor:none]",
            isReversed ? "flex-col-reverse" : "flex-col",
            "focus-visible:outline-hidden focus-visible:inset-ring-(length:--glowyx-ring-width,3px) focus-visible:inset-ring-ring forced-colors:focus-visible:-outline-offset-2",
            "print:overflow-visible!",
          )}
        >
          <BaseScrollArea.Content render={column} style={{ minWidth: 0 }} />
        </BaseScrollArea.Viewport>
        <BaseScrollArea.Scrollbar
          orientation="vertical"
          data-slot="conversation-scrollbar"
          // A finger that drags the thumb scrolls, and doesn't move a drawer around it.
          data-base-ui-swipe-ignore="y"
          className="flex w-(--glowyx-scroll-area-bar-size,--spacing(2.5)) touch-none select-none p-0.5 print:hidden"
        >
          <BaseScrollArea.Thumb
            data-slot="conversation-thumb"
            className="w-full rounded-(--glowyx-scroll-area-thumb-radius,calc(infinity*1px)) bg-input forced-colors:bg-[ButtonText]"
          />
        </BaseScrollArea.Scrollbar>
      </BaseScrollArea.Root>
    );
  },
);

export interface ConversationHistoryOwnProps
  extends Pick<LoadMoreOwnProps, "hasMore" | "onLoadMore" | "loading" | "error" | "resetKey"> {
  /** Loads by itself as people come near the top. Default `true`. */
  auto?: LoadMoreOwnProps["auto"] | undefined;
  /** Its words. */
  labels?: Partial<LoadMoreLabels> | undefined;
}

export type ConversationHistoryProps = ConversationHistoryOwnProps &
  Omit<PartProps<"div">, keyof ConversationHistoryOwnProps | "children">;

const historyWords: Partial<LoadMoreLabels> = {
  load: "Load older messages",
  loading: "Loading older messages",
  error: "The older messages didn't load.",
  end: null,
  added: (added) => (added === 1 ? "1 older message loaded" : `${added} older messages loaded`),
};

/**
 * Brings the messages before the first one. Put it first in the ConversationContent. What one reads stays
 * where it is when they come in above it.
 */
export const ConversationHistory = forwardRef<HTMLElement, ConversationHistoryProps>(
  function ConversationHistory({ auto = true, labels, ...props }, ref) {
    const { viewport } = useParts("ConversationHistory");
    const root = useRef<HTMLElement>(null);
    const column = useRef<HTMLElement | null>(null);
    useIsomorphicLayoutEffect(() => {
      column.current = root.current?.parentElement ?? null;
    });
    return (
      <LoadMore
        ref={useMergedRefs(ref, root)}
        data-slot="conversation-history"
        {...props}
        at="start"
        variant="text"
        auto={auto}
        target={viewport}
        list={column}
        labels={{ ...historyWords, ...labels }}
      />
    );
  },
);

export interface ConversationJumpLabels {
  /** Its name. Default `"Go to the latest message"`. */
  jump: string;
  /** What it says when `count` isn't 0. Default `"3 new messages"`. */
  fresh: (count: number) => string;
}

export interface ConversationJumpOwnProps {
  /** How many messages have come since the reader left the end. Default `0`. */
  count?: number | undefined;
  /** Its words. */
  labels?: Partial<ConversationJumpLabels> | undefined;
}

export type ConversationJumpProps = ConversationJumpOwnProps & Omit<ButtonProps, "loading">;

const jumpWords: ConversationJumpLabels = {
  jump: "Go to the latest message",
  fresh: (count) => (count === 1 ? "1 new message" : `${count > 99 ? "99+" : count} new messages`),
};

/**
 * The button back to the end. It floats above the lower edge of the ConversationContent before it, while
 * the end is out of view. Otherwise nobody sees it or gets to it with Tab.
 */
export const ConversationJump = forwardRef<HTMLElement, ConversationJumpProps>(
  function ConversationJump(
    {
      count = 0,
      labels,
      variant = "outline",
      size = "sm",
      className,
      onClick,
      onMouseDown,
      ...props
    },
    ref,
  ) {
    const { atEnd, scrollToEnd, viewport } = useParts("ConversationJump");
    const text = { ...jumpWords, ...labels };
    const isPill = count > 0;
    return (
      <div
        data-slot="conversation-jump-place"
        className="relative z-1 flex h-0 flex-none justify-center print:hidden"
      >
        <Button
          ref={ref}
          variant={variant}
          size={size}
          aria-label={isPill ? undefined : text.jump}
          {...props}
          data-slot="conversation-jump"
          data-hidden={atEnd ? "" : undefined}
          onMouseDown={(event) => {
            onMouseDown?.(event);
            // Whoever is writing goes on writing.
            event.preventDefault();
          }}
          onClick={(event) => {
            onClick?.(event);
            if (event.defaultPrevented) return;
            scrollToEnd();
            // The button goes, and would take the focus with it.
            if (event.currentTarget.matches(":focus"))
              viewport.current?.focus({ preventScroll: true });
          }}
          className={mergeClassName(
            [
              "absolute bottom-3 max-w-[calc(100%-2rem)] rounded-full bg-popover text-popover-foreground",
              popupClasses.shadow,
              isPill ? "h-9 ps-3 pe-4" : "size-9 px-0",
              "transition-[opacity,translate,visibility] duration-150 ease-out motion-reduce:transition-none",
              atEnd ? "invisible translate-y-1 opacity-0" : "",
            ],
            className,
          )}
        >
          <ArrowDownIcon aria-hidden="true" data-slot="conversation-jump-icon" />
          {isPill && (
            <span data-slot="conversation-jump-count" className="truncate tabular-nums">
              {text.fresh(count)}
            </span>
          )}
        </Button>
      </div>
    );
  },
);
