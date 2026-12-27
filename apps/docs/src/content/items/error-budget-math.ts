import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "error-budget-math",
  title: "Error Budget Math",
  description: "How much failure a promise allows, how much is used and how fast it goes.",
  exports: ["errorBudget", "budgetPoints", "ErrorBudget", "ErrorBudgetOptions", "ErrorBudgetPoint"],
} as const satisfies Item;
