import type { Role } from "./types";

/** What somebody may see and do. The pages ask the same list that the server goes by. */
const rights = {
  owner: [
    "orders",
    "orders:change",
    "customers",
    "customers:change",
    "products",
    "products:change",
    "report",
    "changes",
    "settings",
  ],
  packing: ["orders", "orders:change", "products", "products:change", "changes"],
  reader: ["orders", "customers", "products", "report", "changes"],
} as const satisfies Record<Role, readonly string[]>;

export type Right = (typeof rights)[Role][number];

export const may = (role: Role, right: Right) => (rights[role] as readonly Right[]).includes(right);

/** What the server answers to somebody who may not. */
export class NotAllowed extends Error {
  right: Right | undefined;
  constructor(right?: Right) {
    super("You may not see or change this.");
    this.name = "NotAllowed";
    this.right = right;
  }
}
