"use client";

import { cn } from "cn";
import {
  Button,
  isPlainDate,
  NativeSelect,
  NumberField,
  useAnnounce,
  usePointerDrag,
  useStableCallback,
} from "glowyx-ui";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type AlertRule,
  type Choice,
  type Figure,
  defaultValue as ourDefault,
  figure as ourFigure,
  labels as ourLabels,
  locale as ourLocale,
  people as ourPeople,
  timeZone as ourTimeZone,
  ways as ourWays,
  type RuleActions,
  text,
} from "./panel-alert-rule-data";
import {
  backOf,
  digitsOf,
  handyStep,
  inOrder,
  snap,
  stepOf,
  wouldRing,
} from "./panel-alert-rule-math";
import { sampleActions } from "./panel-alert-rule-sample";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
/** After so long without an answer people can try again. */
const PATIENCE = 30_000;
/** So many points at most are drawn: a highest and a lowest one for each part of the width. */
const DRAWN = 600;

export interface PanelAlertRuleProps
  extends Omit<ComponentPropsWithoutRef<"section">, "title" | "defaultValue" | "onChange"> {
  title?: ReactNode;
  figure?: Figure | undefined;
  value?: AlertRule | undefined;
  defaultValue?: AlertRule | undefined;
  onValueChange?: ((rule: AlertRule) => void) | undefined;
  people?: readonly Choice[] | undefined;
  ways?: readonly Choice[] | undefined;
  /** What the figure usually is at a time, drawn as a dashed line. Default none. */
  usual?: ((at: number) => number) | undefined;
  /** Your server. Without it the section shows a sample that sends nothing. */
  actions?: RuleActions | undefined;
  /** Who made the rule, and when. */
  madeBy?: { name: string; at: string } | undefined;
  timeZone?: string | undefined;
  /** The level of the title. Default 2. */
  headingLevel?: 1 | 2 | 3 | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  locale?: string | undefined;
}

type Row = { at: number; value: number | null };
interface Scale {
  low: number;
  high: number;
  step: number;
}

/** The lines of the chart: broken where nobody knows the figure, and thinned where there are too many. */
function linesOf(rows: readonly Row[]) {
  const size = rows.length > DRAWN ? Math.ceil(rows.length / (DRAWN / 2)) : 1;
  const gap = stepOf(rows.map((row) => row.at)) * 2 || Number.POSITIVE_INFINITY;
  const lines: Row[][] = [[]];
  let last: number | undefined;
  for (let from = 0; from < rows.length; from += size) {
    const part = rows.slice(from, from + size);
    const known = part.filter((row): row is { at: number; value: number } => row.value !== null);
    if (known.length === 0) {
      lines.push([]);
      continue;
    }
    // Points that are missing leave a gap too, as they do in the count.
    if (last !== undefined && (known[0]?.at ?? last) - last > gap) lines.push([]);
    last = known.at(-1)?.at;
    let low = known[0] as { at: number; value: number };
    let high = low;
    for (const row of known) {
      if (row.value < low.value) low = row;
      if (row.value > high.value) high = row;
    }
    lines.at(-1)?.push(...(low === high ? [low] : [low, high].sort((a, b) => a.at - b.at)));
  }
  return lines.filter((line) => line.length > 0);
}

/** Sets a limit on a figure and says who hears about it, showing how often it would ring. */
export const PanelAlertRule = forwardRef<HTMLElement, PanelAlertRuleProps>(function PanelAlertRule(
  {
    title = text.title,
    figure = ourFigure,
    value,
    defaultValue = ourDefault,
    onValueChange,
    people = ourPeople,
    ways = ourWays,
    usual,
    actions,
    madeBy,
    timeZone = ourTimeZone,
    headingLevel = 2,
    labels: ownLabels,
    locale = ourLocale,
    className,
    onFocus,
    onBlur,
    ...props
  },
  ref,
) {
  const labels = { ...ourLabels, ...ownLabels };
  const id = useId();
  const Heading = `h${headingLevel}` as "h2";
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  const sayDay = (at: string | number, withTime = false) => {
    const time = new Date(at);
    if (Number.isNaN(time.getTime())) return String(at);
    return time.toLocaleDateString(locale, {
      ...{ day: "numeric", month: "long" },
      ...(withTime && { hour: "numeric", minute: "2-digit" }),
      // A plain day is that day everywhere.
      timeZone: typeof at === "string" && isPlainDate(at) ? "UTC" : timeZone,
    });
  };
  /** A length of time in the unit that fits: "4 weeks", "7 hours". */
  const sayTime = (time: number, whole?: "minute") => {
    const [unit, size] = whole
      ? [whole, MINUTE]
      : time >= 2 * WEEK
        ? ["week", WEEK]
        : time >= 2 * DAY
          ? ["day", DAY]
          : time >= 2 * HOUR
            ? ["hour", HOUR]
            : ["minute", MINUTE];
    return new Intl.NumberFormat(locale, {
      ...{ style: "unit", unit, unitDisplay: "long" },
      maximumFractionDigits: whole ? 2 : 0,
    }).format(time / size);
  };

  // ---- The rule.

  const [own, setOwn] = useState(defaultValue);
  const rule = value ?? own;
  /** The rule as it was left here. Somebody else's is not one that waits to be saved. */
  const [edited, setEdited] = useState("");
  const [failure, setFailure] = useState("");
  const [problem, setProblem] = useState("");
  const change = (part: Partial<AlertRule>) => {
    const next = { ...rule, ...part };
    setOwn(next);
    setEdited(JSON.stringify(next));
    setProblem("");
    setFailure("");
    onValueChange?.(next);
  };
  const isComplete = Number.isFinite(rule.limit) && Number.isFinite(rule.minutes);

  // ---- The figure and the line.

  const rows = useMemo(() => inOrder(figure.points), [figure.points]);
  const data = useMemo(() => {
    const values = rows.flatMap((row) => (row.value === null ? [] : [row.value]));
    if (values.length === 0) return undefined;
    let low = Number.POSITIVE_INFINITY;
    let high = Number.NEGATIVE_INFINITY;
    for (const one of values) {
      low = Math.min(low, one);
      high = Math.max(high, one);
    }
    const [first, last] = [rows[0]?.at ?? 0, rows.at(-1)?.at ?? 0];
    // How long nobody has known it, as the count takes it.
    const gap = stepOf(rows.map((row) => row.at)) * 2;
    let unknown = 0;
    let known = first;
    for (const { at, value } of rows) {
      if (value === null && at !== last) continue;
      if (gap > 0 && at - known > gap) unknown += at - known;
      if (value !== null) known = at;
    }
    return { low, high, first, last, unknown, isWhole: values.every(Number.isInteger) };
  }, [rows]);
  const lines = useMemo(() => linesOf(rows), [rows]);

  // Room above and below, and a limit outside the figures is still in sight.
  const fitting = useMemo((): Scale => {
    if (!data) return { low: 0, high: 1, step: 1 };
    const spread = data.high - data.low || Math.abs(data.high) || 1;
    // The margin is around the figures only, so that the ends don't move away while one goes to them.
    let [low, high] = [data.low - spread / 10, data.high + spread / 10];
    // Nobody counts less than nothing.
    if (data.low >= 0) low = Math.max(0, low);
    if (Number.isFinite(rule.limit)) {
      low = Math.min(low, rule.limit);
      high = Math.max(high, rule.limit);
    }
    // Whole figures keep a whole limit.
    const step = Math.max(handyStep(high - low), data.isWhole ? 1 : 0);
    return { low: snap(low, step, Math.floor), high: snap(high, step, Math.ceil), step };
  }, [data, rule.limit]);
  // While the line is held the scale stands still, or the line would run away from the hand.
  const [held, setHeld] = useState<Scale | null>(null);
  const { low, high, step } = held ?? fitting;
  const written = new Intl.NumberFormat(locale, {
    maximumFractionDigits: Math.max(3, digitsOf(step) + 1),
  });
  const span = data ? data.last - data.first || 1 : 1;
  const x = (at: number) => (data ? ((at - data.first) / span) * 100 : 0);
  const y = (amount: number) => 100 - ((amount - low) / (high - low)) * 100;
  const lineAt = y(Math.min(high, Math.max(low, rule.limit)));
  // Kept while the limit is dragged: only its own line moves, unless it leaves the figures.
  const first = data?.first ?? 0;
  const { path, usualPath } = useMemo(() => {
    const draw = (row: { at: number; value: number }) => {
      const across = ((row.at - first) / span) * 100;
      const down = 100 - ((row.value - low) / (high - low)) * 100;
      return `${across.toFixed(2)},${down.toFixed(2)}`;
    };
    return {
      path: lines.map((line) => {
        const points = line.map((row) => draw(row as { at: number; value: number }));
        // One that is alone is a dot: a line of no length with round ends.
        return (points.length === 1 ? [...points, ...points] : points).join(" ");
      }),
      usualPath: usual
        ? lines
            .flat()
            .map((row) => ({ at: row.at, value: usual(row.at) }))
            .filter((row) => Number.isFinite(row.value))
            .map(draw)
            .join(" ")
        : "",
    };
  }, [lines, low, high, span, first, usual]);

  // Only these: who is told, how, and the switch ring nothing.
  const { direction, limit, minutes, back, noNews } = rule;
  const rings = useMemo(
    () =>
      data && Number.isFinite(limit) && Number.isFinite(minutes)
        ? wouldRing(rows, { direction, limit, minutes, back, noNews })
        : [],
    [data, rows, direction, limit, minutes, back, noNews],
  );
  const count = written.format(rings.length);
  const answer = !data
    ? labels.noData
    : !isComplete
      ? labels.missingLimit
      : rings.length === 0
        ? labels.never(sayTime(span))
        : rings.length > Math.max(1, span / WEEK) * 5
          ? labels.often(count)
          : labels.rang(rings.length, count, sayTime(span));
  const { announce, region } = useAnnounce();
  const said = useRef(answer);
  useEffect(() => {
    if (said.current === answer) return;
    said.current = answer;
    announce(answer);
  }, [answer, announce]);

  const setLimit = (next: number) =>
    change({ limit: snap(Math.min(high, Math.max(low, next)), step) });
  /** The limit from before the drag, and how far from the line it was taken hold of. */
  const before = useRef({ limit: 0, edited: "", from: 0 });
  const isOnLine = useRef(false);
  const drag = usePointerDrag({
    axis: "y",
    touch: "claim",
    disabled: !data,
    onStart: (point) => {
      before.current = {
        ...{ limit: rule.limit, edited },
        from: isOnLine.current ? point.y - lineAt / 100 : 0,
      };
      setHeld({ low, high, step });
    },
    onMove: (point) => {
      const next = high - (point.y - before.current.from) * (high - low);
      // A press on the line itself changes nothing.
      if (isOnLine.current && Math.abs(next - rule.limit) < step / 2) return;
      setLimit(next);
    },
    onEnd: ({ canceled }) => {
      setHeld(null);
      if (!canceled) return;
      change({ limit: before.current.limit });
      setEdited(before.current.edited);
    },
  });
  const press = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.target as Element;
    // A finger scrolls the page over the chart. Only the handle takes it.
    if (event.pointerType !== "mouse" && !target.closest("[data-slot=panel-alert-rule-handle]")) {
      return;
    }
    isOnLine.current = !!target.closest("[role=slider]");
    drag.onPointerDown?.(event);
  };
  const onSliderKey = (event: KeyboardEvent) => {
    // Alt and an arrow key lead to the page before.
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const by: Record<string, number> = {
      ArrowUp: step,
      ArrowRight: step,
      ArrowDown: -step,
      ArrowLeft: -step,
      PageUp: step * 10,
      PageDown: -step * 10,
    };
    const from = Number.isFinite(rule.limit) ? rule.limit : low;
    if (event.key === "Home") setLimit(low);
    else if (event.key === "End") setLimit(high);
    else if (by[event.key] !== undefined) setLimit(from + (by[event.key] ?? 0));
    else return;
    event.preventDefault();
  };

  // ---- Saving.

  const sentRef = useRef(false);
  const [sending, setSending] = useState(false);
  const [saved, setSaved] = useState("");
  const [asking, setAsking] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [sampled, setSampled] = useState(false);
  const status = useRef<HTMLParagraphElement>(null);
  const removeButton = useRef<HTMLButtonElement>(null);
  const keepButton = useRef<HTMLButtonElement>(null);
  const focusOn = useRef<"status" | "keep" | "remove" | null>(null);
  useLayoutEffect(() => {
    const wanted = focusOn.current;
    if (!wanted) return;
    focusOn.current = null;
    ({ status, keep: keepButton, remove: removeButton })[wanted].current?.focus();
  });

  // What had the focus here and goes, a person or the chart, leaves it on the sentence.
  const focused = useRef<Element | null>(null);
  const sentence = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const at = focused.current;
    if (!at || at.isConnected || document.activeElement !== document.body) return;
    focused.current = null;
    sentence.current?.focus();
  });

  const tries = useRef(0);
  const run = useStableCallback(async (job: () => unknown, onDone: () => void) => {
    if (sentRef.current) return;
    const seq = ++tries.current;
    sentRef.current = true;
    setSending(true);
    setFailure("");
    const patience = setTimeout(() => {
      sentRef.current = false;
      setSending(false);
      setFailure(labels.noAnswer);
    }, PATIENCE);
    let why = "";
    try {
      const result = (await job()) as { ok: boolean; message?: string } | undefined;
      if (result && !result.ok) why = result.message ?? labels.failed;
    } catch {
      why = labels.failed;
    }
    clearTimeout(patience);
    // Somebody has tried again since: that answer counts.
    if (tries.current !== seq) return;
    sentRef.current = false;
    setSending(false);
    setFailure("");
    if (why) {
      setFailure(why);
      return;
    }
    if (!actions) setSampled(true);
    onDone();
  });
  const way = ways.find((one) => one.id === rule.way);
  const chosen = people.filter((person) => rule.people.includes(person.id));
  const save = () => {
    // Somebody who is gone from the list isn't told, and isn't saved.
    const whole = {
      ...rule,
      people: chosen.map((person) => person.id),
      back: rule.back === undefined ? undefined : backOf(rule),
    };
    const missing = !isComplete
      ? labels.missingLimit
      : chosen.length === 0 && rule.on
        ? labels.missingPeople
        : way
          ? ""
          : labels.missingWay;
    setProblem(missing);
    if (missing) return;
    // Only what was sent is saved: what is changed meanwhile isn't.
    const sent = JSON.stringify(rule);
    void run(
      () => (actions ?? sampleActions).save(whole),
      () => {
        setSaved(sent);
        announce(labels.saved);
      },
    );
  };
  const remove = () =>
    void run(
      () => (actions ?? sampleActions).remove(),
      () => {
        setRemoved(true);
        setAsking(false);
        // The focus goes to the words, which says them.
        focusOn.current = "status";
      },
    );

  const amount = (value: number) =>
    figure.unit ? labels.amount(written.format(value), figure.unit) : written.format(value);
  const summary = labels.summary({
    figure: figure.label,
    falls: rule.direction === "below" ? labels.falls : labels.rises,
    limit: Number.isFinite(rule.limit) ? amount(rule.limit) : "…",
    time: Number.isFinite(rule.minutes) ? sayTime(rule.minutes * MINUTE, "minute") : "…",
    people: chosen.length ? list.format(chosen.map((person) => person.label)) : labels.nobody,
    way: way?.label ?? "…",
  });
  const titleId = `${id}title`;
  const limitId = `${id}limit`;
  const number = (
    part: "limit" | "minutes" | "back",
    label: string,
    amount: number | undefined,
  ) => (
    <NumberField
      className="w-32"
      id={part === "limit" ? limitId : undefined}
      aria-label={label}
      decrementLabel={labels.decrease}
      incrementLabel={labels.increase}
      locale={locale}
      // The way back is on the quiet side of the limit.
      min={
        part === "minutes"
          ? 0
          : part === "back" && rule.direction === "below" && isComplete
            ? rule.limit
            : undefined
      }
      max={part === "back" && rule.direction === "above" && isComplete ? rule.limit : undefined}
      step={part === "minutes" ? 1 : step}
      format={{ maximumFractionDigits: 12 }}
      value={amount === undefined || !Number.isFinite(amount) ? null : amount}
      onValueChange={(next) =>
        change({ [part]: next ?? (part === "back" ? undefined : Number.NaN) })
      }
    />
  );

  return (
    <section
      aria-labelledby={titleId}
      {...props}
      ref={ref}
      onFocus={(event) => {
        onFocus?.(event);
        focused.current = event.target;
      }}
      onBlur={(event) => {
        onBlur?.(event);
        // A press elsewhere lets the focus go. The window that was left doesn't, and what is taken
        // away says nothing here.
        if (document.activeElement !== event.target) focused.current = null;
      }}
      className={cn(
        "@container flex w-full min-w-0 flex-col gap-4 p-4 text-foreground wrap-anywhere @2xl:p-6",
        className,
      )}
    >
      <Heading id={titleId} className="font-semibold text-xl">
        {title}
      </Heading>
      {madeBy && (
        <p suppressHydrationWarning className="text-muted-foreground text-sm">
          {people.some((person) => person.label === madeBy.name)
            ? labels.madeBy(madeBy.name, sayDay(madeBy.at))
            : labels.left(madeBy.name, sayDay(madeBy.at))}
        </p>
      )}
      {removed ? null : (
        <>
          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would need a legend that is seen */}
          <div
            suppressHydrationWarning
            ref={sentence}
            role="group"
            tabIndex={-1}
            aria-label={summary}
            className="focus-visible:outline-hidden flex min-w-0 flex-col gap-3 text-sm"
          >
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span>{labels.when}</span>
              <span className="font-medium">
                <bdi>{figure.label}</bdi>
                {figure.unit && <span className="text-muted-foreground"> ({figure.unit})</span>}
              </span>
              <NativeSelect
                className="w-auto min-w-0"
                aria-label={labels.direction}
                value={rule.direction}
                onValueChange={(next) => change({ direction: next as AlertRule["direction"] })}
              >
                <option value="below">{labels.falls}</option>
                <option value="above">{labels.rises}</option>
              </NativeSelect>
              {number("limit", labels.limit, rule.limit)}
              <span>{labels.for}</span>
              {number("minutes", labels.minutes, rule.minutes)}
              <span>{labels.minutesUnit}</span>
            </div>
            <fieldset className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 border-0 p-0">
              <legend className="mb-1">
                {labels.tell} <span className="sr-only">{labels.people}</span>
              </legend>
              {people.map((person) => (
                <label key={person.id} className="flex min-h-6 min-w-0 items-center gap-2">
                  <input
                    type="checkbox"
                    className="size-4 shrink-0 accent-primary"
                    checked={rule.people.includes(person.id)}
                    onChange={(event) =>
                      change({
                        people: event.target.checked
                          ? [...rule.people, person.id]
                          : rule.people.filter((one) => one !== person.id),
                      })
                    }
                  />
                  <bdi>{person.label}</bdi>
                </label>
              ))}
            </fieldset>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span>{labels.by}</span>
              <NativeSelect
                className="w-auto min-w-0"
                aria-label={labels.way}
                value={way ? rule.way : ""}
                onValueChange={(next) => change({ way: next })}
              >
                {!way && <option value="">{labels.chooseWay}</option>}
                {ways.map((one) => (
                  <option key={one.id} value={one.id}>
                    {one.label}
                  </option>
                ))}
              </NativeSelect>
              <span>{labels.back}</span>
              {number("back", labels.back, backOf(rule))}
            </div>
            <label className="flex min-h-6 min-w-0 items-center gap-2">
              <input
                type="checkbox"
                className="size-4 shrink-0 accent-primary"
                checked={rule.noNews ?? false}
                onChange={(event) => change({ noNews: event.target.checked })}
              />
              {labels.noNews}
            </label>
            <label className="flex min-h-6 min-w-0 items-center gap-2">
              <input
                type="checkbox"
                className="size-4 shrink-0 accent-primary"
                checked={rule.on}
                onChange={(event) => change({ on: event.target.checked })}
              />
              {labels.on}
            </label>
            {!rule.on && <p className="font-medium">{labels.off}</p>}
          </div>
          <p suppressHydrationWarning className="text-muted-foreground text-sm">
            {summary}
          </p>
          {data && (
            <figure
              aria-label={labels.chart(figure.label)}
              className="flex min-w-0 flex-col gap-1"
              dir="ltr"
            >
              {/* biome-ignore lint/a11y/noStaticElementInteractions: a press takes hold of the line in it, a slider with keys */}
              <div
                className="relative h-48 w-full min-w-0 select-none"
                onPointerDown={press}
                onMouseDown={drag.onMouseDown}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="size-full overflow-hidden"
                >
                  {rings.length > 0 && (
                    <path
                      data-slot="panel-alert-rule-rings"
                      d={rings
                        .map((ring) => {
                          const width = Math.max(0.6, x(ring.to) - x(ring.from));
                          return `M${x(ring.from).toFixed(2)} 0h${width.toFixed(2)}v100h-${width.toFixed(2)}z`;
                        })
                        .join("")}
                      className="fill-destructive/20 forced-colors:fill-[Highlight]"
                    />
                  )}
                  {usual && (
                    <polyline
                      data-slot="panel-alert-rule-usual"
                      fill="none"
                      strokeDasharray="4 4"
                      vectorEffect="non-scaling-stroke"
                      className="stroke-muted-foreground"
                      points={usualPath}
                    />
                  )}
                  {path.map((points, index) => (
                    <polyline
                      // biome-ignore lint/suspicious/noArrayIndexKey: the lines have no names
                      key={index}
                      data-slot="panel-alert-rule-line"
                      fill="none"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      className="stroke-foreground"
                      points={points}
                    />
                  ))}
                </svg>
                {/* The slider says them. */}
                {[high, low].map((end) => (
                  <span
                    key={end === high ? "high" : "low"}
                    suppressHydrationWarning
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute start-0 rounded-sm bg-background/80 px-1 text-muted-foreground text-xs tabular-nums",
                      end === high ? "top-0" : "bottom-0",
                    )}
                  >
                    {written.format(end)}
                  </span>
                ))}
                {isComplete && (
                  // The line itself, a slider that is tied to the field of the limit.
                  <div
                    suppressHydrationWarning
                    role="slider"
                    tabIndex={0}
                    aria-label={labels.limit}
                    aria-orientation="vertical"
                    aria-controls={limitId}
                    aria-valuemin={low}
                    aria-valuemax={high}
                    aria-valuenow={rule.limit}
                    aria-valuetext={amount(rule.limit)}
                    className="absolute inset-x-0 flex h-6 -translate-y-1/2 cursor-ns-resize items-center rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                    style={{ top: `${lineAt}%` }}
                    onKeyDown={onSliderKey}
                  >
                    <span className="h-0.5 w-full bg-destructive forced-colors:bg-[CanvasText]" />
                    <span
                      data-slot="panel-alert-rule-handle"
                      className="absolute end-0 flex touch-none items-center justify-end pointer-coarse:min-h-11 pointer-coarse:min-w-11"
                    >
                      <span
                        suppressHydrationWarning
                        className="rounded-sm border border-border bg-background px-1 text-xs"
                      >
                        {written.format(rule.limit)}
                      </span>
                    </span>
                  </div>
                )}
              </div>
              <figcaption className="flex flex-wrap justify-between gap-2 text-muted-foreground text-xs">
                <span suppressHydrationWarning>{sayDay(data.first, span < 2 * DAY)}</span>
                {usual && <span>{labels.usual}</span>}
                <span suppressHydrationWarning>{sayDay(data.last, span < 2 * DAY)}</span>
              </figcaption>
            </figure>
          )}
          <p suppressHydrationWarning className="font-medium text-sm">
            {answer}
          </p>
          {data && data.unknown > 0 && (
            <p suppressHydrationWarning className="text-muted-foreground text-sm">
              {labels.unknown(sayTime(data.unknown))}
            </p>
          )}
          {(problem || failure) && (
            <p role="alert" className="text-destructive text-sm">
              {problem || failure}
            </p>
          )}
        </>
      )}
      <p
        ref={status}
        tabIndex={-1}
        className="text-muted-foreground text-sm empty:hidden focus-visible:outline-hidden"
      >
        {removed
          ? labels.removed
          : sending
            ? labels.saving
            : saved === JSON.stringify(rule)
              ? labels.saved
              : edited === JSON.stringify(rule)
                ? labels.unsaved
                : null}
      </p>
      {sampled && !actions && <p className="text-muted-foreground text-sm">{labels.sampleNote}</p>}
      {!removed && (
        <div className="flex flex-wrap gap-2">
          <Button loading={sending && !asking} focusableWhenDisabled onClick={save}>
            {labels.save}
          </Button>
          {asking ? (
            <>
              <Button
                variant="destructive"
                loading={sending}
                focusableWhenDisabled
                onClick={(event) => {
                  if (event.detail < 2) remove();
                }}
              >
                {labels.sure}
              </Button>
              <Button
                ref={keepButton}
                variant="ghost"
                disabled={sending}
                focusableWhenDisabled
                onClick={() => {
                  focusOn.current = "remove";
                  setAsking(false);
                }}
              >
                {labels.keep}
              </Button>
            </>
          ) : (
            <Button
              ref={removeButton}
              variant="ghost"
              onClick={() => {
                focusOn.current = "keep";
                setAsking(true);
              }}
            >
              {labels.remove}
            </Button>
          )}
        </div>
      )}
      {region}
    </section>
  );
});
