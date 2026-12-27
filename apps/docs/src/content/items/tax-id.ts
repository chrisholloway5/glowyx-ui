import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tax-id",
  title: "Tax ID",
  description: "The shapes of companies' tax numbers by country, and how to tidy one.",
  exports: ["normalizeTaxId", "TaxIdFormat", "taxIdCountry", "taxIdFormat"],
} as const satisfies Item;
