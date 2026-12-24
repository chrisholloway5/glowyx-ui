import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { RegistryItem } from "../content/copied-file.ts";

export type { RegistryItem };

// The docs build writes the registry into public/r before Next.js runs (scripts/docs/build.ts).
const pathOf = (name: string) => join(process.cwd(), "public", "r", `${name}.json`);

export const hasItem = (name: string): boolean => existsSync(pathOf(name));

const read = new Map<string, RegistryItem>();

/** An item of the registry. It is read once: every page asks for all that its piece needs. */
export function readItem(name: string): RegistryItem {
  let item = read.get(name);
  if (!item) {
    item = JSON.parse(readFileSync(pathOf(name), "utf8")) as RegistryItem;
    read.set(name, item);
  }
  return item;
}
