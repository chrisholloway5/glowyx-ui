import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "auth-resend",
  title: "Auth Resend",
  description: "The button that sends an email or a code again, and says how long it takes.",
  exports: ["AuthResend", "AuthResendLabels", "AuthResendOwnProps", "AuthResendProps"],
} as const satisfies Item;
