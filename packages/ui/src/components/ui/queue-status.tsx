"use client";

import { cn } from "cn";
import {
  CircleCheckIcon,
  CircleSlashIcon,
  ClockAlertIcon,
  ClockIcon,
  UserXIcon,
} from "lucide-react";
import { type FocusEvent, forwardRef, useRef, useState } from "react";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { runsScript } from "../../lib/script-address.js";

export interface QueueState {
  id: string;
  label: string;
  waiting: number;
  /** Since when the first one waits. */
  longest?: string | number | Date | null | undefined;
  /** The longest anybody should wait, in minutes. */
  target?: number | undefined;
  agents: { free: number; busy: number; away: number };
}

export type QueueLevel = "nobody" | "over" | "near" | "calm" | "closed";

export interface QueueStatusLabels {
  /** Default "12 waiting". */
  waiting: (count: number, text: string) => string;
  /** Default "the first for 8 minutes". */
  first: (minutes: number, text: string) => string;
  /** Default "target 5". */
  target: (text: string) => string;
  /** Default "2 free". */
  free: (text: string) => string;
  /** The word of a state. Default "Nobody free", "Over target", "Near target", "Calm" and "Closed". */
  level: (level: QueueLevel) => string;
  /** Default "Nobody waits". */
  nobodyWaits: string;
  /** Names the list. Default "Queues". */
  list: string;
  /** Default "No news for 4 min". */
  stale: (text: string) => string;
}

export interface QueueStatusOwnProps {
  queues: readonly QueueState[];
  /** The worst first, or as the data come. Default `"worst"`. */
  sort?: "worst" | "data" | undefined;
  /** Makes each queue a link. */
  getHref?: ((id: string) => string) | undefined;
  /** Makes each queue a button. */
  onQueueClick?: ((id: string) => void) | undefined;
  /** When the data came. */
  updatedAt?: string | number | Date | undefined;
  /** Milliseconds after which the data look old. Default `120000`. */
  staleAfter?: number | undefined;
  /** Default `"list"`. */
  layout?: "list" | "tiles" | undefined;
  /** `lg` is for a wall. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The time on the server, for its HTML. After that the reader's clock counts. */
  now?: string | number | Date | undefined;
  /** Its words, for another language. */
  labels?: Partial<QueueStatusLabels> | undefined;
}

export type QueueStatusProps = QueueStatusOwnProps &
  Omit<PartProps<"div">, keyof QueueStatusOwnProps | "children">;

const words = {
  nobody: "Nobody free",
  over: "Over target",
  near: "Near target",
  calm: "Calm",
  closed: "Closed",
};
const defaults: QueueStatusLabels = {
  waiting: (_, text) => `${text} waiting`,
  first: (minutes, text) => `the first for ${text} ${minutes === 1 ? "minute" : "minutes"}`,
  target: (text) => `target ${text}`,
  free: (text) => `${text} free`,
  level: (level) => words[level],
  nobodyWaits: "Nobody waits",
  list: "Queues",
  stale: (text) => `No news for ${text} min`,
};

const rank = { nobody: 0, over: 1, near: 2, calm: 3, closed: 4 };
const icons = {
  nobody: UserXIcon,
  over: ClockAlertIcon,
  near: ClockIcon,
  calm: CircleCheckIcon,
  closed: CircleSlashIcon,
};
const colors = {
  nobody: "text-destructive",
  over: "text-destructive",
  near: "text-warning",
  calm: "text-success",
  closed: "text-muted-foreground",
};
const sizes = { sm: "p-2 text-sm", md: "p-3 text-sm", lg: "p-5 text-2xl" };

function read({ longest, target, waiting, agents }: QueueState, now: number | null) {
  const minutes =
    waiting > 0 && longest != null && now !== null
      ? Math.max(0, Math.floor((now - new Date(longest).getTime()) / 60_000))
      : null;
  const level: QueueLevel =
    waiting > 0 && agents.free === 0
      ? "nobody"
      : agents.free + agents.busy + agents.away === 0
        ? "closed"
        : minutes !== null && target !== undefined && minutes > target
          ? "over"
          : minutes !== null && target !== undefined && minutes >= target * 0.8
            ? "near"
            : "calm";
  return { minutes, level };
}

/** How many wait, how long the first has waited against its target, and who is free. */
export const QueueStatus = forwardRef<HTMLElement, QueueStatusProps>(function QueueStatus(
  {
    queues,
    sort = "worst",
    getHref,
    onQueueClick,
    updatedAt,
    staleAfter = 120_000,
    layout = "list",
    size = "md",
    locale,
    now,
    labels,
    className,
    ...props
  },
  ref,
) {
  const say = { ...defaults, ...labels };
  const count = new Intl.NumberFormat(useFormatLocale(locale));
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs(root, ref);
  useFocusHandover(
    root,
    queues.map(({ id }) => id).join(),
    () => root.current?.querySelector<HTMLElement>("a, button") ?? root.current,
  );
  // One clock for all the rows.
  const clock = useNow({ every: "second", now });
  const [kept, setKept] = useState<{ order: readonly string[]; at: number }>({ order: [], at: 0 });
  const [busy, setBusy] = useState({ pointer: false, focus: false });

  const rows = queues.map((queue) => ({ queue, ...read(queue, clock) }));
  const worst = [...rows].sort(
    (a, b) => rank[a.level] - rank[b.level] || (b.minutes ?? -1) - (a.minutes ?? -1),
  );
  // Sorted anew at most every ten seconds, and never under a pointer or the focus.
  const same =
    kept.order.length === queues.length && queues.every(({ id }) => kept.order.includes(id));
  if (sort === "worst" && !busy.pointer && !busy.focus) {
    const order = worst.map(({ queue }) => queue.id);
    if (!same || (order.join() !== kept.order.join() && (clock ?? 0) - kept.at >= 10_000)) {
      setKept({ order, at: clock ?? 0 });
    }
  }
  if (sort === "worst") {
    // One that has just come goes to the end while the order is held.
    const { order } = kept;
    const place = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
    rows.sort((a, b) => place(a.queue.id) - place(b.queue.id));
  }
  const old = clock !== null && updatedAt !== undefined ? clock - new Date(updatedAt).getTime() : 0;
  const stale = old > staleAfter;

  return usePart(
    "div",
    "queue-status",
    cn("wrap-anywhere flex w-full min-w-0 flex-col gap-2 text-foreground", className),
    {
      ...props,
      children: (
        <>
          {stale && (
            <p
              data-slot="queue-status-stale"
              className="m-0 font-medium text-sm"
              suppressHydrationWarning
            >
              {say.stale(count.format(Math.floor(old / 60_000)))}
            </p>
          )}
          <ul
            data-slot="queue-status-list"
            aria-label={say.list}
            className={cn(
              "m-0 min-w-0 list-none gap-2 p-0",
              layout === "tiles"
                ? "grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))]"
                : "flex flex-col",
              stale && "text-muted-foreground",
            )}
          >
            {rows.map(({ queue, minutes, level }) => {
              const Icon = icons[level];
              const address = getHref?.(queue.id);
              const href = runsScript(address) ? undefined : address;
              const Tag = href !== undefined ? "a" : onQueueClick ? "button" : "div";
              return (
                <li
                  data-slot="queue-status-item"
                  key={queue.id}
                  data-level={level}
                  className="flex min-w-0"
                >
                  <Tag
                    data-slot="queue-status-row"
                    href={href}
                    type={Tag === "button" ? "button" : undefined}
                    onClick={onQueueClick && (() => onQueueClick(queue.id))}
                    className={cn(
                      "flex min-h-6 w-full min-w-0 gap-x-3 gap-y-1 rounded-lg border border-border bg-card text-start tabular-nums focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
                      layout === "tiles" ? "flex-col items-start" : "flex-wrap items-center",
                      sizes[size],
                    )}
                  >
                    <strong data-slot="queue-status-name" className="min-w-0 flex-auto">
                      <bdi>{queue.label}</bdi>
                    </strong>
                    <span
                      data-slot="queue-status-facts"
                      className="min-w-0"
                      suppressHydrationWarning
                    >
                      <span data-slot="queue-status-comma" className="sr-only">
                        ,{" "}
                      </span>
                      {[
                        queue.waiting === 0
                          ? say.nobodyWaits
                          : say.waiting(queue.waiting, count.format(queue.waiting)),
                        minutes !== null && say.first(minutes, count.format(minutes)),
                        queue.target !== undefined && say.target(count.format(queue.target)),
                        say.free(count.format(queue.agents.free)),
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                    <span
                      data-slot="queue-status-level"
                      className="inline-flex items-center gap-1 font-medium"
                    >
                      <span data-slot="queue-status-comma" className="sr-only">
                        ,{" "}
                      </span>
                      <Icon
                        data-slot="queue-status-icon"
                        aria-hidden="true"
                        className={cn(
                          "size-[1em] shrink-0",
                          stale ? "text-muted-foreground" : colors[level],
                        )}
                      />
                      {say.level(level)}
                    </span>
                  </Tag>
                </li>
              );
            })}
          </ul>
        </>
      ),
    },
    merged,
    {
      "data-size": size,
      "data-layout": layout,
      tabIndex: -1,
      onPointerEnter: () => setBusy((last) => ({ ...last, pointer: true })),
      onPointerLeave: () => setBusy((last) => ({ ...last, pointer: false })),
      onFocus: () => setBusy((last) => ({ ...last, focus: true })),
      onBlur: ({ currentTarget, relatedTarget }: FocusEvent) => {
        if (!currentTarget.contains(relatedTarget)) setBusy((last) => ({ ...last, focus: false }));
      },
    },
  );
});
