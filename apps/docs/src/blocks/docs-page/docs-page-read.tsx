"use client";

import { useRemembered } from "glowyx-ui";
import { useEffect } from "react";

/** The addresses that are kept at most. */
const MOST = 200;

interface Read {
  last: string;
  seen: readonly string[];
}

const nothing: Read = { last: "", seen: [] };

const asRead = (raw: unknown): Read | undefined => {
  const { last, seen } = (raw ?? {}) as Partial<Read>;
  return typeof last === "string" && Array.isArray(seen) ? { last, seen } : undefined;
};

/**
 * Notes in this browser that a page was opened. Documentation Home Page reads it under the same name, to
 * offer the last page and to tick the steps that are done. It is sent nowhere, and draws nothing.
 */
export function DocsPageRead({ page }: { page: string }) {
  const { setValue, known } = useRemembered("docs-read", { defaultValue: nothing, parse: asRead });
  // Once for each page: two tabs with a page each would otherwise answer each other for ever.
  useEffect(() => {
    if (!known) return;
    setValue(({ seen }) => ({
      last: page,
      seen: [page, ...seen.filter((other) => other !== page)].slice(0, MOST),
    }));
  }, [known, page, setValue]);
  return null;
}
