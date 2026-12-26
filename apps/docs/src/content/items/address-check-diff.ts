import type { Item } from "../item.ts";

const addressCheckDiff = {
  kind: "lib",
  id: "address-check-diff",
  title: "Address Check Diff",
  description: "Finds what differs between a typed address and the one that the post knows.",
} as const satisfies Item;

export default addressCheckDiff;
