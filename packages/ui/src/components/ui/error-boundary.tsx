"use client";

import { cn } from "cn";
import { CircleXIcon, RefreshCwIcon } from "lucide-react";
import {
  Component,
  createContext,
  type ErrorInfo,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useCallback,
  useContext,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { linkTo } from "../../lib/script-address.js";
import { focusTarget } from "../../lib/skip-link-target.js";
import { statusChip, statusClasses } from "../../lib/status-styles.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { CopyButton } from "./copy-button.js";
import { InlineMessage } from "./inline-message.js";
import { Result, ResultActions, ResultDescription, ResultIcon, ResultTitle } from "./result.js";
import { ScrollBox } from "./scroll-box.js";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const isDeveloping = () => {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    // Without a bundler there is no `process`.
    return false;
  }
};

export type ErrorBoundaryScope = "page" | "section" | "inline";

/**
 * `failed`: for the first time. `failed-again`: right after another try. `new-version`: a file of the app
 * is gone, as it is after a release.
 */
export type ErrorFallbackState = "failed" | "failed-again" | "new-version";

/** What a `fallback` function gets. */
export interface ErrorFallbackContext {
  /** What was thrown, which needn't be an Error. */
  error: unknown;
  /** Tries again: it draws the children anew. */
  reset: () => void;
  /** What `onError` returned. */
  eventId: string | undefined;
  state: ErrorFallbackState;
}

export interface ErrorResetDetails {
  /** A press on the button, or a change of `resetKeys`. */
  reason: "retry" | "reset-keys";
}

export interface ErrorBoundaryProps {
  children?: ReactNode | undefined;
  /**
   * What stands in the place of the children after a crash: a node, or a function that makes one from
   * the error. Default `<ErrorFallback />`.
   */
  fallback?: ReactNode | ((context: ErrorFallbackContext) => ReactNode) | undefined;
  /** How much it stands for, which sets the size of the fallback. Default `"section"`. */
  scope?: ErrorBoundaryScope | undefined;
  /**
   * Called once for each crash, for your reporter. The text it returns, such as the report's id, is shown
   * in the fallback.
   */
  // biome-ignore lint/suspicious/noConfusingVoidType: a handler that returns nothing has to fit too
  onError?: ((error: unknown, info: { componentStack: string }) => string | void) | undefined;
  /** After a crash, a change of one of them tries again. Put in what the children depend on, such as the route. */
  resetKeys?: readonly unknown[] | undefined;
  /** Called when it tries again. Clear here what made it crash, such as a cached answer. */
  onReset?: ((details: ErrorResetDetails) => void) | undefined;
  /** Said to screen readers when the children are back after a press on the button. Default `"Shown again"`. */
  resetLabel?: string | undefined;
}

interface Failure extends Omit<ErrorFallbackContext, "reset"> {
  componentStack: string | undefined;
  /** The `resetKeys` it failed with. */
  keys: readonly unknown[] | undefined;
}

interface BoundaryState {
  /** Boxed, since `undefined` can be thrown too. */
  thrown: { error: unknown } | null;
  failure: Failure | null;
  /** When it last tried again, as a time stamp. */
  triedAt: number;
  /** What had the focus went with the last change, so the focus has to go to what came for it. */
  handover: boolean;
}

/** Failing again this soon after another try means that trying doesn't help. */
const SOON = 1000;
/** A page that reloaded itself by this long ago for a missing file doesn't do it again. */
const RELOADED = 5 * 60_000;
const RELOAD_KEY = "glowyx-error-boundary-reload";

/**
 * How frameworks say "go to another page" or "there is no such page": by throwing. Next.js marks those
 * with words in capitals. A server's own errors have a digest too, but that is a number.
 */
function isSignal(error: unknown): boolean {
  const digest = (error as { digest?: unknown } | null | undefined)?.digest;
  return typeof digest === "string" && /^[A-Z]+_[A-Z_]+/.test(digest);
}

/** Bundlers and browsers each say in words of their own that a file of the app didn't come. */
function isMissingFile(error: unknown): boolean {
  const { name, message } = (error ?? {}) as { name?: unknown; message?: unknown };
  return (
    name === "ChunkLoadError" ||
    (typeof message === "string" &&
      /loading (css )?chunk \S+ failed|dynamically imported module|importing a module script failed|unable to preload css/i.test(
        message,
      ))
  );
}

/** Without a network a file is missing as well, but there is no new version, and a reload would lose the page. */
const isOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;

/** Whether the page may reload itself. Without a memory it may not, or it could go round in a circle. */
function mayReload(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY));
    if (Math.abs(Date.now() - last) < RELOADED) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    return sessionStorage.getItem(RELOAD_KEY) !== null;
  } catch {
    return false;
  }
}

const differ = (a: readonly unknown[] = [], b: readonly unknown[] = []) =>
  a.length !== b.length || a.some((key, index) => !Object.is(key, b[index]));

const FailureContext = createContext<
  (ErrorFallbackContext & Pick<Failure, "componentStack"> & { scope: ErrorBoundaryScope }) | null
>(null);

/**
 * Keeps a crash in its children from taking the rest of the page with it. React asks for a class here,
 * and calls it for errors while drawing only: for those of a click or a request there is
 * `useErrorBoundary`. On a server it does nothing, since that is the framework's part.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, BoundaryState> {
  static displayName = "ErrorBoundary";

  override state: BoundaryState = {
    thrown: null,
    failure: null,
    triedAt: Number.NEGATIVE_INFINITY,
    handover: false,
  };

  static getDerivedStateFromError(error: unknown): Partial<BoundaryState> {
    return { thrown: { error }, failure: null, handover: false };
  }

  static getDerivedStateFromProps(
    { resetKeys }: ErrorBoundaryProps,
    { thrown, failure, triedAt }: BoundaryState,
  ): Partial<BoundaryState> | null {
    if (!thrown) return null;
    if (failure) {
      // Healed before it is drawn, so that the next page doesn't show the last one's crash first.
      return differ(failure.keys, resetKeys)
        ? { thrown: null, failure: null, handover: false }
        : null;
    }
    const { error } = thrown;
    let state: ErrorFallbackState = "failed";
    if (isMissingFile(error) && !isOffline()) state = "new-version";
    else if (Date.now() - triedAt < SOON) state = "failed-again";
    return {
      failure: { error, state, keys: resetKeys, eventId: undefined, componentStack: undefined },
    };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo): void {
    if (isSignal(error)) return;
    const componentStack = info.componentStack ?? "";
    const answer: unknown = this.props.onError?.(error, { componentStack });
    // A promise, or whatever else a reporter returns, can't be drawn.
    const eventId = typeof answer === "string" && answer !== "" ? answer : undefined;
    this.setState(({ failure }) => failure && { failure: { ...failure, eventId, componentStack } });
    // Only for a whole page. A chart that is missing is no reason to lose a form that is half filled in.
    if (this.props.scope === "page" && this.state.failure?.state === "new-version" && mayReload()) {
      location.reload();
    }
  }

  /** What has the focus before the page changes: it may be in the part that goes. */
  override getSnapshotBeforeUpdate(_: ErrorBoundaryProps, before: BoundaryState): Element | null {
    // `thrown` is another for each crash: a try that fails at once takes the last fallback away too.
    return before.thrown === this.state.thrown ? null : document.activeElement;
  }

  override componentDidUpdate(
    _: ErrorBoundaryProps,
    before: BoundaryState,
    focused: Element | null,
  ): void {
    const { failure, triedAt, handover } = this.state;
    // Also when the new ones fail at once.
    const healed = !failure || differ(before.failure?.keys, failure.keys);
    if (before.failure && triedAt === before.triedAt && healed) {
      this.props.onReset?.({ reason: "reset-keys" });
    }
    // It had the focus and is gone, so it was in here. A focus elsewhere is left alone.
    const lost = focused !== null && focused !== document.body && !focused.isConnected;
    if (lost && !handover) this.setState({ handover: true });
  }

  // Both are the same in every render, so that they run once and never take the focus back.
  #focusNext = (marker: HTMLElement | null) => {
    const fallback = marker?.nextElementSibling;
    if (fallback) focusTarget(fallback as HTMLElement);
  };
  #focusHere = (place: HTMLElement | null) => {
    if (place) focusTarget(place);
  };

  #reset = () => {
    if (!this.state.failure) return;
    // Before the children are drawn, or they would crash over what it is there to clear.
    this.props.onReset?.({ reason: "retry" });
    this.setState({ thrown: null, failure: null, triedAt: Date.now(), handover: false });
  };

  override render(): ReactNode {
    const { thrown, failure, handover } = this.state;
    const {
      children,
      fallback = <ErrorFallback />,
      scope = "section",
      resetLabel = "Shown again",
    } = this.props;
    if (!thrown || !failure) {
      return (
        <>
          {handover && (
            // The next Tab goes on from here into what has come back.
            // biome-ignore lint/a11y/noStaticElementInteractions: it only notices that the focus has moved on
            <span
              ref={this.#focusHere}
              data-slot="error-boundary-return"
              className="sr-only"
              onBlur={() => this.setState({ handover: false })}
            >
              {resetLabel}
            </span>
          )}
          {children}
        </>
      );
    }
    // On to whoever waits for it.
    if (isSignal(thrown.error)) throw thrown.error;
    const context = { ...failure, reset: this.#reset, scope };
    return (
      <FailureContext.Provider value={context}>
        {handover && <span hidden ref={this.#focusNext} />}
        {typeof fallback === "function" ? fallback(context) : fallback}
      </FailureContext.Provider>
    );
  }
}

/** The fallback's own words. */
export interface ErrorFallbackLabels {
  /** Tries again. Default "Try again". */
  retry: ReactNode;
  /** When trying again hasn't helped, and for a new version. Default "Reload the page". */
  reload: ReactNode;
  /** The link of a whole page. Default "Go to the start page". */
  home: ReactNode;
  /** Opens what a developer wants to read. Default "Details". */
  details: string;
  /** Before the id that `onError` returned. Default "Error ID". */
  eventId: ReactNode;
  /** Names the button that copies it. Default "Copy the error ID". */
  copy: string;
  /** Default "Report". */
  report: ReactNode;
  /** In place of that once it is done. Default "Reported". */
  reported: ReactNode;
}

const words: ErrorFallbackLabels = {
  retry: "Try again",
  reload: "Reload the page",
  home: "Go to the start page",
  details: "Details",
  eventId: "Error ID",
  copy: "Copy the error ID",
  report: "Report",
  reported: "Reported",
};

const titles: Record<ErrorBoundaryScope, string> = {
  page: "Something went wrong",
  section: "This part couldn't be shown",
  inline: "Not available",
};
const descriptions: Record<"page" | "section", string> = {
  page: "The page couldn't be shown. Try again, or come back a little later.",
  section: "The rest of the page still works.",
};
const failedAgain = "It has failed again. Reloading the page may help.";
const newVersion = {
  title: "There is a new version",
  description: "Reload the page to get it.",
};

export interface ErrorFallbackOwnProps {
  /** What happened, in a few words. Default: by `scope` and `state`. */
  title?: ReactNode | undefined;
  /** What it means, or what to do. `null` for none. Default: by `scope` and `state`. */
  description?: ReactNode | undefined;
  /** A whole page, a card or a line. Default: the boundary's `scope`, else `"section"`. */
  scope?: ErrorBoundaryScope | undefined;
  /** What went wrong, for the details. Default: what the boundary has caught. */
  error?: unknown | undefined;
  /** Default: what the boundary's `onError` returned. */
  eventId?: string | undefined;
  /** Default: the boundary's. */
  state?: ErrorFallbackState | undefined;
  /** Runs when Try again is pressed. Default: the boundary tries again. Without either there is no button. */
  onRetry?: (() => void) | undefined;
  /**
   * Shows what was thrown and where, behind a button. Not for visitors: it can tell more than they
   * should know. Default: only while developing.
   */
  showDetails?: boolean | undefined;
  /** Adds a Report button. With a promise it loads until that settles, and then says that it is done. */
  onReport?: ((report: { error: unknown; eventId: string | undefined }) => unknown) | undefined;
  /** Where the link of a whole page leads. `null` for no link. Default `"/"`. */
  homeHref?: string | null | undefined;
  /** Its own words, for another language. */
  labels?: Partial<ErrorFallbackLabels> | undefined;
}
export type ErrorFallbackProps = ErrorFallbackOwnProps &
  Omit<PartProps<"div">, keyof ErrorFallbackOwnProps | "children">;

/** Anything can be thrown, and the fallback itself must not fail over it. */
function textOf(error: unknown): string {
  try {
    if (error instanceof Error) {
      const name = `${error.name}: ${error.message}`;
      // Not every browser begins the stack with the message.
      return error.stack?.includes(error.message) ? error.stack : `${name}\n${error.stack ?? ""}`;
    }
    return typeof error === "object" ? JSON.stringify(error, null, 2) : String(error);
  } catch {
    return "An error that can't be written as text.";
  }
}

function Details({ text, label, center }: { text: string; label: string; center: boolean }) {
  return (
    <Collapsible className={cn("w-full min-w-0", center ? "text-center" : "text-start")}>
      <CollapsibleTrigger
        render={<Button variant="ghost" size="sm" className={center ? undefined : "-ms-3.5"} />}
      >
        {label}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ScrollBox
          axis="both"
          label={label}
          className="mt-2 max-h-60 rounded-md bg-muted p-3 text-start forced-colors:border"
        >
          <pre
            data-slot="error-fallback-stack"
            className="m-0 font-mono text-foreground text-xs leading-5"
          >
            {text}
          </pre>
        </ScrollBox>
      </CollapsibleContent>
    </Collapsible>
  );
}

function EventId({ id, labels }: { id: string; labels: ErrorFallbackLabels }) {
  return (
    <div
      data-slot="error-fallback-event"
      className="flex min-w-0 max-w-full items-center gap-1 text-muted-foreground text-xs"
    >
      <span data-slot="error-fallback-event-text" className="min-w-0 wrap-anywhere">
        {labels.eventId}{" "}
        <code data-slot="error-fallback-event-id" className="select-all font-mono text-foreground">
          {id}
        </code>
      </span>
      <CopyButton value={id} label={labels.copy} size="xs" />
    </div>
  );
}

type ReportProps = Pick<ErrorFallbackContext, "error" | "eventId"> & {
  onReport: NonNullable<ErrorFallbackOwnProps["onReport"]>;
  size: "sm" | "md";
  labels: ErrorFallbackLabels;
};

function Report({ error, eventId, onReport, size, labels }: ReportProps) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const sent = status === "sent";
  return (
    <Button
      variant="ghost"
      size={size}
      loading={status === "sending"}
      disabled={sent}
      focusableWhenDisabled
      onClick={async () => {
        setStatus("sending");
        try {
          await onReport({ error, eventId });
          setStatus("sent");
        } catch (failure) {
          setStatus("idle");
          throw failure;
        }
      }}
    >
      {sent ? labels.reported : labels.report}
    </Button>
  );
}

/**
 * What stands in the place of something that crashed: a whole page, a card or a line. In an
 * `ErrorBoundary` it knows by itself what happened. Elsewhere, such as in an error page of your router,
 * pass it `error` and `onRetry`.
 */
export const ErrorFallback = forwardRef<HTMLElement, ErrorFallbackProps>(function ErrorFallback(
  {
    title,
    description,
    scope: scopeProp,
    error: errorProp,
    eventId: eventIdProp,
    state: stateProp,
    onRetry,
    showDetails = isDeveloping(),
    onReport,
    homeHref = "/",
    labels: ownLabels,
    ...props
  },
  ref,
) {
  const context = useContext(FailureContext);
  const labels = { ...words, ...ownLabels };
  const scope = scopeProp ?? context?.scope ?? "section";
  const state = stateProp ?? context?.state ?? "failed";
  const error = errorProp === undefined ? context?.error : errorProp;
  const eventId = eventIdProp ?? context?.eventId;
  const retry = onRetry ?? context?.reset;
  const isNew = state === "new-version";
  const inline = scope === "inline";

  const heading = title ?? (isNew ? newVersion.title : titles[scope]);
  let detail = description;
  if (detail === undefined && !inline) {
    if (isNew) detail = newVersion.description;
    else detail = state === "failed-again" ? failedAgain : descriptions[scope];
  }

  const size = scope === "page" ? "md" : "sm";
  const reloads = state !== "failed";
  const act = reloads ? () => location.reload() : retry;
  const button = act && (
    <Button
      variant={inline ? "link" : scope === "page" ? "default" : "outline"}
      size={size}
      className={inline ? "h-auto min-h-6 whitespace-normal px-0 text-[length:inherit]" : undefined}
      onClick={() => act()}
    >
      {reloads ? labels.reload : labels.retry}
    </Button>
  );

  if (inline) {
    return (
      <InlineMessage
        ref={ref}
        tone={isNew ? "info" : "error"}
        role="alert"
        {...(props as PartProps<"span">)}
        data-slot="error-fallback"
        data-scope={scope}
        data-state={state}
      >
        {heading}
        {detail != null && <> {detail}</>}
        {button && <> {button}</>}
      </InlineMessage>
    );
  }

  const report = onReport && (
    <Report {...{ error, eventId, onReport, size, labels }} key={eventId ?? ""} />
  );
  const event = eventId !== undefined && <EventId id={eventId} labels={labels} />;
  const stack = context?.componentStack;
  const details = showDetails && error !== undefined && (
    <Details
      center={scope === "page"}
      label={labels.details}
      text={`${textOf(error)}${stack ? `\n${stack}` : ""}`}
    />
  );

  if (scope === "page") {
    return (
      <Result
        ref={ref}
        status={isNew ? "info" : "server-error"}
        // The title says it, and nobody knows whether it was the server.
        statusLabel={null}
        // The page was there and has gone, so nobody would hear of it otherwise.
        focusOnMount={context !== null}
        {...props}
        data-slot="error-fallback"
        data-scope={scope}
        data-state={state}
      >
        <ResultIcon />
        <ResultTitle>{heading}</ResultTitle>
        {detail != null && <ResultDescription>{detail}</ResultDescription>}
        {(button || homeHref !== null || report) && (
          <ResultActions>
            {button}
            {homeHref !== null && (
              <a {...linkTo(homeHref)} className={buttonVariants({ variant: "outline" })}>
                {labels.home}
              </a>
            )}
            {report}
          </ResultActions>
        )}
        {(event || details) && (
          <div
            data-slot="error-fallback-more"
            className="mt-8 flex w-full min-w-0 flex-col items-center gap-2"
          >
            {event}
            {details}
          </div>
        )}
      </Result>
    );
  }
  return (
    <SectionFallback ref={ref} {...props} state={state}>
      <div data-slot="error-fallback-text" role="alert" className="min-w-0">
        <div data-slot="error-fallback-title" className="font-medium leading-6">
          {heading}
        </div>
        {detail != null && (
          <div data-slot="error-fallback-description" className="text-muted-foreground leading-5">
            {detail}
          </div>
        )}
      </div>
      {(button || report) && (
        <div data-slot="error-fallback-actions" className="mt-3 flex flex-wrap gap-2">
          {button}
          {report}
        </div>
      )}
      {event && (
        <div data-slot="error-fallback-more" className="mt-2">
          {event}
        </div>
      )}
      {details && (
        <div data-slot="error-fallback-more" className="mt-2">
          {details}
        </div>
      )}
    </SectionFallback>
  );
});

const SectionFallback = forwardRef<
  HTMLElement,
  Omit<PartProps<"div">, "ref"> & { state: ErrorFallbackState }
>(function SectionFallback({ state, children, ...props }, ref: ForwardedRef<HTMLElement>) {
  const isNew = state === "new-version";
  const body = (
    <>
      <span
        data-slot="error-fallback-icon"
        aria-hidden="true"
        className={cn(statusChip, isNew ? statusClasses.info : statusClasses.error)}
      >
        {isNew ? <RefreshCwIcon /> : <CircleXIcon />}
      </span>
      <div data-slot="error-fallback-content" className="wrap-break-word min-w-0 flex-1">
        {children}
      </div>
    </>
  );
  return usePart(
    "div",
    "error-fallback",
    "flex w-full min-w-0 items-start gap-3 rounded-(--glowyx-error-boundary-radius,--theme(--radius-lg)) border border-input border-dashed bg-card p-(--glowyx-error-boundary-pad,--spacing(4)) text-card-foreground text-sm",
    { ...props, children: body },
    ref,
    { "data-scope": "section", "data-state": state },
  );
});

export interface UseErrorBoundaryReturn {
  /** Hands an error to the nearest ErrorBoundary. The same function at every render. */
  showBoundary: (error: unknown) => void;
}

/**
 * For the errors that React doesn't catch: of clicks, timers and requests. `showBoundary(error)` throws it
 * again while drawing, so that the nearest boundary gets it, whoever made that.
 */
export function useErrorBoundary(): UseErrorBoundaryReturn {
  const [thrown, setThrown] = useState<{ error: unknown } | null>(null);
  const showBoundary = useCallback((error: unknown) => setThrown({ error }), []);
  if (thrown) throw thrown.error;
  return { showBoundary };
}
