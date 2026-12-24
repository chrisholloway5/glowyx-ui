import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-form-reset",
  title: "useFormReset",
  description:
    "Starts a control again when its form resets, so what it shows and what it submits agree.",
} as const satisfies Item;
