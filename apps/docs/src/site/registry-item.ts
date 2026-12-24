import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface RegistryItem {
  name: string;
  dependencies?: string[];
  registryDependencies?: string[];
  files: { path: string; content: string }[];
}

export function readItem(name: string): RegistryItem {
  // The docs build writes the registry into public/r before Next.js runs (scripts/docs/build.ts).
  return JSON.parse(readFileSync(join(process.cwd(), "public", "r", `${name}.json`), "utf8"));
}
