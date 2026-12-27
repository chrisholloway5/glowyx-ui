import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { cn } from "cn";
import { CircleAlertIcon } from "lucide-react";
import { type ReactElement, type ReactNode, type RefObject, useEffect, useState } from "react";
import { Button } from "../components/ui/button.js";
import type { MultiSelectLabels } from "../components/ui/multi-select.js";
import { Spinner } from "../components/ui/spinner.js";
import type { AsyncOptionsStatus } from "../hooks/use-async-options.js";

export interface PickerListLabels
  extends Pick<
    MultiSelectLabels,
    "open" | "clear" | "remove" | "chosen" | "added" | "removed" | "full"
  > {
  /** Read out while the list waits for an answer. Default `"Loading"`. */
  loading: string;
  /** Read out once an answer is there. Default `"8 results"`, or `"20 results, more below"`. */
  results: (count: number, hasMore: boolean) => string;
  /** Below the options while there are more of them. Default `"Showing 20"`. */
  showing: (count: number) => string;
  /** In that place while they are on their way. Default `"Loading more"`. */
  loadingMore: string;
  /** When nothing fits what was typed. Default `"Nobody found"` or `"Nothing found"`. */
  empty: string;
  /** When `load` has failed. Default `"Could not load"`. */
  error: string;
  /** The button beside that. Default `"Try again"`. */
  retry: string;
}

export const pickerListLabels: PickerListLabels = {
  open: "Show options",
  clear: "Clear all",
  remove: (name) => `Remove ${name}`,
  chosen: (names) => `${names.length} chosen: ${names.join(", ")}`,
  added: (names, count) => `${names.join(", ")} added, ${count} chosen`,
  removed: (names, count) => `${names.join(", ")} removed, ${count} chosen`,
  full: (max) => `You can choose ${max} at most.`,
  loading: "Loading",
  results: (count, hasMore) =>
    `${count} ${count === 1 ? "result" : "results"}${hasMore ? ", more below" : ""}`,
  showing: (count) => `Showing ${count}`,
  loadingMore: "Loading more",
  empty: "Nothing found",
  error: "Could not load",
  retry: "Try again",
};

/** The newest answer with its query, and the one before while the next is on its way. */
export function useLastAnswer(
  items: readonly unknown[],
  query: string,
  isOutdated: boolean,
): { items: readonly unknown[]; query: string } {
  const answer = { items, query };
  const [kept, setKept] = useState(answer);
  if (isOutdated) return kept;
  if (kept.items !== items || kept.query !== query) setKept(answer);
  return answer;
}

/** Loads the next page when the last option comes near, and at once after a page with none. */
export function useFurtherPages({
  list,
  isOn,
  items,
  count,
  loadMore,
}: {
  list: HTMLElement | null;
  isOn: boolean;
  /** All that has come. A page may bring only what stands there already. */
  items: readonly unknown[];
  /** How many rows there are. */
  count: number;
  loadMore: () => void;
}): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: a further page has a new last option
  useEffect(() => {
    if (!isOn) return;
    if (count === 0) {
      loadMore();
      return;
    }
    // Not the last child, which may be a group as long as the list: that is always in view.
    const last = [...(list?.querySelectorAll("[role=option]") ?? [])].at(-1);
    if (!last || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (seen) => seen.some(({ isIntersecting }) => isIntersecting) && loadMore(),
      { root: list, rootMargin: "96px" },
    );
    observer.observe(last);
    return () => observer.disconnect();
    // eslint-disable-next-line -- what it depends on is chosen on purpose
  }, [isOn, items, count, list, loadMore]);
}

export interface PickerStatusProps {
  status: AsyncOptionsStatus;
  /** Whether the rows are those of the text before. */
  isOutdated: boolean;
  /** How many rows there are. */
  count: number;
  /** Whether the list is empty. */
  isBare: boolean;
  hasMore: boolean;
  statusText: string;
  labels: PickerListLabels;
  input: RefObject<HTMLInputElement | null>;
  retryButton: RefObject<HTMLButtonElement | null>;
  onRetry: () => void;
}

/** The line below the rows: what goes on, and a way to try again. */
export function PickerStatus({
  status,
  isOutdated,
  count,
  isBare,
  hasMore,
  statusText,
  labels: words,
  input,
  retryButton,
  onRetry,
}: PickerStatusProps): ReactElement {
  const isLoading = isOutdated || status === "loading-more";
  const hasFailed = status === "error";
  let message = "";
  if (hasFailed) message = words.error;
  else if (status === "loading-more") message = words.loadingMore;
  else if (hasMore && count > 0) message = words.showing(count);
  else if (status === "ready" && !hasMore && count === 0) message = words.empty;
  let said = message;
  if (isLoading) said = statusText;
  else if (status === "ready" && count > 0) said = words.results(count, hasMore);

  return (
    <div
      data-slot="picker-footer"
      className={cn(
        "flex shrink-0 flex-wrap items-center gap-2 text-muted-foreground text-sm",
        message && (isBare ? "px-2 py-1.5" : "-mx-1 mt-1 border-border border-t px-3 py-1.5"),
      )}
    >
      <div data-slot="picker-state" className="flex min-w-0 flex-1 basis-28 items-center gap-2">
        {hasFailed && (
          <CircleAlertIcon
            data-slot="picker-error-icon"
            aria-hidden="true"
            className="size-4 shrink-0 text-destructive"
          />
        )}
        {(status === "loading-more" || (isLoading && isBare)) && <Spinner decorative size="xs" />}
        <BaseCombobox.Status data-slot="picker-status" className="min-w-0 flex-1">
          <span aria-hidden={said === message ? undefined : "true"}>{message}</span>
          {said !== message && (
            <span data-slot="picker-said" className="sr-only">
              {said}
            </span>
          )}
        </BaseCombobox.Status>
      </div>
      {hasFailed && (
        <Button
          ref={retryButton as RefObject<HTMLButtonElement>}
          data-slot="picker-retry"
          variant="ghost"
          size="sm"
          className="ms-auto"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            input.current?.focus();
            onRetry();
          }}
          onKeyDown={(event) => {
            if (!["Tab", "Escape", "ArrowUp"].includes(event.key)) return;
            input.current?.focus();
            if (event.key === "ArrowUp" || event.shiftKey) event.preventDefault();
          }}
        >
          {words.retry}
        </Button>
      )}
    </div>
  );
}

/** What a row shows, with the reason below why it can't be chosen. */
export function PickerRowText({
  reason,
  children,
}: {
  reason: string | undefined;
  children: ReactNode;
}): ReactElement {
  return (
    <span data-slot="picker-row" className="min-w-0 flex-1">
      {children}
      {reason !== undefined && (
        <span data-slot="picker-reason" className="block text-xs wrap-anywhere">
          {reason}
        </span>
      )}
    </span>
  );
}

/** What the row says that makes a new record, with a failure below. */
export function PickerAddText({
  label,
  busy,
  error,
}: {
  label: string;
  busy: boolean;
  error?: string | undefined;
}): ReactElement {
  return (
    <span data-slot="picker-add-text" className="flex min-w-0 flex-1 flex-col wrap-anywhere">
      <span data-slot="picker-add-line" className="flex items-center gap-2">
        {busy && <Spinner decorative size="xs" />}
        <span data-slot="picker-add-label" className="min-w-0">
          <bdi>{label}</bdi>
        </span>
      </span>
      {error && (
        <span data-slot="picker-add-error" className="text-destructive text-xs">
          {error}
        </span>
      )}
    </span>
  );
}
