// What scripts/docs/write-pages.ts writes into plays.ts, for a checkout that hasn't run it yet.
import type { ComponentType } from "react";

/** The example that each moving piece's picture was taken of, by the piece's id. A background `fills` its place. */
export declare const scenes: Readonly<
  Record<string, { load: () => Promise<{ default: ComponentType }>; fills: boolean }>
>;
