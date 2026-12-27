"use client";

import { cn } from "cn";
import { BanIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  lazy,
  type ReactNode,
  Suspense,
  useId,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { safeUrl } from "../../lib/safe-url.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { CopyButton } from "./copy-button.js";
import { ShowMore } from "./show-more.js";

/** The tree of the raw record comes when somebody opens it, and not with the page. */
const Tree = /* @__PURE__ */ lazy(() =>
  import("./json-viewer.js").then(({ JsonViewer }) => ({ default: JsonViewer })),
);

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
        /** A secret: says that it changed, and draws neither value. */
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
  /** Opens the raw record. Default "Raw record". */
  raw: string;
  /** Default "Copy the record". */
  copy: string;
  /** Default "Copied". */
  copied: string;
  /** While the tree comes. Default "Loading". */
  loading: string;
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
  raw: "Raw record",
  copy: "Copy the record",
  copied: "Copied",
  loading: "Loading",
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

const clocks = new Map<string, Intl.DateTimeFormat>();

/** The time to the second, with the name of its zone. */
function timeOf(at: AuditEntryData["at"], locale: Intl.LocalesArgument, timeZone: string) {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return { iso: undefined, text: String(at) };
  const key = `${String(locale)} ${timeZone}`;
  let clock = clocks.get(key);
  if (!clock) {
    clock = new Intl.DateTimeFormat(locale, {
      timeZone,
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZoneName: "short",
    });
    clocks.set(key, clock);
  }
  return { iso: date.toISOString(), text: clock.format(date) };
}

/** The record as text. A circle or a huge number must not stop the copy. */
function written(raw: unknown): string {
  const seen = new WeakSet<object>();
  try {
    return (
      JSON.stringify(
        raw,
        (_, value: unknown) => {
          if (typeof value === "bigint") return value.toString();
          if (value !== null && typeof value === "object") {
            if (seen.has(value)) return "[circle]";
            seen.add(value);
          }
          return value;
        },
        2,
      ) ?? String(raw)
    );
  } catch {
    return String(raw);
  }
}

/** Addresses and ids: every sign as wide as the next, read in their own direction, broken where needed. */
function Code({ children }: { children: ReactNode }) {
  return <bdi className="wrap-anywhere font-mono tabular-nums">{children}</bdi>;
}

function Value({ value, nothing }: { value: ReactNode; nothing: string }) {
  if (value === undefined || value === null || value === "") {
    return <span className="text-muted-foreground">{nothing}</span>;
  }
  if (typeof value !== "string" || value.length <= 120) return <bdi>{value}</bdi>;
  return (
    <ShowMore lines={3} size="sm">
      <bdi>{value}</bdi>
    </ShowMore>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div data-slot="audit-entry-fact" className="flex min-w-0 flex-wrap gap-x-3">
      <dt className="w-24 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="m-0 min-w-0 flex-1 basis-32 wrap-anywhere">{children}</dd>
    </div>
  );
}

function Step({
  to,
  label,
  back,
  onStep,
}: {
  to: (() => void) | string | undefined;
  label: string;
  back: boolean;
  onStep: () => void;
}) {
  const Arrow = back ? ChevronLeftIcon : ChevronRightIcon;
  const inside = (
    <>
      {back && <Arrow aria-hidden="true" className="size-4 shrink-0 rtl:-scale-x-100" />}
      <span className="min-w-0 wrap-anywhere">{label}</span>
      {!back && <Arrow aria-hidden="true" className="size-4 shrink-0 rtl:-scale-x-100" />}
    </>
  );
  const address = typeof to === "string" ? safeUrl(to)?.href : undefined;
  if (address !== undefined) {
    return (
      <a
        data-slot={back ? "audit-entry-previous" : "audit-entry-next"}
        href={address}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "max-w-full")}
      >
        {inside}
      </a>
    );
  }
  return (
    <Button
      variant="outline"
      size="sm"
      className="max-w-full"
      data-slot={back ? "audit-entry-previous" : "audit-entry-next"}
      // Kept in place when there is nowhere to go, so that the focus stays where it was.
      disabled={typeof to !== "function"}
      focusableWhenDisabled
      onClick={onStep}
    >
      {inside}
    </Button>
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
    locale,
    timeZone = "UTC",
    labels: own,
    ...props
  },
  ref,
) {
  const labels = { ...words, ...own };
  const id = useId();
  const [openFor, setOpenFor] = useState<string | null>(null);
  const { announce, region } = useAnnounce({ delay: 100 });
  const Heading = `h${headingLevel}` as const;
  const { actor, subject, place, client, changes = [], result = "done", raw } = entry;
  const time = timeOf(entry.at, locale, timeZone);
  const full = variant === "full";
  const subjectLink = subject?.href === undefined ? null : safeUrl(subject.href);
  const self = href === undefined ? null : safeUrl(href);
  const hasSteps = previous !== undefined || next !== undefined;

  // The next one is said once it is here, since the page doesn't change for a screen reader by itself.
  const [asked, setAsked] = useState<string | null>(null);
  if (asked !== null && asked !== entry.id) {
    setAsked(null);
    announce(entry.action);
  }
  const step = (to: (() => void) | string | undefined) => {
    if (typeof to === "function") {
      setAsked(entry.id);
      to();
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const isRtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const back = (event.key === "ArrowLeft") !== isRtl;
    const to = back ? previous : next;
    if (to === undefined) return;
    // Else the browser would leave the page.
    event.preventDefault();
    if (typeof to === "function") return step(to);
    const address = safeUrl(to)?.href;
    if (address !== undefined) window.location.assign(address);
  };

  const kind = actor.kind === "app" ? labels.app : actor.kind === "system" ? labels.system : null;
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
          <Heading
            id={`${id}-title`}
            data-slot="audit-entry-title"
            className="m-0 wrap-anywhere font-semibold text-base"
          >
            <bdi>{entry.action}</bdi>
          </Heading>
          <dl data-slot="audit-entry-facts" className="m-0 flex flex-col gap-1.5">
            <Fact label={labels.who}>
              <bdi className="font-medium">{actor.name}</bdi>
              {kind && <span className="text-muted-foreground"> ({kind})</span>}
              {actor.detail && (
                <span className="block text-muted-foreground">
                  <bdi>{actor.detail}</bdi>
                </span>
              )}
              {actor.onBehalfOf && (
                <span data-slot="audit-entry-behalf" className="block">
                  {labels.onBehalfOf(actor.onBehalfOf)}
                </span>
              )}
            </Fact>
            <Fact label={labels.when}>
              <time dateTime={time.iso} suppressHydrationWarning className="tabular-nums">
                {time.text}
              </time>
            </Fact>
            {subject && (
              <Fact label={labels.subject}>
                {subjectLink ? (
                  <a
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
                {place.town && <bdi className="block">{place.town}</bdi>}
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
              <caption className="sr-only">{labels.changes}</caption>
              <thead>
                <tr className="border-border border-b text-muted-foreground">
                  <th scope="col" className="py-1 pe-2 text-start font-medium">
                    {labels.field}
                  </th>
                  <th scope="col" className="py-1 pe-2 text-start font-medium">
                    {labels.before}
                  </th>
                  <th scope="col" className="py-1 text-start font-medium">
                    {labels.after}
                  </th>
                </tr>
              </thead>
              <tbody>
                {changes.map((change, index) => (
                  <tr
                    // Two fields may have the same name.
                    // biome-ignore lint/suspicious/noArrayIndexKey: a record doesn't change its order
                    key={index}
                    className="border-border border-b align-top last:border-0"
                  >
                    <th scope="row" className="wrap-anywhere py-1.5 pe-2 text-start font-normal">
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
                        <td className="wrap-anywhere py-1.5 pe-2 text-muted-foreground">
                          <Value value={change.before} nothing={labels.nothing} />
                        </td>
                        <td className="wrap-anywhere py-1.5 font-medium">
                          <Value value={change.after} nothing={labels.nothing} />
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {full && raw !== undefined && (
            <div data-slot="audit-entry-raw" className="flex min-w-0 flex-col items-start gap-2">
              <CopyButton
                value={() => written(raw)}
                label={labels.copy}
                copiedLabel={labels.copied}
                showLabel
                variant="outline"
                size="sm"
              />
              <Collapsible
                // Another entry begins closed.
                open={openFor === entry.id}
                onOpenChange={(open) => setOpenFor(open ? entry.id : null)}
                className="w-full min-w-0"
              >
                <CollapsibleTrigger
                  render={<Button variant="ghost" size="sm" className="-ms-3.5" />}
                >
                  <ChevronRightIcon
                    aria-hidden="true"
                    className="size-4 shrink-0 in-data-panel-open:rotate-90 rtl:-scale-x-100 rtl:in-data-panel-open:-rotate-90"
                  />
                  {labels.raw}
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <Suspense
                    fallback={<p className="m-0 text-muted-foreground">{labels.loading}</p>}
                  >
                    <Tree value={raw} label={labels.raw} size="sm" surface="muted" />
                  </Suspense>
                </CollapsibleContent>
              </Collapsible>
            </div>
          )}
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
    ref as ForwardedRef<HTMLElement>,
    { "aria-labelledby": `${id}-title`, "data-variant": variant, onKeyDown },
  );
});
