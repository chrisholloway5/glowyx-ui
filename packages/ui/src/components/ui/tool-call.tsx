"use client";

import type { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
import { cn } from "cn";
import { ChevronDownIcon, WrenchIcon } from "lucide-react";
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
  useMemo,
  useRef,
  useState,
} from "react";
import { useElapsed } from "../../hooks/use-elapsed.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { changeDetails } from "../../lib/change-details.js";
import { formatElapsed } from "../../lib/format-usage.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import {
  isActive,
  type RunStatus,
  runStatusIconClasses,
  runStatusIcons,
  runStatusLabels,
  toRunStatus,
} from "../../lib/run-status.js";
import type { InstantLike } from "../../lib/time-zone.js";
import { toolCallText } from "../../lib/tool-call-text.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { ShimmerText } from "../effects/shimmer-text.js";
import { Button } from "./button.js";
import {
  Collapsible,
  CollapsibleContent,
  type CollapsibleContentProps,
  CollapsibleTrigger,
} from "./collapsible.js";
import { ScrollBox } from "./scroll-box.js";

/** Of a longer value this much is drawn until somebody asks for the rest, in characters. */
const LIMIT = 4000;

/** The words that a ToolCall writes itself. */
export interface ToolCallLabels {
  /** The state in words. Default: "Pending", "Running", "Waiting for you", "Done", "Failed", "Stopped". */
  status: (status: RunStatus) => string;
  /** Default "Input". */
  input: string;
  /** Default "Output". */
  output: string;
  /** In place of an output that is an empty text. Default "No output". */
  noOutput: string;
  /** The button below a value that is cut. Default "Show all". */
  showAll: string;
  /** Default "Attempt 2". */
  attempt: (attempt: number) => string;
  /** Default "Try again". */
  retry: string;
}

const english: ToolCallLabels = {
  status: (status) => runStatusLabels[status],
  input: "Input",
  output: "Output",
  noOutput: "No output",
  showAll: "Show all",
  attempt: (attempt) => `Attempt ${attempt}`,
  retry: "Try again",
};

type Variant = "card" | "line" | "compact";
type ChangeDetails = BaseCollapsible.Root.ChangeEventDetails;

export interface ToolCallOwnProps {
  /** The tool's name in your code, such as `"search_orders"`. It shows where the trigger has no `title`. */
  name: string;
  /** Where the call stands. While it is `"waiting"`, it opens by itself. */
  status: RunStatus;
  /**
   * A card, a line without a frame, or a small pill to stand in a line of text. Default `"card"`.
   */
  variant?: Variant | undefined;
  /** Whether it is open. Use it with `onOpenChange`. */
  open?: boolean | undefined;
  /** Whether it is open at first. Default `false`, and `true` while it is `"waiting"`. */
  defaultOpen?: boolean | undefined;
  /** Called when it opens or closes. `details.reason` is `"none"` when it opened by itself. */
  onOpenChange?: ((open: boolean, details: ChangeDetails) => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<ToolCallLabels> | undefined;
}

export type ToolCallProps = ToolCallOwnProps &
  Omit<BaseCollapsible.Root.Props, keyof ToolCallOwnProps | "disabled">;

interface Call {
  name: string;
  status: RunStatus;
  variant: Variant;
  labels: ToolCallLabels;
  /** Whether there is anything to open. */
  hasContent: boolean;
  titleId: string;
  line: RefObject<HTMLElement>;
}

const CallContext = createContext<Call | null>(null);

function useCall(part: string): Call {
  const call = useContext(CallContext);
  if (!call) throw new Error(`Glowyx UI: ${part} must be used inside a ToolCall.`);
  return call;
}

const isEmpty = (node: ReactNode) => Children.toArray(node).every((child) => child === "");

/** Whether something would show if it opened. A component of the caller's counts as something. */
function holdsAny(children: ReactNode): boolean {
  return Children.toArray(children).some((child) => {
    const element = unwrapElement(child);
    if (!isValidElement<{ children?: ReactNode; value?: unknown }>(element)) return child !== "";
    const { children, value } = element.props;
    const type = typeOf(element);
    if (type === ToolCallTrigger || type === ToolCallError) return false;
    if (type === Fragment || type === ToolCallContent) return holdsAny(children);
    if (type === ToolCallInput) return !isEmpty(children) || (value !== undefined && value !== "");
    if (type === ToolCallOutput) return !isEmpty(children) || value !== undefined;
    return true;
  });
}

const rootClasses: Record<Variant, string> = {
  card: "group/tool-call relative w-full min-w-0 rounded-lg border border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs",
  line: "group/tool-call relative w-full min-w-0",
  // An element of the line, so that what opens in it stands below that line as wide as the text.
  compact: "group/tool-call",
};

/** One tool that the assistant used: a line that says what it did, and opens to show how. */
export const ToolCall = forwardRef<HTMLDivElement, ToolCallProps>(function ToolCall(
  {
    name,
    status: statusProp,
    variant = "card",
    open,
    defaultOpen,
    onOpenChange,
    labels,
    render,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const status = toRunStatus(statusProp);
  const [ownOpen, setOwnOpen] = useState(defaultOpen ?? status === "waiting");
  const isOpen = open ?? ownOpen;
  const change = useStableCallback((next: boolean, details: ChangeDetails) => {
    onOpenChange?.(next, details);
    if (!details.isCanceled) setOwnOpen(next);
  });

  // Somebody has to answer, and it closes again only when they say so.
  const last = useRef(status);
  useEffect(() => {
    if (last.current === status) return;
    last.current = status;
    if (status !== "waiting" || isOpen) return;
    change(true, changeDetails<ChangeDetails>("none", new Event("waiting")));
  }, [status, isOpen, change]);

  const root = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLElement>(null);
  // "Try again" goes when somebody presses it, and would take the focus with it.
  useFocusHandover(root, status, () => line.current);

  const titleId = useId();
  const call: Call = {
    ...{ name, status, variant, titleId },
    labels: { ...english, ...labels },
    hasContent: holdsAny(children),
    line: line as RefObject<HTMLElement>,
  };
  return (
    <CallContext.Provider value={call}>
      <Collapsible
        ref={useMergedRefs(root, forwardedRef)}
        data-slot="tool-call"
        data-status={status}
        data-variant={variant}
        open={isOpen}
        onOpenChange={change}
        render={render ?? (variant === "compact" ? <span /> : undefined)}
        className={mergeClassName(rootClasses[variant], className)}
        {...props}
      >
        {children}
      </Collapsible>
    </CallContext.Provider>
  );
});

export interface ToolCallTriggerOwnProps {
  /** What it does, in the reader's words, such as "Searched the orders". Default: the tool's `name`. */
  title?: ReactNode | undefined;
  /**
   * What came of it, in a few words: "14 results". Where there is no room beside the title it goes
   * below it, and it is never longer than a line.
   */
  summary?: ReactNode | undefined;
  /** The tool's icon. Default: a wrench. `null` for none. */
  icon?: ReactNode | undefined;
  /** When it began: a Date, milliseconds or an ISO text with its zone. The time shows from one second on. */
  startedAt?: InstantLike | null | undefined;
  /** When it ended. The time then stands still, on a page that is opened later too. */
  endedAt?: InstantLike | null | undefined;
  /** The language of the time. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
}

export type ToolCallTriggerProps = ToolCallTriggerOwnProps &
  Omit<PartProps<"button">, keyof ToolCallTriggerOwnProps | "children" | "render">;

const triggerClasses: Record<Variant, string> = {
  // 40px with the border, and as much without one.
  card: "flex w-full items-start gap-2.5 rounded-[inherit] py-1.75 ps-2 pe-3 text-sm leading-5",
  line: "flex w-full items-start gap-2.5 rounded-md py-2 text-sm leading-5",
  compact:
    "inline-flex min-h-6 max-w-full items-center gap-1.5 rounded-full border border-border bg-muted px-2 align-middle text-xs leading-4",
};

/**
 * The line that is always there. It is a button if there is something to open, and its name holds the
 * title, the state in words and the summary.
 */
export const ToolCallTrigger = forwardRef<HTMLElement, ToolCallTriggerProps>(
  function ToolCallTrigger(
    {
      title,
      summary,
      icon = <WrenchIcon />,
      startedAt,
      endedAt,
      locale: ownLocale,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const call = useCall("ToolCallTrigger");
    const { name, status, variant, labels, hasContent, titleId } = call;
    const locale = useFormatLocale(ownLocale);
    const elapsed = useElapsed(startedAt, { endedAt, running: isActive(status) }) ?? 0;
    const ref = useMergedRefs<HTMLElement>(call.line, forwardedRef);
    const isCompact = variant === "compact";
    const hasSummary = !isEmpty(summary);
    const words = title ?? (
      // No data-slot: what has one in a ShimmerText keeps out of the light.
      <code dir="ltr" className={cn("glowyx font-mono", !isCompact && "text-[0.8125rem]")}>
        {name}
      </code>
    );

    const line = {
      ...props,
      "data-slot": "tool-call-trigger",
      className: cn(
        "relative min-w-0 text-start",
        triggerClasses[variant],
        icon == null && variant === "card" && "ps-3",
        className,
      ),
      children: (
        <>
          {icon != null && (
            <span
              data-slot="tool-call-icon"
              aria-hidden="true"
              className={cn(
                "flex shrink-0 items-center justify-center text-muted-foreground",
                isCompact
                  ? "[&_svg]:size-3"
                  : "size-6 rounded-md bg-muted forced-colors:border [&_svg]:size-3.5",
              )}
            >
              {icon}
            </span>
          )}
          <span
            data-slot="tool-call-text"
            className={cn(
              "flex min-w-0 flex-1",
              isCompact ? "gap-1.5" : "flex-wrap gap-x-2.5 py-0.5",
            )}
          >
            <span
              id={titleId}
              data-slot="tool-call-title"
              className={cn("min-w-0 font-medium", isCompact ? "truncate" : "wrap-anywhere")}
            >
              {status === "running" ? (
                // With room of its own at the sides, Firefox would break the line in two.
                <ShimmerText className="mx-0 p-0">{words}</ShimmerText>
              ) : (
                words
              )}
            </span>
            <span data-slot="tool-call-state" className="sr-only">
              {`, ${labels.status(status)}${hasSummary ? "," : ""}`}
            </span>{" "}
            {hasSummary && (
              <span
                data-slot="tool-call-summary"
                className={cn(
                  "min-w-0 truncate text-muted-foreground",
                  // In a pill it gives way long before the title does.
                  isCompact ? "shrink-[999]" : "flex-1 basis-18",
                )}
              >
                {summary}
              </span>
            )}
          </span>
          <span
            data-slot="tool-call-end"
            className={cn(
              "flex shrink-0 items-center gap-2 text-muted-foreground",
              !isCompact && "h-6",
            )}
          >
            {elapsed >= 1000 && (
              <>
                <span
                  data-slot="tool-call-time"
                  aria-hidden="true"
                  className="text-xs tabular-nums leading-4"
                  suppressHydrationWarning
                >
                  {formatElapsed(elapsed, { locale })}
                </span>
                {/* Seconds that count on would be read again and again. */}
                {!isActive(status) && (
                  <span
                    data-slot="tool-call-time-text"
                    className="sr-only"
                    suppressHydrationWarning
                  >
                    {`, ${formatElapsed(elapsed, { locale, long: true })}`}
                  </span>
                )}
              </>
            )}
            <StateIcon status={status} />
            {hasContent && (
              <ChevronDownIcon
                aria-hidden="true"
                data-slot="tool-call-chevron"
                className={cn(
                  "transition-transform duration-150 motion-reduce:transition-none in-data-panel-open:rotate-180",
                  isCompact ? "size-3" : "size-4",
                )}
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
            "cursor-(--glowyx-cursor-action,pointer) hover:[&_[data-slot=tool-call-chevron]]:text-foreground",
          )}
        />
      );
    }
    const Line = isCompact ? "span" : "div";
    // It takes the focus of a button that has gone, and is no stop of its own.
    return (
      <Line
        ref={ref as ForwardedRef<HTMLDivElement>}
        tabIndex={-1}
        {...(line as HTMLAttributes<HTMLElement>)}
        className={cn(
          line.className,
          "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        )}
      />
    );
  },
);

/** The colour is on a span: with forced colours, an svg keeps its own. */
function StateIcon({ status }: { status: RunStatus }) {
  const Icon = runStatusIcons[status];
  return (
    <span
      data-slot="tool-call-state-icon"
      aria-hidden="true"
      className={cn(
        "flex size-4 shrink-0 items-center justify-center forced-colors:text-current [&>svg]:size-full",
        runStatusIconClasses[status],
        // An empty square would look like a box to tick.
        status === "stopped" && "[&>svg]:scale-75 [&>svg]:fill-current",
      )}
    >
      <Icon />
    </span>
  );
}

export type ToolCallContentProps = CollapsibleContentProps;

const contentClasses: Record<Variant, string> = {
  card: "border-border border-t p-3",
  // The line hangs from the middle of the icon, and the text begins where the title does.
  line: "ms-3 mt-0.5 mb-2 border-border border-s ps-5.25",
  compact: "my-2 rounded-lg border border-border bg-card p-3 text-card-foreground",
};

/** What shows once it is open. While it is closed, nothing of it is in the page. */
export const ToolCallContent = forwardRef<HTMLDivElement, ToolCallContentProps>(
  function ToolCallContent({ children, ...props }, ref) {
    const { variant } = useCall("ToolCallContent");
    return (
      <CollapsibleContent ref={ref} data-slot="tool-call-content" {...props}>
        <div
          data-slot="tool-call-parts"
          className={cn("flex min-w-0 flex-col gap-3", contentClasses[variant])}
        >
          {children}
        </div>
      </CollapsibleContent>
    );
  },
);

export interface ToolCallInputOwnProps {
  /**
   * What the tool was given, of any kind: it is written as text to read, and never as HTML. A JSON text
   * may still be arriving. With `undefined` or an empty text there is no such part.
   */
  value?: unknown | undefined;
  /** What stands above it. `null` for nothing. Default "Input". */
  label?: ReactNode | undefined;
  /** Your own drawing of it, in place of the text. */
  children?: ReactNode | undefined;
}
export type ToolCallInputProps = ToolCallInputOwnProps &
  Omit<PartProps<"div">, keyof ToolCallInputOwnProps>;

export interface ToolCallOutputOwnProps {
  /**
   * What came back, of any kind: it is written as text to read, and never as HTML. With `undefined`
   * there is no such part, and an empty text says that there is no output.
   */
  value?: unknown | undefined;
  /** What stands above it. `null` for nothing. Default "Output". */
  label?: ReactNode | undefined;
  /** Your own drawing of it, such as a table, in place of the text. */
  children?: ReactNode | undefined;
}
export type ToolCallOutputProps = ToolCallOutputOwnProps &
  Omit<PartProps<"div">, keyof ToolCallOutputOwnProps>;

/** A value with its name above it. */
function useValuePart(
  part: "input" | "output",
  { value, label, children, ...props }: ToolCallOutputProps,
  forwardedRef: ForwardedRef<HTMLElement>,
) {
  const { labels } = useCall(part === "input" ? "ToolCallInput" : "ToolCallOutput");
  const isInput = part === "input";
  const [isWhole, setWhole] = useState(false);
  const { text, isCut } = useMemo(
    () => toolCallText(value, { limit: isWhole ? undefined : LIMIT, isPartial: isInput }),
    [value, isWhole, isInput],
  );
  const root = useRef<HTMLElement>(null);
  useFocusHandover(root, isWhole, () =>
    root.current?.querySelector<HTMLElement>("[data-slot=tool-call-value]"),
  );
  const labelId = useId();
  const word = label === undefined ? labels[part] : label;
  const isMissing = isEmpty(children) && (value === undefined || (isInput && value === ""));

  const element = usePart(
    "div",
    `tool-call-${part}`,
    "min-w-0",
    {
      ...props,
      children: (
        <>
          {word != null && (
            <div
              id={labelId}
              data-slot="tool-call-label"
              className="mb-1.5 font-medium text-muted-foreground text-xs leading-4"
            >
              {word}
            </div>
          )}
          {!isEmpty(children) ? (
            children
          ) : value === "" ? (
            <div data-slot="tool-call-empty" className="text-muted-foreground text-sm">
              {labels.noOutput}
            </div>
          ) : (
            <ScrollBox
              axis="y"
              {...(word == null ? { label: labels[part] } : { "aria-labelledby": labelId })}
              data-slot="tool-call-value"
              // JSON reads from the left, and a text the way its language does.
              dir={typeof value === "string" && value.startsWith(text) ? "auto" : "ltr"}
              className="max-h-(--glowyx-tool-call-height,16rem) whitespace-pre-wrap wrap-anywhere rounded-md bg-muted px-3 py-2 font-mono text-[0.8125rem] text-foreground leading-5"
            >
              {text}
            </ScrollBox>
          )}
          {isCut && isEmpty(children) && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-1 -ms-3.5 text-muted-foreground"
              onClick={() => setWhole(true)}
            >
              {labels.showAll}
            </Button>
          )}
        </>
      ),
    },
    useMergedRefs(root, forwardedRef),
  );
  return isMissing ? null : element;
}

/** What went in. */
export const ToolCallInput = forwardRef<HTMLElement, ToolCallInputProps>(
  function ToolCallInput(props, ref) {
    return useValuePart("input", props, ref);
  },
);

/** What came out. */
export const ToolCallOutput = forwardRef<HTMLElement, ToolCallOutputProps>(
  function ToolCallOutput(props, ref) {
    return useValuePart("output", props, ref);
  },
);

export interface ToolCallErrorOwnProps {
  /** Why it failed, in words for the reader. */
  message: ReactNode;
  /** Which try this was. From the second on it is written beside the message. Default `1`. */
  attempt?: number | undefined;
  /** Shows a button that runs the tool again. If it returns a promise, the button is busy until that settles. */
  onRetry?: (() => unknown) | undefined;
}

export type ToolCallErrorProps = ToolCallErrorOwnProps &
  Omit<PartProps<"div">, keyof ToolCallErrorOwnProps | "children">;

const errorClasses: Record<Variant, string> = {
  // It begins where the title does.
  card: "flex pe-3 pb-2.5 ps-10.5 text-sm leading-5 group-not-has-[[data-slot=tool-call-icon]]/tool-call:ps-3",
  line: "flex pb-2.5 ps-8.5 text-sm leading-5 group-not-has-[[data-slot=tool-call-icon]]/tool-call:ps-0",
  compact: "inline-flex max-w-full px-1.5 align-middle text-xs leading-4",
};

/**
 * Why it failed, below the line and not inside, so that nobody has to open anything to read it. It is
 * there only while the status is `"error"`.
 */
export const ToolCallError = forwardRef<HTMLElement, ToolCallErrorProps>(function ToolCallError(
  { message, attempt = 1, onRetry, ...props },
  ref,
) {
  const { status, variant, labels, titleId } = useCall("ToolCallError");
  const [isBusy, setBusy] = useState(false);
  const retry = () => {
    const answer = onRetry?.();
    if (typeof (answer as PromiseLike<unknown> | undefined)?.then !== "function") return;
    setBusy(true);
    // A rejection goes on to whoever watches for errors that nobody caught, as without us.
    void Promise.resolve(answer).finally(() => setBusy(false));
  };
  const element = usePart(
    variant === "compact" ? "span" : "div",
    "tool-call-error",
    cn("min-w-0 flex-wrap items-center gap-x-3 gap-y-1", errorClasses[variant]),
    {
      ...props,
      children: (
        <>
          <span data-slot="tool-call-message" className="min-w-0 wrap-anywhere">
            {message}
          </span>
          {attempt > 1 && (
            <span data-slot="tool-call-attempt" className="text-muted-foreground tabular-nums">
              {labels.attempt(attempt)}
            </span>
          )}
          {onRetry && (
            <Button
              variant="outline"
              size="sm"
              loading={isBusy}
              aria-describedby={titleId}
              className={variant === "compact" ? "h-6 rounded-full px-2 text-xs" : ""}
              onClick={retry}
            >
              {labels.retry}
            </Button>
          )}
        </>
      ),
    } as PartProps<"div">,
    ref,
  );
  return status === "error" ? element : null;
});
