"use client";

import { cn } from "cn";
import {
  Button,
  type DashboardPeriod,
  describeDashboardState,
  Input,
  NativeSelect,
  NativeSelectOption,
  type QueryCondition,
  type QueryField,
  Section,
  SectionHeader,
  type SectionProps,
  SectionTitle,
  StickyBar,
  testQuery,
  type UseDashboardStateResult,
  useAsyncAction,
  useDashboardState,
} from "glowyx-ui";
import { lazy, type ReactNode, Suspense, useEffect, useId, useRef, useState } from "react";
import type Chips from "./dashboard-filter-bar-chips";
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

const PeriodControl = lazy(() => import("./dashboard-filter-bar-period"));
const FilterSheet = lazy(() => import("./dashboard-filter-bar-sheet"));

export interface DashboardFilterBarProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  /** Your `useDashboardState`. Without it the section keeps a state of its own, in the page. */
  state?: UseDashboardStateResult | undefined;
  fields?: readonly QueryField[] | undefined;
  /** The fields that always show a chip. */
  pinned?: readonly string[] | undefined;
  views?: readonly DashboardView[] | undefined;
  /** Saves a query under a name; a promise makes the button busy, and a refusal is said. */
  onSaveView?: ((name: string, query: string) => unknown) | undefined;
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

const schemaOf = (fields: readonly QueryField[]) =>
  Object.fromEntries(
    fields.map(({ id, label, kind, options }) => [
      id,
      {
        kind: kind === "choice" || kind === "boolean" ? ("options" as const) : kind,
        label,
        ...(options && {
          values: options.map((one) => one.value),
          names: Object.fromEntries(options.map((one) => [one.value, one.label])),
        }),
      },
    ]),
  );

/** The section with a state of its own, which leaves the address alone. */
function Own(props: Omit<DashboardFilterBarProps, "state">) {
  const { fields = ourFields, labels, locale = ourLocale } = props;
  const state = useDashboardState({
    schema: schemaOf(fields),
    store: "memory",
    locale,
    labels: { ...ourLabels.state, ...labels?.state },
  });
  return <Bar {...props} state={state} />;
}

function Bar({
  title = text.title,
  state,
  fields = ourFields,
  pinned = ourPinned,
  views = ourViews,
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
    describeDashboardState(
      { period, filters: [] },
      { schema: {}, labels: { ...ourLabels.state, ...given?.state }, locale },
    );

  // ---- What the sample counts.
  const found = orders.filter((order) =>
    testQuery(state.filters, order as unknown as Record<string, unknown>, fields),
  );
  const count = matches ?? (children === undefined ? found.length : undefined);
  const results =
    count === undefined
      ? undefined
      : count === 1
        ? labels.oneResult
        : labels.results(number.format(count));

  const bar = {
    fields,
    pinned,
    labels: labels.chips,
    words: labels.words,
    locale,
    size: "sm" as const,
  };
  const change = (next: QueryCondition[], condition: QueryCondition | undefined) =>
    state.set({
      // One condition for each field: the newest wins.
      filters: next.filter((one) => one === condition || one.field !== condition?.field),
    });

  // ---- The period, on a wide section and in the sheet.
  const period = (value: DashboardPeriod, onValueChange: (value: DashboardPeriod) => void) => (
    <Period
      value={value}
      onValueChange={onValueChange}
      words={periodWords(value)}
      label={labels.period}
      name={labels.periodIs(periodWords(value))}
      locale={locale}
      timeZone={timeZone}
      now={now}
    />
  );

  // ---- The chips, which come after the page.
  const FilterBar = useLater(() => import("./dashboard-filter-bar-chips"));

  // ---- The sheet of a phone.
  const [sheet, setSheet] = useState<"never" | "open" | "closed">("never");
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
              aria-label={
                state.filters.length > 0
                  ? labels.filtersChosen(number.format(state.filters.length))
                  : undefined
              }
              onClick={() => setSheet("open")}
            >
              {labels.filters}
              {state.filters.length > 0 && (
                <span className="tabular-nums">{number.format(state.filters.length)}</span>
              )}
            </Button>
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
          <div data-slot="dashboard-filter-bar-chips" className="hidden min-w-0 @2xl:block">
            {FilterBar ? (
              <FilterBar
                {...bar}
                value={state.filters}
                onValueChange={(next, { condition }) => change(next, condition)}
              />
            ) : (
              <Button variant="outline" size="sm" disabled focusableWhenDisabled>
                {labels.add}
              </Button>
            )}
          </div>
          <p
            role="status"
            className="min-w-0 text-muted-foreground text-sm wrap-anywhere"
            data-slot="dashboard-filter-bar-summary"
            suppressHydrationWarning
          >
            <bdi>{state.describe()}</bdi>
            {results && (
              <>
                {" · "}
                <bdi>{results}</bdi>
              </>
            )}
            {pending && <> · {labels.updating}</>}
          </p>
          {state.dropped.length > 0 && (
            <p className="min-w-0 rounded-md border border-border px-3 py-2 text-sm wrap-anywhere">
              {labels.dropped(state.dropped.join("; "))}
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
        {count === 0 && (
          <p className="rounded-lg border border-border px-4 py-6 text-center text-sm">
            {labels.noMatch}
          </p>
        )}
        {children ??
          (count !== 0 && (
            <Figures found={found} state={state} fields={fields} locale={locale} labels={labels} />
          ))}
      </div>
      {sheet !== "never" && (
        <Suspense>
          <FilterSheet
            open={sheet === "open"}
            onOpenChange={(open) => setSheet(open ? "open" : "closed")}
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
        </Suspense>
      )}
    </Section>
  );
}

/** What `load` brings, once the page is up; until then nothing. */
function useLater(load: () => Promise<{ default: typeof Chips }>) {
  const [part, setPart] = useState<{ Chips: typeof Chips }>();
  const bring = useRef(load);
  useEffect(() => {
    const timer = setTimeout(() => {
      void bring.current().then((module) => setPart({ Chips: module.default }));
    });
    return () => clearTimeout(timer);
  }, []);
  return part?.Chips;
}

/** A button that says the period, and brings the date picker with the first press. */
function Period({
  value,
  onValueChange,
  words,
  label,
  name,
  locale,
  timeZone,
  now,
}: {
  value: DashboardPeriod;
  onValueChange: (value: DashboardPeriod) => void;
  words: string;
  label: string;
  name: string;
  locale: Intl.LocalesArgument;
  timeZone: string | undefined;
  now: Date | number | undefined;
}) {
  const [wanted, setWanted] = useState(false);
  const button = (
    <Button
      variant="outline"
      size="sm"
      className="max-w-full"
      aria-haspopup="dialog"
      aria-label={name}
      onClick={() => setWanted(true)}
    >
      <bdi className="truncate" suppressHydrationWarning>
        {words}
      </bdi>
    </Button>
  );
  if (!wanted) return button;
  return (
    <Suspense fallback={button}>
      <PeriodControl {...{ value, onValueChange, label, locale, timeZone, now }} />
    </Suspense>
  );
}

/** The saved views: choose one, and keep what was changed in it. */
function Views({
  views,
  state,
  onSaveView,
  labels,
}: {
  views: readonly DashboardView[];
  state: UseDashboardStateResult;
  onSaveView: DashboardFilterBarProps["onSaveView"];
  labels: typeof ourLabels;
}) {
  const [chosen, setChosen] = useState<string>();
  const [naming, setNaming] = useState<string>();
  const select = useRef<HTMLSelectElement>(null);
  const saveAs = useRef<HTMLButtonElement>(null);
  const field = useId();
  const save = useAsyncAction(
    async (_, name: string, query: string) => await onSaveView?.(name, query),
  );
  const shows = (view: DashboardView) => state.normalize(view.query) === state.query;
  const picked = views.find((view) => view.id === chosen);
  const current = picked ?? (state.isDefault ? undefined : views.find(shows));
  const changed = current ? !shows(current) : !state.isDefault;

  if (views.length === 0 && !onSaveView) return null;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <NativeSelect
        ref={select}
        size="sm"
        aria-label={labels.view}
        value={current?.id ?? ""}
        onChange={(event) => {
          const view = views.find((one) => one.id === event.target.value);
          setChosen(view?.id);
          state.apply(view?.query ?? "");
        }}
      >
        <NativeSelectOption value="">{labels.noView}</NativeSelectOption>
        {views.map((view) => (
          <NativeSelectOption key={view.id} value={view.id}>
            {view.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {current && changed && (
        <span className="rounded-md border border-border px-2 py-0.5 text-xs">
          {labels.changed}
        </span>
      )}
      {onSaveView && current && changed && naming === undefined && (
        <Button
          variant="outline"
          size="sm"
          loading={save.pending}
          onClick={async () => {
            const done = await save.run(current.label, state.query);
            // The button goes with the change: the focus must not fall with it.
            if (done.ok) select.current?.focus();
          }}
        >
          {labels.update}
        </Button>
      )}
      {onSaveView && changed && naming === undefined && (
        <Button ref={saveAs} variant="ghost" size="sm" onClick={() => setNaming("")}>
          {labels.saveAs}
        </Button>
      )}
      {onSaveView && naming !== undefined && (
        <form
          className="flex min-w-0 flex-wrap items-center gap-2"
          onSubmit={async (event) => {
            event.preventDefault();
            const name = naming.trim();
            if (!name) return;
            const done = await save.run(name, state.query);
            if (!done.ok) return;
            setNaming(undefined);
            select.current?.focus();
          }}
        >
          <label htmlFor={field} className="sr-only">
            {labels.name}
          </label>
          <Input
            id={field}
            size="sm"
            className="w-40 max-w-full"
            placeholder={labels.name}
            value={naming}
            autoFocus
            onChange={(event) => setNaming(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Escape") return;
              setNaming(undefined);
              setTimeout(() => saveAs.current?.focus());
            }}
          />
          <Button type="submit" size="sm" loading={save.pending}>
            {labels.save}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setNaming(undefined);
              setTimeout(() => saveAs.current?.focus());
            }}
          >
            {labels.cancel}
          </Button>
        </form>
      )}
      {save.error !== null && save.error !== undefined && (
        <p role="alert" className="text-destructive text-sm">
          {labels.saveFailed}
        </p>
      )}
    </div>
  );
}

/** Figures of the sample. A card that can't follow a filter says so in its own head. */
function Figures({
  found,
  state,
  fields,
  locale,
  labels,
}: {
  found: readonly Order[];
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
  const cards = [
    { name: labels.orders, figure: new Intl.NumberFormat(locale).format(found.length) },
    { name: labels.revenue, figure: money.format(found.reduce((sum, one) => sum + one.total, 0)) },
    {
      name: labels.stock,
      figure: new Intl.NumberFormat(locale).format(1240),
      note:
        ignored.length > 0
          ? labels.notFiltered(new Intl.ListFormat(locale).format(ignored))
          : undefined,
    },
  ];
  return (
    <dl className={cn("grid min-w-0 grid-cols-1 gap-3 @2xl:grid-cols-3")}>
      {cards.map(({ name, figure, note }) => (
        <div key={name} className="flex min-w-0 flex-col gap-1 rounded-xl border border-border p-4">
          <dt className="text-muted-foreground text-sm">{name}</dt>
          <dd className="font-semibold text-2xl tabular-nums" suppressHydrationWarning>
            <bdi>{figure}</bdi>
          </dd>
          {note && <dd className="text-muted-foreground text-xs">{note}</dd>}
        </div>
      ))}
    </dl>
  );
}
