import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "plan-parts",
  title: "Plan Parts",
  description: "The price, features, button and period switch every pricing section is made of.",
  exports: [
    "BillingPeriod",
    "BillingPeriodProvider",
    "BillingPeriodProviderOwnProps",
    "BillingPeriodProviderProps",
    "BillingPeriodSwitch",
    "BillingPeriodSwitchOwnProps",
    "BillingPeriodSwitchProps",
    "PlanAction",
    "PlanActionOwnProps",
    "PlanActionProps",
    "PlanFeatures",
    "PlanFeaturesOwnProps",
    "PlanFeaturesProps",
    "PlanPrice",
    "PlanPriceLabels",
    "PlanPriceOwnProps",
    "PlanPriceProps",
  ],
  size: {
    limit: 2900,
    why: "It is the period with its switch, the price in words, the list and the link, which a plan's card needs together.",
  },
} as const satisfies Item;
