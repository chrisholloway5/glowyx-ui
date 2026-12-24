import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "consent-record",
  title: "Consent record",
  description:
    "What Cookie Consent stores, how a server reads it, and what Google's tags are told.",
  exports: ["readConsent", "ReadConsentOptions", "Consent", "ConsentSignal"],
} as const satisfies Item;
