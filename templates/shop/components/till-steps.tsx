"use client";

import { InlineMessage, Link, Spinner } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import { CheckoutSteps, type CheckoutStepsProps } from "@/components/checkout-steps/checkout-steps";
import type { CheckoutAmounts } from "@/components/checkout-steps/checkout-steps-answers";
import { orderLinks } from "@/content/order-words";
import { pages, site } from "@/content/pages";
import { type CountryCode, countries } from "@/content/shop";
import { checkoutWords } from "@/content/till-words";
import { money } from "@/content/words";
import type { BankSays } from "@/lib/pretend";
import { countryOf } from "@/lib/prices";
import { isPretend, type OrderAnswer } from "@/lib/server";
import type { Sums } from "@/lib/sums";
import { useOrdering } from "@/lib/use-ordering";
import { PretendCard } from "./pretend-card";
import { useTill } from "./till";
import { TryOut } from "./try-out";

type Answer = Awaited<ReturnType<NonNullable<CheckoutStepsProps["onPlaceOrder"]>>>;

/** The sums as the steps take them. A code that sends the parcel for nothing is seen at the parcel. */
const amountsOf = ({ goods, savings, delivery, total, tax }: Sums): CheckoutAmounts => ({
  ...{ goods, delivery, total, tax },
  extras: savings.flatMap(({ code, saving }) =>
    Number(saving) > 0 ? [{ label: code, value: `-${saving}` }] : [],
  ),
});

/** The till: who and where, how it comes, how it is paid, and a last look at everything. */
export function TillSteps() {
  const till = useTill();
  const { basket, country, setCountry, known, items, wanted, codesInUse, sums, ask } = till;
  const { send, check, tell } = useOrdering(till);
  const [bank, setBank] = useState<BankSays>("yes");
  const [movedTo, setMovedTo] = useState<CountryCode>();
  /** Until the answer is there. An order that is placed here leads on to its own page. */
  const [isWaiting, setWaiting] = useState(false);
  // Somebody has come back from the page of an order, or has placed it in another window.
  const before = wanted.length === 0 && !isWaiting ? basket.last : null;
  // At Back the browser goes to where the button was, once the page is drawn. What the page says now stands at its top.
  useEffect(() => {
    if (before === null) return;
    const frame = requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [before]);
  const { nameOrder } = basket;
  const isNameless = known && basket.lines.length > 0 && !basket.order;
  useEffect(() => {
    if (isNameless) nameOrder();
  }, [isNameless, nameOrder]);
  const { currency, ways } = country;

  const options = ways.flatMap((way) => {
    const arrival = till.arrivalFor(way);
    if (!arrival || way.id === "fetch") return [];
    const { first, last } = arrival;
    const price = till.sumsFor(way).delivery ?? way.price;
    const arrives = first === last ? first : ([first, last] as const);
    return [{ value: way.id, title: way.title, note: way.note, arrives, price }];
  });
  const counter = ways.find(({ id }) => id === "fetch");
  const ready = counter && till.arrivalFor(counter);
  const places = ready
    ? [
        {
          id: "fetch",
          name: checkoutWords.collect.name,
          address: [...site.address.lines, `${site.address.postcode} ${site.address.city}`].join(
            ", ",
          ),
          stock: "in-stock" as const,
          readyAt: `${ready.first}T10:00`,
        },
      ]
    : undefined;

  // What is sold out may have stayed behind after an order. That one was placed all the same.
  const isAllGone = items.length > 0 && wanted.length === 0 && basket.last === null;
  const news = useRef<HTMLSpanElement>(null);
  const hasPressed = useRef(false);
  useEffect(() => {
    // The button that had the focus is gone with the goods. Whoever opens the page is left where they are.
    if (isAllGone && hasPressed.current && document.activeElement === document.body) {
      news.current?.focus();
    }
  }, [isAllGone]);
  const rates = [...new Set(items.map(({ taxRate }) => taxRate ?? 0))];
  const wayIn = (values: { shipping?: unknown; way?: unknown }) =>
    ways.find(({ id }) => id === (values.way === "pickup" ? "fetch" : values.shipping)) ?? ways[0];

  const onStep: CheckoutStepsProps["onStep"] = async (step, values) => {
    const to = countries.find(({ code }) => code === values["delivery.country"]);
    if (step === "contact" && to) {
      setMovedTo(to.code === country.code ? undefined : to.code);
      setCountry(to.code);
      return undefined;
    }
    const way = wayIn(values);
    return way && step !== "contact" ? { amounts: amountsOf(till.sumsFor(way)) } : undefined;
  };

  /** What the steps make of an answer of the server. */
  const told = async (asked: Promise<OrderAnswer>): Promise<Answer> => {
    setWaiting(true);
    hasPressed.current = true;
    const answer = await asked.catch((error) => {
      setWaiting(false);
      throw error;
    });
    tell(answer);
    if ("number" in answer) return answer;
    setWaiting(false);
    if ("status" in answer) return answer;
    // Prices or stock may be others by now.
    ask();
    if ("changed" in answer) {
      const amounts = amountsOf(answer.changed);
      return { error: answer.error, notCharged: true, step: "check", amounts };
    }
    return answer;
  };

  const onPlaceOrder: CheckoutStepsProps["onPlaceOrder"] = async ({ values, ...order }) => {
    const to = countryOf(String(values["delivery.country"]));
    if (to.code !== country.code) {
      setCountry(to.code);
      return { error: checkoutWords.otherCountry, notCharged: true, step: "delivery" };
    }
    return told(
      send({
        ...{ ...order, values, lines: wanted, codes: codesInUse, country: country.code },
        way: wayIn(values)?.id ?? "parcel",
        payment: order.method === "card" ? bank : "",
      }),
    );
  };

  const onCheckOrder = (id: string) => told(check(id));

  if (!known) {
    return (
      <p
        role="status"
        className="m-0 flex min-h-96 items-center justify-center gap-3 noscript:hidden"
      >
        <Spinner aria-hidden="true" />
        {checkoutWords.loading}
      </p>
    );
  }
  return (
    <>
      <InlineMessage
        tone="info"
        live="polite"
        size="md"
        ref={news}
        tabIndex={-1}
        className="mx-auto max-w-6xl px-4 pt-4 outline-none empty:hidden lg:px-8"
      >
        {isAllGone && checkoutWords.allGone}
        {before !== null && (
          <>
            {checkoutWords.arrived(before)}{" "}
            <Link href={orderLinks.thanks.replace("{number}", encodeURIComponent(before))}>
              {checkoutWords.see}
            </Link>
          </>
        )}
        {wanted.length > 0 &&
          movedTo === country.code &&
          checkoutWords.moved(country.called ?? country.name, money(sums.goods, currency))}
      </InlineMessage>
      <CheckoutSteps
        items={items}
        extras={amountsOf(sums).extras}
        taxRate={rates.length === 1 ? (rates[0] ?? null) : null}
        ways={[{ options, ...(places && { places }) }]}
        known={{ "delivery.country": country.code }}
        payment={isPretend && <PretendCard value={bank} onValueChange={setBank} />}
        {...(before !== null && { labels: { nothingNote: checkoutWords.ordered } })}
        terms={
          <>
            {checkoutWords.agree} <Link href={pages.terms.href}>{pages.terms.title}</Link>
          </>
        }
        {...{ onStep, onPlaceOrder, onCheckOrder, currency }}
      />
      <TryOut className="mx-4 my-8 max-w-xl sm:mx-auto" />
    </>
  );
}
