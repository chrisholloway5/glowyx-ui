"use client";

import { cn } from "cn";
import {
  CircleCheckIcon,
  CircleXIcon,
  EllipsisIcon,
  type LucideIcon,
  PackageIcon,
  TriangleAlertIcon,
  TruckIcon,
} from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useContext,
  useState,
} from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { formatDate } from "../../lib/date-format.js";
import { isPlainDate } from "../../lib/date-utils.js";
import { LateMenu } from "../../lib/late-menu.js";
import type { MoneyAmount } from "../../lib/money.js";
import type { Status } from "../../lib/status-styles.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { toneRing } from "../../lib/tone-styles.js";
import { Button, type ButtonOwnProps, buttonVariants } from "./button.js";
import { Image } from "./image.js";
import { ImagePlaceholder } from "./image-placeholder.js";
import { LinkArea, LinkOverlay } from "./link-overlay.js";
import { Price } from "./price.js";

export interface OrderCardState {
  /** The state in words, with its day if there is one: "Arrives Tuesday". */
  label: string;
  /** Its icon and the icon's colour. Default `"default"`. */
  tone?: Status | undefined;
  /** What the label leaves open: "2 of 3 delivered". */
  detail?: ReactNode | undefined;
  /** An icon of your own instead of the tone's. `null` leaves it out. */
  icon?: ReactNode | undefined;
}

export interface OrderCardItem {
  name: string;
  /** The address of its picture, or a picture of your own. Without one there is a drawing. */
  image?: ReactNode | undefined;
  /** Default `1`. */
  quantity?: number | undefined;
}

export interface OrderCardAction {
  /** What it does, such as "Return items". The order's number is added to its name. */
  label: string;
  /** Makes it a link. */
  href?: string | undefined;
  /** Makes it a button. While a promise that it returns is pending, the button shows that. */
  onClick?: (() => unknown) | undefined;
  /** Your router's link. */
  render?: ReactElement | undefined;
  /** Default `"outline"`. */
  variant?: ButtonOwnProps["variant"] | undefined;
  icon?: ReactNode | undefined;
  disabled?: boolean | undefined;
}

export interface OrderCardLabels {
  /** Default "Order 10482". */
  order: (number: string) => string;
  /** What a screen reader calls the card. Default "Order 10482, Arrives Tuesday". */
  name: (order: string, status: string) => string;
  /** What it calls the link and each action. Default "Return items, order 10482". */
  action: (label: string, number: string) => string;
  /** One of several goods. Default "2 × Linen shirt", or the name alone. */
  item: (name: string, quantity: number) => string;
  /** What it reads for "+3". Default "3 more items". */
  more: (count: number) => string;
  /** The button that opens the other actions. Default "More actions for order 10482". */
  moreActions: (number: string) => string;
}

export interface OrderCardOwnProps extends Pick<MoneySettings, "currency" | "locale"> {
  /** The order's number, as your customers know it. */
  number: string | number;
  /** How it stands. The words are yours, as every shop has its own states. */
  status: OrderCardState;
  /** When it was placed: a moment, or a day such as "2026-03-06". */
  placedAt?: InstantLike | null | undefined;
  /**
   * The shop's time zone, such as "Europe/Berlin", in which the day is worked out. Default: the
   * DateSettingsProvider's, else the reader's.
   */
  timeZone?: TimeZoneId | undefined;
  /** What it cost. */
  total?: MoneyAmount | null | undefined;
  /** Where the order is shown. The whole card leads there. */
  href?: string | undefined;
  /** Your router's link instead of `href`. */
  linkRender?: ReactElement | undefined;
  /** `row` puts everything side by side, and is a card where it is under 30rem wide. Default `"card"`. */
  variant?: "card" | "row" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** How far it has come, from 0 to 1, as a thin line along the top edge. */
  progress?: number | undefined;
  /** Dims the pictures. The words stay as they are. Default `false`. */
  cancelled?: boolean | undefined;
  /** The level of the headline. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** The words, for another language. */
  labels?: Partial<OrderCardLabels> | undefined;
  /** The parts. Default an OrderCardHeader. */
  children?: ReactNode | undefined;
}

export type OrderCardProps = OrderCardOwnProps &
  Omit<ComponentPropsWithoutRef<"article">, keyof OrderCardOwnProps>;

const defaultLabels: OrderCardLabels = {
  order: (number) => `Order ${number}`,
  name: (order, status) => `${order}, ${status}`,
  action: (label, number) => `${label}, order ${number}`,
  item: (name, quantity) => (quantity === 1 ? name : `${quantity} × ${name}`),
  more: (count) => (count === 1 ? "1 more item" : `${count} more items`),
  moreActions: (number) => `More actions for order ${number}`,
};

interface OrderCardContextValue
  extends Pick<
    OrderCardOwnProps,
    | "status"
    | "placedAt"
    | "timeZone"
    | "total"
    | "currency"
    | "locale"
    | "href"
    | "linkRender"
    | "cancelled"
  > {
  number: string;
  isRow: boolean;
  isSmall: boolean;
  Heading: "h2" | "h3" | "h4" | "h5" | "h6";
  words: OrderCardLabels;
}

const OrderCardContext = createContext<OrderCardContextValue | null>(null);

function useOrderCard(part: string): OrderCardContextValue {
  const context = useContext(OrderCardContext);
  if (!context) throw new Error(`${part} must be placed inside an OrderCard`);
  return context;
}

/** One past order in a list. How it stands is its headline, and its number and day are small print. */
export const OrderCard = forwardRef<HTMLElement, OrderCardProps>(function OrderCard(
  {
    number,
    status,
    placedAt,
    timeZone,
    total,
    currency,
    locale,
    href,
    linkRender,
    variant = "card",
    size = "md",
    progress,
    cancelled = false,
    headingLevel = 3,
    labels,
    className,
    children = <OrderCardHeader />,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const id = String(number);
  const isRow = variant === "row";
  const isSmall = size === "sm";
  const done = progress === undefined ? 0 : Math.min(Math.max(progress || 0, 0), 1);
  return (
    <OrderCardContext.Provider
      value={{
        number: id,
        status,
        placedAt,
        timeZone,
        total,
        currency,
        locale,
        href,
        linkRender,
        cancelled,
        isRow,
        isSmall,
        Heading: `h${headingLevel}`,
        words,
      }}
    >
      <LinkArea
        ref={ref}
        lift={href !== undefined || linkRender !== undefined}
        render={<article />}
        data-slot="order-card"
        data-variant={variant}
        data-size={size}
        data-cancelled={cancelled ? "" : undefined}
        aria-label={words.name(words.order(id), status.label)}
        // The state may hold a day, and a server doesn't write each as the reader's browser does.
        suppressHydrationWarning
        className={cn(
          // The container and the box of the link's surface are one element, or the first would hold the
          // second. So its width can't come from what is in it.
          "@container box-border block w-full min-w-0 rounded-(--glowyx-order-card-radius,--theme(--radius-xl)) border border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs",
          className,
        )}
        {...(props as PartProps<"div">)}
      >
        {progress !== undefined && (
          // Beside the words, which say the same. The box cuts the line to the card's round corners.
          <span
            aria-hidden="true"
            data-slot="order-card-progress"
            className="pointer-events-none absolute -inset-px overflow-hidden rounded-[inherit]"
          >
            <span
              data-slot="order-card-track"
              className="block h-0.75 bg-[color-mix(in_oklab,var(--glowyx-order-card-fill,--theme(--color-primary))_15%,transparent)] [print-color-adjust:exact]"
            >
              <span
                data-slot="order-card-indicator"
                className="block h-full rounded-e-full bg-(--glowyx-order-card-fill,--theme(--color-primary)) shadow-[0_0_0.75rem_color-mix(in_oklab,var(--glowyx-order-card-fill,--theme(--color-primary))_calc(80%_*_var(--glow-dark,0)),transparent)] transition-[width] duration-300 motion-reduce:transition-none forced-colors:bg-[Highlight]"
                style={{ width: `${done * 100}%` }}
              />
            </span>
          </span>
        )}
        <div
          data-slot="order-card-body"
          className={cn(
            "flex min-w-0 flex-col",
            isSmall
              ? "gap-3 p-(--glowyx-order-card-pad,--spacing(3))"
              : "gap-4 p-(--glowyx-order-card-pad,--spacing(4))",
            // Actions that don't fit beside the rest go below it.
            isRow &&
              "@min-[30rem]:flex-row @min-[30rem]:flex-wrap @min-[30rem]:items-center @min-[30rem]:gap-x-5 @min-[30rem]:gap-y-3",
          )}
        >
          {children}
        </div>
      </LinkArea>
    </OrderCardContext.Provider>
  );
});

export interface OrderCardStatusOwnProps {
  /** The state in words. Default the card's. */
  label?: string | undefined;
  /** Default the card's. */
  tone?: Status | undefined;
  /** Default the card's. */
  detail?: ReactNode | undefined;
  /** Default the card's. */
  icon?: ReactNode | undefined;
}

export type OrderCardStatusProps = OrderCardStatusOwnProps &
  Omit<PartProps<"div">, keyof OrderCardStatusOwnProps | "children">;

const icons: Record<Status, LucideIcon> = {
  default: PackageIcon,
  info: TruckIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  error: CircleXIcon,
};

/** At large text on a small phone the words go below the icon, before one of them is cut in two. */
const headline = "min-w-0 flex-1 basis-18";

/** The headline: how the order stands. It is the link to the order, and its surface is the card. */
export const OrderCardStatus = forwardRef<HTMLElement, OrderCardStatusProps>(
  function OrderCardStatus({ label, tone, detail, icon, ...props }, ref) {
    const {
      status,
      number,
      href,
      linkRender,
      isSmall,
      Heading,
      words: labels,
    } = useOrderCard("OrderCardStatus");
    const text = label ?? status.label;
    const color = tone ?? status.tone ?? "default";
    const Icon = icons[color];
    const own = icon !== undefined ? icon : status.icon;
    const more = detail ?? status.detail;
    const words = isSmall ? "text-sm leading-5" : "text-base leading-6";
    return usePart(
      "div",
      "order-card-status",
      "min-w-0 wrap-anywhere",
      {
        ...props,
        children: (
          <>
            <Heading
              data-slot="order-card-headline"
              className={cn("m-0 flex flex-wrap items-start gap-x-2 font-semibold", words)}
            >
              {own !== null && (
                <span
                  aria-hidden="true"
                  data-slot="order-card-icon"
                  className={cn(
                    "flex h-lh shrink-0 items-center text-(--glowyx-tone) forced-colors:text-[CanvasText] [&_svg]:size-4.5",
                    toneRing[color],
                  )}
                >
                  {own ?? <Icon />}
                </span>
              )}
              {href !== undefined || linkRender ? (
                <LinkOverlay
                  href={href}
                  render={linkRender}
                  aria-label={labels.action(text, number)}
                  className={headline}
                  suppressHydrationWarning
                >
                  <bdi suppressHydrationWarning>{text}</bdi>
                </LinkOverlay>
              ) : (
                <bdi className={`glowyx ${headline}`} suppressHydrationWarning>
                  {text}
                </bdi>
              )}
            </Heading>
            {more != null && (
              <div data-slot="order-card-detail" className="mt-0.5 text-sm leading-5">
                {typeof more === "string" ? <bdi suppressHydrationWarning>{more}</bdi> : more}
              </div>
            )}
          </>
        ),
      },
      ref,
      { "data-tone": color },
    );
  },
);

export type OrderCardHeaderProps = PartProps<"div">;

/** The state, with the number and the day below it and the total at the end. */
export const OrderCardHeader = forwardRef<HTMLElement, OrderCardHeaderProps>(
  function OrderCardHeader({ children = <OrderCardStatus />, ...props }, ref) {
    const { number, placedAt, timeZone, total, currency, locale, isRow, isSmall, words } =
      useOrderCard("OrderCardHeader");
    const money = useMoney({ locale }, "OrderCard");
    const dates = useDateSettings({ locale: money.locale, timeZone });

    let time: { machine: string; text: string } | undefined;
    if (placedAt != null) {
      const isDay = isPlainDate(placedAt);
      const day = isDay ? placedAt : toWallTime(placedAt, dates.timeZone).slice(0, 10);
      time = {
        machine: isDay ? placedAt : new Date(epochOf(placedAt)).toISOString(),
        text: formatDate(day, { locale: money.locale }),
      };
    }

    const order = words.order(number);
    const at = order.indexOf(number);
    return usePart(
      "div",
      "order-card-header",
      cn(
        // With large text on a small phone the total goes below.
        "flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-1",
        isRow && "@min-[30rem]:flex-1 @min-[30rem]:basis-48 @min-[30rem]:items-center",
      ),
      {
        ...props,
        children: (
          <>
            <div
              data-slot="order-card-main"
              className="flex min-w-0 flex-1 basis-32 flex-col gap-1"
            >
              {children}
              <p
                data-slot="order-card-meta"
                className="m-0 text-muted-foreground text-sm leading-5 wrap-anywhere"
              >
                {order.slice(0, Math.max(at, 0))}
                {/* Above the link's surface, so that it can be selected and copied. */}
                <bdi
                  data-slot="order-card-number"
                  className="relative z-2 cursor-text select-text tabular-nums"
                >
                  {at < 0 ? order : number}
                </bdi>
                {at >= 0 && order.slice(at + number.length)}
                {time && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <time
                      data-slot="order-card-date"
                      dateTime={time.machine}
                      // On a page of the other direction its day would change places with its year.
                      dir="auto"
                      className="inline-block max-w-full"
                      suppressHydrationWarning
                    >
                      {time.text}
                    </time>
                  </>
                )}
              </p>
            </div>
            {total != null && (
              <Price
                data-slot="order-card-total"
                value={total}
                currency={currency}
                locale={locale}
                free={false}
                size="sm"
                className={cn(
                  "max-w-full shrink-0 font-semibold",
                  isSmall ? "leading-5" : "leading-6",
                )}
              />
            )}
          </>
        ),
      },
      ref,
    );
  },
);

export interface OrderCardItemsOwnProps {
  items: readonly OrderCardItem[];
  /** How many are shown before "+3", which counts pieces and not kinds. Default `4`. */
  limit?: number | undefined;
  /** Pictures, or the names in one sentence. Default `"pictures"`. */
  look?: "pictures" | "names" | undefined;
}

export type OrderCardItemsProps = OrderCardItemsOwnProps & Omit<PartProps<"div">, "children">;

const quantityOf = ({ quantity = 1 }: OrderCardItem) => quantity;

/** What was bought. A single thing has its name beside its picture. */
export const OrderCardItems = forwardRef<HTMLElement, OrderCardItemsProps>(function OrderCardItems(
  { items, limit = 4, look = "pictures", ...props },
  ref,
) {
  const { isRow, isSmall, cancelled, locale, words } = useOrderCard("OrderCardItems");
  const money = useMoney({ locale }, "OrderCard");
  const shown = items.slice(0, Math.max(limit, 1)).map((item, place) => ({ ...item, place }));
  const rest = items.slice(shown.length).reduce((sum, item) => sum + quantityOf(item), 0);
  const nameOf = (item: OrderCardItem) => words.item(item.name, quantityOf(item));
  const isNames = look === "names";
  const single = items.length === 1;
  const box = isSmall ? "max-w-10 rounded-lg" : "max-w-14 rounded-lg";

  const pictures = (
    <ul data-slot="order-card-list" className="m-0 flex min-w-0 list-none gap-2 p-0">
      {shown.map((item) => {
        const { image } = item;
        const count = quantityOf(item);
        // Its name stands beside it then, and would be read twice.
        const alt = single ? "" : nameOf(item);
        const picture = cn("aspect-square w-full", box, cancelled && "opacity-50 grayscale");
        return (
          <li
            key={item.place}
            data-slot="order-card-item"
            className={cn(
              "relative flex min-w-0 flex-1 items-center gap-3",
              !single && (isSmall ? "max-w-10" : "max-w-14"),
            )}
          >
            {typeof image === "string" ? (
              <Image src={image} alt={alt} ratio={1} frame="line" className={picture} />
            ) : image ? (
              <>
                <span
                  aria-hidden="true"
                  data-slot="order-card-picture"
                  className={cn("block overflow-hidden *:size-full", picture)}
                >
                  {image}
                </span>
                {/* Beside the picture and not around it: inside an image a screen reader reaches nothing. */}
                {alt && (
                  <span
                    role="img"
                    aria-label={alt}
                    data-slot="order-card-picture-name"
                    className="pointer-events-none absolute inset-0"
                  />
                )}
              </>
            ) : (
              <ImagePlaceholder
                kind="product"
                size="sm"
                label={alt || undefined}
                className={picture}
              />
            )}
            {!single && count > 1 && (
              <span
                aria-hidden="true"
                data-slot="order-card-quantity"
                className="absolute -end-1 -top-1 min-w-4.5 rounded-full border border-border bg-card px-1 text-center font-medium text-[0.6875rem] leading-4 tabular-nums"
              >
                {count}
              </span>
            )}
            {single && (
              <span data-slot="order-card-name" className="min-w-0 flex-1 text-sm wrap-anywhere">
                {nameOf(item)}
              </span>
            )}
          </li>
        );
      })}
      {rest > 0 && (
        <li
          data-slot="order-card-rest"
          className={cn(
            "relative flex aspect-square min-w-0 flex-1 items-center justify-center bg-muted font-medium text-sm tabular-nums forced-colors:border",
            box,
          )}
        >
          <span aria-hidden="true" data-slot="order-card-rest-count">
            <bdi>+{rest}</bdi>
          </span>
          <span data-slot="order-card-rest-label" className="sr-only">
            {words.more(rest)}
          </span>
        </li>
      )}
    </ul>
  );

  return usePart(
    "div",
    "order-card-items",
    cn(
      "min-w-0",
      // They come first there, and are as wide in every row, so that the rows line up.
      isRow && ["@min-[30rem]:-order-1", isSmall ? "@min-[30rem]:w-46" : "@min-[30rem]:w-54"],
    ),
    {
      ...props,
      children:
        items.length === 0 ? null : isNames ? (
          <p
            data-slot="order-card-names"
            className="m-0 text-sm leading-5 wrap-anywhere"
            suppressHydrationWarning
          >
            {new Intl.ListFormat(money.locale as string | undefined, {
              style: "long",
              type: "conjunction",
            }).format([...shown.map(nameOf), ...(rest > 0 ? [words.more(rest)] : [])])}
          </p>
        ) : (
          pictures
        ),
    },
    ref,
  );
});

export interface OrderCardActionsOwnProps {
  /** What can be done, the most wanted first. */
  actions?: readonly OrderCardAction[] | undefined;
  /** How many of them are buttons. The others go into a menu. Default `2`. */
  fold?: number | undefined;
  /** Parts of your own, after the buttons. They are never folded. */
  children?: ReactNode | undefined;
}

export type OrderCardActionsProps = OrderCardActionsOwnProps & Omit<PartProps<"div">, "children">;

/** Long words wrap in it, where a button of its own accord would stick out of a narrow card. */
const actionClasses = "h-auto min-h-8 max-w-full shrink whitespace-normal py-1 text-center";

/** An action that leads somewhere, as a link that looks like a button. */
function ActionLink({
  action: { href, render, label, icon, variant = "outline", onClick },
  name,
}: {
  action: OrderCardAction;
  name: string;
}) {
  return usePart(
    "a",
    "order-card-action",
    cn(buttonVariants({ variant, size: "sm" }), actionClasses),
    {
      render,
      onClick,
      children: (
        <>
          {icon}
          {label}
        </>
      ),
    },
    null,
    { "aria-label": name, ...(href !== undefined && { href }) },
  );
}

const isPromise = (value: unknown): value is Promise<unknown> =>
  typeof (value as Promise<unknown> | undefined)?.finally === "function";

/** What can be done with the order. Each button's name has the order's number in it. */
export const OrderCardActions = forwardRef<HTMLElement, OrderCardActionsProps>(
  function OrderCardActions({ actions = [], fold = 2, children, ...props }, ref) {
    const { number, isRow, words } = useOrderCard("OrderCardActions");
    const [pending, setPending] = useState<readonly string[]>([]);
    const run = ({ label, onClick }: OrderCardAction) => {
      const result = onClick?.();
      if (!isPromise(result)) return;
      setPending((all) => [...all, label]);
      // What it is rejected with goes on to the page, as it would without this.
      void result.finally(() => setPending((all) => all.filter((each) => each !== label)));
    };
    const isLink = ({ href, render }: OrderCardAction) => href !== undefined || render;

    const shown = actions.slice(0, Math.max(fold, 0));
    const folded = actions.slice(shown.length);
    return usePart(
      "div",
      "order-card-actions",
      cn("flex min-w-0 flex-wrap items-center gap-2", isRow && "@min-[30rem]:ms-auto"),
      {
        ...props,
        children: (
          <>
            {shown.map((action) => {
              const { label, icon, disabled, variant = "outline" } = action;
              const name = words.action(label, number);
              return isLink(action) && !disabled ? (
                <ActionLink key={label} action={action} name={name} />
              ) : (
                <Button
                  key={label}
                  data-slot="order-card-action"
                  size="sm"
                  variant={variant}
                  className={actionClasses}
                  aria-label={name}
                  disabled={disabled}
                  loading={pending.includes(label)}
                  onClick={() => run(action)}
                >
                  {icon}
                  {label}
                </Button>
              );
            })}
            {children}
            {folded.length > 0 && (
              <LateMenu
                align="end"
                trigger={
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={words.moreActions(number)}
                    loading={folded.some(({ label }) => pending.includes(label))}
                  >
                    <EllipsisIcon />
                  </Button>
                }
              >
                {({ MenuItem, MenuLinkItem }) =>
                  folded.map((action) => {
                    const { label, icon, href, render, disabled, variant } = action;
                    return isLink(action) && !disabled ? (
                      <MenuLinkItem
                        key={label}
                        href={href}
                        render={render}
                        onClick={action.onClick}
                      >
                        {icon}
                        {label}
                      </MenuLinkItem>
                    ) : (
                      <MenuItem
                        key={label}
                        disabled={disabled}
                        variant={variant === "destructive" ? "destructive" : "default"}
                        onClick={() => run(action)}
                      >
                        {icon}
                        {label}
                      </MenuItem>
                    );
                  })
                }
              </LateMenu>
            )}
          </>
        ),
      },
      ref,
    );
  },
);
