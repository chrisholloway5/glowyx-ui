import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface RegistryItem {
  name: string;
  dependencies?: string[];
  registryDependencies?: string[];
  files: { path: string; content: string }[];
}

// The docs build writes the registry into public/r before Next.js runs (scripts/docs/build.ts).
const pathOf = (name: string) => join(process.cwd(), "public", "r", `${name}.json`);

export const hasItem = (name: string): boolean => existsSync(pathOf(name));

export function readItem(name: string): RegistryItem {
  return JSON.parse(readFileSync(pathOf(name), "utf8"));
}
