"use client";

import {
  ActivityFeed,
  formatDate,
  formatDateRange,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Stat,
  StatChange,
  StatGroup,
  StatLabel,
  StatValue,
  Toggle,
  ToggleGroup,
  useSavedViews,
} from "glowyx-ui";
import dynamic from "next/dynamic";
import { Suspense, useEffect } from "react";
import { orderHref, pages, site } from "@/content/site";
import { today } from "@/lib/days";
import { growth } from "@/lib/figures";
import { orderViews, viewNotes } from "@/lib/orders";
import { lastsFor, productViews, writeProducts } from "@/lib/products";
import { type Compared, findProducts, getChanges, getOverview, getPiles } from "@/lib/server";
import { useAnswer } from "@/lib/use-answer";
import { useMe } from "@/lib/use-me";
import { useSearchText } from "@/lib/use-search-text";
import { endWalks, FIRST, listOfView, writeOrders } from "@/lib/walk";
import { entryOf } from "./change-entry";
import { Failure } from "./failure";
import { LinkButton } from "./link-button";
import { numberText } from "./money";
import { dayText } from "./order-parts";
import { gutter, PageTop } from "./page-top";
import { Columns, More, Part } from "./part";

const SalesTrend = dynamic(() => import("./sales-trend").then((file) => file.SalesTrend), {
  loading: () => <div className="h-60" />,
});

export function Start() {
  const me = useMe();
  useEffect(endWalks, []);
  return (
    <>
      <PageTop title={pages.start.title} about={<Today />} />
      <Columns
        beside={
          <>
            <RunsLow />
            <LastChanges />
          </>
        }
      >
        <Piles />
        {me.may("report") && (
          <Suspense fallback={<FiguresOf days={28} compared="before" />}>
            <FiguresHere />
          </Suspense>
        )}
      </Columns>
    </>
  );
}

/** The day is that of whoever looks, so the page as it was built has none. */
function Today() {
  const { data } = useAnswer("today", async () => today());
  return data ? formatDate(data, { locale: site.locale, dateStyle: "full" }) : "\u00a0";
}

// ---- What waits.

function Piles() {
  const views = useSavedViews({ storageKey: "order-views", defaults: orderViews }).views.filter(
    ({ id }) => id !== "all",
  );
  const mayChange = useMe().may("orders:change");
  const answer = useAnswer(`piles:${JSON.stringify(views)}`, (signal) => getPiles(views, signal), {
    keep: true,
  });
  const { data } = answer;
  const now = today();
  const most = views.find(({ id }) => data?.some((pile) => pile.id === id && pile.count > 0))?.id;
  if (answer.status === "error") {
    return (
      <Part id="waits" title="What waits">
        <Failure of={answer} size="sm" />
      </Part>
    );
  }
  return (
    <Part id="waits" title="What waits" className="pb-0!">
      <ul aria-busy={!data} className="@container/piles">
        {views.map((view) => {
          const pile = data?.find(({ id }) => id === view.id);
          const list = listOfView(view);
          const isLate = pile?.first != null && pile.first < now;
          return (
            <li
              key={view.id}
              className={`${gutter} relative flex min-h-15 items-center gap-x-4 border-border border-t py-2 hover:bg-muted/60`}
            >
              <div className="min-w-0 flex-1">
                <a
                  href={`${pages.orders.href}?${list}&view=${encodeURIComponent(view.id)}`}
                  className="font-medium outline-hidden after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:outline-ring focus-visible:after:-outline-offset-2"
                >
                  {view.name}
                </a>
                <p className="text-muted-foreground text-sm">
                  {viewNotes[view.id] ?? "A view of your own"}
                </p>
              </div>
              {/* On a phone it has the room of both its lines before they come, so that nothing moves. */}
              <div className="flex shrink-0 flex-col items-end justify-center gap-x-4 @max-xl/piles:min-h-12 @max-xl/piles:min-w-34 @xl/piles:flex-row-reverse @xl/piles:items-center">
                <span className="min-w-12 text-end font-mono text-xl tabular-nums leading-7">
                  {pile ? (
                    <span className={pile.count === 0 ? "text-muted-foreground" : ""}>
                      {numberText(pile.count)}
                    </span>
                  ) : answer.status === "pending" ? (
                    <Skeleton className="ms-auto h-5 w-8" />
                  ) : null}
                </span>
                {pile?.first && (
                  <span
                    className={`text-sm ${isLate ? "text-destructive" : "text-muted-foreground"}`}
                  >
                    {pile.first === now
                      ? "first one today"
                      : isLate
                        ? `late since ${dayText(pile.first, { weekday: false })}`
                        : `first one ${dayText(pile.first)}`}
                  </span>
                )}
              </div>
              {mayChange && (
                <span className="relative w-28 shrink-0 text-end @max-xl/piles:hidden">
                  {pile && pile.count > 0 && (
                    <LinkButton
                      size="sm"
                      variant={view.id === most ? "default" : "outline"}
                      href={orderHref(FIRST, list)}
                    >
                      Work through
                      <span className="sr-only">: {view.name}</span>
                    </LinkButton>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </Part>
  );
}

// ---- Figures.

/** Whole weeks, so that a Monday stands over a Monday. */
const periods = [7, 28, 91] as const;
const weeks = (days: number) => (days === 7 ? "week" : `${days / 7} weeks`);
const comparisons = [
  { value: "before", label: "beside the time before" },
  { value: "usual", label: "beside a usual time" },
] as const;

function FiguresHere() {
  const [search, setSearch] = useSearchText();
  const params = new URLSearchParams(search);
  const days = periods.find((each) => String(each) === params.get("days")) ?? 28;
  const compared = params.get("with") === "usual" ? "usual" : "before";
  const set = (name: string, value: string, usual: string) =>
    setSearch(
      (last) => {
        const next = new URLSearchParams(last);
        if (value === usual) next.delete(name);
        else next.set(name, value);
        return next.toString();
      },
      { push: true },
    );
  return (
    <FiguresOf
      days={days}
      compared={compared}
      onDays={(value) => set("days", String(value), "28")}
      onCompared={(value) => set("with", value, "before")}
    />
  );
}

const euros = { style: "currency", currency: site.currency } as const;

function FiguresOf({
  days,
  compared,
  onDays,
  onCompared,
}: {
  days: (typeof periods)[number];
  compared: Compared;
  onDays?: (days: number) => void;
  onCompared?: (compared: Compared) => void;
}) {
  const answer = useAnswer(
    `overview:${days}:${compared}`,
    (signal) => getOverview(days, compared, signal),
    { keep: true },
  );
  const { data } = answer;
  const change = (name: "orders" | "sales" | "average") =>
    data ? growth(data.now[name], data.earlier[name]) : null;
  const late =
    data && data.now.onTime !== null && data.earlier.onTime !== null
      ? (data.now.onTime - data.earlier.onTime) * 100
      : null;
  const list =
    data &&
    writeOrders({
      filters: [
        {
          id: "placed",
          field: "placed",
          operator: "between",
          value: [data.start, data.end],
        },
        { id: "state", field: "state", operator: "is-not", value: ["cancelled"] },
      ],
    });

  return (
    <Part
      id="figures"
      title="How it went"
      action={
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <ToggleGroup
            aria-label="Time"
            size="sm"
            value={[String(days)]}
            onValueChange={([value]) => value && onDays?.(Number(value))}
          >
            {periods.map((each) => (
              <Toggle key={each} value={String(each)}>
                {each === 7 ? "1 week" : weeks(each)}
              </Toggle>
            ))}
          </ToggleGroup>
          <Select
            items={comparisons}
            value={compared}
            onValueChange={(value) => value && onCompared?.(value)}
          >
            <SelectTrigger size="sm" aria-label="Compared with" className="w-50 max-sm:w-60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {comparisons.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      }
    >
      {answer.status === "error" ? (
        <Failure of={answer} size="sm" />
      ) : (
        <div className={gutter} aria-busy={answer.refetching}>
          <p className="mb-4 min-h-5 text-muted-foreground text-sm">
            {data && (
              <>
                {formatDateRange(data, { locale: site.locale })}, beside{" "}
                {data.stretches === 1
                  ? `the ${weeks(days)} before`
                  : `the average ${weeks(days)} of the ${data.stretches} times before`}
              </>
            )}
          </p>
          <StatGroup label="Figures" columns={4} className="gap-y-4">
            <Stat size="sm" loading={!data}>
              <StatLabel>Sales</StatLabel>
              <StatValue
                className="font-medium font-mono"
                locale={site.locale}
                value={data ? data.now.sales / 100 : 0}
                format={{ ...euros, maximumFractionDigits: 0 }}
              />
              <StatChange locale={site.locale} value={change("sales")} />
            </Stat>
            <Stat size="sm" loading={!data}>
              <StatLabel>Orders</StatLabel>
              <StatValue
                className="font-medium font-mono"
                locale={site.locale}
                value={data?.now.orders ?? 0}
              />
              <StatChange locale={site.locale} value={change("orders")} />
            </Stat>
            <Stat size="sm" loading={!data}>
              <StatLabel>One order</StatLabel>
              <StatValue
                className="font-medium font-mono"
                locale={site.locale}
                value={data ? data.now.average && data.now.average / 100 : 0}
                format={euros}
              />
              <StatChange locale={site.locale} value={change("average")} good="neither" />
            </Stat>
            <Stat size="sm" loading={!data}>
              <StatLabel>Left on time</StatLabel>
              <StatValue
                className="font-medium font-mono"
                locale={site.locale}
                value={data ? data.now.onTime : 0}
                format={{ style: "percent", maximumFractionDigits: 1 }}
              />
              <StatChange
                locale={site.locale}
                value={late}
                format={{ maximumFractionDigits: 1 }}
                from="points"
              />
            </Stat>
          </StatGroup>
          <div className="mt-5 min-h-60">{data && <SalesTrend overview={data} />}</div>
          <p className="mt-3 flex min-h-5 flex-wrap gap-x-5 gap-y-1 text-muted-foreground text-sm">
            <span className="flex-1">
              An order counts on the day it came in, unless it was cancelled.
            </span>
            {list && <More href={`${pages.orders.href}?${list}`}>These orders</More>}
            <More href={`${pages.report.href}?days=${days}&by=week`}>In the report</More>
          </p>
        </div>
      )}
    </Part>
  );
}

// ---- Beside it.

const runsLow = { search: "", filters: [], sort: [], ...productViews[1]?.state };
const lowHref = `${pages.products.href}?${writeProducts(runsLow)}&view=low`;

function RunsLow() {
  const answer = useAnswer("low", (signal) => findProducts({ ...runsLow, sort: [] }, signal));
  const { data } = answer;
  // What is gone first stands first.
  const rows = data && [...data.rows].sort((a, b) => (lastsFor(a) ?? 999) - (lastsFor(b) ?? 999));
  return (
    <Part
      id="low"
      title="Runs low"
      action={data && data.rows.length > 0 && <More href={lowHref}>All {data.rows.length}</More>}
    >
      {answer.status === "error" ? (
        <Failure of={answer} size="sm" />
      ) : data?.rows.length === 0 ? (
        <p className={`${gutter} text-sm`}>Enough of everything.</p>
      ) : (
        <ul className={`${gutter} grid text-sm`} aria-busy={!data}>
          {(rows?.slice(0, 6) ?? new Array(6).fill(null)).map((product, at) => {
            const lasts = product && lastsFor(product);
            return (
              <li key={product?.sku ?? at} className="flex min-h-7 items-center gap-3">
                {product ? (
                  <>
                    <a
                      href={`${pages.products.href}?q=${encodeURIComponent(product.sku)}`}
                      className="min-w-0 flex-1 truncate rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {product.name}
                    </a>
                    <span
                      className={product.stock === 0 ? "text-destructive" : "text-muted-foreground"}
                    >
                      {product.stock === 0
                        ? "none left"
                        : lasts === null
                          ? "doesn't sell"
                          : `lasts ${lasts} ${lasts === 1 ? "day" : "days"}`}
                    </span>
                    <span className="w-8 text-end font-mono tabular-nums">{product.stock}</span>
                  </>
                ) : (
                  <Skeleton className="h-3.5 w-full" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Part>
  );
}

function LastChanges() {
  const answer = useAnswer("changes", getChanges);
  const { data } = answer;
  return (
    <Part id="last" title="Changed last" action={<More href={pages.changes.href}>All</More>}>
      {answer.status === "error" ? (
        <Failure of={answer} size="sm" />
      ) : (
        <div className={gutter}>
          <ActivityFeed
            aria-labelledby="last"
            size="sm"
            group="none"
            merge={false}
            loading={!data}
            items={(data ?? []).slice(0, 6).map((change) => entryOf(change))}
            empty="Nothing has been changed yet."
          />
        </div>
      )}
    </Part>
  );
}
