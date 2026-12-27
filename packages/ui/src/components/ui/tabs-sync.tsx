"use client";

import type { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { forwardRef, useCallback, useEffect, useRef, useState } from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type RememberedStore, useRemembered } from "../../hooks/use-remembered.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { findScroller, pageOf } from "../../lib/scroll-range.js";
import { Tabs, type TabsProps } from "./tabs.js";

export interface TabsSyncOwnProps {
  /**
   * The name of the choice, such as "framework". All sets with the same one show the same tab, on the
   * page and in other windows.
   */
  syncKey: string;
  /** The values of all the tabs in this set. What is chosen elsewhere and isn't here leaves it alone. */
  values: readonly string[];
  /** The tab that is shown while nobody has chosen one. Default: the first of `values`. */
  fallback?: string | undefined;
  /**
   * Where the choice is kept: `"local"` for good, `"session"` until the browser's tab is closed,
   * `"cookie"` where a server can read it. `false` keeps the sets together and stores nothing. Default
   * `"local"`.
   */
  store?: "local" | "session" | "cookie" | false | undefined;
  /** Called when somebody picks a tab in this set, and not when it follows another one. */
  onValueChange?: ((value: string, details: BaseTabs.Root.ChangeEventDetails) => void) | undefined;
}
export type TabsSyncProps = TabsSyncOwnProps &
  Omit<TabsProps, keyof TabsSyncOwnProps | "value" | "defaultValue">;

/** For `store={false}`: it lasts until the page is left. */
const visit = new Map<string, string | null>();
const memory: RememberedStore = {
  get: (key) => visit.get(key),
  set: (key, text) => visit.set(key, text),
};

const textOf = (raw: unknown) => (typeof raw === "string" ? raw : undefined);

/** Scrolls what is around the list until its top is back where it was. */
function holdAt(list: Element, top: number) {
  for (let from = list; ; ) {
    const off = list.getBoundingClientRect().top - top;
    if (Math.abs(off) < 1) return;
    const box = findScroller(from, "y") ?? pageOf(list);
    box.scrollBy({ top: off, behavior: "instant" });
    if (box === pageOf(list)) return;
    from = box;
  }
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnOfValue(value: string, values: readonly string[]) {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  console.warn(
    `Glowyx UI: TabsSync has a tab "${value}" that isn't in its values, ${JSON.stringify(values)}. Add it there, or the set can't show it.`,
  );
}

/**
 * `Tabs` that show the same choice everywhere, and at the next visit too. The tab that was pressed stays
 * where it is on the screen, however much the other sets grow or shrink. `TabsList`, `TabsTrigger` and
 * `TabsContent` go inside, as in `Tabs`.
 */
export const TabsSync = forwardRef<HTMLDivElement, TabsSyncProps>(function TabsSync(
  { syncKey, values, fallback, store = "local", onValueChange, className, ...props },
  forwardedRef,
) {
  const { value: chosen, setValue: choose } = useRemembered<string | null>(`glowyx-${syncKey}`, {
    defaultValue: null,
    parse: textOf,
    store: store || memory,
  });
  const isHere = chosen !== null && values.includes(chosen);
  // The last choice that it could show. One that it doesn't have leaves it as it is.
  const [last, setLast] = useState(isHere ? chosen : null);
  if (isHere && chosen !== last) setLast(chosen);
  const shown = [last, fallback].find((value) => value != null && values.includes(value));

  const root = useRef<HTMLDivElement>(null);
  /** Where the list was when somebody pressed one of its tabs, until all has found its place again. */
  const held = useRef<number | undefined>(undefined);
  const listOf = useCallback(() => root.current?.querySelector("[role=tablist]"), []);
  useIsomorphicLayoutEffect(() => {
    const list = listOf();
    if (list && held.current !== undefined) holdAt(list, held.current);
  });
  useEffect(() => {
    if (held.current === undefined) return;
    // Sets that another part of the page draws come a moment later, but before the next picture.
    const frame = requestAnimationFrame(() => {
      const list = listOf();
      if (list && held.current !== undefined) holdAt(list, held.current);
      held.current = undefined;
    });
    return () => cancelAnimationFrame(frame);
  });

  return (
    <Tabs
      ref={useMergedRefs(root, forwardedRef)}
      {...props}
      value={shown ?? values[0] ?? null}
      onValueChange={(next: string, details) => {
        onValueChange?.(next, details);
        if (details.isCanceled) return;
        if (!values.includes(next)) return warnOfValue(next, values);
        held.current = listOf()?.getBoundingClientRect().top;
        choose(next);
      }}
      className={mergeClassName(
        // The panel that goes would stay for a moment, and the page be as high as both.
        "[&>[data-slot=tabs-content][data-ending-style]]:hidden",
        className,
      )}
    />
  );
});
