"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * All the variables of components stood on one page once. An address of then, with a component or a variable
 * at its end, goes on to that place on the page of its category. It is read once, when the page is opened by one.
 */
export function MovedVariable() {
  const router = useRouter();
  // biome-ignore lint/correctness/useExhaustiveDependencies: only the address the page was opened by.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    // The categories are still here.
    if (!id || document.getElementById(id)) return;
    let gone = false;
    // The list is fetched for an old address alone. If it can't be, its page still leads to every component.
    import("../../generated/variables").then(
      ({ variables }) => {
        const group = variables.find(
          (each) =>
            each.id.startsWith("components-") &&
            each.parts.some((part) => part.id === id || part.rows.some(([name]) => name === id)),
        );
        // In place of the old address, or Back would come to it and go on again.
        if (group && !gone) router.replace(`/docs/variables/${group.id}/#${id}`);
      },
      () => undefined,
    );
    return () => {
      gone = true;
    };
  }, []);
  return null;
}
