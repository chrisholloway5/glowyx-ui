import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "password-strength-estimate",
  title: "Password Strength Estimate",
  description: "Tells how hard a password is to guess, in a browser or on a server.",
  exports: [
    "estimatePassword",
    "passwordRule",
    "PasswordEstimate",
    "PasswordEstimator",
    "PasswordPolicy",
    "PasswordRuleOptions",
    "PasswordScore",
    "PasswordStrengthRule",
    "PasswordWeakness",
  ],
  size: { limit: 2900, why: "A third of it is the list of common words." },
} as const satisfies Item;
