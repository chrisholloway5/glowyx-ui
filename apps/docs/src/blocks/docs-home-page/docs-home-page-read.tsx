"use client";

import { Link, useRemembered } from "glowyx-ui";
import { CheckIcon } from "lucide-react";

/** What Documentation Page notes in this browser with `remember`. It is sent nowhere. */
interface Read {
  /** The address of the last page. */
  last: string;
  /** Those of all pages that were opened. */
  seen: readonly string[];
}

const nothing: Read = { last: "", seen: [] };

const asRead = (raw: unknown): Read | undefined => {
  const { last, seen } = (raw ?? {}) as Partial<Read>;
  return typeof last === "string" && Array.isArray(seen) ? { last, seen } : undefined;
};

const useRead = () => useRemembered("docs-read", { defaultValue: nothing, parse: asRead });

export interface DocsHomeLastProps {
  /** Each page of this version, by its address. */
  pages: readonly { title: string; href: string }[];
  /** Before the title of the page. */
  label: string;
}

/** One line for people who come back: the page they read last. It offers it, and opens nothing by itself. */
export function DocsHomeLast({ pages, label }: DocsHomeLastProps) {
  const { last, seen } = useRead().value;
  // The newest first. One of another version leads nobody out of this one.
  const read = [last, ...seen].find((each) => pages.some(({ href }) => href === each));
  const page = pages.find(({ href }) => href === read);
  return (
    // Its room is there from the start, two lines of it on a narrow phone, so nothing moves when it comes.
    <div className="mt-4 min-h-6 text-muted-foreground @max-[22rem]/home:min-h-12 noscript:hidden">
      {page && (
        <p className="wrap-anywhere">
          {label}{" "}
          <Link href={page.href} className="font-medium">
            {page.title}
          </Link>
        </p>
      )}
    </div>
  );
}

/** The number of a step, or a tick once its page has been opened. Both take the same room. */
export function DocsHomeStepSign({
  number,
  href,
  opened,
}: {
  number: string;
  href: string;
  opened: string;
}) {
  const isOpened = useRead().value.seen.includes(href);
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center font-medium text-3xl text-muted-foreground tabular-nums"
      aria-hidden={isOpened ? undefined : true}
      suppressHydrationWarning
    >
      {isOpened ? (
        <>
          <CheckIcon aria-hidden="true" className="size-6 text-primary" />
          <span className="sr-only">{opened}</span>
        </>
      ) : (
        number
      )}
    </span>
  );
}
