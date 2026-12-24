"use client";

import { cn } from "cn";
import { InboxIcon } from "lucide-react";
import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { statusChip, statusClasses, statusIcons } from "../../lib/status-styles.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { Button } from "./button.js";
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "./empty-state.js";
import { InlineMessage } from "./inline-message.js";
import { SkeletonCards, SkeletonRows, SkeletonText } from "./skeleton-layouts.js";

/** What LoadState writes and says. `name` is its `label`. */
export interface LoadStateLabels {
  /** Said when the content is there. Default `"Orders loaded"`. */
  loaded: (name: string) => string;
  /** The empty state's title, also said. Default `"No orders"`. */
  empty: (name: string) => string;
  /** The error's title, also said. Default `"Orders could not be loaded"`. */
  error: (name: string) => string;
  /** Under the error's title when `error` has no message. Default `"Something went wrong."` */
  reason: string;
  /**
   * Over content whose refetch failed, also said. `time` is when the content came, and `null` in a
   * server's HTML. Default `"Could not be refreshed. Last updated: 2:32 PM."`
   */
  stale: (name: string, time: string | null) => string;
  /** The button. Default `"Try again"`. */
  retry: string;
}

export interface LoadStateFailure {
  /** What `error` was given. */
  error: unknown;
  /** Runs `onRetry`. */
  retry: () => void;
  /** Whether a new try is running. */
  retrying: boolean;
  /** What `retryAt` was given. */
  retryAt: number | null;
}

type Content = ReactNode | (() => ReactNode);

export interface LoadStateOwnProps {
  /** What is known about the content. The words are those of the common query libraries. */
  status: "pending" | "success" | "error";
  /** Names the area, and is a part of what is said: `"Orders"`. */
  label: string;
  /** Whether there is nothing to show. Default `false`. */
  isEmpty?: boolean | undefined;
  /** Whether new content is on its way while the present one stands. Default `false`. */
  refetching?: boolean | undefined;
  /** What went wrong. Its `message` is shown, or the text itself. */
  error?: unknown | undefined;
  /**
   * Tries again. The button shows that it works while `status` is `"pending"`, while `refetching`, and
   * until a promise that this returns is settled. Without it there is no button.
   */
  onRetry?: (() => unknown) | undefined;
  /** When the next try comes by itself, as a time stamp. It is handed to LoadStateError's function. */
  retryAt?: number | null | undefined;
  /**
   * When the content came, as a time stamp, for the message over old content. Default: when `status`
   * was last seen to be `"success"`.
   */
  updatedAt?: number | null | undefined;
  /** How long a load may take before a skeleton shows, in milliseconds. Default `200`. */
  delay?: number | undefined;
  /** How long a skeleton stays at least, in milliseconds. Default `400`. */
  minimum?: number | undefined;
  /** The shapes that stand for the content. Default `"rows"`. */
  skeleton?: "text" | "rows" | "cards" | undefined;
  /** How many lines, rows or cards. Default `5`, and `3` cards. */
  rows?: number | undefined;
  /** The size of the shapes and of the messages. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /**
   * Leaves the content in place while it is loaded again, and when that fails. `false` shows the
   * skeleton each time. Default `true`.
   */
  keepContent?: boolean | undefined;
  /** For the time in the message over old content. Default the visitor's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<LoadStateLabels> | undefined;
  /**
   * The content, or a function that draws it once it is there. LoadStateLoading, LoadStateEmpty and
   * LoadStateError may stand beside it.
   */
  children?: Content | readonly Content[] | undefined;
}

export type LoadStateProps = LoadStateOwnProps & Omit<PartProps<"div">, "children">;

/** "Orders" within a sentence, but not "VAT returns". */
const inSentence = (name: string) =>
  /^\p{Lu}\p{Lu}/u.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1);

const words: LoadStateLabels = {
  loaded: (name) => `${name} loaded`,
  empty: (name) => `No ${inSentence(name)}`,
  error: (name) => `${name} could not be loaded`,
  reason: "Something went wrong.",
  stale: (_, time) =>
    time ? `Could not be refreshed. Last updated: ${time}.` : "Could not be refreshed.",
  retry: "Try again",
};

/** `stale` is content whose refetch failed. */
type View = "loading" | "ready" | "empty" | "error" | "stale";

const ViewContext = createContext<{ view: View; failure: LoadStateFailure } | null>(null);

function useView(part: string) {
  const context = useContext(ViewContext);
  if (!context) throw new Error(`Glowyx UI: ${part} must be inside a LoadState.`);
  return context;
}

export interface LoadStateLoadingProps {
  children?: ReactNode | undefined;
}

/** Stands in for the skeleton. Give it as many rows, and as high ones, as the content will have. */
export function LoadStateLoading({ children }: LoadStateLoadingProps): ReactNode {
  return useView("LoadStateLoading").view === "loading" ? children : null;
}

export interface LoadStateEmptyProps {
  children?: ReactNode | undefined;
}

/** Stands in for the empty state: an EmptyState with your own words and a button, for example. */
export function LoadStateEmpty({ children }: LoadStateEmptyProps): ReactNode {
  return useView("LoadStateEmpty").view === "empty" ? children : null;
}

export interface LoadStateErrorProps {
  /** What stands there, or a function that draws it from the error. */
  children?: ReactNode | ((failure: LoadStateFailure) => ReactNode) | undefined;
}

/** Stands in for the message when nothing could be loaded. */
export function LoadStateError({ children }: LoadStateErrorProps): ReactElement | null {
  const { view, failure } = useView("LoadStateError");
  if (view !== "error") return null;
  return <>{typeof children === "function" ? children(failure) : children}</>;
}

type Part = typeof LoadStateLoading | typeof LoadStateEmpty | typeof LoadStateError;
const isPart = (child: Content, part: Part) => {
  const node = unwrapElement(child);
  return isValidElement(node) && typeOf(node) === part;
};

function messageOf(error: unknown): string | undefined {
  if (typeof error === "string") return error;
  const message = (error as { message?: unknown } | null | undefined)?.message;
  return typeof message === "string" ? message : undefined;
}

/** When, by the clock, and the day with it unless that is today. */
function timeText(stamp: number, locale: Intl.LocalesArgument): string {
  const today = new Date(stamp).toDateString() === new Date().toDateString();
  return new Intl.DateTimeFormat(locale, {
    ...(today ? {} : { dateStyle: "medium" }),
    timeStyle: "short",
  }).format(stamp);
}

const holdsFocus = (element: Element) =>
  element.contains((element.getRootNode() as Document | ShadowRoot).activeElement);

interface StageProps {
  slot: string;
  /** The height of the last content, for the skeleton that takes its place. */
  height: { current: number | undefined };
  /** Leaves its own height behind as it goes, takes that height over, or makes it be forgotten. */
  size?: "leaves" | "takes" | "forgets" | undefined;
  className?: string | undefined;
  children: ReactNode;
}

/** One of the things that take each other's place. As it goes, focus in it moves to the area. */
function Stage({ slot, height, size, className, children }: StageProps) {
  const stage = useRef<HTMLDivElement>(null);
  const moved = useRef<HTMLElement | null>(null);

  useIsomorphicLayoutEffect(() => {
    const element = stage.current;
    const area = element?.closest<HTMLElement>("[data-slot=load-state]");
    if (!element || !area) return;
    // It isn't gone after all: StrictMode takes effects away and brings them back.
    if (moved.current && area === area.ownerDocument.activeElement) moved.current.focus();
    moved.current = null;
    if (size === "takes" && height.current) element.style.height = `${height.current}px`;
    // This runs while the element is still in the page, the last moment at which it can be asked.
    return () => {
      if (size) height.current = size === "leaves" ? element.offsetHeight : undefined;
      if (!holdsFocus(element)) return;
      moved.current = element.ownerDocument.activeElement as HTMLElement | null;
      if (!area.hasAttribute("tabindex")) {
        // Only for now, or a press on any text in it would focus the whole area.
        area.tabIndex = -1;
        area.addEventListener("blur", () => area.removeAttribute("tabindex"), { once: true });
      }
      area.focus({ preventScroll: true });
    };
  }, [height, size]);

  return (
    <div ref={stage} data-slot={slot} className={className}>
      {children}
    </div>
  );
}

const barFrames =
  "@keyframes glowyx-load-state-bar{from{transform:translateX(calc(-100% * var(--glowyx-load-state-dir, 1)))}to{transform:translateX(calc(250% * var(--glowyx-load-state-dir, 1)))}}";

/** The thin line that says that new content is coming. */
function RefetchBar() {
  return (
    <span
      aria-hidden="true"
      data-slot="load-state-bar"
      className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden"
    >
      <span
        data-slot="load-state-bar-light"
        className="block h-full w-2/5 animate-[glowyx-load-state-bar_1.4s_ease-in-out_infinite] bg-primary motion-reduce:w-full motion-reduce:animate-none motion-reduce:opacity-60 rtl:[--glowyx-load-state-dir:-1] forced-colors:bg-[Highlight]"
      />
      {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
      <style {...{ href: "glowyx-load-state", precedence: "default" }}>{barFrames}</style>
    </span>
  );
}

const smallRows = "text-[0.8125rem] [&_[data-slot=skeleton-row]]:py-1.5";

/**
 * Shows an area in the state it is in: loading, there, empty or failed. It says each outcome once to
 * screen readers, keeps old content while it is loaded again, and shows nothing at all for a load that
 * is over at once.
 */
export const LoadState = forwardRef<HTMLElement, LoadStateProps>(function LoadState(
  {
    status,
    label,
    isEmpty = false,
    refetching = false,
    error,
    onRetry,
    retryAt = null,
    updatedAt,
    delay,
    minimum,
    skeleton = "rows",
    rows = skeleton === "cards" ? 3 : 5,
    size = "md",
    keepContent = true,
    locale: localeProp,
    labels,
    children,
    ...props
  },
  ref,
) {
  const say = { ...words, ...labels };
  const { announce, region } = useAnnounce();
  const locale = useFormatLocale(localeProp);
  const hydrated = useHydrated();
  const [trying, setTrying] = useState(false);
  /** The last outcome. A new try doesn't change it. */
  // It begins with today's: a set state while the page is hydrated makes React 18 forget that it is, and
  // then the time below would differ from the server's.
  const [outcome, setOutcome] = useState<View>(() =>
    status === "success"
      ? isEmpty
        ? "empty"
        : "ready"
      : status === "error"
        ? keepContent && updatedAt && !isEmpty
          ? "stale"
          : "error"
        : "loading",
  );

  // What came at `updatedAt` may have been an empty list, and there is nothing to keep of that.
  const hasContent = outcome === "ready" || outcome === "stale" || (Boolean(updatedAt) && !isEmpty);
  let view: View;
  if (status === "success" && refetching && !keepContent) view = "loading";
  else if (status === "success") view = isEmpty ? "empty" : "ready";
  else if (status === "error") view = keepContent && hasContent ? "stale" : "error";
  // The error stays until there is an answer: without it the page would jump for each try.
  else view = keepContent || outcome === "error" ? outcome : "loading";
  if (status !== "pending" && view !== "loading" && view !== outcome) setOutcome(view);

  const busy = status === "pending" || refetching || trying;
  const failed = view === "error" || view === "stale";
  const retrying = busy && failed;
  const times = { delay, minimum };
  const waits = useSteadyPending(view === "loading", times);
  // The button on an error, and on old content, shows by itself that something is going on.
  const quiet = view === "loading" || view === "error" || (view === "stale" && Boolean(onRetry));
  const refreshes = useSteadyPending(busy && !quiet, times);
  // A skeleton that did show isn't gone before the eye has seen what it is.
  const shown: View = waits ? "loading" : view;

  const list: readonly Content[] = Array.isArray(children) ? children : [children as Content];
  const own = (part: Part) => list.find((child) => isPart(child, part)) as ReactNode;
  const parts: readonly Part[] = [LoadStateLoading, LoadStateEmpty, LoadStateError];
  const contents = list.filter((child) => !parts.some((part) => isPart(child, part)));

  /*
   * The content as it was last seen whole. While something else is loaded, query libraries have no
   * data at all, and what is drawn from it is blank, or would throw.
   */
  const kept = useRef<ReactNode>(null);
  let content: ReactNode = null;
  if (view === "ready" || view === "stale") {
    const mayDraw = !isEmpty && (status !== "pending" || !contents.some(isFunction));
    const drawn = mayDraw
      ? Children.toArray(contents.map((child) => (isFunction(child) ? child() : child)))
      : [];
    // eslint-disable-next-line -- it wants what an earlier render or an event left there
    content = status !== "success" && drawn.length === 0 ? kept.current : drawn;
  }
  const seenAt = useRef<number | undefined>(undefined);
  const settled = status === "success" && !busy;
  useEffect(() => {
    if (status === "success") kept.current = content;
  });
  useEffect(() => {
    if (settled) seenAt.current = Date.now();
  }, [settled]);

  const height = useRef<number | undefined>(undefined);
  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  const cameAt = updatedAt || seenAt.current;
  const staleText =
    view === "stale" ? say.stale(label, hydrated && cameAt ? timeText(cameAt, locale) : null) : "";
  const outcomes: Record<View, string> = {
    loading: "",
    ready: say.loaded(label),
    empty: say.empty(label),
    error: say.error(label),
    stale: staleText,
  };

  /** What was said, or would have been, and what went before the next outcome. */
  const told = useRef({ view: "loading" as View, began: false, waited: false, busy: false });
  const sentence = useRef("");
  useEffect(() => {
    sentence.current = outcomes[shown];
  });
  useEffect(() => {
    const now = told.current;
    now.busy ||= busy;
    if (shown === "loading" || retrying) {
      now.began = true;
      now.waited ||= waits || retrying;
      return;
    }
    const { view: before, began, waited, busy: loaded } = now;
    told.current = { view: shown, began: false, waited: false, busy };
    if (before === "loading") {
      // It was there from the start, or came so fast that nobody noticed it was missing.
      if (!began || !(waited || shown === "error")) return;
    } else if (!waited) {
      // From one page of content to the next nothing has happened that the content doesn't say.
      if (before === shown || (shown === "ready" && before === "empty" && !loaded)) return;
    }
    announce(sentence.current);
  }, [shown, retrying, waits, busy, announce]);

  function retry() {
    const answer = onRetry?.();
    if (typeof (answer as PromiseLike<unknown> | undefined)?.then !== "function") return;
    setTrying(true);
    // Not caught: what went wrong is the caller's to hear.
    void Promise.resolve(answer).finally(() => setTrying(false));
  }
  const failure: LoadStateFailure = { error, retry, retrying, retryAt };
  const ErrorIcon = statusIcons.error;

  let stage: ReactNode;
  if (shown === "loading") {
    stage = (
      <Stage
        key="loading"
        slot="load-state-loading"
        height={height}
        size="takes"
        // Its room is there from the start, so nothing moves when it shows.
        className={cn("overflow-hidden", !waits && "invisible")}
      >
        {own(LoadStateLoading) ??
          (skeleton === "text" ? (
            <SkeletonText lines={rows} size={size === "sm" ? "sm" : "md"} />
          ) : skeleton === "cards" ? (
            <SkeletonCards count={rows} minWidth={size === "sm" ? "12rem" : undefined} />
          ) : (
            <SkeletonRows rows={rows} className={size === "sm" ? smallRows : undefined} />
          ))}
      </Stage>
    );
  } else if (shown === "empty") {
    stage = (
      <Stage key="empty" slot="load-state-empty" height={height} size="forgets">
        {own(LoadStateEmpty) ?? (
          <EmptyState size={size}>
            <EmptyStateMedia>
              <InboxIcon />
            </EmptyStateMedia>
            <EmptyStateTitle>{say.empty(label)}</EmptyStateTitle>
          </EmptyState>
        )}
      </Stage>
    );
  } else if (shown === "error") {
    stage = (
      <Stage key="error" slot="load-state-error" height={height} size="forgets">
        {own(LoadStateError) ?? (
          <EmptyState size={size}>
            <EmptyStateMedia variant="bare">
              <span
                data-slot="load-state-chip"
                className={cn(
                  statusChip,
                  statusClasses.error,
                  size === "md" && "size-8 [&>svg]:size-4.5",
                )}
              >
                <ErrorIcon />
              </span>
            </EmptyStateMedia>
            <EmptyStateTitle>{say.error(label)}</EmptyStateTitle>
            <EmptyStateDescription>{messageOf(error) || say.reason}</EmptyStateDescription>
            {onRetry && (
              <EmptyStateActions>
                <Button variant="outline" size="sm" loading={retrying} onClick={retry}>
                  {say.retry}
                </Button>
              </EmptyStateActions>
            )}
          </EmptyState>
        )}
      </Stage>
    );
  } else {
    stage = (
      // One key for both, so that nothing in the content is lost when a refetch fails.
      <Stage key="content" slot="load-state-content" height={height} size="leaves">
        {content}
      </Stage>
    );
  }

  return usePart(
    "div",
    "load-state",
    "relative min-w-0 rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background",
    {
      ...props,
      children: (
        <ViewContext.Provider value={{ view: shown, failure }}>
          {refreshes && <RefetchBar />}
          {shown === "stale" && (
            <Stage key="stale" slot="load-state-stale" height={height} className="flex pb-2">
              <InlineMessage tone="warning" size={size}>
                {staleText}
                {onRetry && (
                  <>
                    {" "}
                    <Button variant="link" loading={retrying} onClick={retry}>
                      {/* On the line of the text, also with a spinner before it. */}
                      <span data-slot="load-state-retry" className="self-baseline leading-6">
                        {say.retry}
                      </span>
                    </Button>
                  </>
                )}
              </InlineMessage>
            </Stage>
          )}
          {stage}
          {region}
        </ViewContext.Provider>
      ),
    },
    ref,
    {
      role: "group",
      "aria-label": label,
      "aria-busy": busy || undefined,
      "data-status": shown,
    },
  );
});

function isFunction(child: Content): child is () => ReactNode {
  return typeof child === "function";
}
