import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "region-data",
  title: "Region Data",
  description: "Codes of countries and currencies, with names from the browser in any language.",
  exports: [
    "countryCodes",
    "callingCodes",
    "countryName",
    "countryCurrency",
    "currencyCodes",
    "currencyName",
    "currencyDigits",
    "sortByName",
    "CountryCode",
    "CurrencyCode",
  ],
} as const satisfies Item;
