"use client";

import { usePathname } from "next/navigation";
import { type ComponentType, useEffect, useState, useSyncExternalStore } from "react";

let others = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function add(count: number) {
  others += count;
  for (const listener of listeners) listener();
}

/** Counts as one for as long as it stands on the page. */
function join(): () => void {
  add(1);
  return () => add(-1);
}

// Over a bar at the window's foot, which themes.css knows of, or where the Toaster stands by itself.
const overFoot =
  "bottom-(--over-foot,var(--glowyx-toast-edge,--spacing(4))) sm:bottom-(--over-foot,var(--glowyx-toast-edge,--spacing(6)))";

/**
 * The toasts of the whole site. Every Toaster draws every toast, so it leaves while another is there.
 * No page needs its code to start, so that comes afterwards. A toast that is sooner waits for it.
 */
export function SiteToaster() {
  const pathname = usePathname();
  const [Toaster, setToaster] = useState<ComponentType<{ className?: string }>>();
  // biome-ignore lint/correctness/useExhaustiveDependencies: where it couldn't be fetched, the next page asks again
  useEffect(() => {
    if (Toaster) return;
    let left = false;
    import("./late-toaster").then(
      (late) => {
        if (!left) setToaster(() => late.Toaster);
      },
      () => {},
    );
    return () => {
      left = true;
    };
  }, [Toaster, pathname]);
  const alone = useSyncExternalStore(
    subscribe,
    () => others === 0,
    () => true,
  );
  return alone && Toaster ? <Toaster className={overFoot} /> : null;
}

/** Stands beside a scene that brings a Toaster of its own. */
export function OwnToaster() {
  useEffect(join, []);
  return null;
}
