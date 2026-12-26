import {
  type AddressDisplayProps,
  type CartItem,
  type CheckoutValues,
  formatDateRange,
  multiplyMoney,
  type PickupPlace,
  sumMoney,
} from "glowyx-ui";
import type { CheckoutWaysTo, CheckoutWayTo } from "./checkout-steps-data";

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

/** Where it goes: the address that was chosen among those known, or the one in the fields. */
export function addressIn(
  values: CheckoutValues,
  saved: readonly CheckoutKnownAddress[] = [],
): Address {
  const chosen = values["delivery.saved"];
  const usual = chosen === undefined ? saved.find((one) => one.usual) : undefined;
  const known = usual ?? saved.find(({ id }) => id === chosen);
  if (known) return known.address;
  const address: Address = { country: textOf(values["delivery.country"]) };
  for (const part of parts) {
    const value = textOf(values[`delivery.${part}`]);
    if (value) address[part] = value;
  }
  return address;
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
  return { option: options.find(({ value }) => value === values.shipping) };
}

/** What a step was answered with. It isn't settled any more once this is another one. */
export type CheckoutSettled = Partial<Record<CheckoutStep, string>>;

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

/** What is settled by what is known already. Whether it is right is asked again by the form itself. */
export function settledBy(facts: Facts): CheckoutSettled {
  const { email } = facts.values;
  const { name, line1, city, country } = facts.address;
  if (![email, name, line1, city, country].every(Boolean)) return {};
  const delivery = answerOf("delivery", facts);
  return { contact: answerOf("contact", facts), ...(delivery && { delivery }) };
}

export interface CheckoutSums {
  goods: string;
  /** `null` while nobody has chosen how it comes. */
  delivery: string | null;
  total: string;
}

/** What it comes to, in exact amounts. What people pay is always the sum of your server. */
export function sumsOf(
  items: readonly CartItem[],
  { option, place }: CheckoutChoice,
  currency: string,
): CheckoutSums {
  const goods = sumMoney(
    items.map(({ price, quantity, total }) => total ?? multiplyMoney(price, quantity, currency)),
    currency,
  );
  const delivery = place ? sumMoney([], currency) : (option?.price ?? null);
  return { goods, delivery, total: sumMoney([goods, delivery ?? "0"], currency) };
}

/** "Wed 14 to Fri 16 January", in the way of the language. */
export function daysOf({ arrives }: CheckoutWayTo, locale: string): string {
  const [start, end] = typeof arrives === "string" ? [arrives, arrives] : arrives;
  return formatDateRange(
    { start, end },
    { locale, parts: { weekday: "short", day: "numeric", month: "long" } },
  );
}
