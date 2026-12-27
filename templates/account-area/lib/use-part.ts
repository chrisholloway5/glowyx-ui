"use client";

import { useStableCallback } from "glowyx-ui";
import { useEffect, useState } from "react";

const here = new Map<unknown, unknown>();

/**
 * A part of a page that comes in a file of its own, so that the page itself is there sooner. `load` stands outside of
 * the component, and is asked beside the server and not after it. Once a part has come it stays for the next time.
 */
export function usePart<Part>(load: () => Promise<Part>) {
  const [part, setPart] = useState<Part | undefined>(() => here.get(load) as Part | undefined);
  const [isLost, setIsLost] = useState(false);
  const get = useStableCallback(async () => {
    setIsLost(false);
    try {
      const came = await load();
      here.set(load, came);
      setPart(() => came);
    } catch {
      setIsLost(true);
    }
  });
  useEffect(() => void get(), [get]);
  return { part, isLost, again: get };
}
