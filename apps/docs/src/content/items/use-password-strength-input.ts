import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-password-strength-input",
  title: "Password Strength Input",
  description: "Reads the password from the input that shares a Field with a Password Strength.",
} as const satisfies Item;
