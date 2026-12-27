"use client";

import {
  addDays,
  Button,
  type DashboardPeriod,
  type DateRange,
  describeDashboardState,
  type QueryField,
  resolvePeriod,
  Section,
  SectionHeader,
  type SectionProps,
  SectionTitle,
  StickyBar,
  testQuery,
  type UseDashboardStateResult,
  useAnnounce,
  useDashboardState,
  useDateSettings,
  useStableCallback,
  useToday,
} from "glowyx-ui";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  type DashboardView,
  type Order,
  fields as ourFields,
  labels as ourLabels,
  locale as ourLocale,
  orders as ourOrders,
  pinned as ourPinned,
  views as ourViews,
  text,
} from "./dashboard-filter-bar-data";
import type PeriodControl from "./dashboard-filter-bar-period";
import { type SaveView, Views } from "./dashboard-filter-bar-views";

export interface DashboardFilterBarProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  /** Your `useDashboardState`. Without it the section keeps a state of its own, in the page. */
  state?: UseDashboardStateResult | undefined;
  fields?: readonly QueryField[] | undefined;
  /** The fields that always show a chip. */
  pinned?: readonly string[] | undefined;
  views?: readonly DashboardView[] | undefined;
  /** Saves a query under a name. Its third argument is the view to change, and is missing for a new one. */
  onSaveView?: SaveView | undefined;
  /** How many records the filters leave. Default: how many sample orders, without `children`. */
  matches?: number | undefined;
  /** Stays in sight while the page scrolls. Default `true`. */
  sticky?: boolean | undefined;
  /** While your figures load. Default: that of `state`. */
  pending?: boolean | undefined;
  /** The page that the filters are for. Default: figures of the sample orders. */
  children?: ReactNode | undefined;
  orders?: readonly Order[] | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  locale?: string | undefined;
  timeZone?: string | undefined;
  now?: Date | number | undefined;
}

/** A dashboard's period, comparison and filters in one bar, with what is chosen always in sight. */
export function DashboardFilterBar({ state, ...props }: DashboardFilterBarProps) {
  return state ? <Bar {...props} state={state} /> : <Own {...props} />;
}

/** The section with a state of its own, which leaves the address alone. */
function Own(props: Omit<DashboardFilterBarProps, "state">) {
  const { fields = ourFields, labels, locale = ourLocale } = props;
  const state = useDashboardState({
    fields,
    store: "memory",
    locale,
    labels: { ...ourLabels.state, conditions: labels?.words ?? ourLabels.words, ...labels?.state },
  });
  return <Bar {...props} state={state} />;
}

function Bar({
  title = text.title,
  state,
  fields = ourFields,
  // With fields of your own the views and chips of the sample say nothing.
  pinned = fields === ourFields ? ourPinned : [],
  views = fields === ourFields ? ourViews : [],
  onSaveView,
  matches,
  sticky = true,
  pending: isPending,
  children,
  orders = ourOrders,
  labels: given,
  locale = ourLocale,
  timeZone,
  now,
  headingLevel,
  ...props
}: Omit<DashboardFilterBarProps, "state"> & { state: UseDashboardStateResult }) {
  const labels = { ...ourLabels, ...given };
  const number = new Intl.NumberFormat(locale);
  const pending = isPending ?? state.pending;
  const periodWords = (period: DashboardPeriod) =>
    describeDashboardState({ period }, { labels: { ...ourLabels.state, ...given?.state }, locale });

  // ---- What the sample counts: the orders of the period, and those of what it is compared with.
  const { weekStartsOn } = useDateSettings({ locale });
  // Any day does for the server, as the orders move along with it.
  const today = useToday({ now, timeZone }) ?? "2026-12-27";
  const dates = resolvePeriod(state.period, today, { weekStartsOn });
  const chosen = orders.filter((order) =>
    testQuery(state.filters, order as unknown as Record<string, unknown>, fields),
  );
  const within = ({ start, end }: DateRange) =>
    chosen.filter(({ daysAgo }) => {
      const day = addDays(today, -daysAgo);
      return (!start || day >= start) && (!end || day <= end);
    });
  const found = dates ? within(dates.current) : chosen;
  const before = dates?.previous ? within(dates.previous) : undefined;
  const count = matches ?? (children === undefined ? found.length : undefined);
  // While figures load, the old number would stand beside the new filters.
  const results =
    count === undefined || pending ? undefined : labels.results(count, number.format(count));

  // ---- What is said: each change once, when its number is there.
  const gone =
    state.dropped.length > 0
      ? labels.dropped(state.dropped.map(({ label, text }) => `${label}: ${text}`).join("; "))
      : undefined;
  const { announce, region } = useAnnounce();
  const sentence = [state.describe(), results, gone].filter(Boolean).join(". ");
  const said = useRef(sentence);
  useEffect(() => {
    // What was about to be said would have the old number.
    if (pending) announce("");
    else if (said.current !== sentence) {
      said.current = sentence;
      announce(sentence);
    }
  }, [pending, sentence, announce]);

  const bar = {
    fields,
    pinned,
    labels: labels.chips,
    words: labels.words,
    locale,
    size: "sm" as const,
  };
  // ---- The period, on a wide section and in the sheet.
  const period = (value: DashboardPeriod, onValueChange: (value: DashboardPeriod) => void) => (
    <Period
      value={value}
      onValueChange={onValueChange}
      words={periodWords(value)}
      label={labels.period}
      name={labels.periodIs(periodWords(value))}
      failed={labels.partFailed}
      locale={locale}
      timeZone={timeZone}
      now={now}
    />
  );

  // ---- The chips, which come after the page.
  const [FilterBar, bringChips, isChipless] = usePart(() => import("./dashboard-filter-bar-chips"));
  useEffect(() => {
    const timer = setTimeout(bringChips);
    return () => clearTimeout(timer);
  }, [bringChips]);
  const chipsBox = useRef<HTMLDivElement>(null);
  const isInChips = useRef(false);
  useLayoutEffect(() => {
    // The button that stood for them goes: its focus goes to them.
    if (FilterBar && isInChips.current && document.activeElement === document.body)
      chipsBox.current?.querySelector("button")?.focus();
  }, [FilterBar]);

  // ---- The sheet of a phone.
  const [FilterSheet, bringSheet, isSheetless] = usePart(
    () => import("./dashboard-filter-bar-sheet"),
  );
  const [sheet, setSheet] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);

  const Bars = sticky ? StickyBar : "div";

  return (
    <Section headingLevel={headingLevel} spacing="sm" {...props}>
      <SectionHeader className="mb-4">
        <SectionTitle>{title}</SectionTitle>
      </SectionHeader>
      <Bars {...(sticky ? { variant: "surface" as const } : {})}>
        {/* biome-ignore lint/a11y/useSemanticElements: React 18 does not know the search element. */}
        <div
          role="search"
          aria-label={labels.search}
          data-slot="dashboard-filter-bar"
          className="flex min-w-0 flex-col gap-2 py-2"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Button
              ref={opener}
              variant="outline"
              size="sm"
              className="@2xl:hidden"
              aria-haspopup="dialog"
              loading={sheet && !FilterSheet && !isSheetless}
              aria-label={
                state.filters.length > 0
                  ? labels.filtersChosen(number.format(state.filters.length))
                  : undefined
              }
              onClick={() => {
                setSheet(true);
                if (!FilterSheet) bringSheet();
              }}
            >
              {labels.filters}
              {state.filters.length > 0 && (
                <span className="tabular-nums" suppressHydrationWarning>
                  {number.format(state.filters.length)}
                </span>
              )}
            </Button>
            {isSheetless && (
              <p role="alert" className="text-destructive text-sm @2xl:hidden">
                {labels.partFailed}
              </p>
            )}
            <div className="hidden min-w-0 max-w-full @2xl:block">
              {period(state.period, (next) => state.setPeriod(next))}
            </div>
            <Views views={views} state={state} onSaveView={onSaveView} labels={labels} />
            <Button
              variant="ghost"
              size="sm"
              disabled={state.isDefault}
              focusableWhenDisabled
              onClick={state.clear}
            >
              {labels.normal}
            </Button>
          </div>
          {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notes where the focus is. */}
          <div
            ref={chipsBox}
            data-slot="dashboard-filter-bar-chips"
            className="hidden min-w-0 @2xl:block"
            onFocus={() => {
              isInChips.current = true;
            }}
            onBlur={() => {
              isInChips.current = false;
            }}
          >
            {/* It comes from a file of its own. */}
            {FilterBar ? (
              <FilterBar
                {...bar}
                value={state.filters}
                // Of one field the newest condition counts.
                onValueChange={(filters) => state.set({ filters })}
              />
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled={!isChipless}
                focusableWhenDisabled
                onClick={bringChips}
              >
                {isChipless ? labels.addAgain : labels.add}
              </Button>
            )}
          </div>
          {region}
          <p
            className="min-w-0 text-muted-foreground text-sm wrap-anywhere"
            data-slot="dashboard-filter-bar-summary"
            suppressHydrationWarning
          >
            <bdi suppressHydrationWarning>{state.describe()}</bdi>
            {results && (
              <>
                {" · "}
                <bdi suppressHydrationWarning>{results}</bdi>
              </>
            )}
            {pending && <> · {labels.updating}</>}
          </p>
          {gone && (
            <p
              className="min-w-0 rounded-md border border-border px-3 py-2 text-sm wrap-anywhere"
              suppressHydrationWarning
            >
              {gone}
            </p>
          )}
        </div>
      </Bars>
      <div
        data-slot="dashboard-filter-bar-page"
        data-pending={pending ? "" : undefined}
        aria-busy={pending}
        className="mt-4 min-w-0 data-pending:text-muted-foreground"
      >
        {count === 0 && !pending && (
          <p className="rounded-lg border border-border px-4 py-6 text-center text-sm">
            {labels.noMatch}
          </p>
        )}
        {children ??
          (count !== 0 && <Figures {...{ found, before, state, fields, locale, labels }} />)}
      </div>
      {FilterSheet && (
        <FilterSheet
          open={sheet}
          onOpenChange={setSheet}
          opener={opener}
          period={state.period}
          filters={state.filters}
          onApply={(next, filters) => state.set({ period: next, filters })}
          title={labels.filters}
          apply={labels.apply}
          closeLabel={labels.close}
          bar={bar}
          renderPeriod={period}
        />
      )}
    </Section>
  );
}

/**
 * A part in a file of its own, once `bring` has asked for it. Where it can't be loaded, `isBroken` says so
 * and `bring` asks once more: the page stays as it is.
 */
function usePart<T>(load: () => Promise<{ default: T }>) {
  const [part, setPart] = useState<{ it: T } | "broken">();
  const bring = useStableCallback(() => {
    if (part === "broken") setPart(undefined);
    load().then(
      (module) => setPart({ it: module.default }),
      () => setPart("broken"),
    );
  });
  return part === "broken"
    ? ([undefined, bring, true] as const)
    : ([part?.it, bring, false] as const);
}

/** A button that says the period, and brings the date picker with the first press. */
function Period({
  words,
  name,
  failed,
  ...props
}: ComponentProps<typeof PeriodControl> & {
  words: string;
  name: string;
  /** What to say when the date picker can't be loaded. */
  failed: string;
}) {
  const [Control, bring, isBroken] = usePart(() => import("./dashboard-filter-bar-period"));
  if (Control) return <Control {...props} />;
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="max-w-full"
        aria-haspopup="dialog"
        aria-label={name}
        onClick={bring}
      >
        <bdi className="truncate" suppressHydrationWarning>
          {words}
        </bdi>
      </Button>
      {isBroken && (
        <p role="alert" className="text-destructive text-sm">
          {failed}
        </p>
      )}
    </>
  );
}

/** Figures of the sample. A card that can't follow a filter says so in its own head. */
function Figures({
  found,
  before,
  state,
  fields,
  locale,
  labels,
}: {
  found: readonly Order[];
  /** Those of what the period is compared with. */
  before: readonly Order[] | undefined;
  state: UseDashboardStateResult;
  fields: readonly QueryField[];
  locale: Intl.LocalesArgument;
  labels: typeof ourLabels;
}) {
  const money = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: labels.currency,
    maximumFractionDigits: 0,
  });
  const ignored = state.filters.map(
    ({ field }) => fields.find((one) => one.id === field)?.label ?? field,
  );
  const number = new Intl.NumberFormat(locale);
  const revenue = (list: readonly Order[]) =>
    money.format(list.reduce((sum, one) => sum + one.total, 0));
  const cards = [
    {
      name: labels.orders,
      figure: number.format(found.length),
      note: before && labels.before(number.format(before.length)),
    },
    {
      name: labels.revenue,
      figure: revenue(found),
      note: before && labels.before(revenue(before)),
    },
    {
      name: labels.stock,
      figure: number.format(1240),
      note:
        ignored.length > 0
          ? labels.notFiltered(new Intl.ListFormat(locale).format(ignored))
          : undefined,
    },
  ];
  return (
    <dl className="grid min-w-0 grid-cols-1 gap-3 @2xl:grid-cols-3">
      {cards.map(({ name, figure, note }) => (
        <div key={name} className="flex min-w-0 flex-col gap-1 rounded-xl border border-border p-4">
          <dt className="text-muted-foreground text-sm">{name}</dt>
          <dd className="font-semibold text-2xl tabular-nums" suppressHydrationWarning>
            <bdi suppressHydrationWarning>{figure}</bdi>
          </dd>
          {note && (
            <dd className="text-muted-foreground text-xs" suppressHydrationWarning>
              {note}
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}
