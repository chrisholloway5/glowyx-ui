"use client";

import { cn } from "cn";
import {
  Button,
  buttonVariants,
  Cart,
  CartEmpty,
  CartFooter,
  CartHeader,
  CartList,
  CartSaved,
  CartStatus,
  CartTitle,
  CouponField,
  FreeShippingMeter,
  GiftOptions,
  type GiftOptionsValue,
  type GiftWrap,
  Link,
  type MoneyAmount,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryNote,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
  type PaymentKind,
  PaymentMark,
  PaymentMarks,
  Price,
  type SectionProps,
  SectionTitle,
  Skeleton,
  StickyBar,
  sumMoney,
  useMoney,
} from "glowyx-ui";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type CartPageDelivery,
  type CartPageDiscount,
  type CartPageItem,
  checkout as ourCheckout,
  currency as ourCurrency,
  delivery as ourDelivery,
  items as ourItems,
  labels as ourLabels,
  locale as ourLocale,
  onward as ourOnward,
  payments as ourPayments,
  returns as ourReturns,
  sampleCodes as ourSampleCodes,
  saved as ourSaved,
  wraps as ourWraps,
  text,
} from "./cart-page-data";
import { type CartPageCart, useSampleCart } from "./cart-page-sample";
import { type CartPageAmounts, piecesIn, sumsOf } from "./cart-page-sums";

export interface CartPageGoodsProps {
  /** What it comes to beside the goods, or below them in one narrow column. */
  look?: "beside" | "single" | undefined;
  title?: ReactNode | undefined;
  /** Below the total. */
  note?: ReactNode | undefined;
  /** What the sample cart begins with. */
  items?: readonly CartPageItem[] | undefined;
  /** What it begins with below the cart, for later. */
  saved?: readonly CartPageItem[] | undefined;
  /** The codes that the sample cart knows. */
  sampleCodes?: readonly CartPageDiscount[] | undefined;
  /** Your own cart, with what changes it. It takes the place of the sample. */
  cart?: CartPageCart | undefined;
  /** What it costs to send, or `null` while nobody knows where to. */
  delivery?: CartPageDelivery | null | undefined;
  /** What a gift can be wrapped in. `null` leaves gifts out. */
  wraps?: readonly GiftWrap[] | null | undefined;
  checkout?: { label: string; href: string } | undefined;
  /** Where people go on from an empty cart. */
  onward?: { label: string; href: string } | undefined;
  payments?: readonly { kind: PaymentKind; label: string }[] | undefined;
  returns?: { label: string; href: string } | null | undefined;
  currency?: string | undefined;
  locale?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  headingLevel?: SectionProps["headingLevel"];
}

/** A line as the cart shows it, and as the shop has it. */
type ShownItem = CartPageItem & { own: CartPageItem };

/** A link that looks like a button, and whose words may go on in a second line. */
const linkButton = (variant: "default" | "outline") =>
  cn(
    buttonVariants({ variant, size: "lg" }),
    "h-auto min-h-11 min-w-0 max-w-full shrink whitespace-normal text-center wrap-anywhere px-[min(1.5rem,6cqw)] py-2",
  );

/** The goods with all that can be done to them, and what they come to. */
export function CartPageGoods({
  look = "beside",
  title = text.title,
  note = text.note,
  items = ourItems,
  saved = ourSaved,
  sampleCodes = ourSampleCodes,
  cart: ownCart,
  delivery = ourDelivery,
  wraps = ourWraps,
  checkout = ourCheckout,
  onward = ourOnward,
  payments = ourPayments,
  returns = ourReturns,
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 2,
}: CartPageGoodsProps) {
  const labels = useMemo(() => ({ ...ourLabels, ...ownLabels }), [ownLabels]);
  const { format } = useMoney({ currency, locale });
  const [ownGift, setGift] = useState<GiftOptionsValue>({ gift: false });
  const gift = ownCart?.gift ?? ownGift;
  const sample = useSampleCart(
    { items, saved },
    { discounts: sampleCodes, currency, formatted: format, labels },
  );
  const cart = ownCart ?? sample;
  const isKnown = cart.items != null;
  const goods = cart.items ?? [];

  const wrap: MoneyAmount | null = gift.gift
    ? (wraps?.find(({ id }) => id === gift.wrap)?.price ?? null)
    : null;
  const codes = ownCart?.codes?.flatMap(({ code, saving, error }) =>
    saving == null || error ? [] : { code, saving },
  );
  const sums: CartPageAmounts =
    ownCart?.amounts ??
    sumsOf(goods, {
      ...(ownCart ? { codes: codes ?? [] } : { discounts: sample.discounts }),
      ...{ delivery, wrap, currency },
    });
  const count = piecesIn(goods);

  // The function stays the same while the cart changes, so that one line is drawn anew and not all.
  const latest = useRef(cart);
  useEffect(() => {
    latest.current = cart;
  });
  const canSave = cart.onSave !== undefined;
  const itemActions = useCallback(
    (item: CartPageItem) => (
      <Button
        variant="ghost"
        size="sm"
        className="px-2.5 text-muted-foreground hover:text-foreground"
        aria-label={labels.saveName(item.name)}
        onClick={() => latest.current.onSave?.(item.id)}
      >
        {labels.save}
      </Button>
    ),
    [labels],
  );

  const shown = useMemo(() => {
    const said = ({ price, priceThen }: CartPageItem) => {
      if (priceThen === undefined) return null;
      const difference = sumMoney([price, `-${priceThen}`], currency);
      if (Number(difference) === 0) return null;
      return (
        <span suppressHydrationWarning>
          {Number(difference) < 0
            ? labels.cheaper(format(difference.slice(1)))
            : labels.dearer(format(difference))}
        </span>
      );
    };
    return (list: readonly CartPageItem[]) =>
      list.map((item): ShownItem => {
        const change = said(item);
        const both = item.note && change;
        return {
          ...item,
          own: item,
          note: both ? (
            <>
              {item.note}. {change}
            </>
          ) : (
            (item.note ?? change ?? undefined)
          ),
        };
      });
  }, [currency, format, labels]);
  const lines = useMemo(() => cart.items && shown(cart.items), [cart.items, shown]);
  const later = useMemo(() => shown(cart.saved ?? []), [cart.saved, shown]);
  const changed = (lines ?? []).filter(
    ({ own, note: said, unavailable }) => unavailable || said !== own.note,
  ).length;
  const restored =
    (restore: CartPageCart["onRestore"]) =>
    ({ own, quantity }: ShownItem) =>
      restore?.({ ...own, quantity });

  return (
    <div className={cn("min-w-0", look === "single" && "mx-auto max-w-2xl")}>
      <Cart
        role="group"
        items={lines}
        status={cart.status}
        onRetry={cart.onRetry}
        onQuantityChange={cart.onQuantityChange}
        onRemove={cart.onRemove}
        onRestore={cart.onRestore && restored(cart.onRestore)}
        itemActions={canSave ? itemActions : undefined}
        total={isKnown ? sums.total : undefined}
        headingLevel={headingLevel}
        currency={currency}
        locale={locale}
        labels={labels.cart}
      >
        <CartHeader>
          <CartTitle render={<SectionTitle />}>{title}</CartTitle>
        </CartHeader>
        <CartStatus>{changed > 0 && labels.changed(changed)}</CartStatus>
        <CartList />
        {wraps && count > 0 && (
          <GiftOptions
            variant="plain"
            className="border-border border-t pt-5"
            value={gift}
            onValueChange={(value) => {
              setGift(value);
              cart.onGiftChange?.(value);
            }}
            wraps={wraps}
            currency={currency}
            locale={locale}
            labels={labels.gift}
          />
        )}
        {/* On a phone the way to pay stays at hand while the goods go by. Its place is right above the sums,
              so it leaves as they come. */}
        {count > 0 && (
          <StickyBar
            edge="bottom"
            variant="surface"
            stuckOnly
            className={cn(
              "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3",
              look === "beside" && "@3xl/cart:hidden",
            )}
          >
            <p className="text-sm">
              <span className="block text-muted-foreground">{labels.cart.total}</span>
              <Price value={sums.total} currency={currency} locale={locale} size="lg" />
            </p>
            <a href={checkout.href} className={linkButton("default")}>
              <span className="min-w-0">{checkout.label}</span>
            </a>
          </StickyBar>
        )}
        <CartEmpty>
          <a href={onward.href} className={linkButton("outline")}>
            <span className="min-w-0">{onward.label}</span>
          </a>
        </CartEmpty>
        <CartFooter className="p-[min(1.25rem,6cqw)]">
          {({ busy }) =>
            !isKnown ? (
              <div aria-hidden="true" className="flex flex-col gap-3">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-11 w-full" />
              </div>
            ) : count === 0 ? (
              <>
                <p className="text-sm leading-6">{labels.nothing}</p>
                <a href={onward.href} className={linkButton("outline")}>
                  <span className="min-w-0">{onward.label}</span>
                </a>
              </>
            ) : (
              <>
                <OrderSummary
                  variant="plain"
                  total={sums.total}
                  busy={busy}
                  labels={labels.summary}
                  aria-label={labels.summary.title}
                >
                  <OrderSummaryHeader headingLevel={Math.min(headingLevel + 1, 6) as 3} />
                  {delivery?.freeFrom !== undefined && (
                    <FreeShippingMeter
                      size="sm"
                      value={sumMoney(
                        [sums.goods, ...sums.savings.map(({ saving }) => `-${saving}`)],
                        currency,
                      )}
                      goal={delivery.freeFrom}
                      labels={labels.meter}
                    />
                  )}
                  <OrderSummaryRows>
                    <OrderSummaryRow label={labels.goods} value={sums.goods} />
                    {sums.savings.map(({ code, saving }) => (
                      <OrderSummaryRow
                        key={code}
                        tone="discount"
                        label={labels.saving(code)}
                        value={saving}
                      />
                    ))}
                    {sums.wrap !== null && (
                      <OrderSummaryRow label={labels.wrapping} value={sums.wrap} />
                    )}
                    {sums.extras?.map((extra) => (
                      <OrderSummaryRow key={extra.label} {...extra} />
                    ))}
                    <OrderSummaryRow
                      label={delivery?.label ?? labels.deliveryUnknown}
                      value={sums.delivery}
                      pending={sums.delivery === null}
                      free
                    />
                  </OrderSummaryRows>
                  {cart.onApplyCode && (
                    <CouponField
                      size="sm"
                      codes={cart.codes}
                      onApply={cart.onApplyCode}
                      onRemove={cart.onRemoveCode}
                      label={labels.coupon}
                      labels={labels.codes}
                    />
                  )}
                  <OrderSummaryTotal tax={Number(sums.tax) > 0 ? sums.tax : undefined} />
                  {(sums.delivery === null ? labels.deliveryLater : note) && (
                    <OrderSummaryNote>
                      {sums.delivery === null ? labels.deliveryLater : note}
                    </OrderSummaryNote>
                  )}
                </OrderSummary>
                <a href={checkout.href} className={linkButton("default")}>
                  <span className="min-w-0">{checkout.label}</span>
                </a>
                {payments.length > 0 && (
                  <PaymentMarks label={labels.payments} max={8}>
                    {payments.map(({ kind, label }) => (
                      <PaymentMark key={label} kind={kind} label={label} />
                    ))}
                  </PaymentMarks>
                )}
                {returns && (
                  <p className="text-sm leading-6">
                    <Link href={returns.href} tone="default">
                      {returns.label}
                    </Link>
                  </p>
                )}
              </>
            )
          }
        </CartFooter>
        <CartSaved
          items={later}
          onMoveToCart={cart.onMoveToCart}
          onRemove={cart.onSavedRemove}
          onRestore={cart.onSavedRestore && restored(cart.onSavedRestore)}
        />
      </Cart>
    </div>
  );
}
