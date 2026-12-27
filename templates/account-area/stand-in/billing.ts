import { mostPeople, planOf, tax } from "@/content/plans";
import { front, inside, site } from "@/content/site";
import type { BillingService, PlanChoice } from "@/lib/acts";
import { type Right, rightsOf } from "@/lib/rights";
import { addressIn, type Present, personIn, present, proven, Refused, wordsIn } from "./common";
import type { Database, KeptBill, Place } from "./database";
import { served } from "./one-by-one";
import {
  amountOf,
  dayOf,
  isSameChoice,
  type KeptPlan,
  periodAfter,
  priceOf,
  type Sum,
  sumOf,
} from "./plan-sum";
import { post } from "./post";

/** For so long the bank of the sample thinks about a payment that is to come late. */
const LATE = 9000;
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
const dayIn = (day: string) =>
  new Intl.DateTimeFormat(site.locale, { dateStyle: "long", timeZone: "UTC" }).format(
    Date.parse(day),
  );

const isFree = (plan: KeptPlan) => priceOf(plan) === 0;

function writeBill(place: Place, lines: KeptBill["lines"], isPaid = true): void {
  const amount = lines.reduce((sum, line) => sum + line.amount, 0);
  if (amount <= 0) return;
  const last = Number(place.bills[0]?.number.split("-")[1] ?? 0);
  place.bills.unshift({
    number: `SNK-${String(last + 1).padStart(4, "0")}`,
    date: dayOf(Date.now()),
    lines,
    status: isPaid ? "paid" : "failed",
  });
}

/** A period is over, and the next one begins: what your payment service does at night. */
export function rollOver(place: Place): void {
  const today = dayOf(Date.now());
  while (place.plan.to <= today && !isFree(place.plan)) {
    const { plan } = place;
    const next: KeptPlan = { ...plan, ...plan.coming, coming: null, from: plan.to };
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
    writeBill(place, [{ text, amount: priceOf(next) }]);
  }
}

/** What came of a payment that the bank took its time for. Your payment service calls you for it (a webhook). */
function settle(data: Database, place: Place): void {
  for (const payment of place.payments) {
    if (payment.state !== "open" || payment.settlesAt > Date.now()) continue;
    payment.state = "paid";
    carryOut(data, place, payment);
  }
}

function carryOut(
  data: Database,
  place: Place,
  { sum, by }: { sum: Pick<Sum, "after" | "lines" | "dueNow">; by: string },
): void {
  // Somebody may have come while the bank was thinking.
  const seats = Math.max(sum.after.seats, place.members.length);
  place.plan = { ...sum.after, seats };
  if (sum.dueNow > 0) writeBill(place, sum.lines);
  const { coming } = sum.after;
  const plan = planOf(coming?.plan ?? sum.after.plan)?.name ?? "";
  const day = coming ? dayIn(coming.date) : dayIn(dayOf(Date.now()));
  const name = personIn(data, by)?.profile.name ?? "";
  const facts = { by: name, place: place.name, plan, sum: sumIn(sum.dueNow), day };
  for (const { person, role } of place.members) {
    const owner = role === "owner" && personIn(data, person);
    if (owner) {
      const { email, profile } = owner;
      post(data, { kind: "plan-changed", to: email, name: profile.nickname, facts });
    }
  }
}

function choiceIn(input: Partial<PlanChoice>): PlanChoice {
  const { plan, period, seats } = input;
  const isWhole = Number.isInteger(seats) && Number(seats) > 0 && Number(seats) <= mostPeople;
  if (typeof plan !== "string" || !planOf(plan) || !isWhole) {
    throw new Refused({ message: "There is no such plan." });
  }
  return { plan, period: period === "year" ? "year" : "month", seats: Number(seats) };
}

export const amountIn = (bill: KeptBill) =>
  amountOf(bill.lines.reduce((sum, { amount }) => sum + amount, 0));

export const billingService = served<BillingService>({
  billing: async (data, _, caller) => {
    const here = await present(data, caller);
    const { place } = here;
    settle(data, place);
    rollOver(place);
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
          ...(status === "trial" || status === "ending" ? { until: to } : {}),
          ...(status === "failed" && missing
            ? {
                until: missing.until,
                failed: {
                  amount: amountOf(missing.amount),
                  date: missing.day,
                  reason: missing.reason,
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
        people: members.length,
        isUnderWay: place.payments.some((payment) => payment.state === "open"),
      },
    };
  },

  bills: async (data, _, caller) => {
    const here = await present(data, caller);
    may(here, "bills", data);
    const { billTo, bills } = here.place;
    return {
      billTo,
      bills: bills.map((bill) => ({
        ...billOf(bill),
        lines: bill.lines.map(({ text, amount }) => ({ text, amount: amountOf(amount) })),
      })),
    };
  },

  quotePlan: async (data, input, caller) => {
    const here = await present(data, caller);
    may(here, "plan", data);
    rollOver(here.place);
    const { plan, members } = here.place;
    return sumOf(plan, choiceIn(input), members.length, dayOf(Date.now())).quote;
  },

  changePlan: async (data, input, caller) => {
    const here = await present(data, caller);
    may(here, "plan", data);
    const { place, person } = here;
    settle(data, place);
    const key = wordsIn(input.key, 80);
    if (!key) throw new Refused({ message: "That can’t be done without a key." });

    // The same change once more: it says what came of it, and pays nothing.
    const before = place.payments.find((payment) => payment.key === key);
    if (before?.state === "paid") return undefined;
    if (before?.state === "open") throw new Refused({ underWay: true });
    if (before) throw new Refused({ message: refusal });
    if (place.payments.some(({ state }) => state === "open")) {
      throw new Refused({
        message: "Another change is still under way. Wait until it is through.",
      });
    }

    rollOver(place);
    const choice = choiceIn(input);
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

    const payment = { key, by: person.id, sum, settlesAt: 0 };
    if (sum.dueNow > 0) {
      proven(here);
      if (!place.payment) {
        throw new Refused({ message: "There is no card yet. Add one under Plan and bills first." });
      }
      const { card } = data.pretending;
      if (card === "refused") {
        place.payments.push({ ...payment, state: "refused" });
        throw new Refused({ message: refusal });
      }
      if (card === "late") {
        place.payments.push({ ...payment, state: "open", settlesAt: Date.now() + LATE });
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
    rollOver(here.place);
    const { plan } = here.place;
    if (plan.status === "free") throw new Refused({ message: "There is no plan to end." });
    here.place.plan = { ...plan, status: "ending", coming: null };
    return { until: plan.to };
  },

  keepPlan: async (data, _, caller) => {
    const here = await present(data, caller);
    may(here, "plan", data);
    const { place } = here;
    rollOver(place);
    if (place.plan.status !== "ending") throw new Refused({ message: "The plan isn’t ending." });
    place.plan = { ...place.plan, status: "active" };
    const { to, credit } = place.plan;
    return { next: { amount: amountOf(Math.max(0, priceOf(place.plan) - credit)), date: to } };
  },

  startCard: async (data, _, caller) => {
    const here = await present(data, caller);
    may(here, "bills", data);
    proven(here);
    return { href: front.sampleCard.href };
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

/** The page of the provider has a new card for us. It is charged at once for what is missing. */
export function takeCard(place: Place, last4: string): void {
  const year = new Date().getUTCFullYear() + 3;
  place.payment = { kind: "card", brand: "visa", last4, expires: `${year}-08` };
  const { missing } = place.plan;
  if (!missing) return;
  writeBill(place, [{ text: "The payment that was missing", amount: missing.amount }]);
  place.plan = { ...place.plan, status: "active", missing: null };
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
