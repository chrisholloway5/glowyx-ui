"use client";

import { cn } from "cn";
import {
  type AddressSearch,
  Alert,
  AlertActions,
  AlertDescription,
  addressField,
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  InlineMessage,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  TableOfContents,
  useAddressState,
  useCopy,
  usePrint,
} from "glowyx-ui";
import {
  CalendarClockIcon,
  LinkIcon,
  LockIcon,
  PrinterIcon,
  SearchXIcon,
  TimerIcon,
} from "lucide-react";
import { type ComponentPropsWithoutRef, useEffect, useMemo, useRef, useState } from "react";
import {
  type ChartId,
  type Found,
  currency as ourCurrency,
  labels as ourLabels,
  locale as ourLocale,
  periods as ourPeriods,
  subject as ourSubject,
  type Report,
  type ReportServer,
  type Week,
} from "./report-page-data";
import {
  addressWith,
  type Loaded,
  useLightPaper,
  useLoaded,
  usePageAddress,
  useReturn,
} from "./report-page-load";
import { chaptersOf, Paper } from "./report-page-paper";
import { sampleFirst, sampleServer } from "./report-page-sample";
import { writer } from "./report-page-write";

// Without a default: a link that is sent on has to name its report also when there is a newer one.
const fields = { period: addressField.text() };
const icons = {
  unknown: SearchXIcon,
  later: CalendarClockIcon,
  making: TimerIcon,
  denied: LockIcon,
};
/** A report that is being made is asked for again after so long, in milliseconds. */
const PAUSE = 10_000;

export interface ReportPageProps extends ComponentPropsWithoutRef<"section"> {
  /** Your server. Without it the section shows a sample. */
  server?: ReportServer;
  /** What your server has found for the period in `address`. Without it the report is loaded in the browser. */
  first?: Found;
  /** The query of the page's address as your server has it: the page's `searchParams`. */
  address?: AddressSearch;
  /** Stands before the name of the period in the address and before the ids of the chapters. */
  prefix?: string;
  /** Writes the address in place of `window.history`, for a router that keeps a state of its own. */
  navigate?: (search: string, history: "replace" | "push") => void;
  /** What the reports are about. It begins the title. */
  subject?: string;
  periods?: typeof ourPeriods;
  currency?: string;
  /** The level of the title. Default 1. */
  headingLevel?: 1 | 2;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

/** The report on a span of time, to read, to print and to send on. */
export function ReportPage({
  server: ownServer,
  first: ownFirst,
  address,
  prefix = "",
  navigate,
  subject = ourSubject,
  periods = ourPeriods,
  currency = ourCurrency,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: ReportPageProps) {
  const labels = useMemo(() => ({ ...ourLabels, ...ownLabels }), [ownLabels]);
  const write = useMemo(() => writer(locale, currency), [locale, currency]);
  const server = ownServer ?? sampleServer;
  const root = useRef<HTMLElement>(null);
  const paper = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  // ---- Which report.

  const newest = (periods.find(({ isAhead }) => !isAhead) ?? periods[0])?.id ?? "";
  const [{ period: named }, setAddress] = useAddressState(fields, {
    prefix,
    initial: address,
    navigate,
  });
  const period = named || newest;
  const label = periods.find(({ id }) => id === period)?.label;
  /** Whoever chooses another report stays where they are. */
  const isChosen = useRef(false);
  const choose = (id: string) => {
    isChosen.current = true;
    setAddress({ period: id }, { history: "push" });
  };

  // ---- The report, and then its charts, each by itself.

  const [first] = useState(() => ownFirst ?? (ownServer ? undefined : sampleFirst(period)));
  const opened = useLoaded(period, (signal) => server.open(period, { signal }), first);
  const missing = opened.value && "missing" in opened.value ? opened.value : undefined;
  const latest = opened.value && "report" in opened.value ? opened.value.report : undefined;

  // Nobody's report changes while they read it: a newer version waits until they ask for it.
  const [reading, setReading] = useState<{ period: string; report: Report }>();
  if (latest && reading?.period !== period) setReading({ period, report: latest });
  const report = latest && (reading?.period === period ? reading.report : latest);
  const isOutdated =
    latest !== undefined && report !== undefined && latest.version > report.version;
  useReturn(opened.reload);

  const version = report?.version ?? 0;
  /** Nothing to ask for when the report hasn't this chart, or has brought its rows along. */
  const part = (chart: ChartId) =>
    report?.[chart] && !report.weeks?.[chart] ? `${period}/${version}/${chart}` : null;
  const rowsOf = (chart: ChartId, asked: Loaded<readonly Week[]>) => ({
    ...asked,
    value: report?.weeks?.[chart] ?? asked.value,
  });
  const visits = useLoaded(part("visits"), (signal) =>
    server.weeks(period, "visits", { signal, version }),
  );
  const heat = useLoaded(part("heat"), (signal) =>
    server.weeks(period, "heat", { signal, version }),
  );
  const charts = { visits: rowsOf("visits", visits), heat: rowsOf("heat", heat) };
  const isMaking = missing?.missing === "making";
  const again = opened.reload;
  useEffect(() => {
    if (!isMaking || opened.isLoading) return;
    const timer = setTimeout(again, PAUSE);
    return () => clearTimeout(timer);
  });

  // A link to a chapter: the browser looked for it before the report was there.
  const isThere = report !== undefined;
  // biome-ignore lint/correctness/useExhaustiveDependencies: with another period another report is there
  useEffect(() => {
    if (!isThere || isChosen.current) return;
    const id = window.location.hash.slice(1);
    const chapter = id && root.current?.querySelector(`#${CSS.escape(id)}`);
    // The one that the browser has found is its target already.
    if (chapter && !chapter.matches(":target")) chapter.scrollIntoView();
  }, [isThere, period]);

  // ---- Taking it away.

  const name = label === undefined ? subject : labels.title(subject, label);
  const href = usePageAddress(`${prefix}period`, period);
  const { copy, status: copyStatus } = useCopy({ resetAfter: 4_000 });
  const { print } = usePrint(paper, { title: name, margin: "16mm" });
  useLightPaper(root);

  const Heading = `h${headingLevel}` as "h1";
  const missingTitle = missing && labels[missing.missing];
  const frame = missingTitle ?? (label === undefined ? labels.unknown : name);
  const isIncomplete = !isThere || visits.isLoading || heat.isLoading;

  return (
    <section
      {...props}
      ref={root}
      aria-label={frame}
      aria-busy={opened.isLoading && !opened.value}
      className={cn(
        "@container w-full min-w-0 p-4 text-foreground in-data-[slot=dashboard]:p-0 @2xl:p-6 print:p-0",
        className,
      )}
    >
      <div className="mx-auto w-full max-w-184 xl:max-w-248">
        <div className="mb-8 flex flex-wrap items-center gap-2 print:hidden">
          <Select
            items={periods.map(({ id, label: each }) => ({ value: id, label: each }))}
            value={label === undefined ? null : period}
            onValueChange={(id) => {
              if (id !== null && id !== period) choose(id);
            }}
          >
            <SelectTrigger aria-label={labels.period} className="me-auto w-full max-w-64">
              <SelectValue placeholder={labels.choose} />
            </SelectTrigger>
            <SelectContent>
              {periods.map(({ id, label: each }) => (
                <SelectItem key={id} value={id}>
                  {each}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            onClick={() => void copy(addressWith(`${prefix}period`, period))}
          >
            <LinkIcon />
            {labels.copyLink}
          </Button>
          <Button variant="outline" disabled={isIncomplete} onClick={() => void print()}>
            <PrinterIcon />
            {labels.print}
          </Button>
          {/* Empty it takes no room, and is there all the same, or nobody would hear what comes. */}
          <div role="status" className="basis-full text-sm empty:absolute">
            {copyStatus === "copied" && (
              <InlineMessage tone="success">{labels.copied}</InlineMessage>
            )}
            {copyStatus === "failed" && (
              <InlineMessage tone="error">{labels.notCopied}</InlineMessage>
            )}
          </div>
        </div>
        <p role="status" className="sr-only">
          {opened.value === undefined
            ? opened.isLoading && labels.loading
            : (missingTitle ??
              (first === undefined || period !== newest ? labels.ready(name) : ""))}
        </p>

        {isOutdated && (
          <Alert variant="info" size="sm" className="mb-6 print:hidden">
            <AlertDescription>{labels.newer(latest.version)}</AlertDescription>
            <AlertActions>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setReading({ period, report: latest });
                  title.current?.focus();
                }}
              >
                {labels.showNewer}
              </Button>
            </AlertActions>
          </Alert>
        )}

        {missing ? (
          <EmptyState>
            <EmptyStateMedia>
              <MissingIcon missing={missing.missing} />
            </EmptyStateMedia>
            <EmptyStateTitle render={<Heading />}>{missingTitle}</EmptyStateTitle>
            <EmptyStateDescription suppressHydrationWarning>
              {missing.missing === "later" && missing.day
                ? labels.laterDay(write.day(missing.day))
                : labels[`${missing.missing}Text`]}
            </EmptyStateDescription>
            {period !== newest && (
              <EmptyStateActions>
                <Button variant="outline" onClick={() => choose(newest)}>
                  {labels.toNewest}
                </Button>
              </EmptyStateActions>
            )}
          </EmptyState>
        ) : report ? (
          <div className="grid min-w-0 grid-cols-1 gap-y-6 xl:grid-cols-[minmax(0,46rem)_13rem] xl:gap-x-12 print:block">
            <TableOfContents
              items={chaptersOf(report).map((id) => ({
                id: prefix + id,
                label: labels.chapters[id],
              }))}
              label={labels.contents}
              wideFrom="xl"
              className="xl:order-last print:hidden"
            />
            <article ref={paper} aria-label={name} className="@container/report min-w-0">
              <Paper
                report={report}
                title={name}
                titleRef={title}
                headingLevel={headingLevel}
                prefix={prefix}
                charts={charts}
                href={href}
                fileName={period}
                labels={labels}
                write={write}
                locale={locale}
                currency={currency}
              />
            </article>
          </div>
        ) : (
          <div className="max-w-184">
            <Heading className="wrap-anywhere text-balance font-semibold text-3xl/9 tracking-tight">
              {name}
            </Heading>
            {opened.isLoading ? (
              <div aria-hidden className="mt-6 flex flex-col gap-4">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="h-64 w-full" />
              </div>
            ) : (
              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
                <InlineMessage tone="error" role="alert">
                  {labels.failed}
                </InlineMessage>
                <Button size="sm" variant="outline" onClick={opened.reload}>
                  {labels.retry}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function MissingIcon({ missing }: { missing: keyof typeof icons }) {
  const Icon = icons[missing];
  return <Icon />;
}
