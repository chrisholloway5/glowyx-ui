import { multiplyMoney, sumMoney } from "glowyx-ui";
import type { PlanActions } from "./settings-plans";
import { current, plans } from "./settings-plans-data";

// Stands in for your server. Delete this file once `actions` are yours.

const answer = () => new Promise((resolve) => setTimeout(resolve, 600));

/** On June 18, 27 of the 30 days that are paid for are left. */
const LEFT = 27 / 30;
const RENEWS = "2026-07-15";
const tax = "Tax isn’t included.";

export const pretend: PlanActions = {
  quote: async ({ plan: id, period, seats }) => {
    await answer();
    const price = (of: string, by: "month" | "year") =>
      plans.find((plan) => plan.id === of)?.prices?.[by] ?? "0.00";
    const all = multiplyMoney(price(id, period), seats, "USD");
    const name = plans.find((plan) => plan.id === id)?.name ?? "";
    if (id === "starter") {
      return {
        startsAt: RENEWS,
        lines: [],
        dueNow: "0.00",
        next: { amount: all, date: RENEWS },
        tax,
        losses: ["Roles of your own", "A log of who changed what", "Plans without a limit"],
        over: [
          { text: "9 people, and Starter holds 5", action: "Remove people", href: "#members" },
          { text: "62 GB of files, and Starter holds 5", action: "Clear files", href: "#files" },
          { text: "88 plans, and Starter holds 20", action: "Archive plans", href: "#archive" },
        ],
      };
    }
    const next = { amount: all, date: RENEWS };
    if (period === current.period && seats <= current.seats) {
      const startsAt = seats < current.seats ? RENEWS : "now";
      return { startsAt, lines: [], dueNow: "0.00", next, tax };
    }
    const credit = multiplyMoney(price(current.plan, "month"), -current.seats * LEFT, "USD");
    const isYear = period === "year";
    const fresh = isYear ? all : multiplyMoney(price(id, "month"), seats * LEFT, "USD");
    const until = isYear ? "for a year" : "until July 15";
    return {
      startsAt: "now",
      lines: [
        { text: `${name} for ${seats} people, ${until}`, amount: fresh },
        { text: "Credit for the rest of your plan", amount: credit },
      ],
      dueNow: sumMoney([fresh, credit], "USD"),
      next: isYear ? { ...next, date: "2027-06-18" } : next,
      tax,
    };
  },
  change: async ({ seats }) => {
    await answer();
    // As with a card that is refused.
    if (seats === 13) {
      return { ok: false, message: "Your bank said no, so nothing was charged or changed." };
    }
  },
};
