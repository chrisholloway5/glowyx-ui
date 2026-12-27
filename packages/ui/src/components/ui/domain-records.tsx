// biome-ignore-all lint/a11y/noRedundantRoles: where the cells stand under each other, a browser may forget them
"use client";

import { cn } from "cn";
import { CircleAlertIcon, CircleCheckIcon, ClockIcon, LoaderCircleIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useInterval } from "../../hooks/use-interval.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import {
  type DomainRecord,
  type DomainRecordStatus,
  type DomainRecordsLabels,
  defaultLabels,
  entryOf,
  hintOf,
  namesOf,
} from "../../lib/domain-records-words.js";
import { exactText, looksLike } from "../../lib/exact-text.js";
import type { InstantLike } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { CopyButton } from "./copy-button.js";
import { RelativeTime } from "./relative-time.js";
import { Switch } from "./switch.js";

export type { DomainRecord, DomainRecordStatus, DomainRecordsLabels };

export interface DomainRecordsOwnProps {
  /** The domain the entries are for, such as `"example.com"`. */
  domain: string;
  /** The entries, and how each stands. */
  records: readonly DomainRecord[];
  /**
   * Looks at the entries again. After a press, a promise shows as busy until the new entries are
   * there. Without it nothing is checked. Default: none.
   */
  onCheck?: (() => unknown) | undefined;
  /** When they were last looked at. Default: none. */
  checkedAt?: InstantLike | undefined;
  /** Whether it looks again by itself, more and more slowly. Default `true`. */
  checkAgain?: boolean | undefined;
  /** Whether names leave the domain out, as most providers want them. Default `true`. */
  shortNames?: boolean | undefined;
  /** The space and the text. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The language of the time. Default: the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The time on the server, for the time of the last check in its HTML. Default: none. */
  now?: InstantLike | undefined;
  /** The words, for another language. Default: English. */
  labels?: Partial<DomainRecordsLabels> | undefined;
}

export type DomainRecordsProps = DomainRecordsOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof DomainRecordsOwnProps>;

/** How long it waits before it looks again, one step longer each time. */
const PACE = [15_000, 30_000, 60_000, 120_000, 300_000, 600_000];

const icons = {
  found: CircleCheckIcon,
  missing: ClockIcon,
  wrong: CircleAlertIcon,
  checking: LoaderCircleIcon,
};

const sizeClasses = { sm: "text-xs", md: "text-sm", lg: "text-base" };
const cellClasses =
  "border-border border-t p-2 text-start align-top @max-2xl:block @max-2xl:border-0 @max-2xl:py-1";
const headClasses = "p-2 text-start font-medium text-muted-foreground";
const textClasses = "min-w-0 whitespace-pre-wrap wrap-anywhere font-mono";

/** The name of a column in front of its cell, where the columns stand one under the other. */
function Heading({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      data-slot="domain-records-heading"
      className="block text-muted-foreground text-xs @2xl:hidden"
    >
      {children}
    </span>
  );
}

/**
 * The entries to set at a domain's provider, each to copy, with whether it was found. It looks again
 * by itself, more and more slowly, while the page can be seen.
 */
export const DomainRecords = forwardRef<HTMLDivElement, DomainRecordsProps>(function DomainRecords(
  {
    domain,
    records,
    onCheck,
    checkedAt,
    checkAgain = true,
    shortNames: shortProp = true,
    size = "md",
    locale,
    now,
    labels,
    className,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const { announce, region } = useAnnounce({ delay: 100 });
  const [short, setShort] = useState({ given: shortProp, on: shortProp });
  if (short.given !== shortProp) setShort({ given: shortProp, on: shortProp });

  // Busy with what somebody has pressed for. A check of its own shows nothing.
  const fresh = { domain, busy: false, failed: false, step: 0 };
  const [last, setRun] = useState(fresh);
  // Another domain begins anew: what came of the checks before is about something else.
  const run = last.domain === domain ? last : fresh;
  if (run !== last) setRun(run);
  const change = (part: Partial<typeof fresh>) => setRun((before) => ({ ...before, ...part }));

  /** What was there last, leaving out that an entry was being checked. */
  const seen = useRef({
    domain,
    states: new Map<string, DomainRecordStatus>(),
    checkedAt: "",
    failed: false,
  });
  /** The last check: whether it runs, and what somebody who pressed waits to hear. */
  const turn = useRef({ runs: false, pressed: false, ended: false });

  const check = (pressed = false) => {
    const { runs, pressed: isAsked } = turn.current;
    if (runs && (!pressed || isAsked)) return;
    if (pressed) {
      // Whoever presses has just changed something, and wants to see it soon.
      change({ busy: true, failed: false, step: 0 });
      announce(words.checking);
    }
    if (runs) {
      // It looks already, and from now on somebody waits for it.
      turn.current.pressed = true;
      return;
    }
    if (!pressed) change({ step: Math.min(run.step + 1, PACE.length - 1) });
    const mine = { runs: true, pressed, ended: false };
    turn.current = mine;
    const done = (ok: boolean) => {
      // The domain has changed: this answer is about something else.
      if (turn.current !== mine) return;
      mine.runs = false;
      mine.ended = ok;
      change({ busy: false, failed: !ok });
    };
    return new Promise((resolve) => {
      const answer = onCheck?.();
      // Without a promise nobody knows when the news are there.
      if (!(answer instanceof Object && "then" in answer)) mine.pressed = false;
      resolve(answer);
    }).then(
      () => done(true),
      () => done(false),
    );
  };

  const waiting = records.some((record) => !record.optional && record.status !== "found");
  // It rests while somebody waits for an answer, and begins anew after that.
  const looks = checkAgain && onCheck && waiting && !run.busy;
  useInterval(() => check(), looks ? (PACE[run.step] as number) : null, { whenHidden: "pause" });

  useEffect(() => {
    if (seen.current.domain !== domain) {
      seen.current = { domain, states: new Map(), checkedAt: "", failed: false };
      turn.current = { runs: false, pressed: false, ended: false };
      announce("");
    }
    const { states } = seen.current;
    const news: string[] = [];
    for (const record of records) {
      const { status } = record;
      if (status === "checking") continue;
      const before = states.get(record.id);
      if (before !== undefined && before !== status) {
        news.push(words.said(entryOf(record, records, domain, words), status));
      }
      states.set(record.id, status);
    }
    const { current } = turn;
    if (news.length) announce(news.join(". "));
    else if (current.pressed && current.ended) announce(words.unchanged);
    if (news.length || current.ended) current.pressed = false;

    // Newer facts than the check that failed.
    const at = String(checkedAt);
    if (run.failed && seen.current.failed && (news.length || at !== seen.current.checkedAt)) {
      change({ failed: false });
    }
    seen.current.checkedAt = at;
    seen.current.failed = run.failed;
  });

  useFocusHandover(
    root,
    `${records.map((record) => record.id).join(" ")} ${Boolean(onCheck)}`,
    () =>
      root.current?.querySelector<HTMLElement>("[data-slot=domain-records-check]") ?? root.current,
  );

  const copy = (value: string, label: string) => (
    <CopyButton
      size="xs"
      value={value}
      label={label}
      copiedLabel={words.copied}
      errorLabel={words.notCopied}
    />
  );
  const summary = !records.length
    ? undefined
    : !waiting
      ? records.every((record) => record.status === "found")
        ? words.all
        : words.needed
      : records.some((record) => record.status === "missing" || record.status === "wrong")
        ? words.wait
        : undefined;

  return (
    <div
      ref={ref}
      data-slot="domain-records"
      data-size={size}
      tabIndex={-1}
      className={cn(
        "@container grid w-full min-w-0 [contain-intrinsic-inline-size:min(16rem,75vw)] gap-3 focus-visible:outline-hidden",
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      <label data-slot="domain-records-names" className="flex min-h-6 items-center gap-2">
        <Switch
          checked={short.on}
          onCheckedChange={(on: boolean) => setShort({ given: shortProp, on })}
        />
        {words.shortNames}
      </label>
      {/* The roles are named: where the cells stand under each other, a browser may forget them. */}
      <table
        role="table"
        data-slot="domain-records-table"
        className="w-full border-collapse rounded-lg @max-2xl:block"
      >
        <caption data-slot="domain-records-caption" className="sr-only">
          {words.table(domain)}
        </caption>
        <thead data-slot="domain-records-head" className="@max-2xl:sr-only">
          <tr role="row" data-slot="domain-records-head-row">
            {(["type", "name", "value", "state"] as const).map((column) => (
              <th
                key={column}
                role="columnheader"
                scope="col"
                data-slot="domain-records-column"
                className={headClasses}
              >
                {words[column]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody data-slot="domain-records-body" className="@max-2xl:block">
          {records.map((record) => {
            const names = namesOf(record.name, domain);
            const name = short.on ? names.short : names.whole;
            const entry = entryOf(record, records, domain, words);
            const hint = hintOf(record, domain, words);
            const Icon = icons[record.status];
            return (
              <tr
                key={record.id}
                role="row"
                data-slot="domain-records-row"
                data-record={record.id}
                data-status={record.status}
                className="@max-2xl:mb-2 @max-2xl:block @max-2xl:rounded-lg @max-2xl:border @max-2xl:border-border @max-2xl:py-1"
              >
                <th
                  role="rowheader"
                  scope="row"
                  className={cn(cellClasses, "font-medium")}
                  data-slot="domain-records-type"
                >
                  <Heading>{words.type}</Heading>
                  {record.type}
                  {record.optional && (
                    <span
                      data-slot="domain-records-optional"
                      className="block font-normal text-muted-foreground text-xs"
                    >
                      {words.optional}
                    </span>
                  )}
                </th>
                <td role="cell" data-slot="domain-records-cell" className={cellClasses}>
                  <Heading>{words.name}</Heading>
                  <span data-slot="domain-records-copyable" className="flex items-start gap-1">
                    <bdi dir="ltr" data-slot="domain-records-name" className={textClasses}>
                      {name}
                    </bdi>
                    {copy(name, words.copyName(entry))}
                  </span>
                </td>
                <td role="cell" data-slot="domain-records-cell" className={cellClasses}>
                  <Heading>{words.value}</Heading>
                  <span data-slot="domain-records-copyable" className="flex items-start gap-1">
                    <bdi dir="ltr" data-slot="domain-records-value" className={textClasses}>
                      {record.value}
                    </bdi>
                    {copy(record.value, words.copyValue(entry))}
                  </span>
                  {record.priority !== undefined && (
                    <span
                      data-slot="domain-records-priority"
                      className="block text-muted-foreground"
                    >
                      {words.priority(record.priority)}
                    </span>
                  )}
                </td>
                <td role="cell" data-slot="domain-records-cell" className={cellClasses}>
                  <span data-slot="domain-records-status" className="flex items-center gap-1.5">
                    <Icon
                      aria-hidden="true"
                      data-slot="domain-records-sign"
                      className={cn(
                        "size-4 shrink-0",
                        record.status === "checking" && "animate-spin motion-reduce:animate-none",
                      )}
                    />
                    {words[record.status]}
                  </span>
                  {record.status === "wrong" && record.found?.length ? (
                    <span data-slot="domain-records-found" className="block">
                      {words.instead}{" "}
                      <bdi dir="ltr" data-slot="domain-records-other" className={textClasses}>
                        {record.found
                          .map((found) => exactText(found, looksLike(found, record.value)))
                          .join(", ")}
                      </bdi>
                    </span>
                  ) : null}
                  {hint && (
                    <span data-slot="domain-records-hint" className="wrap-anywhere block">
                      {hint}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {summary && <p data-slot="domain-records-summary">{summary}</p>}
      {run.failed && (
        <p role="alert" data-slot="domain-records-problem" className="text-destructive">
          {words.failed}
        </p>
      )}
      <div data-slot="domain-records-foot" className="flex flex-wrap items-center gap-3">
        {onCheck && (
          <Button
            variant="outline"
            size="sm"
            loading={run.busy}
            data-slot="domain-records-check"
            onClick={() => void check(true)}
          >
            {words.check}
          </Button>
        )}
        {checkedAt !== undefined && (
          <span data-slot="domain-records-checked" className="text-muted-foreground">
            {words.checked} <RelativeTime value={checkedAt} now={now} locale={locale} />
          </span>
        )}
      </div>
      {region}
    </div>
  );
});
