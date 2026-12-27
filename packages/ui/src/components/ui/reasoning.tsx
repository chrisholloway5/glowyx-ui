"use client";

import type { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
import { cn } from "cn";
import { ChevronDownIcon, SparkleIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type HTMLAttributes,
  isValidElement,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useElapsed } from "../../hooks/use-elapsed.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { PartProps } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useStickToBottom } from "../../hooks/use-stick-to-bottom.js";
import { useTimeout } from "../../hooks/use-timeout.js";
import { changeDetails } from "../../lib/change-details.js";
import { formatElapsed } from "../../lib/format-usage.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { isActive, type RunStatus, toRunStatus } from "../../lib/run-status.js";
import { findScroller, pageOf } from "../../lib/scroll-range.js";
import type { InstantLike } from "../../lib/time-zone.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { ShimmerText } from "../effects/shimmer-text.js";
import {
  Collapsible,
  CollapsibleContent,
  type CollapsibleContentProps,
  CollapsibleTrigger,
} from "./collapsible.js";
import { ScrollFade } from "./scroll-fade.js";

/** How long it stays open after the last thought when it folds by itself, in milliseconds. */
const FAREWELL = 1000;

/** The words that a Reasoning writes itself. */
export interface ReasoningLabels {
  /** While it goes on. Default "Thinking". */
  thinking: string;
  /**
   * Afterwards. `time` is how long it took, such as "12s", and `null` where nobody knows or it was less
   * than a second. Default "Thought for 12s", and "Thought about it".
   */
  done: (time: string | null) => string;
  /** When it was stopped or has failed. Default "Stopped thinking". */
  stopped: string;
}

const english: ReasoningLabels = {
  thinking: "Thinking",
  done: (time) => (time === null ? "Thought about it" : `Thought for ${time}`),
  stopped: "Stopped thinking",
};

type Variant = "line" | "card";
type Size = "sm" | "md";
type ChangeDetails = BaseCollapsible.Root.ChangeEventDetails;

export interface ReasoningOwnProps {
  /** How far the thinking is. Default `"done"`. */
  status?: RunStatus | undefined;
  /** When it began: a Date, milliseconds or an ISO text with its zone. The seconds then count along. */
  startedAt?: InstantLike | null | undefined;
  /** When it ended. */
  endedAt?: InstantLike | null | undefined;
  /** How long it took, in milliseconds, for one from history. It is taken before the two moments. */
  duration?: number | null | undefined;
  /** A line without a frame, or a card. Default `"line"`. */
  variant?: Variant | undefined;
  /** The size of the text: `sm` 13px, `md` 14px. Default `"md"`. */
  size?: Size | undefined;
  /**
   * With `"while-running"` it opens as the thinking begins and folds a second after it has ended, unless
   * the reader has opened, closed, scrolled or pressed something in it. Default `"never"`.
   */
  autoOpen?: "while-running" | "never" | undefined;
  /** Whether it is open. Use it with `onOpenChange`. */
  open?: boolean | undefined;
  /** Whether it is open at first. Default `false`, and `true` while it runs with `autoOpen`. */
  defaultOpen?: boolean | undefined;
  /** Called when it opens or closes. `details.reason` is `"none"` when it did so by itself. */
  onOpenChange?: ((open: boolean, details: ChangeDetails) => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<ReasoningLabels> | undefined;
}

export type ReasoningProps = ReasoningOwnProps &
  Omit<BaseCollapsible.Root.Props, keyof ReasoningOwnProps | "disabled">;

interface Thinking {
  status: RunStatus;
  variant: Variant;
  size: Size;
  labels: ReasoningLabels;
  /** How long it has taken, in milliseconds, or `null`. */
  time: number | null;
  /** Whether there is anything to open. */
  hasContent: boolean;
  /** Its line is above the view as it folds. */
  isUnseen: boolean;
  line: RefObject<HTMLElement>;
  titleId: string;
  /** The reader does something in it, so it stays as it is. */
  touch: () => void;
}

const ReasoningContext = createContext<Thinking | null>(null);

function useThinking(part: string): Thinking {
  const thinking = useContext(ReasoningContext);
  if (!thinking) throw new Error(`Glowyx UI: ${part} must be used inside a Reasoning.`);
  return thinking;
}

const isEmpty = (node: ReactNode) => Children.toArray(node).every((child) => child === "");

/** Whether something would show if it opened. A component of the caller's counts as something. */
function holdsAny(children: ReactNode): boolean {
  return Children.toArray(children).some((child) => {
    const element = unwrapElement(child);
    if (!isValidElement<{ children?: ReactNode }>(element)) return child !== "";
    const type = typeOf(element);
    if (type === ReasoningTrigger) return false;
    if (type === Fragment) return holdsAny(element.props.children);
    return type !== ReasoningContent || !isEmpty(element.props.children);
  });
}

const rootClasses: Record<Variant, string> = {
  line: "relative w-full min-w-0",
  card: "relative w-full min-w-0 rounded-(--glowyx-reasoning-radius,--theme(--radius-lg)) border border-border bg-card shadow-foreground/6 shadow-xs",
};

/**
 * What the assistant thought before it answered, folded away below one line that says how long it took.
 * A ReasoningTrigger and a ReasoningContent go inside.
 */
export const Reasoning = forwardRef<HTMLDivElement, ReasoningProps>(function Reasoning(
  {
    status: statusProp = "done",
    startedAt,
    endedAt,
    duration,
    variant = "line",
    size = "md",
    autoOpen = "never",
    open,
    defaultOpen,
    onOpenChange,
    labels,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const status = toRunStatus(statusProp);
  const isRunning = isActive(status);
  const opensItself = autoOpen === "while-running";
  const [ownOpen, setOwnOpen] = useState(defaultOpen ?? (opensItself && isRunning));
  const isOpen = open ?? ownOpen;
  const [isTouched, setTouched] = useState(false);
  const [isUnseen, setUnseen] = useState(false);
  const change = useStableCallback((next: boolean, details: ChangeDetails) => {
    onOpenChange?.(next, details);
    if (!details.isCanceled) setOwnOpen(next);
  });

  /** It was open as the thinking ended, and is due to fold. */
  const [isDue, setDue] = useState(false);
  const [wasRunning, setWasRunning] = useState(isRunning);
  if (wasRunning !== isRunning) {
    setWasRunning(isRunning);
    setDue(!isRunning && isOpen);
  }

  const root = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLElement>(null);
  const fold = () => {
    setDue(false);
    const details = changeDetails<ChangeDetails>("none", new Event("finished"));
    const box = root.current;
    const scroller = box && findScroller(box, "y");
    const edge = scroller?.getBoundingClientRect().top ?? 0;
    if (!box || !line.current || line.current.getBoundingClientRect().bottom >= edge) {
      change(false, details);
      return;
    }
    // Its line is above the view, so the text that somebody reads would move up by all that goes. It
    // goes at once, and the view with it. Browsers do so themselves, but Safari doesn't.
    const { bottom } = box.getBoundingClientRect();
    flushSync(() => {
      setUnseen(true);
      change(false, details);
    });
    // A Conversation holds the reader's place itself.
    if (scroller?.matches("[data-slot=conversation-viewport]")) return;
    const top = box.getBoundingClientRect().bottom - bottom;
    (scroller ?? pageOf(box)).scrollBy({ top, behavior: "instant" });
  };
  useTimeout(fold, opensItself && isDue && isOpen && !isTouched ? FAREWELL : null);

  const last = useRef(isRunning);
  useEffect(() => {
    if (last.current === isRunning) return;
    last.current = isRunning;
    if (!isRunning || !opensItself || isTouched || isOpen) return;
    change(true, changeDetails<ChangeDetails>("none", new Event("running")));
  }, [isRunning, opensItself, isTouched, isOpen, change]);

  const elapsed = useElapsed(duration == null ? startedAt : null, {
    endedAt,
    running: isRunning,
  });
  const titleId = useId();
  const touch = useStableCallback(() => setTouched(true));
  const thinking: Thinking = {
    ...{ status, variant, size, isUnseen, titleId, touch },
    labels: { ...english, ...labels },
    time: duration ?? elapsed,
    hasContent: holdsAny(children),
    line: line as RefObject<HTMLElement>,
  };
  return (
    <ReasoningContext.Provider value={thinking}>
      <Collapsible
        ref={useMergedRefs(root, forwardedRef)}
        data-slot="reasoning"
        data-status={status}
        data-variant={variant}
        data-size={size}
        open={isOpen}
        onOpenChange={(next, details) => {
          setTouched(true);
          setUnseen(false);
          change(next, details);
        }}
        className={mergeClassName(rootClasses[variant], className)}
        {...props}
      >
        {children}
      </Collapsible>
    </ReasoningContext.Provider>
  );
});

export interface ReasoningTriggerOwnProps {
  /** The icon before the words. Default: a spark. `null` for none. */
  icon?: ReactNode | undefined;
  /** The language of the time. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Your own words, such as a title that the model gave its thoughts. The time then stands behind them. */
  children?: ReactNode | undefined;
}

export type ReasoningTriggerProps = ReasoningTriggerOwnProps &
  Omit<PartProps<"button">, keyof ReasoningTriggerOwnProps | "render">;

const triggerClasses: Record<Variant, Record<Size, string>> = {
  line: {
    sm: "inline-flex max-w-full gap-1.5 rounded-md py-0.5 text-[0.8125rem] leading-5",
    md: "inline-flex max-w-full gap-2 rounded-md py-1 text-sm leading-5",
  },
  card: {
    sm: "flex w-full gap-2 rounded-[inherit] py-1 ps-1.5 pe-2.5 text-[0.8125rem] leading-5",
    md: "flex w-full gap-2.5 rounded-[inherit] py-1.75 ps-2 pe-3 text-sm leading-5",
  },
};

/**
 * The line that says that the assistant thinks, and then for how long it did. It is a button if there is
 * anything to open.
 */
export const ReasoningTrigger = forwardRef<HTMLElement, ReasoningTriggerProps>(
  function ReasoningTrigger(
    { icon = <SparkleIcon />, locale: ownLocale, className, children, ...props },
    forwardedRef,
  ) {
    const thinking = useThinking("ReasoningTrigger");
    const { status, variant, size, labels, time, hasContent, titleId } = thinking;
    const locale = useFormatLocale(ownLocale);
    const isRunning = isActive(status);
    const isCard = variant === "card";
    const ref = useMergedRefs<HTMLElement>(thinking.line, forwardedRef);

    const known = time !== null && time >= 1000;
    const short = known ? formatElapsed(time, { locale }) : null;
    const long = known ? formatElapsed(time, { locale, long: true }) : null;
    const hasOwn = !isEmpty(children);
    let words = children;
    if (!hasOwn) {
      if (isRunning) words = labels.thinking;
      else if (status !== "done") words = labels.stopped;
      // The unit in a letter to see, and as a word to hear.
      else if (short === null) words = labels.done(null);
      else
        words = (
          <>
            <span aria-hidden="true" suppressHydrationWarning>
              {labels.done(short)}
            </span>
            <span data-slot="reasoning-title-text" className="sr-only" suppressHydrationWarning>
              {labels.done(long)}
            </span>
          </>
        );
    }

    /** The first line of the words, the icon and the arrow stand level. */
    const row = cn("flex shrink-0 items-center", isCard ? "h-6" : "h-5");
    const line = {
      ...props,
      "data-slot": "reasoning-trigger",
      className: cn(
        "relative min-w-0 items-start text-start text-muted-foreground",
        triggerClasses[variant][size],
        className,
      ),
      children: (
        <>
          {icon != null && (
            <span
              data-slot="reasoning-icon"
              aria-hidden="true"
              className={cn(
                row,
                isCard && "w-6 justify-center",
                size === "sm" ? "[&_svg]:size-3.5" : "[&_svg]:size-4",
              )}
            >
              {icon}
            </span>
          )}
          <span
            id={titleId}
            data-slot="reasoning-title"
            className={cn("wrap-anywhere min-w-0", isCard && "flex-1 py-0.5")}
          >
            {status === "running" ? <ShimmerText className="mx-0 p-0">{words}</ShimmerText> : words}
          </span>
          <span data-slot="reasoning-end" className={cn(row, "gap-2")}>
            {short !== null && (isRunning || hasOwn) && (
              <>
                <span
                  data-slot="reasoning-time"
                  aria-hidden="true"
                  className="text-xs tabular-nums leading-4"
                  suppressHydrationWarning
                >
                  {short}
                </span>
                {/* Seconds that count on would be read again and again. */}
                {!isRunning && (
                  <span
                    data-slot="reasoning-time-text"
                    className="sr-only"
                    suppressHydrationWarning
                  >{`, ${long}`}</span>
                )}
              </>
            )}
            {hasContent && (
              <ChevronDownIcon
                aria-hidden="true"
                data-slot="reasoning-chevron"
                className="size-4 transition-transform duration-150 in-data-panel-open:rotate-180 motion-reduce:transition-none"
              />
            )}
          </span>
        </>
      ),
    };
    if (hasContent) {
      return (
        <CollapsibleTrigger
          ref={ref as ForwardedRef<HTMLButtonElement>}
          {...line}
          className={cn(
            line.className,
            "cursor-(--glowyx-cursor-action,pointer) hover:text-foreground",
          )}
        />
      );
    }
    return (
      <div
        ref={ref as ForwardedRef<HTMLDivElement>}
        {...(line as HTMLAttributes<HTMLDivElement>)}
      />
    );
  },
);

export interface ReasoningContentOwnProps {
  /**
   * How high it gets while the thinking goes on. It is then a small window that follows the last words,
   * until somebody scrolls up in it. A number counts in px. Default `"16rem"`.
   */
  maxHeight?: number | string | undefined;
}

export type ReasoningContentProps = ReasoningContentOwnProps & CollapsibleContentProps;

const contentClasses: Record<Variant, Record<Size, string>> = {
  // The line hangs from the middle of the icon, and the thoughts begin where the words above do.
  line: {
    sm: "ms-1.75 mt-0.5 mb-1.5 border-s ps-3 text-[0.8125rem] leading-5",
    md: "ms-2 mt-1 mb-2 border-s ps-3.75 text-sm leading-6",
  },
  card: {
    sm: "border-t px-2.5 py-2 text-[0.8125rem] leading-5",
    md: "border-t p-3 text-sm leading-6",
  },
};

/** The thoughts, as text or as anything else. While it is closed, nothing of them is in the page. */
export const ReasoningContent = forwardRef<HTMLDivElement, ReasoningContentProps>(
  function ReasoningContent({ maxHeight = "16rem", className, children, ...props }, ref) {
    const { isUnseen } = useThinking("ReasoningContent");
    if (isEmpty(children)) return null;
    return (
      <CollapsibleContent
        ref={ref}
        data-slot="reasoning-content"
        // Where nobody sees it, it folds at once: Base UI looks for a duration of nothing.
        className={mergeClassName(isUnseen ? "transition-none duration-0" : "", className)}
        {...props}
      >
        <Thoughts maxHeight={maxHeight}>{children}</Thoughts>
      </CollapsibleContent>
    );
  },
);

/** Text of its own keeps its line breaks. */
const hasText = (children: ReactNode) =>
  Children.toArray(children).some((child) => typeof child === "string" && child.trim() !== "");

function Thoughts({ maxHeight, children }: { maxHeight: number | string; children: ReactNode }) {
  const { status, variant, size, titleId, touch } = useThinking("ReasoningContent");
  const isRunning = isActive(status);
  // The window stays when the thinking ends while it is open, or all below it would jump. Whoever opens it
  // afterwards finds the whole text.
  const [isWindow, setIsWindow] = useState(isRunning);
  if (isRunning && !isWindow) setIsWindow(true);

  const { viewportRef, contentRef, following } = useStickToBottom({ enabled: isRunning });
  const followed = useRef(false);
  useEffect(() => {
    if (isRunning && followed.current && !following) touch();
    followed.current = isRunning && following;
  }, [isRunning, following, touch]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: nothing to press; it only hears that somebody is in it
    <div
      data-slot="reasoning-body"
      className={cn("border-border text-muted-foreground", contentClasses[variant][size])}
      onPointerDown={touch}
      onFocus={touch}
    >
      <ScrollFade
        ref={viewportRef}
        data-slot="reasoning-window"
        role="group"
        aria-labelledby={titleId}
        edges="start"
        size={8}
        style={{ maxHeight: isWindow ? maxHeight : undefined }}
        className="print:max-h-none! print:overflow-visible"
      >
        <div
          ref={contentRef}
          data-slot="reasoning-text"
          className={cn(
            "wrap-anywhere min-w-0",
            hasText(children) && "whitespace-pre-wrap [unicode-bidi:plaintext]",
          )}
        >
          {children}
        </div>
      </ScrollFade>
    </div>
  );
}
