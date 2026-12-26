"use client";

import {
  ClockIcon,
  LockKeyholeIcon,
  type LucideIcon,
  RouteOffIcon,
  ServerCrashIcon,
  WrenchIcon,
} from "lucide-react";
import { createContext, forwardRef, useContext, useEffect, useRef } from "react";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { ResultMark } from "./result-mark.js";

export type ResultStatus =
  | "success"
  | "info"
  | "warning"
  | "error"
  | "pending"
  | "not-found"
  | "forbidden"
  | "server-error"
  | "maintenance";

export interface ResultOwnProps {
  /** How it ended, which sets the mark and the word before the title. Default `"success"`. */
  status?: ResultStatus | undefined;
  /** `"lg"` for a page of its own, `"md"` in a dialog or a card. Default `"lg"`. */
  size?: "md" | "lg" | undefined;
  /**
   * Moves the focus to the title once it is there, so that it is read out. For a result that takes the
   * place of a form, whose button had the focus. Leave it off on a page that was loaded. Default `false`.
   */
  focusOnMount?: boolean | undefined;
  /**
   * The word a screen reader reads before the title, since it can't see the mark. Default: one for each
   * status, such as `"Success:"`. `null` reads none, for a title that says it already.
   */
  statusLabel?: string | null | undefined;
}

export type ResultProps = ResultOwnProps & PartProps<"div">;

const statusLabels: Record<ResultStatus, string> = {
  success: "Success:",
  info: "Information:",
  warning: "Warning:",
  error: "Error:",
  pending: "Pending:",
  "not-found": "Not found:",
  forbidden: "No access:",
  "server-error": "Server error:",
  maintenance: "Maintenance:",
};

/** What isn't an outcome has a quiet icon: a number such as 404 tells people nothing. */
const icons: Partial<Record<ResultStatus, LucideIcon>> = {
  pending: ClockIcon,
  "not-found": RouteOffIcon,
  forbidden: LockKeyholeIcon,
  "server-error": ServerCrashIcon,
  maintenance: WrenchIcon,
};

type Look = Required<Pick<ResultOwnProps, "status" | "size" | "focusOnMount" | "statusLabel">>;

const LookContext = createContext<{ [Key in keyof Look]: Exclude<Look[Key], undefined> }>({
  status: "success",
  size: "lg",
  focusOnMount: false,
  statusLabel: null,
});

/**
 * Says how something ended, and what to do next. It isn't a live region: with `focusOnMount` the title
 * is read because it has the focus, and a page that was loaded is read from its top.
 */
export const Result = forwardRef<HTMLElement, ResultProps>(function Result(
  { status = "success", size = "lg", focusOnMount = false, statusLabel, ...props },
  ref,
) {
  const label = statusLabel === undefined ? statusLabels[status] : statusLabel;
  return (
    <LookContext.Provider value={{ status, size, focusOnMount, statusLabel: label }}>
      {usePart(
        "div",
        "result",
        size === "lg"
          ? "mx-auto flex w-full min-w-0 max-w-xl flex-col items-center py-8 text-center"
          : "mx-auto flex w-full min-w-0 max-w-md flex-col items-center text-center",
        props,
        ref,
        { "data-status": status, "data-size": size },
      )}
    </LookContext.Provider>
  );
});

export type ResultIconProps = PartProps<"div">;

/**
 * The mark over the title: one for each status, or what you put into it, such as an illustration.
 * Screen readers pass over it.
 */
export const ResultIcon = forwardRef<HTMLElement, ResultIconProps>(function ResultIcon(
  { children, ...props },
  ref,
) {
  const { status, size } = useContext(LookContext);
  const Icon = icons[status];
  const large = size === "lg";
  const mark = Icon ? (
    <span
      data-slot="result-icon-disc"
      className={
        large
          ? "flex size-18 items-center justify-center rounded-full bg-muted text-muted-foreground forced-colors:border [&>svg]:size-8"
          : "flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground forced-colors:border [&>svg]:size-6"
      }
    >
      <Icon strokeWidth={1.75} />
    </span>
  ) : (
    <ResultMark
      result={status as "success" | "info" | "warning" | "error"}
      variant="solid"
      size={large ? "md" : "sm"}
      // No glow for bad news.
      halo={status === "success"}
      animated={status === "success"}
    />
  );
  return usePart(
    "div",
    "result-icon",
    "flex max-w-full justify-center",
    { ...props, children: children ?? mark },
    ref,
    { "aria-hidden": true },
  );
});

export type ResultTitleProps = PartProps<"h1">;

/** What happened. An `h1` in a large result and an `h2` in a small one: `render` makes it another. */
export const ResultTitle = forwardRef<HTMLElement, ResultTitleProps>(function ResultTitle(
  { children, ...props },
  forwardedRef,
) {
  const { size, focusOnMount, statusLabel } = useContext(LookContext);
  const title = useRef<HTMLElement>(null);
  const ref = useMergedRefs(title, forwardedRef);

  // biome-ignore lint/correctness/useExhaustiveDependencies: only once, as it appears
  useEffect(() => {
    if (!focusOnMount) return;
    // After the first paint, and after a dialog that has just lost its focused button has seen to it.
    const frame = requestAnimationFrame(() => {
      const heading = title.current;
      heading?.focus({ preventScroll: true });
      // The page stays where it is, unless nothing of the result would be seen, as after a long form.
      const result = heading?.closest("[data-status][data-size]");
      const last = (result?.lastElementChild ?? heading)?.getBoundingClientRect();
      if (!heading || !last) return;
      if (last.bottom <= 0 || heading.getBoundingClientRect().top >= window.innerHeight)
        (result ?? heading).scrollIntoView?.({ block: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line -- what it depends on is chosen on purpose
  }, []);

  return usePart(
    size === "lg" ? "h1" : "h2",
    "result-title",
    [
      // relative holds the hidden word, or it would escape a scrolling container.
      "wrap-break-word relative max-w-full rounded-md px-1 text-balance font-semibold text-foreground tracking-tight first:mt-0",
      "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      size === "lg" ? "mt-8 text-3xl leading-tight" : "mt-5 text-lg leading-snug",
    ].join(" "),
    {
      ...props,
      children: (
        <>
          {statusLabel && (
            <span data-slot="result-status" className="sr-only">
              {statusLabel}
            </span>
          )}{" "}
          {children}
        </>
      ),
    },
    ref,
    { tabIndex: focusOnMount ? -1 : undefined },
  );
});

export type ResultDescriptionProps = PartProps<"p">;

/** One or two sentences: what it means, and what comes next. */
export const ResultDescription = forwardRef<HTMLElement, ResultDescriptionProps>(
  function ResultDescription(props, ref) {
    const { size } = useContext(LookContext);
    return usePart(
      "p",
      "result-description",
      size === "lg"
        ? "wrap-break-word mt-3 max-w-prose text-pretty text-base text-muted-foreground"
        : "wrap-break-word mt-1.5 max-w-prose text-pretty text-muted-foreground text-sm",
      props,
      ref,
    );
  },
);

export type ResultDetailsProps = PartProps<"div">;

/**
 * A quiet box for facts: an order number, a time, the id of a request. A `dl` in it becomes rows of name
 * and value, and one click marks the whole of a `code`.
 */
export const ResultDetails = forwardRef<HTMLElement, ResultDetailsProps>(
  function ResultDetails(props, ref) {
    const { size } = useContext(LookContext);
    return usePart(
      "div",
      "result-details",
      [
        "w-full max-w-md rounded-lg bg-muted px-4 py-3 text-foreground text-sm wrap-anywhere forced-colors:border",
        size === "lg" ? "mt-8" : "mt-5",
        "[:where(&)_:where(dl)]:m-0 [:where(&)_:where(dl)]:grid [:where(&)_:where(dl)]:gap-2 [:where(&)_:where(dd)]:m-0",
        // Name and value share a line while both have room. The value alone then stands at the end.
        "[:where(&)_:where(dl)>:where(div)]:flex [:where(&)_:where(dl)>:where(div)]:flex-wrap [:where(&)_:where(dl)>:where(div)]:justify-between [:where(&)_:where(dl)>:where(div)]:gap-x-4 [:where(&)_:where(dl)>:where(div)]:text-start",
        "[:where(&)_:where(dt)]:text-muted-foreground [:where(&)_:where(dd)]:min-w-0",
        "[:where(&)_:where(code)]:select-all [:where(&)_:where(code)]:font-mono [:where(&)_:where(code)]:text-[0.9375em]",
      ].join(" "),
      props,
      ref,
    );
  },
);

export type ResultActionsProps = PartProps<"div">;

/** What to do next, the most likely first. The buttons share a line, or wrap. */
export const ResultActions = forwardRef<HTMLElement, ResultActionsProps>(
  function ResultActions(props, ref) {
    const { size } = useContext(LookContext);
    return usePart(
      "div",
      "result-actions",
      size === "lg"
        ? "mt-8 flex max-w-full flex-wrap justify-center gap-3"
        : "mt-6 flex max-w-full flex-wrap justify-center gap-2",
      props,
      ref,
    );
  },
);
