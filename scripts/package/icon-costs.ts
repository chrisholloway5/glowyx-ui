import { drawnIcons } from "./size-budgets.ts";

/** What the drawn icons cost, measured on a built package. */
export interface IconCosts {
  files: number;
  bytes: number;
  symbols: number;
  symbolsByPath: number;
}

const what: Readonly<Record<keyof IconCosts, string>> = {
  files: "files in dist/icons",
  bytes: "bytes in dist/icons",
  symbols: "symbols for TypeScript in glowyx-ui/icons",
  symbolsByPath: "symbols for TypeScript in glowyx-ui/icons/calendar",
};
const said = (amount: number) => amount.toLocaleString("en");

/** One line for each cost over its limit in size-budgets.ts. */
export const overLimit = (costs: IconCosts): string[] =>
  (Object.keys(what) as (keyof IconCosts)[])
    .filter((cost) => costs[cost] > drawnIcons[cost])
    .map(
      (cost) => `${said(costs[cost])} ${what[cost]}, over the limit of ${said(drawnIcons[cost])}`,
    );

/** How many symbols TypeScript had, from what `--extendedDiagnostics` prints. */
export function symbolsIn(printed: string): number {
  const [, symbols] = /^Symbols:\s+(\d+)$/m.exec(printed) ?? [];
  if (!symbols) throw new Error(`TypeScript named no symbols:\n${printed.trim()}`);
  return Number(symbols);
}
