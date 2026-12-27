"use client";

import { cn } from "cn";
import {
  CheckCircle2Icon,
  ChevronRightIcon,
  CircleSlashIcon,
  DownloadIcon,
  XCircleIcon,
} from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { downloadText, type TableFileColumn, toCsv, toTsv } from "../../lib/table-file.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { CopyButton } from "./copy-button.js";
import { Item, ItemContent, ItemDescription, ItemList, ItemMedia, ItemTitle } from "./item-list.js";
import { Progress } from "./progress.js";
import { VirtualList } from "./virtual-list.js";

export interface BulkOutcome {
  id: string;
  /** The record's name. */
  title: string;
  href?: string | undefined;
  status: "done" | "skipped" | "failed";
  /** Why it failed or was left out. */
  cause?: string | undefined;
  /** Groups records whose causes are worded differently. Default: the text of `cause`. */
  causeId?: string | undefined;
  /** What one can do about it. */
  hint?: ReactNode | undefined;
}

export interface BulkResultLabels {
  /** The heading. Default "337 changed, 4 left out, 12 couldn't be changed". */
  summary: (
    counts: { done: string; skipped: string; failed: string },
    values: BulkCounts,
    verb: BulkVerb,
  ) => string;
  /** A group of causes. Default "Address missing, 9 records". */
  group: (cause: string, count: number, text: string) => string;
  /** A group of failures without a cause. Default "No reason given". */
  noCause: string;
  /** The group of those left out. Default "Left out". */
  skipped: string;
  /** Default "Try these 9 again". */
  retry: (count: number, text: string) => string;
  /** Names the bar. Default "Trying again". */
  retrying: string;
  /** Said after a retry. Default "7 more done, 2 still failed". */
  again: (done: string, failed: string) => string;
  /** Default "Copy the list". */
  copy: string;
  /** Default "Save as a file". */
  save: string;
  /** Default "Close". */
  close: string;
  /** The columns of the file. Default "Name", "Result" and "Reason". */
  columns: { name: string; result: string; cause: string };
  /** The words of the file's result column. Default "Done", "Left out" and "Failed". */
  status: Record<BulkOutcome["status"], string>;
  /** Default "That didn't work. Try again.". */
  failed: string;
}

export interface BulkCounts {
  done: number;
  skipped: number;
  failed: number;
}

export interface BulkVerb {
  /** Such as "changed". */
  done: string;
  /** Such as "couldn't be changed". */
  failed: string;
}

export interface BulkResultOwnProps {
  /** What became of each record. With `counts`, only those that need a look. */
  outcomes: readonly BulkOutcome[];
  /** How many there are of each, when `outcomes` doesn't list all. Default: counted. */
  counts?: BulkCounts | undefined;
  /** The verbs of the action. */
  verb: BulkVerb;
  /** Tries these again. Without it there is no button. A promise makes it load. */
  onRetry?: ((ids: string[]) => unknown) | undefined;
  /** The ids that are being tried again. Default none. */
  retrying?: readonly string[] | undefined;
  /** The name of the saved file. Default `"result.csv"`. */
  fileName?: string | undefined;
  /** Shows a Close button. */
  onClose?: (() => void) | undefined;
  /** More actions, beside the list's. */
  children?: ReactNode | undefined;
  /** Takes the focus when it appears, as when it replaces a form. Default `false`. */
  autoFocus?: boolean | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Its words, for another language. */
  labels?: Partial<BulkResultLabels> | undefined;
}

export type BulkResultProps = BulkResultOwnProps & Omit<PartProps<"div">, keyof BulkResultOwnProps>;

const defaults: BulkResultLabels = {
  summary: (text, values, verb) => {
    if (values.done + values.skipped + values.failed === 0) return "Nothing was done";
    const parts = [`${text.done} ${verb.done}`];
    if (values.skipped) parts.push(`${text.skipped} left out`);
    if (values.failed) parts.push(`${text.failed} ${verb.failed}`);
    return parts.join(", ");
  },
  group: (cause, count, text) => `${cause}, ${text} ${count === 1 ? "record" : "records"}`,
  noCause: "No reason given",
  skipped: "Left out",
  retry: (count, text) => (count === 1 ? "Try this one again" : `Try these ${text} again`),
  retrying: "Trying again",
  again: (done, failed) => `${done} more done, ${failed} still failed`,
  copy: "Copy the list",
  save: "Save as a file",
  close: "Close",
  columns: { name: "Name", result: "Result", cause: "Reason" },
  status: { done: "Done", skipped: "Left out", failed: "Failed" },
  failed: "That didn’t work. Try again.",
};

interface Group {
  key: string;
  cause: string;
  records: BulkOutcome[];
  skipped: boolean;
}

/** The failed by cause, the biggest first, and those left out at the end. */
function groupsOf(outcomes: readonly BulkOutcome[], say: BulkResultLabels): Group[] {
  const failed = new Map<string, Group>();
  const skipped: Group = { key: "skipped", cause: say.skipped, records: [], skipped: true };
  for (const outcome of outcomes) {
    if (outcome.status === "skipped") skipped.records.push(outcome);
    if (outcome.status !== "failed") continue;
    const key = `failed:${outcome.causeId ?? outcome.cause ?? ""}`;
    let group = failed.get(key);
    if (!group) {
      group = { key, cause: outcome.cause || say.noCause, records: [], skipped: false };
      failed.set(key, group);
    }
    group.records.push(outcome);
  }
  const sorted = [...failed.values()].sort((a, b) => b.records.length - a.records.length);
  return skipped.records.length > 0 ? [...sorted, skipped] : sorted;
}

const sizes = { sm: "gap-2 p-3 text-sm", md: "gap-3 p-4 text-sm", lg: "gap-4 p-6 text-base" };

const messageOf = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

/**
 * What came of an action on many records: done, left out, failed and why, with another try for those
 * that failed, and the list to copy or save.
 */
export const BulkResult = forwardRef<HTMLElement, BulkResultProps>(function BulkResult(
  {
    outcomes,
    counts,
    verb,
    onRetry,
    retrying = [],
    fileName = "result.csv",
    onClose,
    children,
    autoFocus = false,
    size = "md",
    locale: givenLocale,
    labels,
    className,
    ...props
  },
  forwardedRef,
) {
  const say = { ...defaults, ...labels };
  const locale = useFormatLocale(givenLocale);
  const format = new Intl.NumberFormat(locale);
  const text = (n: number) => format.format(n);
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const heading = useRef<HTMLHeadingElement>(null);
  const headingId = useId();

  const count = (status: BulkOutcome["status"]) =>
    outcomes.filter((outcome) => outcome.status === status).length;
  const values = counts ?? {
    done: count("done"),
    skipped: count("skipped"),
    failed: count("failed"),
  };
  const summary = say.summary(
    { done: text(values.done), skipped: text(values.skipped), failed: text(values.failed) },
    values,
    verb,
  );
  const groups = groupsOf(outcomes, say);
  const allWell = values.failed === 0 && values.skipped === 0 && values.done > 0;
  const state = allWell ? "well" : values.done === 0 ? "none" : values.failed ? "some" : "well";

  const takeFocus = useRef(autoFocus);
  useEffect(() => {
    if (takeFocus.current) heading.current?.focus();
  }, []);

  const { announce, region } = useAnnounce({ delay: 100 });
  const before = useRef(values);
  useEffect(() => {
    const last = before.current;
    if (last.done === values.done && last.failed === values.failed) return;
    before.current = values;
    announce(say.again(text(Math.max(0, values.done - last.done)), text(values.failed)));
  });

  const [busy, setBusy] = useState<readonly string[]>([]);
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);
  /** The place of the group that was pressed: its head, or the next, keeps the focus. */
  const pressed = useRef(0);
  /** Each group is tried by itself, and never twice at a time. */
  const working = useRef(new Set<string>());

  async function retry(group: Group, place: number) {
    if (working.current.has(group.key)) return;
    working.current.add(group.key);
    pressed.current = place;
    setBusy([...working.current]);
    setFailure(null);
    try {
      await onRetry?.(group.records.map(({ id }) => id));
    } catch (error) {
      setFailure({ key: group.key, message: messageOf(error, say.failed) });
    } finally {
      working.current.delete(group.key);
      setBusy([...working.current]);
    }
  }

  useFocusHandover(root, groups.map((group) => group.key).join("\n"), () => {
    const heads = root.current?.querySelectorAll<HTMLElement>("[data-slot=collapsible-trigger]");
    return heads?.[Math.min(pressed.current, heads.length - 1)] ?? heading.current;
  });

  const listed = outcomes.filter((outcome) => outcome.status !== "done");
  const columns: TableFileColumn<BulkOutcome>[] = [
    { label: say.columns.name, value: (row) => row.title },
    { label: say.columns.result, value: (row) => say.status[row.status] },
    { label: say.columns.cause, value: (row) => row.cause },
  ];

  /** In the long list a row stands in a list item already. */
  const row = (record: BulkOutcome, alone?: boolean) => {
    const Icon = record.status === "skipped" ? CircleSlashIcon : XCircleIcon;
    return (
      <Item key={record.id} href={record.href} render={alone ? <div /> : undefined}>
        <ItemMedia>
          <Icon aria-hidden="true" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle lines={3} className="line-clamp-none">
            <bdi>{record.title}</bdi>
          </ItemTitle>
          {record.hint != null && (
            <ItemDescription lines={3} className="line-clamp-none" render={<div />}>
              {record.hint}
            </ItemDescription>
          )}
        </ItemContent>
      </Item>
    );
  };

  const Mark = allWell ? CheckCircle2Icon : values.failed ? XCircleIcon : CircleSlashIcon;
  return usePart(
    "section",
    "bulk-result",
    cn(
      "wrap-break-word relative flex w-full min-w-0 flex-col rounded-xl border border-border bg-card text-card-foreground",
      sizes[size],
      className,
    ),
    {
      ...props,
      "aria-labelledby": headingId,
      children: (
        <>
          {region}
          <div data-slot="bulk-result-box" className="flex min-w-0 items-start gap-2">
            <Mark
              data-slot="bulk-result-icon"
              aria-hidden="true"
              className={cn(
                "mt-0.5 size-5 shrink-0",
                allWell
                  ? "text-success"
                  : values.failed
                    ? "text-destructive"
                    : "text-muted-foreground",
              )}
            />
            <h3
              ref={heading}
              id={headingId}
              tabIndex={-1}
              data-slot="bulk-result-summary"
              suppressHydrationWarning
              className="m-0 min-w-0 wrap-anywhere rounded-sm font-semibold text-base focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
            >
              {summary}
            </h3>
          </div>
          {groups.length > 0 && (
            <div data-slot="bulk-result-groups" className="flex min-w-0 flex-col gap-2">
              {groups.map((group, place) => {
                const ids = group.records.map(({ id }) => id);
                const waits = busy.includes(group.key) || ids.some((id) => retrying.includes(id));
                return (
                  <Collapsible
                    key={group.key}
                    data-slot="bulk-result-group"
                    className="rounded-lg border border-border p-2"
                  >
                    <div
                      data-slot="bulk-result-box"
                      className="flex min-w-0 flex-wrap items-center gap-2"
                    >
                      <CollapsibleTrigger className="group/head flex min-h-6 min-w-0 flex-1 basis-40 items-center gap-2 rounded-sm text-start font-medium">
                        <ChevronRightIcon
                          data-slot="bulk-result-icon"
                          aria-hidden="true"
                          className="size-4 shrink-0 group-data-panel-open/head:rotate-90 rtl:-scale-x-100"
                        />
                        <span
                          data-slot="bulk-result-text"
                          className="min-w-0 wrap-anywhere"
                          suppressHydrationWarning
                        >
                          {say.group(group.cause, ids.length, text(ids.length))}
                        </span>
                      </CollapsibleTrigger>
                      {onRetry && !group.skipped && (
                        <Button
                          variant="outline"
                          size="sm"
                          loading={waits}
                          onClick={() => retry(group, place)}
                          suppressHydrationWarning
                        >
                          {say.retry(ids.length, text(ids.length))}
                        </Button>
                      )}
                    </div>
                    {waits && <Progress value={null} aria-label={say.retrying} className="mt-2" />}
                    {failure?.key === group.key && (
                      <p
                        data-slot="bulk-result-note"
                        role="alert"
                        className="m-0 mt-2 text-destructive"
                      >
                        {failure.message}
                      </p>
                    )}
                    <CollapsibleContent>
                      {ids.length > 100 ? (
                        <VirtualList
                          items={group.records}
                          getKey={(record) => record.id}
                          label={group.cause}
                          strategy="window"
                          estimate={48}
                          className="h-80"
                        >
                          {(record) => row(record, true)}
                        </VirtualList>
                      ) : (
                        <ItemList aria-label={group.cause}>
                          {group.records.map((record) => row(record))}
                        </ItemList>
                      )}
                    </CollapsibleContent>
                  </Collapsible>
                );
              })}
            </div>
          )}
          {(listed.length > 0 || children != null || onClose) && (
            <div
              data-slot="bulk-result-actions"
              className="flex min-w-0 flex-wrap items-center gap-2"
            >
              {listed.length > 0 && (
                <>
                  <CopyButton
                    showLabel
                    variant="outline"
                    size="sm"
                    label={say.copy}
                    value={() => toTsv(listed, columns)}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => downloadText(toCsv(listed, columns), fileName)}
                  >
                    <DownloadIcon aria-hidden="true" />
                    {say.save}
                  </Button>
                </>
              )}
              {children}
              {onClose && (
                <Button size="sm" className="ms-auto" onClick={onClose}>
                  {say.close}
                </Button>
              )}
            </div>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size, "data-state": state },
  );
});
