"use client";

import { cn } from "cn";
import {
  Button,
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
import { inOrder, wouldRing } from "./panel-alert-rule-math";
import { sampleActions } from "./panel-alert-rule-sample";

const WEEK = 7 * 86_400_000;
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

/** The lines of the chart: broken where nobody knows the figure, and thinned where there are too many. */
function linesOf(rows: readonly Row[]) {
  const size = rows.length > DRAWN ? Math.ceil(rows.length / (DRAWN / 2)) : 1;
  const lines: Row[][] = [[]];
  for (let from = 0; from < rows.length; from += size) {
    const part = rows.slice(from, from + size);
    const known = part.filter((row): row is { at: number; value: number } => row.value !== null);
    if (known.length === 0) {
      lines.push([]);
      continue;
    }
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
    ...props
  },
  ref,
) {
  const labels = { ...ourLabels, ...ownLabels };
  const id = useId();
  const Heading = `h${headingLevel}` as "h2";
  const written = new Intl.NumberFormat(locale);
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone });
  const sayDay = (at: string | number) => {
    const time = new Date(at);
    return Number.isNaN(time.getTime()) ? String(at) : day.format(time);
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
    let low = Number.POSITIVE_INFINITY;
    let high = Number.NEGATIVE_INFINITY;
    for (const one of values) {
      low = Math.min(low, one);
      high = Math.max(high, one);
    }
    return values.length
      ? { low, high, first: rows[0]?.at ?? 0, last: rows.at(-1)?.at ?? 0 }
      : undefined;
  }, [rows]);
  const lines = useMemo(() => linesOf(rows), [rows]);

  // Room above and below, and a limit outside the figures is still in sight.
  const spread = data ? data.high - data.low || 1 : 1;
  // The margin is around the figures only, so that the ends don't move away while one goes to them.
  const bottom = data ? Math.floor(data.low - spread / 10) : 0;
  const top = data ? Math.ceil(data.high + spread / 10) : 1;
  const low = isComplete ? Math.min(bottom, Math.floor(rule.limit)) : bottom;
  const high = isComplete ? Math.max(top, Math.ceil(rule.limit)) : top;
  const step = Math.max(1, Math.round((high - low) / 100));
  const span = data ? data.last - data.first || 1 : 1;
  const x = (at: number) => (data ? ((at - data.first) / span) * 100 : 0);
  const y = (amount: number) => 100 - ((amount - low) / (high - low)) * 100;
  // Kept while the limit is dragged: only its own line moves, unless it leaves the figures.
  const first = data?.first ?? 0;
  const path = useMemo(
    () =>
      lines.map((line) =>
        line
          .map((row) => {
            const across = ((row.at - first) / span) * 100;
            const down = 100 - (((row.value as number) - low) / (high - low)) * 100;
            return `${across.toFixed(2)},${down.toFixed(2)}`;
          })
          .join(" "),
      ),
    [lines, low, high, span, first],
  );

  // Only these: who is told, how, and the switch ring nothing.
  const { direction, limit, minutes, back, noNews } = rule;
  const rings = useMemo(
    () =>
      data && Number.isFinite(limit) && Number.isFinite(minutes)
        ? wouldRing(rows, { direction, limit, minutes, back, noNews })
        : [],
    [data, rows, direction, limit, minutes, back, noNews],
  );
  const weeks = data ? Math.max(1, Math.round(span / WEEK)) : 0;
  const count = written.format(rings.length);
  const answer = !data
    ? labels.noData
    : !isComplete
      ? labels.missingLimit
      : rings.length === 0
        ? labels.never
        : rings.length > weeks * 5
          ? labels.often(count)
          : labels.rang(rings.length, count, weeks, written.format(weeks));
  const { announce, region } = useAnnounce();
  const said = useRef(answer);
  useEffect(() => {
    if (said.current === answer) return;
    said.current = answer;
    announce(answer);
  }, [answer, announce]);

  const setLimit = (next: number) => change({ limit: Math.min(high, Math.max(low, next)) });
  const drag = usePointerDrag({
    axis: "y",
    touch: "claim",
    disabled: !data,
    onMove: (point) => setLimit(Math.round(high - point.y * (high - low))),
  });
  const onSliderKey = (event: KeyboardEvent) => {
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
  const held = useRef<Element | null>(null);
  const sentence = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const at = held.current;
    if (!at || at.isConnected || document.activeElement !== document.body) return;
    held.current = null;
    sentence.current?.focus();
  });

  const run = useStableCallback(async (job: () => unknown, onDone: () => void) => {
    if (sentRef.current) return;
    sentRef.current = true;
    setSending(true);
    setFailure("");
    let why = "";
    try {
      const result = (await job()) as { ok: boolean; message?: string } | undefined;
      if (result && !result.ok) why = result.message ?? labels.failed;
    } catch {
      why = labels.failed;
    }
    sentRef.current = false;
    setSending(false);
    if (why) {
      setFailure(why);
      return;
    }
    if (!actions) setSampled(true);
    onDone();
  });
  const chosen = people.filter((person) => rule.people.includes(person.id));
  const save = () => {
    // Somebody who is gone from the list isn't told, and isn't saved.
    const whole = { ...rule, people: chosen.map((person) => person.id) };
    const missing = !isComplete
      ? labels.missingLimit
      : chosen.length === 0 && rule.on
        ? labels.missingPeople
        : "";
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

  const way = ways.find((one) => one.id === rule.way);
  const summary = labels.summary({
    figure: figure.label,
    falls: rule.direction === "below" ? labels.falls : labels.rises,
    limit: isComplete ? written.format(rule.limit) : "…",
    minutes: Number.isFinite(rule.minutes) ? written.format(rule.minutes) : "…",
    people: chosen.length ? list.format(chosen.map((person) => person.label)) : labels.nobody,
    way: way?.label ?? rule.way,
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
      min={part === "minutes" ? 0 : undefined}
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
        held.current = event.target;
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
              <span>{labels.minutesUnit},</span>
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
                value={rule.way}
                onValueChange={(next) => change({ way: next })}
              >
                {ways.map((one) => (
                  <option key={one.id} value={one.id}>
                    {one.label}
                  </option>
                ))}
              </NativeSelect>
              <span>{labels.back}</span>
              {number("back", labels.back, rule.back ?? rule.limit)}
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
              <div className="relative h-48 w-full min-w-0 touch-none" {...drag}>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="size-full overflow-visible"
                >
                  {rings.map((ring) => (
                    <rect
                      key={ring.from}
                      data-slot="panel-alert-rule-ring"
                      x={x(ring.from)}
                      y={0}
                      width={Math.max(0.6, x(ring.to) - x(ring.from))}
                      height={100}
                      className="fill-destructive/20 forced-colors:fill-[Highlight]"
                    />
                  ))}
                  {usual && (
                    <polyline
                      data-slot="panel-alert-rule-usual"
                      fill="none"
                      strokeDasharray="4 4"
                      vectorEffect="non-scaling-stroke"
                      className="stroke-muted-foreground"
                      points={lines
                        .flat()
                        .map((row) => `${x(row.at)},${y(usual(row.at))}`)
                        .join(" ")}
                    />
                  )}
                  {path.map((points, index) => (
                    <polyline
                      // biome-ignore lint/suspicious/noArrayIndexKey: the lines have no names
                      key={index}
                      data-slot="panel-alert-rule-line"
                      fill="none"
                      strokeWidth={1.5}
                      vectorEffect="non-scaling-stroke"
                      className="stroke-foreground"
                      points={points}
                    />
                  ))}
                </svg>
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
                    aria-valuetext={labels.slider(written.format(rule.limit))}
                    className="absolute inset-x-0 flex h-6 -translate-y-1/2 cursor-ns-resize items-center rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                    style={{ top: `${y(Math.min(high, Math.max(low, rule.limit)))}%` }}
                    onKeyDown={onSliderKey}
                  >
                    <span className="h-0.5 w-full bg-destructive forced-colors:bg-[CanvasText]" />
                    <span
                      suppressHydrationWarning
                      className="absolute end-0 rounded-sm border border-border bg-background px-1 text-xs"
                    >
                      {written.format(rule.limit)}
                    </span>
                  </div>
                )}
              </div>
              <figcaption className="flex flex-wrap justify-between gap-2 text-muted-foreground text-xs">
                <span suppressHydrationWarning>{sayDay(data.first)}</span>
                {usual && <span>{labels.usual}</span>}
                <span suppressHydrationWarning>{sayDay(data.last)}</span>
              </figcaption>
            </figure>
          )}
          <p suppressHydrationWarning className="font-medium text-sm">
            {answer}
          </p>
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
