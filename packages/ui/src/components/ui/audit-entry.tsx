"use client";

import { cn } from "cn";
import { BanIcon, CheckIcon } from "lucide-react";
import {
  type ForwardedRef,
  Fragment,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { RawRecord } from "../../lib/audit-entry-raw.js";
import { Step } from "../../lib/audit-entry-step.js";
import { safeUrl } from "../../lib/safe-url.js";
import type { JsonViewerLabels } from "./json-viewer.js";
import { ShowMore } from "./show-more.js";

export interface AuditEntryData {
  id: string;
  /** When it happened. */
  at: string | number | Date;
  /** What happened, which is the heading: "Changed the price". */
  action: string;
  actor: {
    name: string;
    /** Such as a role or an address. */
    detail?: string | undefined;
    /** For whom it was done. */
    onBehalfOf?: string | undefined;
    /** Default `"person"`. */
    kind?: "person" | "app" | "system" | undefined;
  };
  /** What it was done to. */
  subject?: { label: string; href?: string | undefined } | undefined;
  /** Where from. */
  place?: { address?: string | undefined; town?: string | undefined } | undefined;
  /** By which app. */
  client?: string | undefined;
  changes?:
    | readonly {
        label: string;
        before?: ReactNode | undefined;
        after?: ReactNode | undefined;
        /**
         * A secret: says that it changed, draws neither value and covers both in `raw`. What a server
         * passes still travels to the browser, so leave `before` and `after` out there.
         */
        hidden?: boolean | undefined;
      }[]
    | undefined;
  /** The record as it came, to read and copy. */
  raw?: unknown | undefined;
  /** Default `"done"`. */
  result?: "done" | "refused" | undefined;
}

export interface AuditEntryLabels {
  /** Default "Who". */
  who: string;
  /** Default "When". */
  when: string;
  /** Default "From". */
  from: string;
  /** Default "App". */
  client: string;
  /** Default "What". */
  subject: string;
  /** Default "Result". */
  result: string;
  /** Default "Done". */
  done: string;
  /** Default "Refused". */
  refused: string;
  /** Default "For Ana Silva". */
  onBehalfOf: (name: string) => string;
  /** After the name of an app. Default "app". */
  app: string;
  /** After the name of what the system did itself. Default "system". */
  system: string;
  /** Names the table. Default "Changes". */
  changes: string;
  /** Default "Field". */
  field: string;
  /** Default "Before". */
  before: string;
  /** Default "After". */
  after: string;
  /** In place of a secret's two values. Default "Changed, not shown". */
  hidden: string;
  /** For a value that wasn't there. Default "Nothing". */
  nothing: string;
  /** For `true`. Default "Yes". */
  yes: string;
  /** For `false`. Default "No". */
  no: string;
  /** Unfolds a long value. Default "Show more". */
  more: string;
  /** Default "Show less". */
  less: string;
  /** Opens the raw record. Default "Raw record". */
  raw: string;
  /** Default "Copy the record". */
  copy: string;
  /** Default "Copied". */
  copied: string;
  /** Default "Not copied". */
  notCopied: string;
  /** In place of the raw record when the code that draws it doesn't come. Default "Couldn’t load the record". */
  notLoaded: string;
  /** The words in the tree of the raw record. */
  tree?: Partial<JsonViewerLabels> | undefined;
  /** Default "Link to this entry". */
  link: string;
  /** Default "Previous entry". */
  previous: string;
  /** Default "Next entry". */
  next: string;
}

const words: AuditEntryLabels = {
  who: "Who",
  when: "When",
  from: "From",
  client: "App",
  subject: "What",
  result: "Result",
  done: "Done",
  refused: "Refused",
  onBehalfOf: (name) => `For ${name}`,
  app: "app",
  system: "system",
  changes: "Changes",
  field: "Field",
  before: "Before",
  after: "After",
  hidden: "Changed, not shown",
  nothing: "Nothing",
  yes: "Yes",
  no: "No",
  more: "Show more",
  less: "Show less",
  raw: "Raw record",
  copy: "Copy the record",
  copied: "Copied",
  notCopied: "Not copied",
  notLoaded: "Couldn’t load the record",
  link: "Link to this entry",
  previous: "Previous entry",
  next: "Next entry",
};

export interface AuditEntryOwnProps {
  /** One line of a log. */
  entry: AuditEntryData;
  /** Where this very entry is, for a link to it. */
  href?: string | undefined;
  /** To the entry before: a function to call, or an address. */
  previous?: (() => void) | string | undefined;
  /** To the entry after. */
  next?: (() => void) | string | undefined;
  /** `"compact"` leaves out from where, by which app and the raw record. Default `"full"`. */
  variant?: "full" | "compact" | undefined;
  /** The level of the heading. Default `3`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** The language of the time. */
  locale?: Intl.LocalesArgument | undefined;
  /** The zone of the time, which stands beside it. Default `"UTC"`. */
  timeZone?: string | undefined;
  /** Its words, for another language. */
  labels?: Partial<AuditEntryLabels> | undefined;
}

export type AuditEntryProps = AuditEntryOwnProps &
  Omit<PartProps<"article">, keyof AuditEntryOwnProps | "children">;

/** The time to the second, with the name of its zone. */
function timeOf(at: AuditEntryData["at"], locale: Intl.LocalesArgument, timeZone: string) {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return { iso: undefined, text: String(at) };
  const text = new Intl.DateTimeFormat(locale, {
    timeZone,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  }).format(date);
  return { iso: date.toISOString(), text };
}

/** Addresses and ids: every sign as wide as the next, read in their own direction, broken where needed. */
function Code({ children }: { children: ReactNode }) {
  return (
    <bdi data-slot="audit-entry-value" className="wrap-anywhere font-mono tabular-nums">
      {children}
    </bdi>
  );
}

function Value({ value, labels }: { value: ReactNode; labels: AuditEntryLabels }) {
  if (value === undefined || value === null || value === "") {
    return (
      <span data-slot="audit-entry-missing" className="text-muted-foreground">
        {labels.nothing}
      </span>
    );
  }
  if (typeof value === "boolean") return value ? labels.yes : labels.no;
  const whole = (
    <bdi data-slot="audit-entry-text" className="whitespace-pre-wrap">
      {value}
    </bdi>
  );
  if (typeof value !== "string" || (value.length <= 120 && !value.includes("\n"))) return whole;
  return (
    <ShowMore lines={3} size="sm" moreLabel={labels.more} lessLabel={labels.less}>
      {whole}
    </ShowMore>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div data-slot="audit-entry-fact" className="flex min-w-0 flex-wrap gap-x-3">
      <dt data-slot="audit-entry-term" className="w-24 shrink-0 text-muted-foreground">
        {label}
      </dt>
      <dd data-slot="audit-entry-detail" className="m-0 min-w-0 flex-1 basis-32 wrap-anywhere">
        {children}
      </dd>
    </div>
  );
}

/**
 * One line of a log, opened in full: who, for whom, when, from where, by which app, and the values
 * before and after. The raw record can be read and copied.
 */
export const AuditEntry = forwardRef<HTMLElement, AuditEntryProps>(function AuditEntry(
  {
    entry,
    href,
    previous,
    next,
    variant = "full",
    headingLevel = 3,
    locale: ownLocale,
    timeZone = "UTC",
    labels: own,
    ...props
  },
  ref,
) {
  const labels = { ...words, ...own };
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const rootRef = useMergedRefs(ref as ForwardedRef<HTMLElement>, root);
  const { announce, region } = useAnnounce({ delay: 100 });
  const Heading = `h${headingLevel}` as const;
  const { actor, subject, place, client, changes = [], result = "done", raw } = entry;
  const { locale } = useDateSettings({ locale: ownLocale });
  const time = timeOf(entry.at, locale, timeZone);
  const full = variant === "full";
  const subjectLink = safeUrl(subject?.href);
  const self = safeUrl(href);
  const hasSteps = previous !== undefined || next !== undefined;

  // The next one is said once it is here, since the page doesn't change for a screen reader by itself.
  // With its time: the action may be the same.
  const asked = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (asked.current === undefined || asked.current === entry.id) return;
    asked.current = undefined;
    announce(`${entry.action}, ${time.text}`);
  });
  const step = (to: (() => void) | string | undefined) => {
    if (typeof to !== "function") return;
    asked.current = entry.id;
    to();
  };
  // What had the focus may have been in the old entry.
  useFocusHandover(
    root,
    entry,
    () =>
      root.current?.querySelector<HTMLElement>("[data-slot=audit-entry-foot] :is(a,button)") ??
      root.current,
  );

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!hasSteps || !event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.defaultPrevented) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const isRtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const way = (event.key === "ArrowLeft") !== isRtl ? "previous" : "next";
    // Else the browser would leave the page, also from the first and the last entry.
    event.preventDefault();
    // A press, so that the app's router hears of a link.
    event.currentTarget.querySelector<HTMLElement>(`[data-slot=audit-entry-${way}]`)?.click();
  };

  const kind = actor.kind && actor.kind !== "person" && labels[actor.kind];
  const Outcome = result === "refused" ? BanIcon : CheckIcon;

  return usePart(
    "article",
    "audit-entry",
    cn(
      "flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card text-card-foreground text-sm",
      full ? "p-4" : "gap-2 p-3",
    ),
    {
      ...props,
      children: (
        <>
          {/* Another entry begins anew: folded, and not copied yet. */}
          <Fragment key={entry.id}>
            <Heading
              id={`${id}-title`}
              data-slot="audit-entry-title"
              className="m-0 wrap-anywhere font-semibold text-base"
            >
              <bdi>{entry.action}</bdi>
            </Heading>
            <dl data-slot="audit-entry-facts" className="m-0 flex flex-col gap-1.5">
              <Fact label={labels.who}>
                <bdi data-slot="audit-entry-actor" className="font-medium">
                  {actor.name}
                </bdi>
                {kind && (
                  <span data-slot="audit-entry-kind" className="text-muted-foreground">
                    {" "}
                    ({kind})
                  </span>
                )}
                {actor.detail && (
                  <span data-slot="audit-entry-note" className="block text-muted-foreground">
                    <bdi>{actor.detail}</bdi>
                  </span>
                )}
                {actor.onBehalfOf && (
                  <span data-slot="audit-entry-behalf" className="block">
                    {labels.onBehalfOf(`\u2068${actor.onBehalfOf}\u2069`)}
                  </span>
                )}
              </Fact>
              <Fact label={labels.when}>
                <time
                  data-slot="audit-entry-time"
                  dateTime={time.iso}
                  suppressHydrationWarning
                  className="tabular-nums"
                >
                  {time.text}
                </time>
              </Fact>
              {subject && (
                <Fact label={labels.subject}>
                  {subjectLink ? (
                    <a
                      data-slot="audit-entry-subject"
                      href={subjectLink.href}
                      className="inline-flex min-h-6 items-center text-primary underline underline-offset-4"
                    >
                      <bdi>{subject.label}</bdi>
                    </a>
                  ) : (
                    <bdi>{subject.label}</bdi>
                  )}
                </Fact>
              )}
              {full && (place?.address || place?.town) && (
                <Fact label={labels.from}>
                  {place.town && (
                    <span data-slot="audit-entry-place" className="block">
                      <bdi>{place.town}</bdi>
                    </span>
                  )}
                  {place.address && <Code>{place.address}</Code>}
                </Fact>
              )}
              {full && client && (
                <Fact label={labels.client}>
                  <bdi>{client}</bdi>
                </Fact>
              )}
              <Fact label={labels.result}>
                <span
                  data-slot="audit-entry-result"
                  data-result={result}
                  className={cn(
                    "inline-flex items-center gap-1.5",
                    result === "refused" && "font-semibold",
                  )}
                >
                  <Outcome
                    data-slot="audit-entry-icon"
                    aria-hidden="true"
                    className={cn(
                      "size-4 shrink-0 forced-colors:text-inherit",
                      result === "refused" ? "text-destructive" : "text-success",
                    )}
                  />
                  {result === "refused" ? labels.refused : labels.done}
                </span>
              </Fact>
            </dl>
            {changes.length > 0 && (
              <table
                data-slot="audit-entry-changes"
                className="w-full table-fixed border-collapse text-start"
              >
                <caption data-slot="audit-entry-caption" className="sr-only">
                  {labels.changes}
                </caption>
                <thead>
                  <tr
                    data-slot="audit-entry-head"
                    className="border-border border-b text-muted-foreground"
                  >
                    <th
                      data-slot="audit-entry-column"
                      scope="col"
                      className="py-1 pe-2 text-start font-medium"
                    >
                      {labels.field}
                    </th>
                    <th
                      data-slot="audit-entry-column"
                      scope="col"
                      className="py-1 pe-2 text-start font-medium"
                    >
                      {labels.before}
                    </th>
                    <th
                      data-slot="audit-entry-column"
                      scope="col"
                      className="py-1 text-start font-medium"
                    >
                      {labels.after}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {changes.map((change, index) => (
                    <tr
                      data-slot="audit-entry-row"
                      // Two fields may have the same name.
                      // biome-ignore lint/suspicious/noArrayIndexKey: a record doesn't change its order
                      key={index}
                      className="border-border border-b align-top last:border-0"
                    >
                      <th
                        data-slot="audit-entry-field"
                        scope="row"
                        className="wrap-anywhere py-1.5 pe-2 text-start font-normal"
                      >
                        <bdi>{change.label}</bdi>
                      </th>
                      {change.hidden ? (
                        <td
                          colSpan={2}
                          data-slot="audit-entry-hidden"
                          className="wrap-anywhere py-1.5 text-muted-foreground"
                        >
                          {labels.hidden}
                        </td>
                      ) : (
                        <>
                          <td
                            data-slot="audit-entry-before"
                            className="wrap-anywhere py-1.5 pe-2 text-muted-foreground"
                          >
                            <Value value={change.before} labels={labels} />
                          </td>
                          <td
                            data-slot="audit-entry-after"
                            className="wrap-anywhere py-1.5 font-medium"
                          >
                            <Value value={change.after} labels={labels} />
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {full && raw !== undefined && <RawRecord entry={entry} labels={labels} />}
          </Fragment>
          {(self || hasSteps) && (
            <div data-slot="audit-entry-foot" className="flex min-w-0 flex-wrap items-center gap-2">
              {hasSteps && (
                <>
                  <Step to={previous} label={labels.previous} back onStep={() => step(previous)} />
                  <Step to={next} label={labels.next} back={false} onStep={() => step(next)} />
                </>
              )}
              {self && (
                <a
                  data-slot="audit-entry-link"
                  href={self.href}
                  className="ms-auto inline-flex min-h-6 min-w-0 items-center wrap-anywhere text-primary underline underline-offset-4"
                >
                  {labels.link}
                </a>
              )}
            </div>
          )}
          {region}
        </>
      ),
    },
    rootRef,
    { "aria-labelledby": `${id}-title`, "data-variant": variant, tabIndex: -1, onKeyDown },
  );
});
