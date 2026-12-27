"use client";

import { cn } from "cn";
import {
  Badge,
  Button,
  buttonVariants,
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  formatDate,
  formatRelativeTime,
  IconButton,
  InlineMessage,
  Link,
  LoadState,
  LoadStateEmpty,
  LoadStateError,
  LoadStateLoading,
  localTimeZone,
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Skeleton,
  Status,
  toWallTime,
  useAnnounce,
  useNow,
} from "glowyx-ui";
import {
  ChevronDownIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  EllipsisIcon,
  LockIcon,
} from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  type Attention,
  type Later,
  all as ourAll,
  checkedAt as ourCheckedAt,
  items as ourItems,
  labels as ourLabels,
  later as ourLater,
  locale as ourLocale,
  now as ourNow,
  timeZone as ourTimeZone,
  text,
} from "./panel-attention-data";
import { type How, momentOf, type Row, useQueue } from "./panel-attention-queue";
import { pretend, sampleNote } from "./panel-attention-sample";

export interface PanelAttentionProps
  extends Omit<ComponentPropsWithoutRef<"div">, "title" | "children"> {
  title?: ReactNode;
  /** In any order. Left out, the sample shows, but never while it loads or after an error. */
  items?: readonly Attention[];
  /** The page with all of them. */
  all?: { label: string; href: string } | null;
  /** How many rows show at once. */
  limit?: number;
  /** `refreshing` leaves the rows in place, and so does an error after a list that was there. */
  status?: "ready" | "loading" | "refreshing" | "error";
  /** Asks for the list again. The button works until a promise that this returns is settled. */
  onRetry?: () => unknown;
  /** When the list was last asked for: an ISO text with its zone. */
  checkedAt?: string | null;
  /**
   * Does the next step of a row. If the promise that it returns fails, or comes back with `{ ok: false }`,
   * the row stays and says so, in the words of a `message` if there is one. So do the three below.
   */
  onAct?: (id: string) => unknown;
  /** Puts a row off until a moment, an ISO text. Without it there is no "Remind me". */
  onLater?: (id: string, until: string) => unknown;
  /** Takes a row away for good. Without it there is no "Not a problem". */
  onDismiss?: (id: string) => unknown;
  /** Takes one of the three back. Without it there is no Undo. */
  onUndo?: (id: string, how: How) => unknown;
  later?: readonly Later[];
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
  /** The language of the times. */
  locale?: string;
  timeZone?: string;
  /** A clock that stands still, for the sample. `null` is the real one. */
  now?: string | null;
}

const none: readonly Attention[] = [];
/** What somebody has asked for is open until the answer comes. */
const isOpen = ({ deed, isGone }: Row) => !isGone && (!deed || deed.phase === "busy");
const tones = { now: "error", today: "warning", soon: "info" } as const;
/** New rows are counted aloud no more often than this, in milliseconds. */
const SAY_AGAIN = 60_000;
const untilNextWord = (last: number) => Math.max(0, last + SAY_AGAIN - Date.now());

/** The few things that somebody has to deal with, worst first, each with its next step. */
export function PanelAttention({
  title = text.title,
  items: givenItems,
  all = ourAll,
  limit = 5,
  status = "ready",
  onRetry,
  checkedAt = ourCheckedAt,
  onAct,
  onLater,
  onDismiss,
  onUndo,
  later = ourLater,
  headingLevel = 2,
  labels: ownLabels,
  locale = ourLocale,
  timeZone: givenZone = ourTimeZone,
  now: still = ourNow,
  className,
  ...props
}: PanelAttentionProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const isSample = givenItems === undefined && !onAct && !onLater && !onDismiss;
  const queue = useQueue(givenItems ?? (status === "ready" ? ourItems : none));
  const { rows, fresh, handled } = queue;
  const { announce, region } = useAnnounce();
  const listId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [touched, setTouched] = useState(false);

  // The server knows neither the time nor whose day it is, unless both are given.
  const now = useNow({ now: still, paused: still !== null });
  const zone = givenZone ?? (now === null ? null : localTimeZone());
  const timeOf = (moment: string) =>
    zone === null
      ? null
      : formatDate(toWallTime(moment, zone), {
          locale,
          parts: { hour: "numeric", minute: "2-digit" },
        });
  const dayAndTimeOf = (moment: string) => {
    const wall = toWallTime(moment, zone ?? localTimeZone());
    const isToday =
      now !== null && toWallTime(now, zone ?? localTimeZone()).slice(0, 10) === wall.slice(0, 10);
    return isToday
      ? (timeOf(moment) ?? "")
      : formatDate(wall, {
          locale,
          parts: { weekday: "long", hour: "numeric", minute: "2-digit" },
        });
  };

  let count = 0;
  const shown = rows.filter((row) => {
    if (!isOpen(row)) return row.deed !== undefined || count < limit;
    count++;
    return count <= limit;
  });
  const open = count;
  const hidden = Math.max(0, open - limit);
  /** By the time an answer comes the rows are others. */
  const latest = useRef({ shown, rows });
  useEffect(() => {
    latest.current = { shown, rows };
  });

  const saidAt = useRef(0);
  const freshCount = fresh.length;
  const sayFresh = labels.freshSaid;
  useEffect(() => {
    if (freshCount === 0) return;
    const wait = untilNextWord(saidAt.current);
    const timer = setTimeout(() => {
      saidAt.current = Date.now();
      announce(sayFresh(freshCount));
    }, wait);
    return () => clearTimeout(timer);
  }, [freshCount, sayFresh, announce]);

  /** Puts the focus on a row, and not on its button: a second press of Enter would do the next thing unread. */
  const focusRow = (key: string | undefined) => {
    const row = Array.from(list.current?.children ?? []).find(
      (one) => (one as HTMLElement).dataset.key === key,
    ) as HTMLElement | undefined;
    (row ?? heading.current)?.focus();
  };

  /** What has become of a row: a word, and a line where there is more to say. */
  const overOf = ({ deed, isGone }: Row) => {
    if (isGone) return { word: labels.over.gone, line: labels.gone };
    const how = deed?.how ?? "act";
    const until = deed?.until;
    return {
      word: labels.over[how],
      line: until ? labels.postponed(dayAndTimeOf(until)) : undefined,
    };
  };

  async function handle(row: Row, how: How, run: () => unknown, until?: string) {
    setTouched(true);
    // After a press on touch screens and in Safari the focus isn't on the button.
    const element = Array.from(list.current?.children ?? []).find(
      (one) => (one as HTMLElement).dataset.key === row.key,
    );
    const outcome = await queue.handle(row, how, run, labels.failed, until);
    if (!outcome.isDone) {
      if (outcome.problem) announce(outcome.problem);
      return;
    }
    const now = latest.current;
    const at = now.shown.findIndex(({ key }) => key === row.key);
    const next = [...now.shown.slice(at + 1), ...now.shown.slice(0, Math.max(at, 0))].find(
      (one) => !one.deed && !one.isGone,
    );
    const left = now.rows.filter((one) => one.key !== row.key && isOpen(one)).length;
    announce(labels.left(labels.over[how], left));
    const { activeElement } = document;
    // Whoever has gone on to something else meanwhile stays there.
    if (activeElement === document.body || element?.contains(activeElement)) focusRow(next?.key);
  }

  async function undo(row: Row) {
    const run = () => (onUndo ?? pretend)(row.item.id, row.deed?.how ?? "act");
    const from = document.activeElement;
    const outcome = await queue.undo(row, run, labels.notUndone);
    const said = outcome.isDone ? labels.back : outcome.problem;
    if (said) announce(said);
    if (!outcome.isDone) return;
    // The button is gone by then. Whoever has gone on to something else meanwhile stays there.
    const isWaiting = document.activeElement === from;
    requestAnimationFrame(() => {
      if (isWaiting || document.activeElement === document.body) focusRow(row.key);
    });
  }

  const mayUndo = isSample || Boolean(onUndo);
  const doLater = onLater ?? (isSample ? pretend : undefined);
  const doDismiss = onDismiss ?? (isSample ? pretend : undefined);
  const doAct = onAct ?? (isSample ? pretend : undefined);
  const checked = checkedAt === null ? null : timeOf(checkedAt);
  const Heading = `h${headingLevel}` as "h2";
  const isFirstLoad = status === "loading" && rows.length === 0;

  return (
    <div
      {...props}
      className={cn(
        // Alone on a page it has room around it. In a Dashboard that has it already.
        "@container/panel w-full min-w-0 p-4 text-foreground in-data-[slot=dashboard]:p-0 @2xl/panel:p-6",
        className,
      )}
    >
      <Card className="gap-3">
        <CardHeader className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex min-w-0 items-center gap-2">
            <CardTitle
              render={
                <Heading
                  ref={heading}
                  tabIndex={-1}
                  className="rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                />
              }
              id={`${listId}-title`}
            >
              {title}
            </CardTitle>
            {open > 0 && (
              <Badge variant="secondary">
                <span aria-hidden="true" suppressHydrationWarning>
                  {new Intl.NumberFormat(locale).format(open)}
                </span>
                <span className="sr-only">{labels.open(open)}</span>
              </Badge>
            )}
          </div>
          {(all || fresh.length > 0) && (
            <CardAction className="flex min-w-0 items-center gap-3">
              {fresh.length > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    queue.takeFresh();
                    heading.current?.focus();
                  }}
                >
                  {labels.fresh(fresh.length)}
                </Button>
              )}
              {all && (
                <Link href={all.href} className="text-sm">
                  {all.label}
                </Link>
              )}
            </CardAction>
          )}
        </CardHeader>
        <CardContent>
          <LoadState
            status={status === "error" ? "error" : isFirstLoad ? "pending" : "success"}
            refetching={status === "refreshing" || status === "loading"}
            isEmpty={rows.length === 0}
            label={typeof title === "string" ? title : text.title}
            labels={{
              loaded: () => labels.loaded,
              empty: () => labels.nothing,
              error: () => labels.notChecked,
              reason: checked ? labels.checked(checked) : "",
              stale: () => labels.old(checked),
              retry: labels.retry,
            }}
            onRetry={onRetry}
            locale={locale}
            size="sm"
          >
            <LoadStateLoading>
              <Shapes label={labels.loading} />
            </LoadStateLoading>
            <LoadStateEmpty>
              <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 py-1 text-sm">
                <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0 text-success" />
                <span className="min-w-0 font-medium">{labels.nothing}</span>
                {checked && (
                  <span className="text-muted-foreground" suppressHydrationWarning>
                    {labels.checked(checked)}
                  </span>
                )}
              </p>
            </LoadStateEmpty>
            <LoadStateError>
              {({ retry, retrying }) => (
                <EmptyState size="sm">
                  <EmptyStateMedia variant="bare">
                    <CircleAlertIcon className="text-destructive" />
                  </EmptyStateMedia>
                  <EmptyStateTitle render={<p />}>{labels.notChecked}</EmptyStateTitle>
                  {checked && (
                    <EmptyStateDescription suppressHydrationWarning>
                      {labels.checked(checked)}
                    </EmptyStateDescription>
                  )}
                  {onRetry && (
                    <EmptyStateActions>
                      <Button variant="outline" size="sm" loading={retrying} onClick={retry}>
                        {labels.retry}
                      </Button>
                    </EmptyStateActions>
                  )}
                </EmptyState>
              )}
            </LoadStateError>
            <ul
              ref={list}
              // Safari takes a list without bullets for none.
              // biome-ignore lint/a11y/noRedundantRoles: see above
              role="list"
              aria-labelledby={`${listId}-title`}
              className="-mx-2 list-none"
              onPointerEnter={(event) =>
                event.pointerType === "mouse" && queue.hold("pointer", true)
              }
              onPointerLeave={() => queue.hold("pointer", false)}
            >
              {shown.map((row) => (
                <li
                  key={row.key}
                  data-key={row.key}
                  tabIndex={-1}
                  className="border-border px-2 py-3 not-first:border-t focus-visible:rounded-md focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:-outline-offset-3 focus-visible:outline-ring"
                >
                  <RowContent
                    row={row}
                    labels={labels}
                    over={overOf(row)}
                    since={
                      now === null
                        ? formatDate(row.item.since.slice(0, 10), { locale, dateStyle: "medium" })
                        : formatRelativeTime(row.item.since, {
                            now,
                            locale,
                            timeZone: zone ?? "UTC",
                          })
                    }
                    later={doLater ? later : []}
                    onAct={doAct && (() => handle(row, "act", () => doAct(row.item.id)))}
                    onLater={(choice) => {
                      const until = momentOf(choice, now ?? Date.now(), zone ?? localTimeZone());
                      void handle(row, "later", () => doLater?.(row.item.id, until), until);
                    }}
                    onDismiss={
                      doDismiss && (() => handle(row, "dismiss", () => doDismiss(row.item.id)))
                    }
                    onUndo={mayUndo ? () => undo(row) : undefined}
                    onHold={(isHeld) => queue.hold("focus", isHeld)}
                  />
                </li>
              ))}
            </ul>
          </LoadState>
        </CardContent>
        {(hidden > 0 || handled.length > 0 || (isSample && touched)) && (
          <CardFooter className="flex-col items-stretch gap-2 text-sm">
            {hidden > 0 &&
              (all ? (
                <Link href={all.href} className="self-start">
                  {labels.more(hidden)}
                </Link>
              ) : (
                <span className="text-muted-foreground">{labels.more(hidden)}</span>
              ))}
            {handled.length > 0 && (
              <Collapsible>
                <Unfold>{labels.handled(handled.length)}</Unfold>
                <CollapsibleContent>
                  <ul
                    // biome-ignore lint/a11y/noRedundantRoles: see above
                    role="list"
                    className="list-none pt-1"
                  >
                    {handled.map((row) => (
                      <li
                        key={row.key}
                        className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-1.5"
                      >
                        <span className="min-w-0 grow basis-48">
                          {row.item.title}
                          <span className="block text-muted-foreground">
                            {overOf(row).line ?? overOf(row).word}
                          </span>
                          {row.problem && <InlineMessage tone="error">{row.problem}</InlineMessage>}
                        </span>
                        {mayUndo && (
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={labels.undoOf(row.item.title)}
                            loading={row.deed?.phase === "undoing"}
                            onClick={() => undo(row)}
                          >
                            {labels.undo}
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                </CollapsibleContent>
              </Collapsible>
            )}
            {isSample && touched && <p className="text-muted-foreground">{sampleNote}</p>}
          </CardFooter>
        )}
      </Card>
      {region}
    </div>
  );
}

/** The button of something that unfolds below it. */
function Unfold({ children }: { children: ReactNode }) {
  return (
    <CollapsibleTrigger className="group -mx-1 flex min-h-8 min-w-0 max-w-full cursor-(--glowyx-cursor-action,pointer) items-center gap-1 rounded-sm px-1 text-start text-muted-foreground text-sm hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring">
      <span className="min-w-0">{children}</span>
      <ChevronDownIcon
        aria-hidden="true"
        className="size-4 shrink-0 transition-transform group-data-panel-open:rotate-180 motion-reduce:transition-none"
      />
    </CollapsibleTrigger>
  );
}

interface RowContentProps {
  row: Row;
  labels: typeof ourLabels;
  /** What has become of it. */
  over: { word: string; line?: string | undefined };
  since: string;
  later: readonly Later[];
  onAct: (() => unknown) | undefined;
  onLater: (choice: Later) => void;
  onDismiss: (() => unknown) | undefined;
  onUndo: (() => unknown) | undefined;
  onHold: (isHeld: boolean) => void;
}

/** On a phone the urgency stands above the sentence and the button takes the whole width below it. */
function RowContent({
  row: { item, deed, problem, isGone },
  labels,
  over,
  since,
  later,
  onAct,
  onLater,
  onDismiss,
  onUndo,
  onHold,
}: RowContentProps) {
  const { title, detail, urgency, href, action, blocked, objects } = item;
  const isOver = isGone || deed?.phase === "done" || deed?.phase === "undoing";
  const hasMenu = !isOver && (later.length > 0 || onDismiss);
  // It has been asked for something, and nobody knows yet what becomes of it.
  const isBusy = deed?.phase === "busy";
  const button =
    "@max-2xl/panel:w-full h-auto min-h-8 max-w-full whitespace-normal py-1 text-center wrap-anywhere @max-2xl/panel:min-h-11";
  return (
    <div className="wrap-break-word grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 text-sm @2xl/panel:grid-cols-[4.5rem_minmax(0,1fr)_auto_2rem] @2xl/panel:gap-x-4">
      <p className="flex min-h-8 min-w-0 items-center">
        {isOver ? (
          <Status tone="success" variant="icon" size="sm">
            {over.word}
          </Status>
        ) : (
          <Status tone={tones[urgency]} variant="icon" size="sm">
            {labels.urgency[urgency]}
          </Status>
        )}
      </p>
      <div className="col-span-full min-w-0 self-center @2xl/panel:col-span-1 @2xl/panel:min-h-8 @2xl/panel:pt-1.5">
        <p className={cn("min-w-0 text-pretty font-medium", isOver && "text-muted-foreground")}>
          {href && !isOver ? (
            <Link
              href={href}
              variant="quiet"
              className="text-foreground underline decoration-foreground/25"
            >
              {title}
            </Link>
          ) : (
            title
          )}
        </p>
        <p
          className="min-w-0 text-muted-foreground first-letter:uppercase"
          // The server and the browser may write the time differently.
          suppressHydrationWarning
        >
          {(isOver && over.line) || (
            <>
              {detail && (
                <>
                  {detail} <span aria-hidden="true">·</span>{" "}
                </>
              )}
              {since}
            </>
          )}
        </p>
        {objects && objects.length > 0 && !isOver && (
          <Collapsible>
            <Unfold>{labels.objects(objects.length)}</Unfold>
            <CollapsibleContent>
              <ul
                // biome-ignore lint/a11y/noRedundantRoles: see above
                role="list"
                className="flex list-none flex-wrap gap-x-4 gap-y-1 py-1"
              >
                {objects.map((one) => (
                  <li key={one.label} className="min-w-0">
                    {one.href ? <Link href={one.href}>{one.label}</Link> : one.label}
                  </li>
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        )}
        {problem && (
          <InlineMessage tone="error" className="mt-1">
            {problem}
          </InlineMessage>
        )}
      </div>
      <div className="col-span-full mt-1 min-w-0 max-w-full empty:hidden @2xl/panel:mt-0 @2xl/panel:block @2xl/panel:col-span-1 @2xl/panel:max-w-56 @2xl/panel:justify-self-end">
        {isOver ? (
          deed &&
          onUndo && (
            <Button
              variant="outline"
              size="sm"
              aria-label={labels.undoOf(title)}
              loading={deed.phase === "undoing"}
              onClick={onUndo}
              onFocus={() => onHold(true)}
              onBlur={() => onHold(false)}
              className={button}
            >
              {labels.undo}
            </Button>
          )
        ) : blocked ? (
          <p className="flex min-w-0 items-start gap-1.5 text-muted-foreground @2xl/panel:pt-1.5">
            <LockIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span className="min-w-0">{blocked}</span>
          </p>
        ) : action?.href ? (
          <a
            href={action.href}
            aria-label={action.name}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), button)}
          >
            {action.label}
          </a>
        ) : (
          action &&
          onAct && (
            <Button
              variant={urgency === "now" ? "default" : "outline"}
              size="sm"
              aria-label={action.name}
              loading={deed?.phase === "busy" && deed.how === "act"}
              onClick={onAct}
              className={button}
            >
              {action.label}
            </Button>
          )
        )}
      </div>
      {hasMenu && (
        <Menu>
          <MenuTrigger
            render={
              <IconButton
                label={labels.options(title)}
                size="sm"
                className="-me-2 col-start-2 row-start-1 @2xl/panel:col-start-4"
              >
                <EllipsisIcon />
              </IconButton>
            }
          />
          <MenuContent align="end">
            {later.length > 0 && (
              <MenuGroup>
                <MenuGroupLabel>{labels.remind}</MenuGroupLabel>
                {later.map((choice) => (
                  <MenuItem key={choice.id} disabled={isBusy} onClick={() => onLater(choice)}>
                    {choice.label}
                  </MenuItem>
                ))}
              </MenuGroup>
            )}
            {later.length > 0 && onDismiss && <MenuSeparator />}
            {onDismiss && (
              <MenuItem disabled={isBusy} onClick={onDismiss}>
                {labels.dismiss}
              </MenuItem>
            )}
          </MenuContent>
        </Menu>
      )}
    </div>
  );
}

/** Three rows as high as real ones. */
function Shapes({ label }: { label: string }) {
  return (
    <div>
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map((at) => (
        <div
          key={at}
          aria-hidden="true"
          className="grid grid-cols-1 gap-x-4 gap-y-1 border-border py-3 not-first:border-t @2xl/panel:grid-cols-[4.5rem_minmax(0,1fr)_9rem_2rem]"
        >
          <span className="flex h-8 items-center">
            <Skeleton className="h-4 w-14" />
          </span>
          <span className="flex h-11 flex-col justify-center gap-2">
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="h-3.5 w-2/5" />
          </span>
          <Skeleton className="h-11 w-full @2xl/panel:h-8" />
        </div>
      ))}
    </div>
  );
}
