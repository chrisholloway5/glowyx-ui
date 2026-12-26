import type { BillingActions } from "./settings-billing";

// Stands in for your server. Delete this file once `actions` are yours.

const answer = () => new Promise((resolve) => setTimeout(resolve, 700));

/** It changes nothing. For the address "offline@example.com" no answer comes. */
export const pretend: BillingActions = {
  replaceCard: async () => {
    await answer();
  },
  saveBillTo: async ({ email }) => {
    await answer();
    if (email === "offline@example.com") throw new Error("No answer");
  },
  keepPlan: async () => {
    await answer();
    return { ok: true, data: { next: { amount: "108.00", date: "2026-07-15" } } };
  },
};
