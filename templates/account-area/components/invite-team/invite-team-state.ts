"use client";

import { type FormResult, secondsToWait } from "glowyx-ui";
import { useState } from "react";
import type { labels as ourLabels } from "./invite-team-data";

/** Why it didn't work, in words. Only what came with none at all counts as no answer. */
export const whyNot = (
  { message, errors, retryAfter }: Extract<FormResult, { ok: false }>,
  labels: typeof ourLabels,
  offline: string,
) =>
  message ||
  Object.values(errors ?? {})[0] ||
  (secondsToWait(retryAfter) === undefined ? offline : labels.wait);

/** What was changed here counts until the page hands in something else, and is over then for good. */
export function useKept<Value>(given: Value) {
  const handed = JSON.stringify(given);
  const [kept, setKept] = useState<{ of: string; is?: { value: Value } }>({ of: handed });
  if (kept.of !== handed) setKept({ of: handed });
  return [
    kept.of === handed && kept.is ? kept.is.value : given,
    (change: (before: Value) => Value) =>
      setKept(({ of, is }) => ({ of, is: { value: change(is ? is.value : JSON.parse(of)) } })),
  ] as const;
}

/** The role that is chosen, or the first that may be given: it may have been taken away meanwhile. */
export const offered = (
  roles: readonly { value: string }[],
  ...wanted: readonly string[]
): string =>
  wanted.find((role) => roles.some(({ value }) => value === role)) ?? roles[0]?.value ?? "";

/** Whether the focus is nowhere, since what was pressed has gone. Whoever is elsewhere stays there. */
export const isFocusLost = () => {
  const { activeElement, body } = document;
  return !activeElement || activeElement === body;
};
