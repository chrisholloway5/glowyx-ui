"use client";

import { cn } from "cn";
import { CheckIcon, ChevronRightIcon, CircleAlertIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, useEffect, useId } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { Button } from "./button.js";
import {
  Collapsible,
  CollapsibleContent,
  type CollapsibleProps,
  CollapsibleTrigger,
} from "./collapsible.js";
import { CopyButton } from "./copy-button.js";
import { ScrollBox } from "./scroll-box.js";

export interface ErrorDetailsLabels {
  /** Opens the details, and names the box with the report. Default "Technical details". */
  title: string;
  /** Before the number. Default "Error number". */
  code: string;
  /** Default "Copy for support". */
  copy: string;
  /** Default "Copied". */
  copied: string;
  /** Default "Not copied". */
  notCopied: string;
  /** Default "Send the report". */
  send: string;
  /** Default "Sent". */
  sent: string;
  /** In place of that when there is a number. Default "Sent, number 4F2A". */
  sentNumber: (number: string) => string;
  /** Default "Not sent. Try again, or copy it instead.". */
  notSent: string;
  /** In the report: before the time. Default "Time". */
  time: string;
  /** In the report: before the message. Default "Message". */
  message: string;
  /** In the report: before the trace. Default "Trace". */
  trace: string;
  /** In the report: before what caused it. Default "Caused by". */
  cause: string;
  /** In the report: what was thrown can't be written as text. Default "An error that can't be written as text.". */
  unreadable: string;
}

const words: ErrorDetailsLabels = {
  title: "Technical details",
  code: "Error number",
  copy: "Copy for support",
  copied: "Copied",
  notCopied: "Not copied",
  send: "Send the report",
  sent: "Sent",
  sentNumber: (number) => `Sent, number ${number}`,
  notSent: "Not sent. Try again, or copy it instead.",
  time: "Time",
  message: "Message",
  trace: "Trace",
  cause: "Caused by",
  unreadable: "An error that can't be written as text.",
};

/** A text of a trace this long has said all it has to say. It also keeps the searches short. */
const LONGEST = 20_000;
/** How far the chain of causes is followed. */
const CAUSES = 5;
const HIDDEN = "[hidden]";

/** What isn't for others: mail addresses, tokens, passwords and long numbers. */
const secrets: readonly [RegExp, string][] = [
  [
    /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu,
    HIDDEN,
  ],
  [/\b(bearer|basic)\s+[\w.~+/=-]{8,}/gi, `$1 ${HIDDEN}`],
  // A JSON Web Token.
  [/\beyJ[\w-]+\.[\w-]+\.[\w-]*/g, HIDDEN],
  [
    /((?:access_|refresh_|id_)?token|api[_-]?key|client_secret|secret|password|passwd|pwd|authorization|session(?:_?id)?|signature|sig|code|key)(=)[^&\s"'<>)#]+/gi,
    `$1$2${HIDDEN}`,
  ],
  [
    /("(?:[a-z_]*token|api_?key|secret|client_secret|password|authorization)"\s*:\s*")(?:\\.|[^"\\])*"/gi,
    `$1${HIDDEN}"`,
  ],
  [/\b(?:[spr]k_(?:live|test)_|gh[pousr]_|github_pat_|xox[abpr]-)[\w-]{8,}/g, HIDDEN],
  // Anything long that is made of letters and digits.
  [/(?<![\w-])(?=[A-Za-z_-]*\d)(?=[\d_-]*[A-Za-z])[\w-]{32,}/g, HIDDEN],
  // Card, account and phone numbers: eight digits or more, but no date.
  [/(?<![\d-])(?!\d{4}-\d\d-\d\d(?!\d))\+?\d(?:[ -]?\d){7,}/g, HIDDEN],
];

/** Covers mail addresses, tokens, passwords and long numbers. What `hide` does by default. */
export function hideSecrets(text: string): string {
  let clean = text;
  for (const [pattern, by] of secrets) clean = clean.replace(pattern, by);
  return clean;
}

export interface ErrorReportOptions {
  /** What was thrown, which needn't be an Error. */
  error?: unknown | undefined;
  /** The number to name. */
  code?: string | undefined;
  /** When it happened. */
  at?: string | number | Date | undefined;
  /** More that helps, such as the page and the version. */
  facts?: readonly { label: string; value: string }[] | undefined;
  /** Leaves out what is private, from all but the number and the time. Default `hideSecrets`. */
  hide?: ((text: string) => string) | undefined;
  /** The language of the time. */
  locale?: Intl.LocalesArgument | undefined;
  /** The zone of the time, such as "UTC". Default: the reader's. */
  timeZone?: string | undefined;
  /** The words of the report. */
  labels?: Partial<ErrorDetailsLabels> | undefined;
}

/** Whatever was thrown may fail when it is read, so each look is on its own. */
function read(value: unknown, key: string): unknown {
  try {
    return (value as Record<string, unknown>)[key];
  } catch {
    return undefined;
  }
}

function textOf(value: unknown, unreadable: string): string {
  try {
    if (value !== null && typeof value === "object") {
      const message = read(value, "message");
      if (typeof message === "string") return message;
      return JSON.stringify(value) ?? unreadable;
    }
    return String(value);
  } catch {
    return unreadable;
  }
}

/** One error in lines: its name and message, and its trace. */
function describe(
  value: unknown,
  labels: ErrorDetailsLabels,
  head: string,
  hide: (text: string) => string,
): string[] {
  const object = value !== null && typeof value === "object";
  const name = object ? read(value, "name") : undefined;
  const stack = object ? read(value, "stack") : undefined;
  const text = textOf(value, labels.unreadable).slice(0, LONGEST);
  const message = typeof name === "string" && name ? `${name}: ${text}` : text;
  const lines = [`${head}: ${hide(message)}`];
  if (typeof stack === "string" && stack) {
    // Some browsers begin the trace with the message, and it is there already.
    const rest = stack.startsWith(message) ? stack.slice(message.length).replace(/^\n/, "") : stack;
    if (rest) lines.push(`${labels.trace}:`, hide(rest.slice(0, LONGEST)));
  }
  return lines;
}

const clocks = new Map<string, Intl.DateTimeFormat>();

function timeOf(at: string | number | Date, locale?: Intl.LocalesArgument, timeZone?: string) {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return String(at);
  const key = `${String(locale)} ${timeZone}`;
  let clock = clocks.get(key);
  if (!clock) {
    clock = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "long", timeZone });
    clocks.set(key, clock);
  }
  return clock.format(date);
}

/** The report as plain text, to copy or to send. It needs no React. */
export function errorReport({
  error,
  code,
  at,
  facts = [],
  hide = hideSecrets,
  locale,
  timeZone,
  labels: own,
}: ErrorReportOptions): string {
  const labels = { ...words, ...own };
  const lines: string[] = [];
  if (code) lines.push(`${labels.code}: ${code}`);
  if (at !== undefined) lines.push(`${labels.time}: ${timeOf(at, locale, timeZone)}`);
  for (const fact of facts) lines.push(`${fact.label}: ${hide(fact.value)}`);
  const seen = new Set<unknown>();
  let next: unknown = error;
  for (let depth = 0; next !== undefined && depth <= CAUSES; depth += 1) {
    if (seen.has(next)) break;
    seen.add(next);
    lines.push(...describe(next, labels, depth ? labels.cause : labels.message, hide));
    next = next !== null && typeof next === "object" ? read(next, "cause") : undefined;
  }
  return lines.join("\n");
}

/** Base UI's details: the event, and `cancel()`, which leaves everything as it was. */
type CollapsibleOpenChangeDetails = Parameters<NonNullable<CollapsibleProps["onOpenChange"]>>[1];

export interface ErrorDetailsOwnProps {
  /** What was thrown, which needn't be an Error. Without it there is only the number and facts. */
  error?: unknown | undefined;
  /** The number to name to support. It stands outside the folded part. */
  code?: string | undefined;
  /** When it happened. */
  at?: string | number | Date | undefined;
  /** More that helps, such as the page and the version. */
  facts?: readonly { label: string; value: string }[] | undefined;
  /** Leaves out what is private, from all but the number and the time. Default `hideSecrets`. */
  hide?: ((text: string) => string) | undefined;
  /** Adds a button that sends the report. A promise makes it load, and a rejection is said. */
  onSend?: ((report: string) => unknown) | undefined;
  /** Whether the details are open, when you control it. */
  open?: boolean | undefined;
  /** Whether they are open at first. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Runs when they open or close. */
  onOpenChange?: ((open: boolean, details: CollapsibleOpenChangeDetails) => void) | undefined;
  /** The height of the buttons. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The language of the time. */
  locale?: Intl.LocalesArgument | undefined;
  /** The zone of the time, such as "UTC". Default: the reader's. */
  timeZone?: string | undefined;
  /** Its words, for another language. */
  labels?: Partial<ErrorDetailsLabels> | undefined;
}

export type ErrorDetailsProps = ErrorDetailsOwnProps &
  Omit<PartProps<"div">, keyof ErrorDetailsOwnProps | "children">;

/**
 * The technical side of a fault, folded away: a number to name, and a report to copy for support or to
 * send. It catches nothing, and sends only when the button is pressed.
 */
export const ErrorDetails = forwardRef<HTMLElement, ErrorDetailsProps>(function ErrorDetails(
  {
    error,
    code,
    at,
    facts,
    hide,
    onSend,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    size = "md",
    locale: ownLocale,
    timeZone: ownZone,
    labels: own,
    ...props
  },
  ref,
) {
  const labels = { ...words, ...own };
  const id = useId();
  const [open, setOpen] = useControllableState<boolean, [CollapsibleOpenChangeDetails]>({
    value: openProp,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  const { locale, timeZone } = useDateSettings({ locale: ownLocale, timeZone: ownZone });
  const report = () => errorReport({ error, code, at, facts, hide, locale, timeZone, labels });
  // Written only when it is shown: a long trace takes a moment to go through.
  const shown = open ? report() : "";
  const {
    run,
    pending,
    data,
    error: failure,
    reset,
    cancel,
  } = useAsyncAction(async (_: unknown, text: string) => {
    await onSend?.(text);
    return true;
  });
  const { announce, region } = useAnnounce({ delay: 100 });
  const sent = data === true;
  // Another fault is another report, which hasn't been sent yet.
  const fault = `${code} ${textOf(error, "")}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: another fault is what forgets the sending
  useEffect(() => {
    cancel();
    reset();
  }, [fault, cancel, reset]);

  const sentWords = code ? labels.sentNumber(code) : labels.sent;
  const failed = failure !== null;

  async function send() {
    const result = await run(report());
    if (result.ok) announce(sentWords);
    else if (result.reason === "failed") announce(labels.notSent);
  }

  return usePart(
    "div",
    "error-details",
    "flex min-w-0 flex-col items-start gap-2 text-foreground text-sm",
    {
      ...props,
      children: (
        <>
          {code && (
            <p data-slot="error-details-code" className="m-0 min-w-0 max-w-full wrap-anywhere">
              {labels.code}{" "}
              <bdi
                data-slot="error-details-number"
                className="select-all font-mono font-semibold tabular-nums"
              >
                {code}
              </bdi>
            </p>
          )}
          <Collapsible
            open={open}
            onOpenChange={(next, details) => setOpen(next, details)}
            className="w-full min-w-0"
          >
            <CollapsibleTrigger
              render={<Button variant="ghost" size={size} className="-ms-3.5 max-w-full" />}
            >
              <ChevronRightIcon
                data-slot="error-details-icon"
                aria-hidden="true"
                className="size-4 shrink-0 in-data-panel-open:rotate-90 rtl:-scale-x-100 rtl:in-data-panel-open:-rotate-90"
              />
              <span data-slot="error-details-title" className="min-w-0 wrap-anywhere">
                {labels.title}
              </span>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ScrollBox
                axis="both"
                aria-labelledby={`${id}-name`}
                className="mt-1 max-h-72 rounded-md bg-muted p-3 forced-colors:border"
              >
                <span data-slot="error-details-text" id={`${id}-name`} className="sr-only">
                  {labels.title}
                </span>
                <pre
                  dir="ltr"
                  data-slot="error-details-report"
                  suppressHydrationWarning
                  className="m-0 text-start font-mono text-xs leading-5"
                >
                  {shown}
                </pre>
              </ScrollBox>
            </CollapsibleContent>
          </Collapsible>
          <div data-slot="error-details-actions" className="flex max-w-full flex-wrap gap-2">
            <CopyButton
              value={report}
              label={labels.copy}
              copiedLabel={labels.copied}
              errorLabel={labels.notCopied}
              showLabel
              variant="outline"
              size={size}
            />
            {onSend && (
              <Button
                variant="outline"
                size={size}
                loading={pending}
                disabled={sent}
                focusableWhenDisabled
                data-state={sent ? "sent" : failed ? "failed" : pending ? "sending" : "idle"}
                onClick={() => void send()}
              >
                {sent && <CheckIcon aria-hidden="true" />}
                {sent ? labels.sent : labels.send}
              </Button>
            )}
          </div>
          {(sent || failed) && (
            <p
              data-slot="error-details-result"
              data-state={sent ? "sent" : "failed"}
              className={cn(
                "m-0 flex min-w-0 max-w-full items-start gap-1.5 wrap-anywhere",
                failed && "font-medium",
              )}
            >
              {sent ? (
                <CheckIcon
                  data-slot="error-details-icon"
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
              ) : (
                <CircleAlertIcon
                  data-slot="error-details-icon"
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-destructive forced-colors:text-inherit"
                />
              )}
              <span>{sent ? sentWords : labels.notSent}</span>
            </p>
          )}
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size },
  );
});
