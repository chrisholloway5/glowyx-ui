"use client";

import { cn } from "cn";
import { BanIcon, ClockIcon, Undo2Icon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type MouseEvent,
  memo,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { formatDate, formatTimeOfDay, type HourCycle } from "../../lib/date-format.js";
import { directionOf } from "../../lib/date-segments.js";
import { isPlainDate, type PlainDate, type PlainMonth } from "../../lib/date-utils.js";
import type { FormatMoneyOptions, MoneyAmount } from "../../lib/money.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import {
  groupTransactions,
  isBooked,
  type TransactionFigures,
  type TransactionStatus,
  totalOf,
} from "../../lib/transaction-list-days.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { DayHeading } from "./day-heading.js";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemMedia,
  ItemMeta,
  type ItemProps,
  ItemTitle,
} from "./item-list.js";
import { LoadMore, type LoadMoreLabels, type LoadMoreOwnProps } from "./load-more.js";
import { Skeleton } from "./skeleton.js";

export type { TransactionStatus };

/** What the name of a row is made of, each part written out already. */
export interface TransactionWords {
  name: string;
  /** `detail`, when it is a text. */
  detail: string | undefined;
  /** The day and the time, where the row shows them. */
  date: string | undefined;
  /** "minus €4.80". */
  amount: string;
  /** "originally US$5.20". */
  original: string | undefined;
  /** "Pending". Nothing for one that is done. */
  status: string | undefined;
}

/** The words a TransactionList writes itself, with those of its LoadMore. */
export interface TransactionListLabels extends LoadMoreLabels {
  /** Money that came in, for screen readers: many of them pass over a plus. Default `"plus €4.80"`. */
  moneyIn: (amount: string) => string;
  /** Money that went out. Default `"minus €4.80"`. */
  moneyOut: (amount: string) => string;
  /** What it cost in the other currency. Default `"originally US$5.20"`. */
  original: (amount: string) => string;
  /** Default `"Pending"`. */
  pending: string;
  /** Default `"Declined"`. */
  declined: string;
  /** Default `"Returned"`. */
  returned: string;
  /** The name of a row that can be pressed. Default: all of it, with commas. */
  row: (words: TransactionWords) => string;
  /** What is seen of a group's sum. Default `"−€24.80"`, and `"−€24.80 without pending"` while some wait. */
  sumShort: (amount: string, pending: number) => string;
  /** What a screen reader reads for it. Default `"Total minus €24.80"`. */
  sum: (amount: string, pending: number) => string;
  /** What was left at the end of a group. Default `"Balance €1,204.50"`. */
  balance: (amount: string) => string;
  /** Over those whose moment can't be read. Default `"No date"`. */
  noDate: string;
  /** Without an entry. Default `"No payments yet"`. */
  empty: string;
}

type OwnWords = Omit<TransactionListLabels, keyof LoadMoreLabels>;

const without = (amount: string, pending: number) =>
  pending > 0 ? `${amount} without pending` : amount;

const english: OwnWords = {
  moneyIn: (amount) => `plus ${amount}`,
  moneyOut: (amount) => `minus ${amount}`,
  original: (amount) => `originally ${amount}`,
  pending: "Pending",
  declined: "Declined",
  returned: "Returned",
  row: ({ name, detail, date, amount, original, status }) =>
    [name, detail, date, amount, original, status].filter(Boolean).join(", "),
  sumShort: without,
  sum: (amount, pending) => `Total ${without(amount, pending)}`,
  balance: (amount) => `Balance ${amount}`,
  noDate: "No date",
  empty: "No payments yet",
};

export interface TransactionItem extends TransactionFigures {
  id: string;
  /** From whom or to whom, as the bank has it. */
  name: string;
  /** How or for what: `"Card payment"`, or a link to the payment that was returned. */
  detail?: ReactNode | undefined;
  /** An icon in place of the initials. */
  icon?: ReactNode | undefined;
  /** The address of a picture, or a picture of your own, in place of the initials. */
  image?: ReactNode | undefined;
  /** What it cost in another currency. Nothing is converted here. */
  original?: { amount: MoneyAmount; currency: string } | undefined;
  /** Where it is shown in full. The whole row leads there. */
  href?: string | undefined;
}

type Group = "day" | "month" | "none";

/** What the list settles for all that is in it. */
interface Look
  extends Required<
    Pick<TransactionListOwnProps, "variant" | "size" | "headingLevel" | "sticky" | "showTime">
  > {
  group: Group;
  locale: Intl.LocalesArgument;
  dir: "ltr" | "rtl";
  timeZone: TimeZoneId;
  hourCycle: HourCycle;
  now: InstantLike | undefined;
  /** Writes an amount as it is seen and as it is read. */
  write: (
    amount: MoneyAmount,
    options: { currency: string | undefined; signed: boolean },
  ) => Written;
  words: OwnWords;
  renderLink: TransactionListOwnProps["renderLink"];
}

interface Written {
  /** Without its sign. */
  plain: string;
  seen: string;
  read: string;
  way: "in" | "out" | "none";
}

const LookContext = createContext<Look | null>(null);

function useLook(part: string): Look {
  const look = useContext(LookContext);
  if (!look) throw new Error(`${part} must be inside a TransactionList.`);
  return look;
}

/** Seen by those who see and read by those who listen. */
function Figure({
  slot,
  seen,
  read,
  className,
}: {
  slot: string;
  seen: string;
  read: string;
  className?: string | undefined;
}) {
  const { dir } = useLook("Transaction");
  return (
    // In an Arabic page the minus of an English amount would move to its other end.
    <span
      data-slot={slot}
      dir={dir}
      className={cn("wrap-anywhere tabular-nums", className)}
      // The same words in every browser's data can't be promised, here and below.
      suppressHydrationWarning
    >
      {seen === read ? (
        seen
      ) : (
        <>
          {/* Not selected, or both would be copied. */}
          <span
            data-slot="transaction-read"
            className="sr-only select-none"
            suppressHydrationWarning
          >
            {read}
          </span>
          <span data-slot="transaction-seen" aria-hidden="true" suppressHydrationWarning>
            {seen}
          </span>
        </>
      )}
    </span>
  );
}

const statusIcons = {
  pending: <ClockIcon />,
  declined: <BanIcon />,
  returned: <Undo2Icon data-slot="transaction-returned" className="rtl:-scale-x-100" />,
};

export interface TransactionOwnProps extends Omit<TransactionItem, "id" | "balance" | "at"> {
  /** The moment it was made, or its day. It shows with the list's `showTime`, and without days. */
  at?: TransactionItem["at"] | undefined;
  /** Makes the row a button, for a panel with the whole payment. With `href`, runs before the link. */
  onClick?: ((event: MouseEvent<HTMLElement>) => void) | undefined;
  /** Marks the row whose panel is open. Default `false`. */
  selected?: boolean | undefined;
  /** What can be done with it, such as a menu, at the end of the row. */
  children?: ReactNode | undefined;
}

export type TransactionProps = TransactionOwnProps &
  Omit<PartProps<"li">, keyof TransactionOwnProps>;

/** One payment: who, how, how much, and whether it has gone through. */
export const Transaction = forwardRef<HTMLElement, TransactionProps>(function Transaction(
  {
    at,
    amount,
    currency,
    name,
    detail,
    icon,
    image,
    status = "done",
    original,
    href,
    onClick,
    selected = false,
    children,
    ...props
  },
  ref,
) {
  const look = useLook("Transaction");
  const { words, locale, group, renderLink } = look;
  const isPressed = href !== undefined || onClick !== undefined;

  // What the heading above it doesn't say.
  const stamps: string[] = [];
  let machine: string | undefined;
  if (at !== undefined) {
    const isDay = isPlainDate(at);
    let wall: string | null = null;
    try {
      wall = isDay ? at : toWallTime(at, look.timeZone);
      machine = isDay ? at : new Date(epochOf(at)).toISOString();
    } catch {
      // It stands under "No date", and groupByDay has said why.
    }
    if (wall && group !== "day") {
      const day = wall.slice(0, 10);
      stamps.push(
        group === "none"
          ? formatDate(day, { locale })
          : formatDate(day, { locale, parts: { day: "numeric", month: "short" } }),
      );
    }
    if (wall && !isDay && look.showTime) {
      stamps.push(formatTimeOfDay(wall, { locale, hourCycle: look.hourCycle }));
    }
  }

  const money = look.write(amount, { currency, signed: true });
  const first =
    original && look.write(original.amount, { currency: original.currency, signed: false });
  const state = status === "done" ? undefined : words[status];
  const isText = typeof detail === "string" || typeof detail === "number";
  const hasDetail = detail != null && typeof detail !== "boolean" && detail !== "";

  const parts: { key: string; node: ReactNode }[] = [];
  if (state && status !== "done") {
    parts.push({
      key: "status",
      node: (
        <span data-slot="transaction-status" className="font-medium text-foreground">
          <span
            aria-hidden="true"
            data-slot="transaction-status-icon"
            className="me-1 inline-block align-[-0.125em] [&>svg]:size-3.5"
          >
            {statusIcons[status]}
          </span>
          {state}
        </span>
      ),
    });
  }
  if (stamps.length > 0) {
    parts.push({
      key: "time",
      node: (
        <time
          data-slot="transaction-time"
          dateTime={machine}
          dir={look.dir}
          suppressHydrationWarning
        >
          {stamps.join(", ")}
        </time>
      ),
    });
  }
  if (hasDetail) {
    parts.push({
      key: "detail",
      node: <bdi data-slot="transaction-detail">{detail}</bdi>,
    });
  }

  const said = isPressed
    ? words.row({
        name,
        detail: isText ? String(detail) : undefined,
        date: stamps.join(", ") || undefined,
        amount: money.read,
        original: first && words.original(first.read),
        status: state,
      })
    : undefined;
  // The name of the row has them already, and nobody should hear them twice.
  const isSaid = isPressed || undefined;

  return (
    <Item
      {...(props as ItemProps)}
      ref={ref}
      data-status={status}
      href={href}
      onClick={onClick}
      selected={selected}
    >
      <ItemMedia shape="circle" aria-hidden="true">
        <Avatar>
          {typeof image === "string" ? <AvatarImage src={image} alt="" /> : null}
          <AvatarFallback className="*:data-[slot=transaction-icon]:size-1/2">
            {typeof image !== "string" && image != null ? (
              <span
                data-slot="transaction-picture"
                className="size-full [&>:is(img,svg)]:size-full [&>:is(img,svg)]:object-cover"
              >
                {image}
              </span>
            ) : icon != null ? (
              <span data-slot="transaction-icon" className="[&>svg]:size-full">
                {icon}
              </span>
            ) : (
              initialsOf(name)
            )}
          </AvatarFallback>
        </Avatar>
      </ItemMedia>
      <ItemContent>
        <ItemTitle
          aria-label={said}
          suppressHydrationWarning
          render={href !== undefined ? renderLink?.({ href }) : undefined}
          // Nothing opens that would show the whole of it, so all of it stands here.
          className={isPressed ? undefined : "text-clip"}
        >
          <bdi>{name}</bdi>
        </ItemTitle>
        {parts.length > 0 && (
          <ItemDescription
            aria-hidden={(isText || !hasDetail) && isSaid}
            className={isPressed ? undefined : "text-clip"}
          >
            {parts.map(({ key, node }, i) => (
              <Fragment key={key}>
                {i > 0 && (
                  <span aria-hidden="true" data-slot="transaction-dot">
                    {" · "}
                  </span>
                )}
                {node}
              </Fragment>
            ))}
          </ItemDescription>
        )}
      </ItemContent>
      <ItemMeta
        aria-hidden={isSaid}
        className={cn(
          // Room for the name is left beside an amount of any length.
          "max-w-[50cqi] flex-col items-end gap-0 whitespace-normal text-end text-foreground text-sm leading-5",
          "@max-[20rem]/item:max-w-full @max-[20rem]/item:flex-row @max-[20rem]/item:items-baseline @max-[20rem]/item:gap-x-2 @max-[20rem]/item:text-start",
        )}
      >
        <Figure
          slot="transaction-amount"
          seen={money.seen}
          read={money.read}
          className={cn(
            "max-w-full font-semibold",
            money.way === "in" &&
              isBooked({ status }) &&
              "text-(color:--glowyx-transaction-list-in,--theme(--color-success))",
            status === "declined" && "text-muted-foreground line-through",
          )}
        />
        {first && (
          <Figure
            slot="transaction-original"
            seen={first.seen}
            read={words.original(first.read)}
            className={cn(
              "max-w-full text-muted-foreground",
              look.size === "sm" && "text-xs leading-4",
            )}
          />
        )}
      </ItemMeta>
      {children != null && children !== false && <ItemActions>{children}</ItemActions>}
    </Item>
  );
});

export interface TransactionListDayOwnProps {
  /** The day, such as `"2026-12-24"`, or a whole month, `"2026-12"`. `null` for none that is known. */
  date: PlainDate | PlainMonth | null;
  /** What stands at the end of the heading, such as the sum. */
  total?: ReactNode | undefined;
}

export type TransactionListDayProps = TransactionListDayOwnProps & PartProps<"div">;

const ground = "bg-(--glowyx-transaction-list-ground,--theme(--color-background))";

/** `Transaction`s of one day under its heading: Today, Yesterday, a weekday or the date. */
export const TransactionListDay = forwardRef<HTMLElement, TransactionListDayProps>(
  function TransactionListDay({ date, total, children, ...props }, ref) {
    const look = useLook("TransactionListDay");
    const { variant, size, locale, words } = look;
    const isMonth = date?.length === 7;
    return usePart(
      "div",
      "transaction-list-day",
      "min-w-0",
      {
        ...props,
        children: (
          <>
            <DayHeading
              date={isMonth ? null : date}
              headingLevel={look.headingLevel}
              sticky={look.sticky}
              size={size}
              dateStyle="full"
              locale={locale}
              timeZone={look.timeZone}
              now={look.now}
              // A month isn't a day, and its name takes the place of the words for none.
              labels={{
                noDate: isMonth ? formatDate(date, { locale, dateStyle: "long" }) : words.noDate,
              }}
              className={cn(
                "px-3",
                look.sticky ? ground : "py-2",
                // The first row has its line from here.
                variant === "card" && "border-b-0",
              )}
            >
              {total}
            </DayHeading>
            <ItemList variant={variant === "card" ? "card" : "lines"} size={size}>
              {children}
            </ItemList>
          </>
        ),
      },
      ref,
    );
  },
);

interface RowProps extends Pick<TransactionOwnProps, "selected"> {
  item: TransactionItem;
  onClick: TransactionListOwnProps["onItemClick"];
}

/** Drawn again only when its own payment changes: a list may have thousands. */
const Row = memo(function Row({ item, selected, onClick }: RowProps) {
  // eslint-disable-next-line -- they are only kept out of the rest
  const { id: _id, balance: _balance, ...own } = item;
  return (
    <Transaction
      {...own}
      selected={selected}
      onClick={onClick && ((event) => onClick(item, event))}
    />
  );
});

/** Leads a keyboard from "Load more" to the first row it has brought, which may be in the last day or a new one. */
function useWayOn(root: RefObject<HTMLElement | null>, ids: readonly string[]) {
  const before = useRef<readonly string[]>([]);
  useEffect(() => {
    const known = new Set(before.current);
    before.current = ids;
    if (known.size === 0 || known.size >= ids.length) return;
    if (!root.current?.querySelector("[data-slot=load-more] :focus-visible")) return;
    const row =
      root.current.querySelectorAll<HTMLElement>("[data-slot=item]")[
        ids.findIndex((id) => !known.has(id))
      ];
    if (!row) return;
    const press = row.querySelector<HTMLElement>(":is(a,button)[data-slot=item-title]");
    if (press) return press.focus();
    row.tabIndex = -1;
    row.focus();
    row.addEventListener("blur", () => row.removeAttribute("tabindex"), { once: true });
  }, [root, ids]);
}

export interface TransactionListOwnProps
  extends Pick<MoneySettings, "currency" | "locale">,
    Partial<Pick<LoadMoreOwnProps, "onLoadMore" | "hasMore" | "total" | "resetKey">> {
  /** The payments, in any order: the newest stands first, and what is pending on top of its day. */
  items?: readonly TransactionItem[] | undefined;
  /** In place of `items`: `TransactionListDay`s with `Transaction`s in them. */
  children?: ReactNode | undefined;
  /** What it is, for screen readers. Default `"Payments"`. */
  label?: string | undefined;
  /** What stands under one heading. Without groups each row has its day. Default `"day"`. */
  group?: Group | undefined;
  /**
   * What the heading says at its end: what the day moved, or what was left after it. A day with two
   * currencies says nothing, nor does the sum of the oldest one while `hasMore`. Default `"none"`.
   */
  groupTotal?: "none" | "sum" | "balance" | undefined;
  /** Lines between the rows, or a card for each day. Default `"plain"`. */
  variant?: "plain" | "card" | undefined;
  /** Rows of 44 or 56px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Writes the time of day in each row. Default `false`. */
  showTime?: boolean | undefined;
  /** `"code"` writes "EUR 4.80", where a "$" could be one of several. Default `"symbol"`. */
  currencyDisplay?: FormatMoneyOptions["currencyDisplay"] | undefined;
  /** The level of the days, one below the heading of the page's part. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** Keeps the day at the top of what scrolls until the next one comes. Default `true`. */
  sticky?: boolean | undefined;
  /** Whose days they are, such as "Europe/Berlin". Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server. Without it the server's HTML has dates, and Today follows in the browser. */
  now?: InstantLike | undefined;
  /** Makes each row a button, or runs before its link: open a panel with the whole payment. */
  onItemClick?: ((item: TransactionItem, event: MouseEvent<HTMLElement>) => void) | undefined;
  /** The `id` of the row whose panel is open. */
  selectedValue?: string | null | undefined;
  /** Draws the links with your router's own: `({ href }) => <Link href={href} />`. */
  renderLink?: ((link: { href: string }) => ReactElement) | undefined;
  /** The first ones are on their way: without a row it shows grey ones. Default `false`. */
  loading?: boolean | undefined;
  /** What an empty list shows, such as an `EmptyState`. Default `labels.empty`. */
  empty?: ReactNode | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<TransactionListLabels> | undefined;
}

export type TransactionListProps = TransactionListOwnProps &
  Omit<PartProps<"div">, keyof TransactionListOwnProps | "aria-label">;

const none: readonly TransactionItem[] = [];
/** Below so many rows all are drawn. */
const MANY = 200;

/** Money in and out of an account or a wallet, by day. For columns and sorting take a DataTable. */
export const TransactionList = forwardRef<HTMLElement, TransactionListProps>(
  function TransactionList(
    {
      items = none,
      children,
      label = "Payments",
      group = "day",
      groupTotal = "none",
      variant = "plain",
      size = "md",
      showTime = false,
      currency,
      currencyDisplay,
      locale: ownLocale,
      headingLevel = 3,
      sticky = true,
      timeZone: ownZone,
      now: ownNow,
      onItemClick,
      selectedValue = null,
      renderLink,
      onLoadMore,
      hasMore = false,
      total,
      resetKey,
      loading = false,
      empty,
      labels,
      ...props
    },
    forwardedRef,
  ) {
    const root = useRef<HTMLElement>(null);
    const ref = useMergedRefs<HTMLElement>(forwardedRef, root);
    const money = useMoney({ currency, locale: ownLocale }, "TransactionList");
    const { timeZone, now, hourCycle } = useDateSettings({
      locale: money.locale,
      timeZone: ownZone,
      now: ownNow,
    });

    const look = useMemo<Look>(() => {
      const words = { ...english, ...labels };
      return {
        ...{ variant, size, headingLevel, sticky, showTime, group, renderLink },
        ...{ timeZone, now, hourCycle, words },
        locale: money.locale,
        dir: directionOf(money.locale),
        write(amount, { currency, signed }) {
          const as = { currencyDisplay, ...(currency !== undefined && { currency }) };
          const plain = money.format(amount, { ...as, signDisplay: "never" });
          // As wide as the plus, so that both can be told apart at a glance.
          const seen = money
            .format(amount, { ...as, signDisplay: "exceptZero" })
            .replace("-", "\u2212");
          // What is too small for a cent has neither a sign nor a way.
          if (!signed || seen === plain) return { plain, seen: plain, read: plain, way: "none" };
          return Number(amount) > 0
            ? { plain, seen, read: words.moneyIn(plain), way: "in" }
            : { plain, seen, read: words.moneyOut(plain), way: "out" };
        },
      };
    }, [
      variant,
      size,
      headingLevel,
      sticky,
      showTime,
      group,
      renderLink,
      timeZone,
      now,
      hourCycle,
      labels,
      money,
      currencyDisplay,
    ]);
    const { words } = look;

    const groups = useMemo(
      () => groupTransactions(items, { timeZone, group }),
      [items, timeZone, group],
    );
    /** The day that older ones may still be loaded into. Its sum would be wrong until then. */
    const unfinished = hasMore && groupTotal === "sum" && groups.filter(({ date }) => date).at(-1);
    const ids = useMemo(() => groups.flatMap(({ items }) => items.map(({ id }) => id)), [groups]);
    useWayOn(root, ids);

    const isOwn = children != null && children !== false;
    const isEmpty = !isOwn && items.length === 0;

    const press = useStableCallback((item: TransactionItem, event: MouseEvent<HTMLElement>) =>
      onItemClick?.(item, event),
    );
    const draw = (item: TransactionItem) => (
      <Row
        key={item.id}
        item={item}
        selected={item.id === selectedValue}
        onClick={onItemClick && press}
      />
    );

    const totalText = (rows: readonly TransactionItem[]) => {
      if (groupTotal === "none") return null;
      const found = totalOf(rows, groupTotal, money.currency);
      if (!found) return null;
      const { amount, currency, pending } = found;
      const { plain, seen, read, way } = look.write(amount, { currency, signed: true });
      if (groupTotal === "balance") {
        // What is there has no plus. Only what is owed has a sign.
        return (
          <Figure
            slot="transaction-list-total"
            seen={words.balance(way === "out" ? seen : plain)}
            read={words.balance(way === "out" ? read : plain)}
          />
        );
      }
      return (
        <Figure
          slot="transaction-list-total"
          seen={words.sumShort(seen, pending)}
          read={words.sum(read, pending)}
        />
      );
    };

    return usePart(
      "div",
      "transaction-list",
      "relative flex w-full min-w-0 flex-col gap-4 text-foreground",
      {
        ...props,
        children: (
          <LookContext.Provider value={look}>
            {isOwn && children}
            {!isOwn &&
              groups.map((one) => {
                const { date, items: rows } = one;
                return group === "none" ? (
                  <ItemList key="all" variant={variant === "card" ? "card" : "lines"} size={size}>
                    {rows.map(draw)}
                  </ItemList>
                ) : (
                  <TransactionListDay
                    key={date ?? "none"}
                    date={date}
                    total={one === unfinished ? null : totalText(rows)}
                    {...(items.length > MANY && {
                      className: "[content-visibility:auto] print:[content-visibility:visible]",
                      // What its rows will take, so that the scrollbar is right before they are drawn.
                      style: {
                        containIntrinsicBlockSize: `auto ${rows.length * (size === "sm" ? 2.75 : 3.5) + 2.5}rem`,
                      },
                    })}
                  >
                    {rows.map(draw)}
                  </TransactionListDay>
                );
              })}
            {isEmpty && loading && (
              <TransactionListSkeleton variant={variant} size={size} label={labels?.loading} />
            )}
            {isEmpty && !loading && !hasMore && (
              <div
                data-slot="transaction-list-empty"
                className={
                  empty === undefined ? "px-3 py-10 text-center text-muted-foreground text-sm" : ""
                }
              >
                {empty ?? words.empty}
              </div>
            )}
            {onLoadMore && !(isEmpty && !hasMore) && !(isEmpty && loading) && (
              <LoadMore
                onLoadMore={onLoadMore}
                hasMore={hasMore}
                resetKey={resetKey}
                loaded={isOwn ? undefined : items.length}
                total={total}
                variant={total === undefined ? "button" : "progress"}
                loading={loading}
                labels={labels}
              />
            )}
          </LookContext.Provider>
        ),
      },
      ref,
      { role: "group", "aria-label": label, "data-variant": variant, "data-size": size },
    );
  },
);

export interface TransactionListSkeletonOwnProps
  extends Pick<TransactionListOwnProps, "variant" | "size"> {
  /** How many grey rows it has. Default `5`. */
  rows?: number | undefined;
  /** What a screen reader hears. Default `"Loading"`. */
  label?: string | undefined;
}

export type TransactionListSkeletonProps = TransactionListSkeletonOwnProps &
  Omit<PartProps<"div">, "children">;

/** Grey rows in the size of the real ones, while the first payments are on their way. */
export const TransactionListSkeleton = forwardRef<HTMLElement, TransactionListSkeletonProps>(
  function TransactionListSkeleton(
    { rows = 5, variant = "plain", size = "md", label = "Loading", ...props },
    ref,
  ) {
    return usePart(
      "div",
      "transaction-list-skeleton",
      "relative w-full min-w-0",
      {
        ...props,
        children: (
          <>
            <span data-slot="transaction-list-loading" className="sr-only">
              {label}
            </span>
            <div
              data-slot="transaction-list-skeleton-heading"
              aria-hidden="true"
              className="flex h-9 items-center px-3"
            >
              <Skeleton className="h-3 w-20" />
            </div>
            <div
              data-slot="transaction-list-skeleton-rows"
              aria-hidden="true"
              className={cn(
                variant === "card" &&
                  "rounded-(--glowyx-item-list-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-(length:--glowyx-line,1px) border-border bg-card",
              )}
            >
              {Array.from({ length: rows }, (_, i) => (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: grey rows are all the same
                  key={i}
                  data-slot="transaction-list-skeleton-row"
                  className={cn(
                    "flex items-center gap-3 border-border px-3 not-first:border-t",
                    size === "sm" ? "h-11" : "h-14",
                  )}
                >
                  <Skeleton
                    className={cn("shrink-0 rounded-full", size === "sm" ? "size-7" : "size-9")}
                  />
                  <div
                    data-slot="transaction-list-skeleton-words"
                    className="flex min-w-0 flex-1 flex-col gap-1.5"
                  >
                    <Skeleton className={cn("h-3.5", i % 2 ? "w-2/5" : "w-3/5")} />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                  <Skeleton className="h-3.5 w-14" />
                </div>
              ))}
            </div>
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-size": size },
    );
  },
);
