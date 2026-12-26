"use client";

import { cn } from "cn";
import {
  Button,
  buttonVariants,
  Callout,
  CalloutContent,
  CalloutTitle,
  Dashboard,
  DashboardActions,
  DashboardCard,
  type DashboardCardProps,
  DashboardDescription,
  DashboardGrid,
  DashboardHeader,
  type DashboardStatus,
  DashboardTitle,
  EmptyState,
  EmptyStateActions,
  EmptyStateTitle,
  formatDate,
  formatRelativeTime,
  IconButton,
  Link,
  LoadState,
  LoadStateEmpty,
  LoadStateError,
  LoadStateLoading,
  localTimeZone,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  NumberText,
  ScrollRow,
  ScrollRowItem,
  ScrollRowViewport,
  Skeleton,
  toWallTime,
  useNow,
} from "glowyx-ui";
import { ChevronDownIcon, CircleCheckIcon, PlusIcon, XIcon } from "lucide-react";
import { type ComponentPropsWithoutRef, type ReactNode, useId, useRef, useState } from "react";
import {
  type Event,
  type Figure,
  calendar as ourCalendar,
  create as ourCreate,
  dashboard as ourDashboard,
  day as ourDay,
  figures as ourFigures,
  firstSteps as ourFirstSteps,
  kinds as ourKinds,
  labels as ourLabels,
  locale as ourLocale,
  notice as ourNotice,
  now as ourNow,
  pins as ourPins,
  places as ourPlaces,
  recent as ourRecent,
  timeZone as ourTimeZone,
  waiting as ourWaiting,
  type Part,
  type Place,
  type Recent,
  type Waiting,
} from "./dashboard-start-data";
import { DayList, WaitingList } from "./dashboard-start-lists";
import { Shortcuts } from "./dashboard-start-places";
import { lastOf, planOf, useWaiting } from "./dashboard-start-rows";
import { pretend, sampleNote } from "./dashboard-start-sample";

export interface DashboardStartProps
  extends Omit<ComponentPropsWithoutRef<"div">, "title" | "children"> {
  /** What waits for the person who is signed in. A row left out is one that isn't sent to the browser. */
  waiting?: readonly Waiting[];
  /**
   * Does the next step of a row. If the promise that it returns fails, or comes back with `{ ok: false }`,
   * the row stays open and says so, in the words of a `message` if there is one. So does `onUndo`.
   */
  onDone?: (id: string) => unknown;
  /** Takes it back. Without it there is no Undo. */
  onUndo?: (id: string) => unknown;
  /** How many rows show at first. */
  limit?: number;
  /** What is planned. Only what is on the person's own today is shown. `null` where no calendar is linked. */
  day?: readonly Event[] | null;
  calendar?: { label: string; href: string } | null;
  recent?: readonly Recent[];
  firstSteps?: readonly { label: string; text: string; href: string }[];
  places?: readonly Place[];
  /** The ids of the pinned places, until somebody changes them on the page. */
  pins?: readonly string[];
  /** Called with all of them when somebody pins, takes away or moves one. Keep them for the next visit. */
  onPinsChange?: (ids: string[]) => void;
  figures?: readonly Figure[];
  dashboard?: { label: string; href: string } | null;
  notice?: typeof ourNotice;
  /** Called with its id. Keep it, and give no notice with that id again. */
  onNoticeClose?: (id: string) => void;
  /** What can be begun. An empty list takes the button away, for somebody who may begin nothing. */
  create?: readonly { label: string; href: string }[];
  kinds?: typeof ourKinds;
  /** Each part loads and fails by itself. Default `"ready"` for each. */
  status?: Partial<Record<Part, DashboardStatus>>;
  /** Loads one part again. The button works until a promise that this returns is settled. */
  onRetry?: (part: Part) => unknown;
  headingLevel?: 1 | 2;
  labels?: Partial<typeof ourLabels>;
  /** The language of the numbers and dates. */
  locale?: string;
  timeZone?: string;
  /** A clock that stands still, for the sample. `null` is the real one. */
  now?: string | null;
}

const noRows: readonly never[] = [];

/** The first page after signing in: who waits, what is next today, and where one left off. */
export function DashboardStart({
  waiting: givenWaiting,
  onDone,
  onUndo,
  limit = 5,
  day: givenDay,
  calendar = ourCalendar,
  recent: givenRecent,
  firstSteps = ourFirstSteps,
  places = ourPlaces,
  pins = ourPins,
  onPinsChange,
  figures: givenFigures,
  dashboard = ourDashboard,
  notice = ourNotice,
  onNoticeClose,
  create = ourCreate,
  kinds = ourKinds,
  status = {},
  onRetry,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  timeZone: givenZone = ourTimeZone,
  now: still = ourNow,
  ...props
}: DashboardStartProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const stateOf = (part: Part) => status[part] ?? "ready";
  // The sample shows only where nothing was given, and never while something loads or after an error.
  const given = <Value,>(part: Part, value: Value | undefined, ours: Value, nothing: Value) =>
    value === undefined ? (stateOf(part) === "ready" ? ours : nothing) : value;

  const isSample = givenWaiting === undefined && !onDone;
  const queue = useWaiting(given("waiting", givenWaiting, ourWaiting, noRows));
  const recent = lastOf(given("recent", givenRecent, ourRecent, noRows), 4);
  const figures = given("figures", givenFigures, ourFigures, noRows);
  const day = given("day", givenDay, ourDay, noRows);

  // The server knows neither the time nor whose day it is, unless both are given.
  const now = useNow({ now: still, paused: still !== null });
  const zone = givenZone ?? (now === null ? null : localTimeZone());
  const today = now === null || zone === null ? null : toWallTime(now, zone).slice(0, 10);
  const plan = now === null || zone === null ? null : planOf(day ?? noRows, now, zone);
  const agoOf = (moment: string) =>
    now === null
      ? formatDate(moment.slice(0, 10), { locale, dateStyle: "medium" })
      : formatRelativeTime(moment, { now, locale, timeZone: zone ?? "UTC" });

  const open = queue.rows.filter(({ phase }) => phase === "open" || phase === "busy").length;
  const ahead = plan?.filter(({ from, phase }) => from !== null && phase === "ahead").length ?? 0;
  const isKnown = stateOf("waiting") === "ready" && stateOf("day") === "ready" && plan !== null;

  const shortcuts = useRef<HTMLSpanElement>(null);
  const recentHeading = useRef<HTMLHeadingElement>(null);
  const recentId = useId();
  const [closed, setClosed] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const Heading = `h${headingLevel + 1}` as "h2";

  /** What every part has in common: its state, its shapes, and its words when it fails. */
  const partOf = (part: Part): Partial<DashboardCardProps> => ({
    status: stateOf(part),
    onRetry: onRetry && (() => onRetry(part)),
  });
  const failed = (part: Part) => (
    <LoadStateError key="failed">
      {({ retry, retrying }) => (
        <Failed
          labels={labels}
          onRetry={onRetry && retry}
          isRetrying={retrying}
          className={
            part === "recent" ? "min-h-36 rounded-xl border border-border border-dashed" : ""
          }
        />
      )}
    </LoadStateError>
  );

  return (
    <Dashboard
      {...props}
      headingLevel={headingLevel}
      locale={locale}
      timeZone={zone ?? undefined}
      now={still ?? undefined}
      labels={{
        states: {
          loaded: () => "",
          error: (name) => `${name}: ${labels.failed}`,
          stale: (name) => `${name}: ${labels.failed}`,
          retry: labels.retry,
          reason: "",
        },
      }}
    >
      <DashboardHeader>
        {/* The server and the browser may write a date differently. */}
        <DashboardTitle suppressHydrationWarning>
          {today === null
            ? labels.today
            : formatDate(today, {
                locale,
                parts: { weekday: "long", month: "long", day: "numeric" },
              })}
        </DashboardTitle>
        <DashboardDescription>
          {isKnown ? labels.summary(open, day === null ? null : ahead) : "\u00a0"}
        </DashboardDescription>
        {create.length > 0 && (
          <DashboardActions>
            <Create create={create} label={labels.create} />
          </DashboardActions>
        )}
      </DashboardHeader>

      {/* Each part says itself when it fails. */}
      <DashboardGrid showProblem={false}>
        <DashboardCard
          {...partOf("waiting")}
          title={
            <span className="inline-flex flex-wrap items-baseline gap-x-2">
              {labels.waiting}
              {open > 0 && (
                <span className="font-normal text-base text-muted-foreground tabular-nums">
                  <span aria-hidden="true" suppressHydrationWarning>
                    {new Intl.NumberFormat(locale).format(open)}
                  </span>
                  <span className="sr-only">{labels.open(open)}</span>
                </span>
              )}
            </span>
          }
          label={labels.waiting}
          span={7}
          isEmpty={queue.rows.length === 0}
          skeleton={<Rows count={4} label={labels.loading} hasStep />}
          footer={
            isSample && touched ? (
              <p className="text-muted-foreground text-sm">{sampleNote}</p>
            ) : undefined
          }
        >
          <LoadStateEmpty>
            <p className="flex min-w-0 items-center gap-2 py-2 text-sm">
              <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0 text-success" />
              <span className="min-w-0">{labels.nobodyWaits}</span>
            </p>
          </LoadStateEmpty>
          {failed("waiting")}
          <WaitingList
            queue={queue}
            limit={limit}
            kinds={kinds}
            labels={labels}
            locale={locale}
            today={today}
            agoOf={agoOf}
            onDone={(id) => {
              setTouched(true);
              return (onDone ?? pretend)(id);
            }}
            onUndo={isSample ? pretend : onUndo}
            canAct={isSample || Boolean(onDone)}
          />
        </DashboardCard>

        <DashboardCard
          {...partOf("day")}
          title={labels.day}
          span={5}
          action={
            calendar &&
            day !== null && (
              <Link href={calendar.href} className="text-sm">
                {calendar.label}
              </Link>
            )
          }
          isEmpty={day === null || plan?.length === 0}
          skeleton={<Rows count={4} label={labels.loading} />}
        >
          <LoadStateEmpty>
            <div className="py-2 text-muted-foreground text-sm">
              <p>{day === null ? labels.noCalendar : labels.nothingToday}</p>
              {day === null && calendar && (
                <Link href={calendar.href} className="mt-2 inline-block">
                  {calendar.label}
                </Link>
              )}
            </div>
          </LoadStateEmpty>
          {failed("day")}
          {plan === null ? (
            <Rows count={4} label={labels.loading} />
          ) : (
            <DayList plan={plan} today={today ?? ""} labels={labels} locale={locale} />
          )}
        </DashboardCard>

        <div className="min-w-0">
          <Heading
            ref={recentHeading}
            id={recentId}
            tabIndex={-1}
            className="mb-3 rounded-sm font-semibold text-lg leading-7 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
          >
            {recent.length === 0 && stateOf("recent") === "ready" ? labels.begin : labels.recent}
          </Heading>
          <LoadState
            status={
              stateOf("recent") === "loading"
                ? "pending"
                : stateOf("recent") === "error"
                  ? "error"
                  : "success"
            }
            refetching={stateOf("recent") === "refreshing"}
            isEmpty={recent.length === 0}
            label={labels.recent}
            labels={{
              loaded: () => "",
              empty: () => "",
              error: () => `${labels.recent}: ${labels.failed}`,
              stale: () => `${labels.recent}: ${labels.failed}`,
              retry: labels.retry,
            }}
            onRetry={onRetry && (() => onRetry("recent"))}
            locale={locale}
          >
            <LoadStateLoading>
              <div aria-hidden="true" className="flex gap-3 overflow-hidden">
                {[0, 1, 2, 3].map((at) => (
                  <Skeleton
                    key={at}
                    className="h-36 w-[80%] shrink-0 rounded-xl @xl/dashboard:w-auto @xl/dashboard:shrink @xl/dashboard:grow"
                  />
                ))}
              </div>
              <span className="sr-only">{labels.loading}</span>
            </LoadStateLoading>
            <LoadStateEmpty>
              <Cards label={labels.begin}>
                {firstSteps.map(({ label, text, href }) => (
                  <ScrollRowItem key={label}>
                    <CardLink href={href} title={label} text={text} />
                  </ScrollRowItem>
                ))}
              </Cards>
            </LoadStateEmpty>
            {failed("recent")}
            <Cards label={labels.recent}>
              {recent.map(({ id, kind, name, note, at, href }) => (
                <ScrollRowItem key={id}>
                  <CardLink
                    href={href}
                    kind={kind === undefined ? undefined : kinds[kind]}
                    title={name}
                    text={note}
                    when={agoOf(at)}
                  />
                </ScrollRowItem>
              ))}
            </Cards>
          </LoadState>
        </div>

        {notice && notice.id !== closed && (
          <Callout tone="info" role="region" aria-labelledby={`${recentId}-notice`}>
            <div className="flex min-w-0 items-start gap-3">
              <div className="min-w-0 grow">
                <CalloutTitle id={`${recentId}-notice`}>{notice.title}</CalloutTitle>
                <CalloutContent>
                  {notice.text}
                  {notice.link && (
                    <>
                      {" "}
                      <Link href={notice.link.href}>{notice.link.label}</Link>
                    </>
                  )}
                </CalloutContent>
              </div>
              <IconButton
                label={labels.close}
                size="sm"
                className="-me-1 -mt-1 shrink-0"
                onClick={() => {
                  setClosed(notice.id);
                  onNoticeClose?.(notice.id);
                  (shortcuts.current ?? recentHeading.current)?.focus();
                }}
              >
                <XIcon />
              </IconButton>
            </div>
          </Callout>
        )}

        <Shortcuts
          {...partOf("places")}
          heading={shortcuts}
          places={places}
          pins={pins}
          onPinsChange={onPinsChange}
          labels={labels}
          skeleton={<Rows count={2} label={labels.loading} />}
          failed={failed("places")}
        />

        {(figures.length > 0 || stateOf("figures") !== "ready") && (
          <DashboardCard
            {...partOf("figures")}
            title={labels.figures}
            description={labels.comparedWith}
            span={5}
            action={
              dashboard && (
                <Link href={dashboard.href} className="text-sm">
                  {dashboard.label}
                </Link>
              )
            }
            skeleton={<Rows count={3} label={labels.loading} isLow />}
          >
            {failed("figures")}
            <Figures figures={figures} labels={labels} locale={locale} />
          </DashboardCard>
        )}
      </DashboardGrid>
    </Dashboard>
  );
}

/** One thing to begin is a link that says so. Of several the button opens a menu. */
function Create({
  create,
  label,
}: {
  create: readonly { label: string; href: string }[];
  label: string;
}) {
  const [first] = create;
  if (create.length === 1 && first) {
    return (
      <a href={first.href} className={cn(buttonVariants(), "@max-2xl/dashboard:min-h-11")}>
        <PlusIcon aria-hidden="true" />
        {first.label}
      </a>
    );
  }
  return (
    <Menu>
      <MenuTrigger
        render={
          <Button className="@max-2xl/dashboard:min-h-11">
            <PlusIcon aria-hidden="true" />
            {label}
            <ChevronDownIcon aria-hidden="true" />
          </Button>
        }
      />
      <MenuContent align="end">
        {create.map((one) => (
          <MenuItem key={one.href} render={<a href={one.href}>{one.label}</a>} />
        ))}
      </MenuContent>
    </Menu>
  );
}

/** Side by side with room, and on a phone a row that scrolls. */
function Cards({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ScrollRow
      label={label}
      gap={3}
      perView={{ base: 1.2, sm: 2.2, lg: 4 }}
      respondTo="container"
      snap="start"
    >
      <ScrollRowViewport>{children}</ScrollRowViewport>
    </ScrollRow>
  );
}

interface CardLinkProps {
  href: string;
  title: string;
  kind?: { name: string; icon: ReactNode } | undefined;
  text?: string | undefined;
  when?: string | undefined;
}

/** All of it is the link, so its name says what it is, where one left off and when. */
function CardLink({ href, title, kind, text, when }: CardLinkProps) {
  return (
    <a
      href={href}
      className="group wrap-anywhere flex h-full min-h-36 min-w-0 flex-col rounded-xl border border-border bg-card p-4 text-card-foreground text-sm shadow-foreground/6 shadow-xs transition-colors hover:bg-muted/50 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none"
    >
      {kind && (
        <span className="mb-1 flex min-w-0 items-center gap-1.5 text-muted-foreground [&>svg]:size-4 [&>svg]:shrink-0">
          {kind.icon}
          <span className="min-w-0">{kind.name}</span>
        </span>
      )}
      <span className="font-medium text-base leading-snug underline-offset-4 group-hover:underline">
        {title}
      </span>
      {text && <span className="mt-1 text-muted-foreground">{text}</span>}
      {when && (
        <span className="mt-auto pt-3 text-muted-foreground" suppressHydrationWarning>
          {when}
        </span>
      )}
    </a>
  );
}

function Figures({
  figures,
  labels,
  locale,
}: {
  figures: readonly Figure[];
  labels: typeof ourLabels;
  locale: string;
}) {
  return (
    <ul
      // Safari takes a list without bullets for none.
      // biome-ignore lint/a11y/noRedundantRoles: see above
      role="list"
      className="list-none text-sm"
    >
      {figures.map(({ id, label, value, format, change }) => (
        <li
          key={id}
          className="flex min-h-11 min-w-0 flex-wrap items-center gap-x-3 border-border py-1.5 not-first:border-t"
        >
          <span className="wrap-anywhere min-w-0 grow basis-32 text-muted-foreground">{label}</span>
          <span className="flex items-baseline gap-x-3">
            <NumberText
              value={value}
              format={format}
              locale={locale}
              fallback={labels.noFigure}
              className="font-semibold text-lg tabular-nums"
            />
            {change != null && (
              <NumberText
                value={change}
                percent
                signed
                locale={locale}
                className="min-w-12 text-end text-muted-foreground tabular-nums"
              />
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Failed({
  labels,
  onRetry,
  isRetrying,
  className,
}: {
  labels: typeof ourLabels;
  onRetry: (() => void) | undefined;
  isRetrying: boolean;
  className?: string;
}) {
  return (
    <EmptyState size="sm" className={className}>
      <EmptyStateTitle render={<p />}>{labels.failed}</EmptyStateTitle>
      {onRetry && (
        <EmptyStateActions>
          <Button variant="outline" size="sm" loading={isRetrying} onClick={onRetry}>
            {labels.retry}
          </Button>
        </EmptyStateActions>
      )}
    </EmptyState>
  );
}

interface RowsProps {
  count: number;
  label: string;
  /** Of one line each, as the figures are. */
  isLow?: boolean;
  /** With a button, which on a phone stands below the text. */
  hasStep?: boolean;
}

/** Shapes as high as the rows that will stand there. */
function Rows({ count, label, isLow = false, hasStep = false }: RowsProps) {
  return (
    <div>
      <span className="sr-only">{label}</span>
      {[0, 1, 2, 3].slice(0, count).map((at) => (
        <div
          key={at}
          aria-hidden="true"
          className={cn("border-border not-first-of-type:border-t", !isLow && "py-3")}
        >
          <div
            className={cn(
              "flex flex-col justify-center gap-2",
              isLow ? "h-11" : "h-10.5",
              hasStep && "@max-md/dashboard:h-15.5",
            )}
          >
            <Skeleton className="h-3.5 w-3/5" />
            {!isLow && <Skeleton className="h-3.5 w-2/5" />}
          </div>
          {hasStep && <Skeleton className="mt-2 h-11 w-28 rounded-full @md/dashboard:hidden" />}
        </div>
      ))}
    </div>
  );
}
