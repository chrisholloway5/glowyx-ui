import type { Item } from "../item.ts";

const addressFormFields = {
  kind: "lib",
  id: "address-form-fields",
  title: "Address Form Fields",
  description: "Which fields a form for a country's addresses has, and what a change of it keeps.",
} as const satisfies Item;

export default addressFormFields;
