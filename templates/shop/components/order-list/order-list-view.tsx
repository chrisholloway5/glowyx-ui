"use client";

import { cn } from "cn";
import {
  type AddressSearch,
  addressField,
  Button,
  buttonVariants,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateTitle,
  formatDate,
  InlineMessage,
  type InstantLike,
  isPlainDate,
  Link,
  LoadMore,
  NativeSelect,
  OrderCard,
  type OrderCardAction,
  OrderCardActions,
  OrderCardHeader,
  orderActions,
  orderStatus,
  returnStatus,
  SearchField,
  type SectionProps,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  type TimeZoneId,
  toWallTime,
  useAddressState,
} from "glowyx-ui";
import { useMemo, useState } from "react";
import {
  type ListedOrder,
  type OrderLimit,
  cart as ourCart,
  labels as ourLabels,
  links as ourLinks,
  locale as ourLocale,
  now as ourNow,
  orders as ourOrders,
  path as ourPath,
  shop as ourShop,
  step as ourStep,
  timeZone as ourTimeZone,
} from "./order-list-data";
import { findOrders, type OrderListKind, yearOf } from "./order-list-find";
import { type OrderListFind, useOrderPages } from "./order-list-pages";
import { OrderListPicture } from "./order-list-picture";

type Labels = typeof ourLabels;

export interface OrderListViewProps {
  /** The newest first: all of them, or the first page together with `total` and `onFind`. */
  orders?: readonly ListedOrder[] | undefined;
  /** How many there are in all, when `orders` is a first page. */
  total?: number | undefined;
  /** Looks through all of them on your server. Without it the page looks through `orders`. */
  onFind?: OrderListFind | undefined;
  /** The years that people can choose from, the newest first. Default: those of `orders`. */
  years?: readonly number[] | undefined;
  /**
   * Puts what an order held into the cart, as far as it is still sold: `lines` are those. Give back `{ error }`
   * when it can't, or the names of what was `missing` in the end.
   */
  onAgain?:
    | ((order: {
        number: string;
        lines: ListedOrder["lines"];
      }) => Promise<
        { error?: string | undefined; missing?: readonly string[] | undefined } | undefined
      >)
    | undefined;
  /** The addresses of what can be done, with `{number}` in them. */
  links?: typeof ourLinks | undefined;
  /** The address of an order's own page, with `{number}` in it. */
  path?: string | undefined;
  shop?: typeof ourShop | undefined;
  cart?: typeof ourCart | undefined;
  step?: number | undefined;
  /** How many days people have to send something back. */
  returnDays?: number | undefined;
  /** The query of the page's address, as your server has it: then the first HTML is the right list already. */
  search?: AddressSearch | undefined;
  now?: InstantLike | undefined;
  timeZone?: TimeZoneId | undefined;
  locale?: string | undefined;
  labels?: { [Name in keyof Labels]?: Labels[Name] } | undefined;
  headingLevel?: SectionProps["headingLevel"];
}

const wraps =
  "h-auto min-h-10 min-w-0 max-w-full shrink whitespace-normal wrap-anywhere py-1.5 text-center";
const kinds = ["all", "open", "returns"] as const;
const fields = {
  q: addressField.text(),
  year: addressField.text(),
  kind: addressField.choice(kinds, "all"),
};

/** A search over all of them, and each order with its state first and what can be done with it last. */
export function OrderListView({
  orders = ourOrders,
  total = orders.length,
  onFind,
  years: ownYears,
  onAgain,
  links = ourLinks,
  path = ourPath,
  shop = ourShop,
  cart = ourCart,
  step = ourStep,
  returnDays,
  search,
  now = orders === ourOrders ? ourNow : undefined,
  timeZone = ourTimeZone,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 1,
}: OrderListViewProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [state, setState] = useAddressState(fields, { initial: search });
  const query = {
    text: state.q.trim(),
    year: /^\d{4}$/.test(state.year) ? Number(state.year) : null,
    kind: state.kind as OrderListKind,
  };
  // With another search the list begins at its top again.
  const key = JSON.stringify(query);
  const [shown, setShown] = useState({ key, count: step });
  const count = shown.key === key ? shown.count : step;

  const pages = useOrderPages(onFind, query, { orders, total });
  const fitting = onFind ? pages.orders : findOrders(orders, query, timeZone);
  const visible = onFind ? fitting : fitting.slice(0, count);
  const all = onFind ? pages.total : fitting.length;
  const isAll = query.text === "" && query.year === null && query.kind === "all";
  const years = useMemo(
    () => ownYears ?? [...new Set(orders.map((order) => yearOf(order, timeZone)))],
    [ownYears, orders, timeZone],
  );

  // The clock of the visitor, read once, so that a list which is drawn again doesn't change by itself.
  const [opened] = useState(() => Date.now());
  const moment = now ?? opened;
  const time = (at: InstantLike) =>
    formatDate(toWallTime(at, timeZone), {
      locale,
      parts: { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" },
    });
  const groups = visible.reduce<{ year: number; orders: ListedOrder[] }[]>((groups, order) => {
    const year = yearOf(order, timeZone);
    const last = groups.at(-1);
    if (last?.year === year) last.orders.push(order);
    else groups.push({ year, orders: [order] });
    return groups;
  }, []);
  const Heading = `h${Math.min(headingLevel + 1, 6)}` as "h2";
  const card = { labels, links, path, cart, returnDays, now: moment, timeZone, locale, onAgain };

  if (orders.length === 0 && total === 0 && isAll) {
    return (
      <EmptyState size="lg" variant="dashed">
        <EmptyStateTitle render={<Heading />}>{labels.empty}</EmptyStateTitle>
        <EmptyStateDescription>{labels.emptyText}</EmptyStateDescription>
        {shop && (
          <EmptyStateActions>
            <a href={shop.href} className={cn(buttonVariants(), wraps)}>
              <span className="min-w-0">{shop.label}</span>
            </a>
          </EmptyStateActions>
        )}
      </EmptyState>
    );
  }

  return (
    <Tabs
      value={query.kind}
      onValueChange={(kind) => setState({ kind: kind as OrderListKind })}
      className="min-w-0"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <search className="min-w-0 flex-1 basis-64">
          <SearchField
            aria-label={labels.search}
            placeholder={labels.search}
            clearLabel={labels.clearSearch}
            value={state.q}
            onValueChange={(q) => setState({ q })}
            loading={pages.isAsking}
          />
        </search>
        {years.length > 1 && (
          <NativeSelect
            aria-label={labels.year}
            value={query.year === null ? "" : String(query.year)}
            onValueChange={(year) => setState({ year })}
            className="w-auto max-w-full"
          >
            <option value="">{labels.allYears}</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </NativeSelect>
        )}
      </div>
      <TabsList aria-label={labels.kinds} className="mt-4 max-w-full">
        {kinds.map((kind) => (
          <TabsTrigger key={kind} value={kind}>
            {labels[kind]}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent
        value={query.kind}
        className="mt-4 min-w-0"
        aria-busy={pages.isAsking || undefined}
      >
        <p className="m-0 mb-4 text-muted-foreground text-sm tabular-nums">
          <span role="status">{pages.isAsking ? "" : labels.count(all)}</span>{" "}
          <span suppressHydrationWarning>{labels.asOf(time(moment))}</span>
        </p>
        {pages.hasFailed && (
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <InlineMessage tone="error" live="assertive">
              {labels.failed}
            </InlineMessage>
            <Button variant="outline" size="sm" onClick={pages.retry} className="h-auto min-h-8">
              {labels.retry}
            </Button>
          </div>
        )}
        {visible.length === 0 ? (
          <EmptyState variant="dashed">
            <EmptyStateTitle render={<Heading />}>{labels.none}</EmptyStateTitle>
            <EmptyStateDescription>{labels.noneText}</EmptyStateDescription>
            <EmptyStateActions>
              <Button
                variant="outline"
                className={wraps}
                onClick={() => setState({ q: "", year: "", kind: "all" })}
              >
                {labels.showAll}
              </Button>
            </EmptyStateActions>
          </EmptyState>
        ) : (
          <div className="grid grid-cols-1 gap-8">
            {groups.map(({ year, orders }) => (
              <div key={year} className="min-w-0">
                <Heading className="m-0 mb-3 font-semibold text-base tabular-nums">{year}</Heading>
                <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0">
                  {orders.map((order) => (
                    <li key={order.number} className="min-w-0">
                      <OrderListCard
                        {...card}
                        order={order}
                        level={Math.min(headingLevel + 2, 6) as 3}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        {/* What came whole needs no count of how much of it is there. */}
        {all > Math.min(step, orders.length) && visible.length > 0 && (
          <LoadMore
            className="mt-6"
            hasMore={visible.length < all && !pages.isAsking}
            loaded={visible.length}
            total={all}
            resetKey={key}
            onLoadMore={onFind ? pages.more : async () => setShown({ key, count: count + step })}
            variant="progress"
            labels={labels.load}
          />
        )}
      </TabsContent>
    </Tabs>
  );
}

interface CardProps extends Pick<OrderListViewProps, "onAgain" | "returnDays" | "cart"> {
  order: ListedOrder;
  now: InstantLike;
  timeZone: TimeZoneId;
  locale: string;
  links: typeof ourLinks;
  path: string;
  level: 3;
  labels: Labels;
}

const closed = new Set<string>(["delivered", "cancelled", "returned", "refunded"]);

/** One order: how it stands, what was in it, and at most two buttons with a menu for the rest. */
function OrderListCard({
  order,
  now,
  level,
  labels,
  links,
  path,
  cart,
  returnDays,
  timeZone,
  locale,
  onAgain,
}: CardProps) {
  const { number, lines, shipments, returns = [], pickup } = order;
  const [said, setSaid] = useState<{ text: string; isWrong: boolean }>();
  const fill = (address: string) => address.replaceAll("{number}", encodeURIComponent(number));
  const day = (date: string) =>
    formatDate(date, { locale, parts: { weekday: "long", day: "numeric", month: "long" } });
  const limit = (until: OrderLimit) => {
    const wall = toWallTime(now, timeZone);
    const date = isPlainDate(until) ? until : toWallTime(until, timeZone);
    return formatDate(date, {
      locale,
      parts: {
        day: "numeric",
        month: "long",
        ...(date.slice(0, 4) !== wall.slice(0, 4) && { year: "numeric" }),
        ...(!isPlainDate(until) && { hour: "2-digit", minute: "2-digit" }),
      },
    });
  };
  const isOver = (until: OrderLimit) => {
    const wall = toWallTime(now, timeZone);
    return isPlainDate(until) ? wall.slice(0, 10) > until : wall >= toWallTime(until, timeZone);
  };
  const names = (some: typeof lines) =>
    new Intl.ListFormat(locale, { type: "conjunction" }).format(some.map(({ name }) => name));

  const status = orderStatus(order, { order: labels.states, parcels: labels.parcels });
  const today = toWallTime(now, timeZone).slice(0, 10);
  // The next parcel that is still to come. A day that has gone by is no promise any more.
  const next = shipments
    .filter(({ status, arrives }) => status !== "delivered" && arrives && arrives >= today)
    .map(({ arrives }) => arrives as string)
    .sort()[0];
  const came = shipments
    .map(({ arrives }) => arrives ?? "")
    .sort()
    .at(-1);
  let label = status.label;
  let { tone } = status;
  const waits = order.status === "awaiting-payment";
  // Whoever has paid already isn't asked to, whatever the order says until the money is there.
  const { state = "open" } = order.payment;
  const owes = state === "open" || state === "failed";
  if (waits && !owes) {
    label = state === "checking" ? labels.checking : labels.states.placed;
    tone = "info";
  }
  if (order.status === "shipped" || order.status === "partly-shipped") {
    if (next) label = labels.arrives(day(next));
  } else if ((order.status === "placed" || order.status === "preparing") && order.arrives) {
    if (order.arrives >= today) label = labels.arrives(day(order.arrives));
  } else if (order.status === "ready-for-pickup" && pickup) {
    label = labels.collect(day(pickup.until));
  } else if (order.status === "delivered" && came) label = labels.delivered(limit(came));

  const sold = lines.filter(({ gone }) => !gone);
  const lost = lines.filter(({ gone }) => gone);
  const possible = orderActions(order, now, {
    timeZone,
    locale,
    returnDays,
    labels: { actions: labels.actions },
  }).filter(({ id, allowed }) => {
    if (!allowed || (id === "pay" && !owes)) return false;
    return id === "again" ? sold.length > 0 : links[id];
  });

  const backFor = returns.map(({ lines, status }) =>
    labels.sentBack(
      lines.reduce((sum, { quantity }) => sum + quantity, 0),
      returnStatus(status, { returns: labels.returnStates }).label,
    ),
  );
  const detail = [
    status.detail,
    waits && owes && order.payBy && !isOver(order.payBy) && labels.payBy(limit(order.payBy)),
    ...backFor,
  ]
    .filter(Boolean)
    .join(". ");

  const again = async () => {
    setSaid(undefined);
    if (!onAgain) return setSaid({ text: labels.sample, isWrong: true });
    try {
      const answer = await onAgain({ number, lines: sold });
      if (answer?.error) return setSaid({ text: answer.error, isWrong: true });
      const missing = [...lost.map(({ name }) => name), ...(answer?.missing ?? [])];
      const left = sold.filter(({ name }) => !answer?.missing?.includes(name));
      setSaid({
        text: labels.added(
          left.reduce((sum, { quantity }) => sum + quantity, 0),
          new Intl.ListFormat(locale, { type: "conjunction" }).format(missing),
        ),
        isWrong: left.length === 0,
      });
    } catch (error) {
      console.error(error);
      setSaid({ text: labels.notAdded, isWrong: true });
    }
  };

  // First what cannot wait. What has arrived is sent back or bought again, and nobody follows it any more.
  const first: readonly string[] = closed.has(order.status)
    ? ["return", "again", "invoice", "review", "help", "track"]
    : ["pay", "track", "return"];
  const rank = ({ id }: { id: string }) => (first.includes(id) ? first.indexOf(id) : first.length);
  const actions: OrderCardAction[] = [...possible]
    .sort((a, b) => rank(a) - rank(b))
    .map(({ id, label }) => ({
      label,
      ...(id === "again" ? { onClick: again } : { href: fill(links[id] ?? path) }),
      ...(id === "pay" && { variant: "default" as const }),
    }));

  return (
    <OrderCard
      number={number}
      status={{ label, tone, detail: detail || undefined }}
      placedAt={order.placedAt}
      timeZone={timeZone}
      total={order.amounts.total}
      currency={order.currency}
      locale={locale}
      href={fill(path)}
      cancelled={order.status === "cancelled"}
      headingLevel={level}
      // With large text on a small phone its edges take less, so that words stay whole.
      className="@max-[14rem]/section:[--glowyx-order-card-pad:--spacing(1.5)]"
      labels={{
        order: labels.order,
        name: labels.card,
        action: labels.action,
        moreActions: labels.more,
      }}
    >
      <OrderCardHeader />
      <div className="min-w-0">
        {/* The names stand below, so a screen reader needn't hear of the pictures. */}
        <div aria-hidden="true" className="flex min-w-0 gap-2">
          {lines.slice(0, 4).map(({ id, picture }) => (
            <span
              key={id}
              className={cn(
                "aspect-square w-full max-w-14 overflow-hidden rounded-lg *:size-full",
                order.status === "cancelled" && "opacity-50 grayscale",
              )}
            >
              <OrderListPicture picture={picture} />
            </span>
          ))}
        </div>
        <p className="m-0 mt-2 text-sm leading-6 wrap-anywhere" suppressHydrationWarning>
          {new Intl.ListFormat(locale, { type: "conjunction" }).format(
            lines.map(({ name, quantity }) => labels.item(name, quantity)),
          )}
        </p>
        {lost.length > 0 && (
          <p
            className="m-0 text-muted-foreground text-sm leading-6 wrap-anywhere"
            suppressHydrationWarning
          >
            {labels.gone(names(lost))}
          </p>
        )}
      </div>
      <OrderCardActions actions={actions} fold={2} />
      <InlineMessage live="polite" tone={said?.isWrong ? "warning" : "success"} toneLabel={null}>
        {said?.text}
        {said && !said.isWrong && cart && (
          <>
            {" "}
            <Link href={cart.href}>{cart.label}</Link>
          </>
        )}
      </InlineMessage>
    </OrderCard>
  );
}
