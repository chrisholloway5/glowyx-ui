export type Measure = "sales" | "orders" | "pieces";

/** What a report can count. */
export const measures: { value: Measure; label: string }[] = [
  { value: "sales", label: "Sales" },
  { value: "orders", label: "Orders" },
  { value: "pieces", label: "Pieces" },
];
