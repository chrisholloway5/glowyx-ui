import { mostPeople, planOf, tax } from "@/content/plans";
import { front, goOnTo, inside, site } from "@/content/site";
import type { BillingService, LateBill, PlanChoice } from "@/lib/acts";
import { type Right, rightsOf } from "@/lib/rights";
import {
  addressIn,
  numberFor,
  type Present,
  personIn,
  present,
  proven,
  Refused,
  wordsIn,
} from "./common";
import type { Database, KeptBill, Payment, Place } from "./database";
import { served } from "./one-by-one";
import {
  amountOf,
  dayInWords,
  dayOf,
  goingOn,
  isSameChoice,
  type KeptPlan,
  lastDayOf,
  type Missing,
  periodAfter,
  priceOf,
  type Sum,
  sumOf,
} from "./plan-sum";
import { post } from "./post";
import { DAY } from "./sample";

/** For so long the bank of the sample thinks about a payment that is to come late. */
const LATE = 9000;
/** Why a payment is missing, for Plan and bills. */
const whys: Record<Missing["reason"], string> = {
  declined: "The bank has refused the card.",
  expired: "The card had run out.",
  confirm: "The bank wanted a yes for it.",
  unknown: "The bank gave no reason.",
};
const refusal = "Your bank has refused it. Ask your bank why, or take another card.";

/** Asked with each request. The page hides what somebody may not do, but anybody can send a request. */
export function may({ belonging, place }: Present, right: Right, data: Database): void {
  if (rightsOf(belonging.role).includes(right)) return;
  const owner = place.members.find(({ role }) => role === "owner")?.person ?? null;
  const name = personIn(data, owner)?.profile.name ?? "an owner";
  throw new Refused({ message: `You may not do that. Ask ${name}.` });
}

const sumIn = (pence: number) =>
  new Intl.NumberFormat(site.locale, { style: "currency", currency: site.currency }).format(
    pence / 100,
  );

const isFree = (plan: KeptPlan) => priceOf(plan) === 0;

/**
 * What is less than nothing is paid back, and that has a bill as well. By transfer nobody has paid it yet: it stays
 * open until the money is there.
 */
function writeBill(place: Place, lines: KeptBill["lines"]): void {
  const amount = lines.reduce((sum, line) => sum + line.amount, 0);
  const isPaid = place.payment?.kind !== "bill";
  const last = Number(place.bills[0]?.number.split("-")[1] ?? 0);
  place.bills.unshift({
    number: `SNK-${String(last + 1).padStart(4, "0")}`,
    date: dayOf(Date.now()),
    lines,
    billTo: place.billTo,
    status: amount < 0 ? "refunded" : isPaid ? "paid" : "open",
  });
}

const isUnderWay = ({ payments }: Place) => payments.some(({ state }) => state === "open");

/** What is at the bank brings its own plan along, and would undo whatever is done to this one meanwhile. */
function notMeanwhile({ payments }: Place): void {
  if (payments.some((payment) => payment.state === "open" && "sum" in payment)) {
    throw new Refused({ message: "Another change is still under way. Wait until it is through." });
  }
}

/** What has happened since somebody looked last: the bank has answered, and days have gone by. */
export function catchUp(data: Database, place: Place): void {
  settle(data, place);
  // The bank still has the word.
  if (isUnderWay(place)) return;
  tryAgain(data, place);
  rollOver(place);
}

/** On the day of the next try the bank of the sample says no once more. After the last day the plan stops. */
function tryAgain(data: Database, place: Place): void {
  const today = dayOf(Date.now());
  const { missing } = place.plan;
  if (!missing) return;
  if (missing.nextTry && missing.nextTry <= today) {
    missing.tries.push(missing.nextTry);
    missing.nextTry = null;
    tellOfMissing(data, place);
  }
  if (missing.until < today && !isFree(place.plan)) {
    const { plan, period, seats, status, coming } = place.plan;
    missing.stopped = { plan, period, seats, status, coming };
    place.plan = { ...place.plan, plan: "cottage", status: "free", coming: null };
  }
}

/** Writes to everybody who can pay it. */
export function tellOfMissing(data: Database, place: Place): void {
  const { missing } = place.plan;
  if (!missing) return;
  const facts = {
    place: place.name,
    sum: sumIn(missing.amount),
    day: dayInWords(missing.until),
    ...(missing.nextTry && { next: dayInWords(missing.nextTry) }),
  };
  for (const { person, role } of place.members) {
    const payer = rightsOf(role).includes("bills") && personIn(data, person);
    if (payer) {
      const { email, profile } = payer;
      post(data, { kind: "payment-failed", to: email, name: profile.nickname, facts });
    }
  }
}

const hasRunOut = ({ payment }: Place) =>
  payment?.kind === "card" && payment.expires < dayOf(Date.now()).slice(0, 7);

/** What the bank says to a payment, whatever it is for. Nobody asks it when a bill is paid by transfer. */
function bankSays({ pretending: { card } }: Database, place: Place): Payment["state"] {
  if (place.payment?.kind !== "card") return "paid";
  if (card === "refused" || hasRunOut(place)) return "refused";
  return card === "late" || card === "late-refused" ? "open" : "paid";
}

/** The bank has said no to the last change, and only after a while: whoever left the page meanwhile hears it for a day. */
function wasRefused({ payments }: Place): boolean {
  const last = payments.at(-1);
  if (last?.state !== "refused" || !("sum" in last)) return false;
  return last.settlesAt > Date.now() - DAY;
}

/** The bill is still to be paid, and one more try stands beside it. */
function billIsRefused(place: Place, missing: Missing): void {
  const today = dayOf(Date.now());
  missing.reason = hasRunOut(place) ? "expired" : "declined";
  if (missing.tries.at(-1) !== today) missing.tries.push(today);
}

/**
 * One payment for the bill that is missing, with the card that is there. Ask for it only while none is under way:
 * another one may contain the same bill.
 */
function payMissing(data: Database, place: Place, missing: Missing, by: string): Payment["state"] {
  const state = bankSays(data, place);
  const key = numberFor(data, "p");
  const settlesAt = state === "open" ? Date.now() + LATE : 0;
  place.payments = [
    ...place.payments.slice(-20),
    { key, by, state, settlesAt, bill: missing.bill },
  ];
  if (state === "paid") billIsPaid(place);
  if (state === "refused") billIsRefused(place, missing);
  return state;
}

/** The bill that was missing is paid, and no other is written. A plan that has stopped goes on for its days. */
function billIsPaid(place: Place): void {
  const { missing, ...plan } = place.plan;
  if (!missing) return;
  const bill = place.bills.find(({ number }) => number === missing.bill);
  if (bill) Object.assign(bill, { status: "paid", wasMissing: missing });
  // One that was ended before it stopped still ends, or it would be paid for once more.
  const before = plan.to > dayOf(Date.now()) ? missing.stopped : undefined;
  const status = before?.status ?? plan.status;
  place.plan = {
    ...plan,
    ...before,
    seats: Math.max(before?.seats ?? plan.seats, place.members.length),
    status: status === "failed" ? "active" : status,
    missing: null,
  };
}

/** A period is over, and the next one begins: what your payment service does at night. */
function rollOver(place: Place): void {
  const today = dayOf(Date.now());
  while (place.plan.to <= today && !isFree(place.plan)) {
    const { plan } = place;
    const next: KeptPlan = {
      ...plan,
      ...plan.coming,
      isTrial: false,
      coming: null,
      from: plan.to,
    };
    const isOver =
      plan.status === "failed" ||
      plan.status === "ending" ||
      (plan.status === "trial" && !place.payment);
    if (isOver || isFree(next)) {
      place.plan = { ...next, plan: "cottage", status: "free" };
      return;
    }
    next.status = "active";
    next.to = periodAfter(next.from, next.period, next.anchor);
    place.plan = next;
    const text = `${planOf(next.plan)?.name} for ${next.seats} people`;
    const price = priceOf(next);
    const used = Math.min(next.credit, price);
    next.credit -= used;
    writeBill(place, [
      { text, amount: price },
      ...(used > 0 ? [{ text: "Left over from before", amount: -used }] : []),
    ]);
  }
}

/** What came of a payment that the bank took its time for. Your payment service calls you for it (a webhook). */
function settle(data: Database, place: Place): void {
  for (const payment of place.payments) {
    if (payment.state !== "open" || payment.settlesAt > Date.now()) continue;
    const { missing } = place.plan;
    payment.state = data.pretending.card === "late-refused" ? "refused" : "paid";
    if (payment.state === "refused") {
      // The plan stays as it was. A change that would have paid the missing bill as well was no try at that bill.
      if (!("sum" in payment) && missing) billIsRefused(place, missing);
    } else if ("sum" in payment) carryOut(data, place, payment);
    else billIsPaid(place);
  }
}

/** Writes to every owner: a plan that changes or ends is nothing for one of them alone. */
function tellOfPlan(
  data: Database,
  place: Place,
  by: string,
  { plan, day, due = 0 }: { plan: string; day: string; due?: number },
): void {
  const facts = {
    by: personIn(data, by)?.profile.name ?? "",
    place: place.name,
    plan: planOf(plan)?.name ?? "",
    sum: sumIn(due),
    day: dayInWords(day),
  };
  for (const { person, role } of place.members) {
    const owner = role === "owner" && personIn(data, person);
    if (owner) {
      const { email, profile } = owner;
      post(data, { kind: "plan-changed", to: email, name: profile.nickname, facts });
    }
  }
}

function carryOut(
  data: Database,
  place: Place,
  { sum, by }: { sum: Pick<Sum, "after" | "lines" | "dueNow">; by: string },
): void {
  // What was missing has a bill of its own, so the new one is for the rest.
  const hadMissing = sum.lines.some(({ isMissing }) => isMissing);
  if (hadMissing) billIsPaid(place);
  // Somebody may have come while the bank was thinking.
  const seats = Math.max(sum.after.seats, place.members.length);
  place.plan = { ...sum.after, seats };
  // Also when nothing is due because enough was left over: something was bought all the same.
  const lines = sum.lines.flatMap(({ text, amount, isMissing }) =>
    isMissing ? [] : [{ text, amount }],
  );
  if (lines.length > 0) writeBill(place, lines);
  const { plan, coming } = sum.after;
  const day = coming?.date ?? dayOf(Date.now());
  tellOfPlan(data, place, by, { plan: coming?.plan ?? plan, day, due: sum.dueNow });
}

function choiceIn(input: Partial<PlanChoice>): PlanChoice {
  const { plan, period, seats } = input;
  const isWhole = Number.isInteger(seats) && Number(seats) > 0 && Number(seats) <= mostPeople;
  const known = typeof plan === "string" && planOf(plan);
  if (!known || !isWhole) throw new Refused({ message: "There is no such plan." });
  return {
    plan: known.id as string,
    period: period === "year" ? "year" : "month",
    seats: Math.min(Number(seats), known.most),
  };
}

export const amountIn = (bill: KeptBill) =>
  amountOf(bill.lines.reduce((sum, { amount }) => sum + amount, 0));

export const billingService = served<BillingService>({
  billing: async (data, _, caller) => {
    const here = await present(data, caller);
    const { place } = here;
    catchUp(data, place);
    const { members } = place;
    const { status, period, seats, to, missing, coming } = place.plan;
    const name = planOf(place.plan.plan)?.name ?? "";
    const price = priceOf(coming ?? place.plan);
    const seesBills = rightsOf(here.belonging.role).includes("bills");
    if (!seesBills) return { plan: name, bills: null };
    return {
      plan: name,
      bills: {
        subscription: {
          plan: name,
          status,
          period,
          seats: status === "free" ? members.length : seats,
          seatPrice: planOf(place.plan.plan)?.prices[period] ?? "0.00",
          currency: site.currency,
          next:
            status === "free" || status === "ending" || price === 0
              ? null
              : { amount: amountOf(Math.max(0, price - place.plan.credit)), date: to },
          tax,
          ...(status === "trial" || status === "ending" ? { until: lastDayOf(place.plan) } : {}),
          ...(status === "failed" && missing
            ? {
                until: missing.until,
                failed: {
                  amount: amountOf(missing.amount),
                  date: missing.tries.at(-1) ?? "",
                  reason: whys[missing.reason],
                },
              }
            : {}),
        },
        payment: place.payment,
        billTo: place.billTo,
        usage: usageOf(place),
        last: place.bills.slice(0, 3).map(billOf),
        choice: { plan: place.plan.plan, period, seats: Math.max(seats, members.length) },
        coming,
        credit: amountOf(place.plan.credit),
        people: members.length,
        isUnderWay: isUnderWay(place),
        wasRefused: wasRefused(place),
      },
    };
  },

  bills: async (data, _, caller) => {
    const here = await present(data, caller);
    may(here, "bills", data);
    catchUp(data, here.place);
    return {
      bills: here.place.bills.map((bill) => ({
        ...billOf(bill),
        billTo: bill.billTo,
        lines: bill.lines.map(({ text, amount }) => ({ text, amount: amountOf(amount) })),
      })),
    };
  },

  quotePlan: async (data, input, caller) => {
    const here = await present(data, caller);
    may(here, "plan", data);
    catchUp(data, here.place);
    const { plan, members } = here.place;
    return sumOf(plan, choiceIn(input), members.length, dayOf(Date.now())).quote;
  },

  changePlan: async (data, input, caller) => {
    const here = await present(data, caller);
    may(here, "plan", data);
    const { place, person } = here;
    catchUp(data, place);
    const key = wordsIn(input.key, 80);
    if (!key) throw new Refused({ message: "That can’t be done without a key." });

    // The same change once more: it says what came of it, and pays nothing.
    const choice = choiceIn(input);
    const before = place.payments.find((payment) => payment.key === key);
    if (before && !("sum" in before && isSameChoice(before.choice, choice))) {
      throw new Refused({ message: "This key belongs to another payment. Load the page again." });
    }
    if (before?.state === "paid") return undefined;
    if (before?.state === "open") throw new Refused({ underWay: true });
    if (before) throw new Refused({ message: refusal });
    if (isUnderWay(place)) {
      throw new Refused({
        message: "Another change is still under way. Wait until it is through.",
      });
    }

    const { plan, members } = place;
    const isNothing = isSameChoice(plan, choice) && !plan.coming && plan.status !== "ending";
    if (isNothing) throw new Refused({ message: "This is what you have already." });
    const sum = sumOf(plan, choice, members.length, dayOf(Date.now()));
    const [over] = sum.quote.over ?? [];
    if (over) throw new Refused({ message: over.text });
    if (choice.seats < members.length) {
      throw new Refused({ message: `${members.length} people are in the place by now.` });
    }
    // The page has shown a sum. Never charge another one than that.
    if (input.dueNow !== sum.quote.dueNow) {
      throw new Refused({
        message: `The sum is ${sumIn(sum.dueNow)} by now. Look at it again, and then press once more.`,
      });
    }

    // Also when nothing is due today: a smaller plan takes something away, and a larger one costs more next time.
    proven(here);
    const payment = { key, by: person.id, choice, sum, settlesAt: 0 };
    if (sum.dueNow > 0) {
      if (!place.payment) {
        throw new Refused({ message: "There is no card yet. Add one under Plan and bills first." });
      }
      const state = bankSays(data, place);
      if (state === "refused") {
        place.payments.push({ ...payment, state });
        throw new Refused({ message: refusal });
      }
      if (state === "open") {
        place.payments.push({ ...payment, state, settlesAt: Date.now() + LATE });
        throw new Refused({ underWay: true });
      }
    }
    place.payments = [...place.payments.slice(-20), { ...payment, state: "paid" }];
    carryOut(data, place, payment);
    if (sum.dueNow > 0 && data.pretending.card === "lost") {
      throw new Error("The stand-in was told to lose its answer.");
    }
    return undefined;
  },

  endPlan: async (data, _, caller) => {
    const here = await present(data, caller);
    may(here, "plan", data);
    proven(here);
    catchUp(data, here.place);
    notMeanwhile(here.place);
    const { place, person } = here;
    const { plan } = place;
    if (plan.status === "free") throw new Refused({ message: "There is no plan to end." });
    const until = lastDayOf(plan);
    if (plan.status !== "ending") {
      place.plan = { ...plan, status: "ending", coming: null };
      tellOfPlan(data, place, person.id, { plan: "cottage", day: until });
    }
    return { until };
  },

  keepPlan: async (data, _, caller) => {
    const here = await present(data, caller);
    may(here, "plan", data);
    const { place, person } = here;
    catchUp(data, place);
    notMeanwhile(place);
    if (place.plan.status !== "ending") throw new Refused({ message: "The plan isn’t ending." });
    place.plan = { ...place.plan, status: goingOn(place.plan) };
    tellOfPlan(data, place, person.id, { plan: place.plan.plan, day: dayOf(Date.now()) });
    const { to, credit } = place.plan;
    return { next: { amount: amountOf(Math.max(0, priceOf(place.plan) - credit)), date: to } };
  },

  openBill: async (data, _, caller) => {
    const here = await present(data, caller);
    may(here, "bills", data);
    const { place } = here;
    catchUp(data, place);
    return lateBillOf(place);
  },

  payBill: async (data, input, caller) => {
    const here = await present(data, caller);
    may(here, "bills", data);
    const { place, person } = here;
    catchUp(data, place);
    if (isUnderWay(place)) throw new Refused({ underWay: true });
    const number = wordsIn(input.number, 40);
    const { missing } = place.plan;
    if (missing?.bill !== number) {
      // In another window, with a new card, or with a change of plan.
      const isPaid = place.bills.some((bill) => bill.number === number && bill.status === "paid");
      if (isPaid) return { before: true };
      throw new Refused({ message: "There is no such bill to pay." });
    }
    if (input.amount !== amountOf(missing.amount)) {
      throw new Refused({ message: `The sum is ${sumIn(missing.amount)}. Load the page again.` });
    }
    if (place.payment?.kind !== "card") {
      throw new Refused({ message: "There is no card yet. Take another card." });
    }
    const state = payMissing(data, place, missing, person.id);
    if (state === "refused") throw new Refused({ message: refusal });
    if (state === "open") throw new Refused({ underWay: true });
    if (data.pretending.card === "lost") {
      throw new Error("The stand-in was told to lose its answer.");
    }
    return { before: false };
  },

  startCard: async (data, input, caller) => {
    const here = await present(data, caller);
    may(here, "bills", data);
    proven(here);
    const to = goOnTo(wordsIn(input.back, 400));
    return { href: `${front.sampleCard.href}?back=${encodeURIComponent(to)}` };
  },

  saveBillTo: async (data, input, caller) => {
    const here = await present(data, caller);
    may(here, "bills", data);
    const billTo = {
      company: wordsIn(input.company, 120),
      address: wordsIn(input.address, 400),
      taxNumber: wordsIn(input.taxNumber, 40).toUpperCase(),
      email: addressIn(input.email),
    };
    here.place.billTo = billTo;
    return billTo;
  },
});

/**
 * The page of the provider has a new card for us. It is charged at once for the bill that is missing. While the bank
 * still thinks about a payment it is only kept.
 */
export function takeCard(data: Database, { place, person }: Present, last4: string): void {
  catchUp(data, place);
  const year = new Date().getUTCFullYear() + 3;
  place.payment = { kind: "card", brand: "visa", last4, expires: `${year}-08` };
  const { missing } = place.plan;
  if (missing && !isUnderWay(place)) payMissing(data, place, missing, person.id);
}

const cards: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
};
const cardOf = ({ payment }: Place) =>
  payment?.kind === "card"
    ? {
        brand: cards[payment.brand] ?? payment.brand,
        last4: payment.last4,
        expires: payment.expires,
      }
    : null;

/** The bill that is missing, or the last one that was. */
export function lateBillOf(place: Place): LateBill {
  const { plan, bills } = place;
  const today = dayOf(Date.now());
  const { missing } = plan;
  const late = bills.find((bill) =>
    missing ? bill.number === missing.bill : bill.wasMissing !== undefined,
  );
  const about = missing ?? late?.wasMissing;
  if (!late || !about) return { bill: null, today, comesBack: false };
  const { number, date, amount, currency } = billOf(late);
  const { reason, tries, nextTry, until } = about;
  const open = plan.status === "free" ? "stopped" : "open";
  return {
    bill: {
      status: !missing ? "paid" : isUnderWay(place) ? "checking" : open,
      ...{ number, date, amount, currency, reason, tries, nextTry, until },
      plan: planOf(about.plan)?.name ?? "",
      card: cardOf(place),
    },
    today,
    comesBack: plan.to > today,
  };
}

const billOf = (bill: KeptBill) => ({
  number: bill.number,
  date: bill.date,
  amount: amountIn(bill),
  currency: site.currency,
  status: bill.status,
  href: `${inside.bills.href}?number=${bill.number}`,
});

function usageOf({ plan, members, keys }: Place) {
  const isCottage = plan.plan === "cottage";
  const seats = isCottage ? 5 : plan.seats;
  return [
    {
      id: "people",
      label: "People",
      text: `${members.length} of ${seats}`,
      share: Math.min(1, members.length / seats),
    },
    {
      id: "keys",
      label: "Keys",
      text: isCottage ? `${keys.length} of 10` : `${keys.length}, without a limit`,
      share: isCottage ? Math.min(1, keys.length / 10) : null,
    },
  ];
}
