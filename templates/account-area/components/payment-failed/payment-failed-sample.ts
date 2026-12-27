import type { PaymentFailedActions } from "./payment-failed";

/*
 * The section has something to fall back on while nobody passes it a function. Here the page always does, so nothing
 * of this is ever called.
 */
export const pretend: PaymentFailedActions = {
  pay: async () => ({ error: "" }),
  check: async () => "unclear",
};
