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
  type FocusEvent,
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
import { type BulkGroup, bulkGroupsOf } from "../../lib/bulk-result-groups.js";
import { bulkResultWords } from "../../lib/bulk-result-words.js";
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
  /** Said after a retry. Default "7 more done, 2 still failed". `values` are the two as numbers. */
  again: (done: string, failed: string, values: { done: number; failed: number }) => string;
  /** Default "Copy the list". */
  copy: string;
  /** Takes its place once it is copied. Default "Copied". */
  copied: string;
  /** Takes its place when it couldn't be. Default "Not copied". */
  notCopied: string;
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
  /** The level of the heading. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Its words, for another language. */
  labels?: Partial<BulkResultLabels> | undefined;
}

export type BulkResultProps = BulkResultOwnProps & Omit<PartProps<"div">, keyof BulkResultOwnProps>;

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
    headingLevel = 3,
    size = "md",
    locale: givenLocale,
    labels,
    className,
    ...props
  },
  forwardedRef,
) {
  const say = { ...bulkResultWords, ...labels };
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
  const groups = bulkGroupsOf(outcomes, say);
  const allWell = values.failed === 0 && values.skipped === 0 && values.done > 0;
  const state = allWell ? "well" : values.done === 0 ? "none" : values.failed ? "some" : "well";

  const takeFocus = useRef(autoFocus);
  useEffect(() => {
    if (takeFocus.current) heading.current?.focus();
  }, []);

  const { announce, region } = useAnnounce({ delay: 100 });
  const before = useRef(values);
  /** Whether anything was tried again. Without it, other numbers are those of another action. */
  const tried = useRef(false);
  useEffect(() => {
    if (retrying.length > 0) tried.current = true;
    const last = before.current;
    before.current = values;
    if (!tried.current || (last.done === values.done && last.failed === values.failed)) return;
    const done = Math.max(0, values.done - last.done);
    const { failed } = values;
    announce(say.again(text(done), text(failed), { done, failed }));
  });

  const [busy, setBusy] = useState<readonly string[]>([]);
  /** What a retry was refused with, by the key of its group. */
  const [refusals, setRefusals] = useState<ReadonlyMap<string, string>>(new Map());
  // One that comes back later for the same cause is another one.
  const stale = [...refusals.keys()].filter((key) => !groups.some((group) => group.key === key));
  if (stale.length > 0) refuse(stale);
  /** Each group is tried by itself, and never twice at a time. */
  const working = useRef(new Set<string>());

  function refuse(keys: readonly string[], message?: string) {
    setRefusals((last) => {
      const next = new Map(last);
      for (const key of keys) {
        if (message === undefined) next.delete(key);
        else next.set(key, message);
      }
      return next;
    });
  }

  async function retry({ key, records }: BulkGroup) {
    if (working.current.has(key)) return;
    working.current.add(key);
    tried.current = true;
    setBusy([...working.current]);
    refuse([key]);
    try {
      await onRetry?.(records.map(({ id }) => id));
    } catch (error) {
      refuse([key], messageOf(error, say.failed));
    } finally {
      working.current.delete(key);
      setBusy([...working.current]);
    }
  }

  /** The group that has the focus, and its place: its head takes it over, or the one in its place. */
  const focused = useRef<{ key: string | undefined; place: number }>({ key: undefined, place: -1 });
  useFocusHandover(root, outcomes, () => {
    const { key, place } = focused.current;
    const still = groups.findIndex((group) => group.key === key);
    const heads = root.current?.querySelectorAll<HTMLElement>("[data-slot=collapsible-trigger]");
    const next = still < 0 ? Math.min(place, groups.length - 1) : still;
    return heads?.[next] ?? heading.current;
  });

  const listed = outcomes.filter((outcome) => outcome.status !== "done");
  const columns: TableFileColumn<BulkOutcome>[] = [
    { label: say.columns.name, value: (row) => row.title },
    { label: say.columns.result, value: (row) => say.status[row.status] },
    { label: say.columns.cause, value: (row) => row.cause },
  ];

  /** In the long list a row stands in a list item already. */
  const row = (record: BulkOutcome, group: BulkGroup, alone?: boolean) => {
    const Icon = group.skipped ? CircleSlashIcon : XCircleIcon;
    const cause = record.cause === group.cause ? undefined : record.cause;
    return (
      <Item key={record.id} href={record.href} render={alone ? <div /> : undefined}>
        <ItemMedia>
          <Icon aria-hidden="true" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle lines={3} className="line-clamp-none">
            <bdi>{record.title}</bdi>
          </ItemTitle>
          {(cause || record.hint != null) && (
            <ItemDescription lines={3} className="line-clamp-none" render={<div />}>
              {cause && <div>{cause}</div>}
              {record.hint}
            </ItemDescription>
          )}
        </ItemContent>
      </Item>
    );
  };

  const Heading = `h${headingLevel}` as const;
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
            <Heading
              ref={heading}
              id={headingId}
              tabIndex={-1}
              data-slot="bulk-result-summary"
              suppressHydrationWarning
              className="m-0 min-w-0 wrap-anywhere rounded-sm font-semibold text-base focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
            >
              {summary}
            </Heading>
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
                          id={`${headingId}${place}`}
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
                          aria-describedby={`${headingId}${place}`}
                          onClick={() => retry(group)}
                          suppressHydrationWarning
                        >
                          {say.retry(ids.length, text(ids.length))}
                        </Button>
                      )}
                    </div>
                    {waits && <Progress value={null} aria-label={say.retrying} className="mt-2" />}
                    {refusals.has(group.key) && (
                      <p
                        data-slot="bulk-result-note"
                        role="alert"
                        className="m-0 mt-2 wrap-anywhere text-destructive"
                      >
                        {refusals.get(group.key)}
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
                          {(record) => row(record, group, true)}
                        </VirtualList>
                      ) : (
                        <ItemList aria-label={group.cause}>
                          {group.records.map((record) => row(record, group))}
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
                    copiedLabel={say.copied}
                    errorLabel={say.notCopied}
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
    {
      "data-size": size,
      "data-state": state,
      onFocus: ({ target }: FocusEvent) => {
        const all = [...(root.current?.querySelectorAll("[data-slot=bulk-result-group]") ?? [])];
        const place = all.findIndex((group) => group.contains(target));
        focused.current = { key: groups[place]?.key, place };
      },
    },
  );
});
