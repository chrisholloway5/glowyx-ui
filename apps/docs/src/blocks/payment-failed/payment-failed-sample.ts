import type { PaymentFailedActions } from "./payment-failed";

// Stands in for your server. Delete this file once `actions` are yours.

const answer = () => new Promise((resolve) => setTimeout(resolve, 900));

/** It charges nothing and sends nothing. */
export const pretend: Required<PaymentFailedActions> = {
  pay: async () => {
    await answer();
  },
  check: async () => {
    await answer();
    return "paid";
  },
  sendLink: async () => {
    await answer();
  },
};
