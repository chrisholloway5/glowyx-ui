"use client";

import { type ComponentType, createContext, useContext } from "react";
import type { Given } from "./control.ts";

/** What the panel round a scene gives to its parts. */
export const GivenContext = createContext<Given>({});

/**
 * The same component, which also takes what the panel says for this part. It reaches a part wherever
 * it stands, in a portal or inside `render={…}`, and with nothing changed it adds nothing.
 */
export function controlled<T>(part: string, component: T): T {
  const Component = component as ComponentType<Record<string, unknown>>;
  // biome-ignore lint/correctness/noComponentHookFactories: it is made once for each part, when its file loads
  function Controlled(props: Record<string, unknown>) {
    const given = useContext(GivenContext)[part];
    return <Component {...props} {...given} />;
  }
  Controlled.displayName = part;
  return Controlled as T;
}
