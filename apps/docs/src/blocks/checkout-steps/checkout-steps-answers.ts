import {
  type AddressDisplayProps,
  addressFormat,
  type CartItem,
  type CheckoutValues,
  formatDateRange,
  multiplyMoney,
  type PickupPlace,
  sumMoney,
} from "glowyx-ui";
import type { CheckoutExtra, CheckoutWaysTo, CheckoutWayTo } from "./checkout-steps-data";

type Address = NonNullable<AddressDisplayProps["address"]>;

export const steps = ["contact", "delivery", "payment", "check"] as const;
export type CheckoutStep = (typeof steps)[number];

/** An address that the buyer has used before. */
export interface CheckoutKnownAddress {
  id: string;
  label?: string | undefined;
  address: Address;
  usual?: boolean | undefined;
}

const textOf = (value: CheckoutValues[string]) => (typeof value === "string" ? value.trim() : "");

const parts = [
  ...(["name", "company", "line1", "line2", "line3"] as const),
  ...(["district", "city", "region", "postalCode"] as const),
];

/** The address in the fields whose names begin with `name`. */
function typedIn(values: CheckoutValues, name: string): Address {
  const address: Address = { country: textOf(values[`${name}.country`]) };
  for (const part of parts) {
    const value = textOf(values[`${name}.${part}`]);
    if (value) address[part] = value;
  }
  return address;
}

/** The known address that is chosen. The usual one is, until somebody chooses another. */
function savedIn(values: CheckoutValues, saved: readonly CheckoutKnownAddress[]) {
  const chosen = values["delivery.saved"];
  return saved.find(({ id, usual }) => (chosen === undefined ? usual : id === chosen));
}

/** Where it goes: the address that was chosen among those known, or the one in the fields. */
export const addressIn = (
  values: CheckoutValues,
  saved: readonly CheckoutKnownAddress[] = [],
): Address => savedIn(values, saved)?.address ?? typedIn(values, "delivery");

const named = (address: Address, name: string) =>
  Object.fromEntries(Object.entries(address).map(([part, value]) => [`${name}.${part}`, value]));

/**
 * What your server gets: only what holds now. A town that was typed before a known address was chosen, or a
 * shop to collect from in a country that has none, would send the parcel to the wrong place.
 */
export function valuesToSend(
  values: CheckoutValues,
  saved: readonly CheckoutKnownAddress[],
  { option, place }: CheckoutChoice,
): CheckoutValues {
  const isOver = /^(delivery\.|billing\.|way$|shipping$|pickup$)/;
  const others = Object.entries(values).filter(
    ([name, value]) => value !== undefined && !isOver.test(name),
  );
  const known = savedIn(values, saved);
  const isSame = values["billing.same"] !== false;
  return {
    ...Object.fromEntries(others),
    ...(known && { "delivery.saved": known.id }),
    ...named(addressIn(values, saved), "delivery"),
    "billing.same": isSame,
    ...(!isSame && named(typedIn(values, "billing"), "billing")),
    ...(place && { way: "pickup", pickup: place.id }),
    ...(option && { way: "ship", shipping: option.value }),
  };
}

const none: CheckoutWaysTo = { options: [] };

/** The ways to a country: its own, or those for all the others. */
export const waysTo = (ways: readonly CheckoutWaysTo[], country: string): CheckoutWaysTo =>
  ways.find(({ countries }) => countries?.includes(country)) ??
  ways.find(({ countries }) => !countries) ??
  none;

export interface CheckoutChoice {
  option?: CheckoutWayTo | undefined;
  place?: PickupPlace | undefined;
}

/** How they get it, as far as that is possible where it goes. Empty when it isn't. */
export function choiceIn(
  values: CheckoutValues,
  { options, places = [] }: CheckoutWaysTo,
): CheckoutChoice {
  if (values.way === "pickup" && places.length > 0)
    return { place: places.find(({ id }) => id === values.pickup) };
  // The only way there needs no choice, and nobody is asked for one.
  if (options.length === 1) return { option: options[0] };
  return { option: options.find(({ value }) => value === values.shipping) };
}

/** What a step was answered with. It isn't settled any more once this is another one. */
export type CheckoutSettled = { readonly [Step in CheckoutStep]?: string | undefined };

interface Facts {
  values: CheckoutValues;
  address: Address;
  choice: CheckoutChoice;
  method: string | null;
}

/** All that a step says, in one text. */
export function answerOf(
  step: CheckoutStep,
  { values, address, choice, method }: Facts,
): string | undefined {
  if (step === "contact") {
    const bill = Object.entries(values).filter(([name]) => name.startsWith("billing."));
    return JSON.stringify([values.email, values.phone, Object.entries(address), bill.sort()]);
  }
  if (step === "delivery") {
    const { option, place } = choice;
    if (place) return JSON.stringify([place.id]);
    // The same way on another day, or for another price, is another answer.
    return option && JSON.stringify([option.value, option.price, option.arrives]);
  }
  return step === "payment" ? (method ?? undefined) : undefined;
}

/**
 * Whether an address has all that the mail needs in its country, and stands in one that you send to. The
 * form asks the same. Here it is asked of what comes from a draft or from your server, without the form.
 */
export const isWhole = (address: Address, countries: readonly string[]) =>
  countries.includes(address.country) &&
  Boolean(address.name) &&
  addressFormat(address.country).required.every((part) => Boolean(address[part]));

/** What is settled by what is known already: what was typed to its end, and a way that was chosen. */
export function settledBy(facts: Facts, countries: readonly string[]): CheckoutSettled {
  const { values, address, choice } = facts;
  if (!/^[^\s@]+@[^\s@]+$/.test(textOf(values.email)) || !isWhole(address, countries)) return {};
  if (values["billing.same"] === false && !isWhole(typedIn(values, "billing"), countries)) {
    return {};
  }
  const isChosen = choice.place || (choice.option && choice.option.value === values.shipping);
  return {
    contact: answerOf("contact", facts),
    ...(isChosen && { delivery: answerOf("delivery", facts) }),
  };
}

/** Whether the way that was chosen costs something else by now or comes on another day. */
export function hasMoved(settled: CheckoutSettled, facts: Facts): boolean {
  const [before, now] = [settled.delivery, answerOf("delivery", facts)];
  // The first of an answer is its name: another name is another choice, and somebody made that.
  return Boolean(before && now && before !== now && JSON.parse(before)[0] === JSON.parse(now)[0]);
}

/** What it comes to, by the page or by your server. */
export interface CheckoutAmounts {
  goods: string;
  /** What counts besides: a discount with a minus, wrapping, a tax that comes on top. */
  extras?: readonly CheckoutExtra[] | undefined;
  /** `null` while nobody has chosen how it comes. */
  delivery: string | null;
  total: string;
  /** The tax that is in the total. `null` says nothing of it. */
  tax?: string | null | undefined;
}

/** What can be ordered. A line that is sold out by now is still shown, but nobody pays for it. */
export const counted = (items: readonly CartItem[]) =>
  items.filter(({ quantity, unavailable }) => quantity > 0 && !unavailable);

/** What it comes to, in exact amounts. What people pay is always the sum of your server. */
export function sumsOf(
  items: readonly CartItem[],
  { option, place }: CheckoutChoice,
  currency: string,
  extras: readonly CheckoutExtra[] = [],
): CheckoutAmounts {
  const goods = sumMoney(
    counted(items).map(
      ({ price, quantity, total }) => total ?? multiplyMoney(price, quantity, currency),
    ),
    currency,
  );
  const delivery = place ? sumMoney([], currency) : (option?.price ?? null);
  const all = sumMoney([goods, ...extras.map(({ value }) => value)], currency);
  // A voucher of 20 for goods of 15 leaves nothing to pay for them, and doesn't pay the delivery.
  const left = Number(all) < 0 ? "0" : all;
  return { goods, extras, delivery, total: sumMoney([left, delivery ?? "0"], currency) };
}

/** All that a sum depends on, in one text: your server's holds as long as this is the same. */
export const basisOf = (items: readonly CartItem[], facts: Facts, currency: string) =>
  JSON.stringify([
    currency,
    items.map(({ id, quantity, price, total, unavailable }) =>
      [id, quantity, price, total, unavailable].join(),
    ),
    Object.entries(facts.address),
    answerOf("delivery", facts),
  ]);

/** "Wed 14 to Fri 16 January", in the way of the language. */
export function daysOf({ arrives }: CheckoutWayTo, locale: string): string {
  const [start, end] = typeof arrives === "string" ? [arrives, arrives] : arrives;
  return formatDateRange(
    { start, end },
    { locale, parts: { weekday: "short", day: "numeric", month: "long" } },
  );
}
