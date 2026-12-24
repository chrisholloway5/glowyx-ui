import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "form-value",
  title: "Form Value",
  description: "Connects a control you draw yourself to its Field, its form and its validation.",
  exports: ["FormValue", "FormValueField", "FormValueProps"],
} as const satisfies Item;
