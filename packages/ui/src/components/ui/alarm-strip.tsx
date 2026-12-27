"use client";

import { cn } from "cn";
import {
  CircleAlertIcon,
  CircleCheckIcon,
  OctagonAlertIcon,
  TriangleAlertIcon,
} from "lucide-react";
import {
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { runsScript } from "../../lib/script-address.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { RelativeTime } from "./relative-time.js";

export interface Alarm {
  id: string;
  title: string;
  severity: "critical" | "high" | "low";
  since: string | number | Date;
  /** What raised it. */
  source?: string | undefined;
  /** Who has seen it. */
  seenBy?: string | undefined;
  /** When its cause ended. */
  endedAt?: string | number | Date | undefined;
  href?: string | undefined;
}

const grave = { critical: 0, high: 1, low: 2 };
const at = (value: string | number | Date) => new Date(value).getTime();

/** Unseen before seen, graver first, then older first. */
export function orderAlarms<A extends Alarm>(alarms: readonly A[]): A[] {
  return [...alarms].sort(
    (a, b) =>
      Number(a.seenBy !== undefined) - Number(b.seenBy !== undefined) ||
      grave[a.severity] - grave[b.severity] ||
      at(a.since) - at(b.since),
  );
}

export interface AlarmStripLabels {
  /** Names the region. Default "Alarms". */
  region: string;
  /** The words of the severities. Default "Critical", "High" and "Low". */
  severity: (severity: Alarm["severity"]) => string;
  /** Default "and 3 more". */
  more: (count: string) => string;
  /** Default "Seen". */
  seen: string;
  /** Default "Seen by Ana". */
  seenBy: (name: string) => string;
  /** Default "Pump 2 is fine again". */
  fine: (title: string) => string;
  /** Default "Critical: Pump 2 stopped". */
  said: (severity: string, title: string) => string;
  /** Several at once. Default "12 new alarms". */
  news: (count: string) => string;
  /** One that comes and goes. Default "5 times in 10 min". */
  again: (count: string) => string;
  /** Default "No alarms". */
  calm: string;
  /** Default "No news for 4 min". */
  stale: (minutes: string) => string;
  /** Default "That didn't work. Try again.". */
  failed: string;
}

export interface AlarmStripOwnProps {
  alarms: readonly Alarm[];
  /** Says "seen". A promise makes the button load. Without it there is no button. */
  onSeen?: ((ids: string[]) => unknown) | undefined;
  /** Opens an alarm from its title. */
  onOpen?: ((id: string) => void) | undefined;
  /** Milliseconds for which an ended alarm still shows. Default `10000`. */
  keepEnded?: number | undefined;
  /** Stays at the top while the page scrolls. Default `true`. */
  sticky?: boolean | undefined;
  /**
   * Called once for each new unseen alarm, such as to play a sound. One that comes back within ten
   * minutes is counted, and not called again.
   */
  onAlarm?: ((alarm: Alarm) => void) | undefined;
  /** Shows a calm line when there is none. Default `false`. */
  showCalm?: boolean | undefined;
  /** When the data came. */
  updatedAt?: string | number | Date | undefined;
  /** Milliseconds after which the data look old. Default `120000`. */
  staleAfter?: number | undefined;
  /** Default `"md"`. */
  size?: "md" | "lg" | undefined;
  /** The language of times and numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The time zone of the times. Default: the visitor's. */
  timeZone?: string | undefined;
  /** The time on the server, for its HTML. After that the reader's clock counts. */
  now?: string | number | Date | undefined;
  /** Its words, for another language. */
  labels?: Partial<AlarmStripLabels> | undefined;
}

export type AlarmStripProps = AlarmStripOwnProps &
  Omit<PartProps<"div">, keyof AlarmStripOwnProps | "children">;

const words = { critical: "Critical", high: "High", low: "Low" };
const defaults: AlarmStripLabels = {
  region: "Alarms",
  severity: (severity) => words[severity],
  more: (count) => `and ${count} more`,
  seen: "Seen",
  seenBy: (name) => `Seen by ${name}`,
  fine: (title) => `${title} is fine again`,
  said: (severity, title) => `${severity}: ${title}`,
  news: (count) => `${count} new alarms`,
  again: (count) => `${count} times in 10 min`,
  calm: "No alarms",
  stale: (minutes) => `No news for ${minutes} min`,
  failed: "That didn’t work. Try again.",
};

const icons = { critical: OctagonAlertIcon, high: TriangleAlertIcon, low: CircleAlertIcon };
const colors = { critical: "text-destructive", high: "text-warning", low: "text-info" };
/** One that comes back within this time is the same one. */
const AGAIN = 600_000;
const edges = { critical: "border-destructive", high: "border-warning", low: "border-info" };

/**
 * The gravest open alarm, always in sight until somebody says "seen", with how many more there are.
 * It can't be closed while the cause lasts.
 */
export const AlarmStrip = forwardRef<HTMLElement, AlarmStripProps>(function AlarmStrip(
  {
    alarms,
    onSeen,
    onOpen,
    keepEnded = 10_000,
    sticky = true,
    onAlarm,
    showCalm = false,
    updatedAt,
    staleAfter = 120_000,
    size = "md",
    locale,
    timeZone,
    now,
    labels,
    className,
    ...props
  },
  forwardedRef,
) {
  const say = { ...defaults, ...labels };
  const count = new Intl.NumberFormat(useFormatLocale(locale));
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const clock = useNow({ every: "second", now });

  const active = alarms.filter((alarm) => alarm.endedAt === undefined);
  const ended = alarms.filter(
    ({ endedAt }) => endedAt !== undefined && clock !== null && clock - at(endedAt) < keepEnded,
  );
  // The order is held while somebody points at it or is in it, so that "Seen" is pressed for the one
  // that was read. When that one is seen or has ended, the gravest comes up.
  const [held, setHeld] = useState<readonly string[] | null>(null);
  const natural = orderAlarms(active);
  const gravest = natural[0];
  const ids = natural.map(({ id }) => id);
  const holds = held !== null && natural.some((one) => one.id === held[0] && !one.seenBy);
  if (held && gravest && !holds && gravest.id !== held[0]) setHeld(ids);
  const place = (id: string) => (held?.includes(id) ? held.indexOf(id) : ids.length);
  const ordered = holds ? [...natural].sort((a, b) => place(a.id) - place(b.id)) : natural;
  const top = ordered[0] ?? ended[0];
  const waits = gravest && gravest !== top ? gravest : null;
  const hold = () => setHeld((last) => last ?? ids);

  const { announce, region } = useAnnounce({ delay: 100 });
  const { announce: interrupt, region: alert } = useAnnounce({
    delay: 100,
    politeness: "assertive",
  });
  const open = useRef(new Set<string>());
  const comings = useRef(new Map<string, number[]>());
  const raised = useStableCallback((alarm: Alarm) => onAlarm?.(alarm));
  useEffect(() => {
    const time = clock ?? Date.now();
    const fresh: Alarm[] = [];
    for (const alarm of active) {
      if (open.current.has(alarm.id)) continue;
      const list = (comings.current.get(alarm.id) ?? []).filter((one) => time - one < AGAIN);
      comings.current.set(alarm.id, [...list, time]);
      if (list.length === 0 && alarm.seenBy === undefined) fresh.push(alarm);
    }
    const before = open.current;
    open.current = new Set(active.map(({ id }) => id));
    const over = ended.filter(({ id }) => before.has(id));
    if (over.length) announce(over.map(({ title }) => say.fine(title)).join(". "));
    for (const alarm of fresh) raised(alarm);
    const first = orderAlarms(fresh)[0];
    if (!first) return;
    interrupt(
      fresh.length > 1
        ? say.news(count.format(fresh.length))
        : say.said(say.severity(first.severity), first.title),
    );
  });

  const [asked, setAsked] = useState<string | null>(null);
  const action = useAsyncAction(
    async (_, id: string) => {
      setAsked(id);
      await onSeen?.([id]);
    },
    { failedMessage: say.failed },
  );
  // What had the focus may be any of them.
  useFocusHandover(
    root,
    ordered.map(({ id, seenBy }) => `${id} ${seenBy}`).join(),
    () => root.current,
  );

  const times = ((top && comings.current.get(top.id)) ?? []).filter(
    (one) => clock !== null && clock - one < AGAIN,
  ).length;
  const old = clock !== null && updatedAt !== undefined ? clock - at(updatedAt) : 0;
  const stale = old > staleAfter;
  const calm = top === undefined || top.endedAt !== undefined || top.seenBy !== undefined;
  const Icon = top ? (top.endedAt !== undefined ? CircleCheckIcon : icons[top.severity]) : null;

  const title = (alarm: Alarm) => {
    const text = <bdi>{alarm.title}</bdi>;
    const href = runsScript(alarm.href) ? undefined : alarm.href;
    if (!href && !onOpen) return text;
    const same = {
      "data-slot": "alarm-strip-title",
      className:
        "rounded-sm text-start underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      onClick: () => onOpen?.(alarm.id),
    };
    return href ? (
      <a {...same} href={href}>
        {text}
      </a>
    ) : (
      <button {...same} type="button">
        {text}
      </button>
    );
  };

  const shown = top !== undefined || showCalm || stale;
  return usePart(
    "div",
    "alarm-strip",
    cn(
      "wrap-anywhere min-w-0 text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      shown && "flex w-full flex-col gap-2 rounded-lg border-2 bg-card",
      shown && (size === "lg" ? "p-4 text-base" : "px-3 py-2 text-sm"),
      shown && (top && top.endedAt === undefined ? edges[top.severity] : "border-border"),
      shown && sticky && "sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] z-30",
      className,
    ),
    {
      ...props,
      children: (
        <>
          {region}
          {alert}
          {!top && showCalm && <span data-slot="alarm-strip-calm">{say.calm}</span>}
          {top && Icon && (
            <div
              data-slot="alarm-strip-top"
              className={cn(
                "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2",
                stale && "text-muted-foreground",
              )}
            >
              <Icon
                data-slot="alarm-strip-mark"
                aria-hidden="true"
                className={cn(
                  "size-5 shrink-0",
                  top.endedAt === undefined ? colors[top.severity] : "text-success",
                  !calm &&
                    top.severity === "critical" &&
                    "animate-pulse motion-reduce:animate-none",
                )}
              />
              <span data-slot="alarm-strip-text" className="min-w-0 flex-1 basis-40">
                {top.endedAt !== undefined ? (
                  say.fine(top.title)
                ) : (
                  <>
                    <strong data-slot="alarm-strip-severity">{say.severity(top.severity)}: </strong>
                    {title(top)}
                  </>
                )}
                <span data-slot="alarm-strip-detail" className="block text-muted-foreground">
                  {top.source && (
                    <>
                      <bdi>{top.source}</bdi> ·{" "}
                    </>
                  )}
                  <RelativeTime value={top.since} locale={locale} timeZone={timeZone} now={now} />
                  {top.seenBy && ` · ${say.seenBy(top.seenBy)}`}
                  {times > 1 && ` · ${say.again(count.format(times))}`}
                </span>
              </span>
              {onSeen && !calm && (
                <Button
                  size="sm"
                  data-seen=""
                  loading={action.pending}
                  // The next one stands in its place at once. A double press or a held key is for one.
                  onClick={(event: MouseEvent) => event.detail < 2 && action.run(top.id)}
                  onKeyDown={(event: KeyboardEvent) => event.repeat && event.preventDefault()}
                >
                  {say.seen}
                </Button>
              )}
            </div>
          )}
          {waits && (
            <span data-slot="alarm-strip-waits" className="font-medium">
              {say.said(say.severity(waits.severity), waits.title)}
            </span>
          )}
          {action.error != null && asked === top?.id && (
            <p data-slot="alarm-strip-failed" role="alert" className="m-0 text-destructive">
              {(action.error instanceof Error && action.error.message) || say.failed}
            </p>
          )}
          {stale && (
            <span data-slot="alarm-strip-stale" className="font-medium" suppressHydrationWarning>
              {say.stale(count.format(Math.floor(old / 60_000)))}
            </span>
          )}
          {ordered.length > 1 && (
            <Collapsible>
              <CollapsibleTrigger
                className="inline-flex min-h-6 items-center rounded-sm underline underline-offset-4"
                suppressHydrationWarning
              >
                {say.more(count.format(ordered.length - 1))}
              </CollapsibleTrigger>
              <CollapsibleContent>
                <ul
                  data-slot="alarm-strip-list"
                  className="m-0 flex max-h-64 list-none flex-col gap-1 overflow-y-auto p-0"
                >
                  {ordered.slice(1).map((alarm) => {
                    const Mark = icons[alarm.severity];
                    return (
                      <li
                        data-slot="alarm-strip-item"
                        key={alarm.id}
                        className="flex min-h-6 min-w-0 items-center gap-2"
                      >
                        <Mark
                          data-slot="alarm-strip-mark"
                          aria-hidden="true"
                          className={cn("size-4 shrink-0", colors[alarm.severity])}
                        />
                        <span data-slot="alarm-strip-text" className="min-w-0">
                          {say.severity(alarm.severity)}: {title(alarm)}
                          {alarm.seenBy && ` · ${say.seenBy(alarm.seenBy)}`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </CollapsibleContent>
            </Collapsible>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      role: "region",
      "aria-label": say.region,
      tabIndex: -1,
      onPointerEnter: hold,
      onPointerLeave: () => !root.current?.matches(":focus-within") && setHeld(null),
      onFocus: hold,
      onBlur: ({ relatedTarget }: FocusEvent) => {
        const element = root.current;
        if (!element?.contains(relatedTarget) && !element?.matches(":hover")) setHeld(null);
      },
      "data-size": size,
      "data-state": !top ? "calm" : calm ? "seen" : "unseen",
    },
  );
});
