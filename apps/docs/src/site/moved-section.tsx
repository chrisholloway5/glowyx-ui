"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Takes an old address of a section that has a page now on to that page. It reads the address once,
 * when the page is opened by one: a click on the line that stands there doesn't set it off.
 */
export function MovedSection({ to }: { to: Readonly<Record<string, string>> }) {
  const router = useRouter();
  // biome-ignore lint/correctness/useExhaustiveDependencies: only the address the page was opened by.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    const address = Object.hasOwn(to, id) ? to[id] : undefined;
    // In place of the old address, or Back would come to it and go on again.
    if (address) router.replace(address);
  }, []);
  return null;
}
