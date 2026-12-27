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
import type { InstantLike } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { CopyButton } from "./copy-button.js";
import { RelativeTime } from "./relative-time.js";
import { Switch } from "./switch.js";

export type DomainRecordStatus = "found" | "missing" | "wrong" | "checking";

/** One entry to set at the domain's provider. */
export interface DomainRecord {
  id: string;
  type: "TXT" | "CNAME" | "MX" | "A" | "AAAA";
  /** The whole name, the part before the domain, or "@" for the domain itself. */
  name: string;
  value: string;
  priority?: number | undefined;
  status: DomainRecordStatus;
  /** What was found at the name instead. */
  found?: readonly string[] | undefined;
  /** The name at which the value was found instead. */
  foundAt?: string | undefined;
  /** Not needed for the domain to work. */
  optional?: boolean | undefined;
}

export interface DomainRecordsLabels {
  /** The name of the table. Default "Entries for example.com". */
  table: (domain: string) => string;
  /** The column headings. Default "Type". */
  type: string;
  /** Default "Name". */
  name: string;
  /** Default "Value". */
  value: string;
  /** Default "State". */
  state: string;
  /** Default "Priority 10". */
  priority: (priority: number) => string;
  /** Default "Optional". */
  optional: string;
  /** Default "Found". */
  found: string;
  /** Default "Not found yet". */
  missing: string;
  /** Default "Another value". */
  wrong: string;
  /** Default "Checking". */
  checking: string;
  /** An entry in a sentence. `name` is given when two have the same kind. Default "TXT entry". */
  entry: (type: string, name: string | undefined) => string;
  /** Default "Copy the name of the TXT entry". */
  copyName: (entry: string) => string;
  /** Default "Copy the value of the TXT entry". */
  copyValue: (entry: string) => string;
  /** Default "Copied". */
  copied: string;
  /** Default "Not copied". */
  notCopied: string;
  /** Said when an entry changes. Default "TXT entry found". */
  said: (entry: string, status: Exclude<DomainRecordStatus, "checking">) => string;
  /** Before what was found. Default "Found instead:". */
  instead: string;
  /** Default "The value was saved with quotes around it. Save it without them." */
  quoted: string;
  /** Default "The domain was added to the end of the value. Put a dot after the last letter." */
  dot: string;
  /** Default "The domain stands twice in the name. Enter only _verify." */
  doubled: (shortName: string) => string;
  /** Default "Short names". */
  shortNames: string;
  /** Default "Check now". */
  check: string;
  /** Before the time of the last check. Default "Last checked". */
  checked: string;
  /** Default "All entries are found." */
  all: string;
  /** Default "A change can take a while. This can take up to 48 hours." */
  wait: string;
  /** Default "The entries couldn't be checked. Try again." */
  failed: string;
}

export interface DomainRecordsOwnProps {
  /** The domain the entries are for, such as `"example.com"`. */
  domain: string;
  /** The entries, and how each stands. */
  records: readonly DomainRecord[];
  /** Looks at the entries again; a promise shows as busy. Without it nothing is checked. Default: none. */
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

const defaultLabels: DomainRecordsLabels = {
  table: (domain) => `Entries for ${domain}`,
  type: "Type",
  name: "Name",
  value: "Value",
  state: "State",
  priority: (priority) => `Priority ${priority}`,
  optional: "Optional",
  found: "Found",
  missing: "Not found yet",
  wrong: "Another value",
  checking: "Checking",
  entry: (type, name) => (name === undefined ? `${type} entry` : `${type} entry ${name}`),
  copyName: (entry) => `Copy the name of the ${entry}`,
  copyValue: (entry) => `Copy the value of the ${entry}`,
  copied: "Copied",
  notCopied: "Not copied",
  said: (entry, status) =>
    `${entry} ${{ found: "found", missing: "not found yet", wrong: "has another value" }[status]}`,
  instead: "Found instead:",
  quoted: "The value was saved with quotes around it. Save it without them.",
  dot: "The domain was added to the end of the value. Put a dot after the last letter.",
  doubled: (shortName) => `The domain stands twice in the name. Enter only ${shortName}.`,
  shortNames: "Short names",
  check: "Check now",
  checked: "Last checked",
  all: "All entries are found.",
  wait: "A change can take a while. This can take up to 48 hours.",
  failed: "The entries couldn't be checked. Try again.",
};

/** How long it waits before it looks again, one step longer each time. */
const PACE = [15_000, 30_000, 60_000, 120_000, 300_000, 600_000];

const bare = (name: string) => name.replace(/\.$/, "");

/** The whole name of an entry, and the part before the domain. */
function namesOf(name: string, domain: string): { whole: string; short: string } {
  const given = bare(name);
  const end = `.${domain}`;
  const whole =
    given === "@" || given === domain ? domain : given.endsWith(end) ? given : `${given}${end}`;
  return { whole, short: whole === domain ? "@" : whole.slice(0, -end.length) };
}

/** One of the faults that people make at their provider, in words. */
function hintOf(record: DomainRecord, domain: string, words: DomainRecordsLabels) {
  if (record.status === "found") return undefined;
  const { whole, short } = namesOf(record.name, domain);
  if (record.foundAt !== undefined && bare(record.foundAt) === `${whole}.${domain}`) {
    return words.doubled(short);
  }
  for (const found of record.found ?? []) {
    if (found === `"${record.value}"` || found === `'${record.value}'`) return words.quoted;
    if (bare(found) === `${bare(record.value)}.${domain}`) return words.dot;
  }
  return undefined;
}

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
const textClasses = "min-w-0 break-all font-mono";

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

  /** The domain whose check runs, and the one whose last check failed. */
  const [busy, setBusy] = useState<string>();
  const [failed, setFailed] = useState<string>();
  const [step, setStep] = useState(0);
  const latest = useRef(0);
  const running = useRef<string>(undefined);

  const check = () => {
    if (running.current === domain) return;
    running.current = domain;
    latest.current += 1;
    const turn = latest.current;
    setBusy(domain);
    setFailed(undefined);
    const done = (ok: boolean) => {
      // A newer check has begun: this answer is about something else.
      if (turn !== latest.current) return;
      running.current = undefined;
      setBusy(undefined);
      if (!ok) setFailed(domain);
    };
    return new Promise((resolve) => resolve(onCheck?.())).then(
      () => done(true),
      () => done(false),
    );
  };

  const waiting = records.some((record) => !record.optional && record.status !== "found");
  useInterval(
    () => {
      setStep((last) => Math.min(last + 1, PACE.length - 1));
      return check();
    },
    checkAgain && onCheck && waiting ? (PACE[step] as number) : null,
    { whenHidden: "pause" },
  );

  const many = (type: DomainRecord["type"]) =>
    records.filter((record) => record.type === type).length > 1;
  const entryOf = (record: DomainRecord) =>
    words.entry(record.type, many(record.type) ? namesOf(record.name, domain).short : undefined);

  /** How each entry stood last, leaving out that it was being checked. */
  const seen = useRef({ domain, states: new Map<string, DomainRecordStatus>() });
  useEffect(() => {
    if (seen.current.domain !== domain) seen.current = { domain, states: new Map() };
    const { states } = seen.current;
    const news: string[] = [];
    for (const record of records) {
      const { status } = record;
      if (status === "checking") continue;
      const before = states.get(record.id);
      if (before !== undefined && before !== status) {
        news.push(words.said(entryOf(record), status));
      }
      states.set(record.id, status);
    }
    if (news.length) announce(news.join(". "));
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
      ? words.all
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
            {[words.type, words.name, words.value, words.state].map((heading) => (
              <th
                key={heading}
                role="columnheader"
                scope="col"
                data-slot="domain-records-column"
                className={headClasses}
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody data-slot="domain-records-body" className="@max-2xl:block">
          {records.map((record) => {
            const names = namesOf(record.name, domain);
            const name = short.on ? names.short : names.whole;
            const entry = entryOf(record);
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
                        {record.found.join(", ")}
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
      {failed === domain && (
        <p role="alert" data-slot="domain-records-problem" className="text-destructive">
          {words.failed}
        </p>
      )}
      <div data-slot="domain-records-foot" className="flex flex-wrap items-center gap-3">
        {onCheck && (
          <Button
            variant="outline"
            size="sm"
            loading={busy === domain}
            data-slot="domain-records-check"
            onClick={() => void check()}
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
