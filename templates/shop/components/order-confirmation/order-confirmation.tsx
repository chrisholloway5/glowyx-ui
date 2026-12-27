"use client";

import { cn } from "cn";
import {
  AddressDisplay,
  AddToCalendar,
  buttonVariants,
  CartLine,
  CartLineImage,
  CartLineOption,
  CartLineOptions,
  CartLinePrice,
  CartLineTitle,
  CopyButton,
  DeliveryTracker,
  formatDate,
  formatMoney,
  type InstantLike,
  isPlainDate,
  Link,
  MoneyProvider,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryLines,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
  orderStatus,
  ResultMark,
  Section,
  type SectionProps,
  shipmentStatus,
  sumMoney,
  type TimeZoneId,
  toWallTime,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";
import {
  OrderConfirmationAccount,
  type OrderConfirmationAnswer,
  OrderConfirmationEmail,
  OrderConfirmationTitle,
} from "./order-confirmation-asks";
import {
  type OrderConfirmationOrder,
  type OrderLimit,
  follow as ourFollow,
  help as ourHelp,
  labels as ourLabels,
  locale as ourLocale,
  now as ourNow,
  order as ourOrder,
  passwordLength as ourPasswordLength,
  timeZone as ourTimeZone,
  unlock as ourUnlock,
} from "./order-confirmation-data";
import { OrderConfirmationPicture } from "./order-confirmation-picture";

type Labels = typeof ourLabels;
type Place = { label: string; href: string };

export interface OrderConfirmationProps extends Omit<SectionProps, "title" | "children"> {
  order?: OrderConfirmationOrder;
  /** The time on your server. */
  now?: InstantLike | undefined;
  /** The zone of your shop, in which its days end. */
  timeZone?: TimeZoneId;
  follow?: Place | null;
  /** Where somebody who has only the link says who they are. */
  unlock?: Place | null;
  help?: (Place & { text: string }) | null;
  /**
   * Changes the email of the order and sends the confirmation again. Give back `{ error }` when it can't. `null` when
   * it is too late for that: the email then stands there without a button.
   */
  onChangeEmail?: ((email: string) => OrderConfirmationAnswer) | null | undefined;
  /** Makes an account of a guest's order. Without a guest nothing is offered. */
  onCreateAccount?: ((password: string) => OrderConfirmationAnswer) | undefined;
  /** Whether guests are offered an account. */
  account?: boolean;
  passwordLength?: number;
  /**
   * Moves the focus to the title, so that it is read out. Set it when the checkout leads here without a new page
   * being loaded.
   */
  focusTitle?: boolean;
  locale?: string;
  labels?: { [Name in keyof Labels]?: Labels[Name] } | undefined;
  /** What stands below, such as Product Shelf. */
  children?: ReactNode;
}

/** The time in the shop's zone. Without yours the clock of whoever draws the page counts. */
const todayAt = (now: InstantLike | undefined, timeZone: TimeZoneId) =>
  toWallTime(now ?? Date.now(), timeZone);

const linkButton = (variant: "default" | "outline") =>
  cn(
    buttonVariants({ variant }),
    "h-auto min-h-10 min-w-0 max-w-full shrink whitespace-normal wrap-anywhere py-1.5 text-center @max-md/section:w-full",
  );

/** With large text on a small phone the edges take less, so that words stay whole. */
const card =
  "min-w-0 rounded-xl border border-border bg-card p-5 text-card-foreground @lg/section:p-6 @max-[14rem]/section:px-3";

const marks = {
  paid: "success",
  later: "success",
  checking: "info",
  open: "info",
  failed: "error",
  cancelled: "info",
} as const;

/** The end of a checkout: that it worked, whether it is paid, when it comes, and what was ordered. */
export function OrderConfirmation({
  order = ourOrder,
  now = order === ourOrder ? ourNow : undefined,
  timeZone = ourTimeZone,
  follow = ourFollow,
  unlock = ourUnlock,
  help = ourHelp,
  onChangeEmail,
  onCreateAccount,
  account = true,
  passwordLength = ourPasswordLength,
  focusTitle = false,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 1,
  children,
  ...props
}: OrderConfirmationProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { number, customer, payment, pickup, currency, amounts } = order;
  // An address without its name is one that somebody forgot to leave out.
  const addresses = customer && order.addresses;
  const [corrected, setCorrected] = useState<{ number: string; from: string; email: string }>();
  /** The one that was corrected here, until your server has another. */
  const email =
    corrected?.number === number && corrected.from === customer?.email
      ? corrected.email
      : (customer?.email ?? "");
  const isCancelled = order.status === "cancelled";
  const state = isCancelled ? "cancelled" : payment.state;
  const waits = state === "open" || state === "checking" || state === "failed";
  const Heading = `h${Math.min(headingLevel + 1, 6)}` as "h2";
  const level = Math.min(headingLevel + 1, 6) as 2;

  const today = todayAt(now, timeZone);
  const day = (date: string) =>
    formatDate(date, { locale, parts: { weekday: "long", day: "numeric", month: "long" } });
  const isOver = (until: OrderLimit) =>
    isPlainDate(until) ? today.slice(0, 10) > until : today >= toWallTime(until, timeZone);
  /** "13 January", or with the time of one that ends within a day. One that has gone by isn't said any more. */
  const limit = (until: OrderLimit | undefined) => {
    if (until === undefined || isOver(until)) return undefined;
    if (isPlainDate(until)) return day(until);
    return formatDate(toWallTime(until, timeZone), {
      locale,
      parts: { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" },
    });
  };
  const money = (amount: string) => formatMoney(amount, { currency, locale });

  const total = money(amounts.total);
  // The digits of a card are for its owner alone, and so is the code that gets the goods.
  const by = customer && payment.last4 ? labels.card(payment.last4) : labels.by[payment.kind];
  const notes = {
    paid: labels.paidNote(total, by),
    later: labels.laterNote(total, payment.kind === "invoice" ? payment.label : by),
    checking: labels.checkingNote(total),
    open: labels.openNote(total, limit(payment.until)),
    failed: labels.failedNote(limit(payment.until)),
    cancelled: labels.cancelledNote,
  };
  const { transfer } = payment;
  const changeUntil = limit(order.changeAddress?.until);
  // Once it is too late the link would lead to a page that says so.
  const changeAddress =
    order.changeAddress?.until === undefined || changeUntil ? order.changeAddress : undefined;
  const isClosed = isCancelled || order.status === "returned" || order.status === "refunded";
  const wasSent = order.shipments.length > 0;
  const isUpcoming = (date: string | undefined): date is string =>
    date !== undefined && date >= today.slice(0, 10);

  // What was promised holds until it has left. After that, or a day too late, its own page knows better.
  const status = orderStatus(order, { order: labels.states });
  let headline = labels.noDay;
  if (pickup) {
    headline =
      order.status === "ready-for-pickup" ? labels.collect(day(pickup.until)) : labels.collectLater;
  } else if (wasSent) headline = status.detail ?? status.label;
  else if (order.parcels && order.parcels.length > 1)
    headline = labels.parcels(order.parcels.length);
  // Before it is paid nothing leaves, so no day is said.
  else if (waits) headline = labels.progress;
  else if (isUpcoming(order.arrives)) headline = labels.arrives(day(order.arrives));

  const way = shipmentStatus(
    { status: "preparing", pickup },
    { shipment: labels.states, collected: labels.collected },
  );
  const steps = [
    { id: "received", label: labels.received },
    ...(waits ? [{ id: "payment", label: labels.payment }] : []),
    ...way.steps,
  ];
  const lines = new Map(order.lines.map((line) => [line.id, line]));
  const pieces = order.lines.reduce((sum, { quantity }) => sum + quantity, 0);
  const isSame = JSON.stringify(addresses?.delivery) === JSON.stringify(addresses?.billing);

  return (
    <Section headingLevel={headingLevel} spacing="sm" {...props}>
      <MoneyProvider currency={currency} locale={locale}>
        <div className="mx-auto grid max-w-3xl grid-cols-1 gap-6">
          <header className="flex min-w-0 flex-col items-start">
            <ResultMark result={marks[state]} size="sm" halo={false} className="mb-4" />
            <OrderConfirmationTitle focus={focusTitle}>
              {labels[state](customer?.name)}
            </OrderConfirmationTitle>
            <p
              className="m-0 mt-3 max-w-prose text-base leading-7 wrap-anywhere"
              suppressHydrationWarning
            >
              {notes[state]}
            </p>
            {payment.href && (state === "open" || state === "failed") && (
              <a href={payment.href} className={cn(linkButton("default"), "mt-4")}>
                <span className="min-w-0">
                  {state === "open" ? labels.payNow : labels.payAgain}
                </span>
              </a>
            )}
            <p className="m-0 mt-3 flex min-h-6 flex-wrap items-center gap-x-2 text-muted-foreground text-sm">
              <span>
                {labels.number}{" "}
                {/* Digit by digit: nobody finds an order again as "five thousand three hundred and seven". */}
                <span className="sr-only">{[...number].join(" ")}</span>
                <bdi aria-hidden="true" className="font-medium text-foreground tabular-nums">
                  {number}
                </bdi>
              </span>
              <CopyButton size="xs" value={number} label={labels.copyNumber} />
              <span suppressHydrationWarning>
                {labels.placedAt(
                  formatDate(toWallTime(order.placedAt, timeZone), {
                    locale,
                    parts: { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" },
                  }),
                )}
              </span>
            </p>
          </header>

          {transfer && state === "open" && (
            <div className={card}>
              <Heading className="m-0 font-semibold text-base">{labels.transfer}</Heading>
              <dl className="m-0 mt-3 grid grid-cols-1 gap-3 @lg/section:grid-cols-2">
                {[
                  { name: labels.amount, text: total, copy: amounts.total },
                  { name: labels.holder, text: transfer.holder },
                  {
                    name: labels.iban,
                    text: transfer.iban.replace(/\s/g, "").replace(/(.{4})(?=.)/g, "$1 "),
                    copy: transfer.iban.replace(/\s/g, ""),
                  },
                  ...(transfer.bic ? [{ name: labels.bic, text: transfer.bic }] : []),
                  { name: labels.reference, text: transfer.reference },
                ].map(({ name, text, copy = text }) => (
                  <div key={name} className="min-w-0">
                    <dt className="text-muted-foreground text-sm">{name}</dt>
                    <dd className="m-0 flex min-h-8 items-center gap-1 font-medium tabular-nums">
                      <bdi className="min-w-0 wrap-anywhere" suppressHydrationWarning>
                        {text}
                      </bdi>
                      <CopyButton size="xs" value={copy} label={labels.copy(name)} />
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="m-0 mt-3 text-muted-foreground text-sm">{labels.referenceNote}</p>
            </div>
          )}

          {!isClosed && (
            <div className={card}>
              <Heading
                className="m-0 text-balance font-semibold text-2xl tracking-tight wrap-anywhere @max-[14rem]/section:text-lg"
                suppressHydrationWarning
              >
                {headline}
              </Heading>
              {pickup && (
                <p className="m-0 mt-1 text-muted-foreground wrap-anywhere">
                  {pickup.name}, {pickup.address.line1}, {pickup.address.city}
                </p>
              )}
              {pickup && order.pickupCode && customer && (
                <p className="m-0 mt-4">
                  <span className="block text-muted-foreground text-sm">{labels.code}</span>{" "}
                  <span className="sr-only">{[...order.pickupCode].join(" ")}</span>
                  <bdi
                    aria-hidden="true"
                    className="block font-mono font-semibold text-2xl tracking-widest wrap-anywhere"
                  >
                    {order.pickupCode}
                  </bdi>
                </p>
              )}
              {order.parcels && order.parcels.length > 1 && !wasSent && (
                <ul className="m-0 mt-3 grid list-none grid-cols-1 gap-3 p-0">
                  {order.parcels.map((parcel, at) => (
                    <li
                      // biome-ignore lint/suspicious/noArrayIndexKey: the first and the second are all they are
                      key={at}
                      className="min-w-0 border-border border-t pt-3 text-sm leading-6 wrap-anywhere"
                    >
                      <span className="block font-medium" suppressHydrationWarning>
                        {labels.parcel(at + 1)}
                        {isUpcoming(parcel.arrives) && !waits && (
                          <>: {labels.arrives(day(parcel.arrives))}</>
                        )}
                      </span>{" "}
                      <span className="block text-muted-foreground">
                        {parcel.lines
                          .flatMap(({ lineId }) => lines.get(lineId)?.name ?? [])
                          .join(", ")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {!wasSent && order.status !== "ready-for-pickup" && (
                <DeliveryTracker
                  className="mt-6"
                  size="sm"
                  steps={steps}
                  current={waits ? "payment" : "preparing"}
                  labels={{ steps: labels.progress, status: (one) => labels.step[one] }}
                />
              )}
              {(follow || (isUpcoming(order.arrives) && !waits && !wasSent && !pickup)) && (
                <div className="mt-6 flex min-w-0 flex-wrap gap-3">
                  {follow && (
                    <a
                      href={follow.href.replaceAll("{number}", encodeURIComponent(number))}
                      className={linkButton(payment.href && waits ? "outline" : "default")}
                    >
                      <span className="min-w-0">{follow.label}</span>
                    </a>
                  )}
                  {isUpcoming(order.arrives) && !waits && !wasSent && !pickup && (
                    <AddToCalendar
                      event={{
                        id: `order-${number}`,
                        title: labels.calendarTitle(number),
                        start: order.arrives,
                        busy: false,
                      }}
                      fileName={`order-${number}`}
                      // That the day is still to come is said here already.
                      allowPast
                      labels={labels.calendar}
                      className="h-auto min-h-10 max-w-full whitespace-normal py-1.5 @max-md/section:w-full @max-[14rem]/section:px-2 @max-[14rem]/section:[&_svg]:hidden"
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {customer && !isClosed && (
            <OrderConfirmationEmail
              key={`email-${number}`}
              email={email}
              onChanged={(email) => setCorrected({ number, from: customer.email, email })}
              onChange={onChangeEmail}
              labels={ownLabels?.email}
            />
          )}

          <div className={card}>
            <Heading className="m-0 font-semibold text-base">{labels.details}</Heading>
            <dl className="m-0 mt-4 grid grid-cols-1 gap-x-8 gap-y-5 @lg/section:grid-cols-2 @2xl/section:grid-cols-3">
              {pickup ? (
                <Fact name={labels.collectAt}>
                  <AddressDisplay
                    address={{ ...pickup.address, company: pickup.name }}
                    locale={locale}
                    size="sm"
                  />
                </Fact>
              ) : (
                addresses && (
                  <Fact name={labels.goesTo}>
                    <AddressDisplay address={addresses.delivery} locale={locale} size="sm" />
                    {changeAddress && !isClosed && !wasSent && (
                      <span className="mt-2 block">
                        <Link href={changeAddress.href} tone="default">
                          {labels.changeAddress}
                        </Link>
                        {changeUntil && (
                          <span className="block text-muted-foreground" suppressHydrationWarning>
                            {labels.changeUntil(changeUntil)}
                          </span>
                        )}
                      </span>
                    )}
                  </Fact>
                )
              )}
              {addresses && !isSame && (
                <Fact name={labels.billedTo}>
                  <AddressDisplay address={addresses.billing} locale={locale} size="sm" />
                </Fact>
              )}
              <Fact name={labels.paidWith}>
                <span className="block first-letter:uppercase">{by}</span>
                <span className="block text-muted-foreground" suppressHydrationWarning>
                  {total}
                </span>
              </Fact>
            </dl>
            {!customer && (
              <div className="mt-5 border-border border-t pt-5 text-sm leading-6">
                <p className="m-0 max-w-prose text-muted-foreground">{labels.hidden}</p>
                {unlock && (
                  <a href={unlock.href} className={cn(linkButton("outline"), "mt-3")}>
                    <span className="min-w-0">{unlock.label}</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {order.lines.length > 0 && (
            <OrderSummary
              collapsible="phone"
              total={amounts.total}
              labels={{
                ...labels.summary,
                title: labels.goods,
                // An order that is placed has no sums that may still change.
                estimatedTotal: labels.summary.total,
                barEstimatedTotal: labels.summary.barTotal,
              }}
              aria-label={labels.goods}
            >
              <OrderSummaryHeader headingLevel={level} />
              <OrderSummaryLines>
                {order.lines.map(({ id, name, options, picture, quantity, total }) => (
                  <CartLine
                    key={id}
                    density="compact"
                    readOnly
                    {...{ name, quantity, labels: labels.line }}
                  >
                    <CartLineImage count={quantity}>
                      <OrderConfirmationPicture picture={picture} />
                    </CartLineImage>
                    <CartLineTitle />
                    <CartLineOptions>
                      {Object.entries(options).map(([label, value]) => (
                        <CartLineOption key={label} label={label} value={value} />
                      ))}
                    </CartLineOptions>
                    <CartLinePrice value={total} />
                  </CartLine>
                ))}
              </OrderSummaryLines>
              <OrderSummaryRows>
                <OrderSummaryRow label={labels.pieces(pieces)} value={amounts.goods} />
                {amounts.discount && (
                  <OrderSummaryRow
                    tone="discount"
                    label={amounts.discount.label}
                    value={amounts.discount.amount}
                  />
                )}
                <OrderSummaryRow label={labels.delivery} value={amounts.shipping} free />
              </OrderSummaryRows>
              <OrderSummaryTotal
                tax={sumMoney(
                  amounts.taxes.map(({ tax }) => tax),
                  currency,
                )}
              />
            </OrderSummary>
          )}

          {account && customer?.guest && !isClosed && (
            <OrderConfirmationAccount
              key={`account-${number}`}
              email={email}
              length={passwordLength}
              onCreate={onCreateAccount}
              headingLevel={level}
              labels={ownLabels?.account}
            />
          )}
          {help && (
            <p className="m-0 text-muted-foreground text-sm">
              {help.text}{" "}
              <Link href={help.href} tone="default">
                {help.label}
              </Link>
            </p>
          )}
        </div>
        {children}
      </MoneyProvider>
    </Section>
  );
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="min-w-0 text-sm leading-6 wrap-anywhere">
      <dt className="mb-1 text-muted-foreground">{name}</dt>
      <dd className="m-0">{children}</dd>
    </div>
  );
}
