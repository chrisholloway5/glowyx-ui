"use client";

import { cn } from "cn";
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

export interface DocsHomeWayOnProps {
  /** Each page of this version, by its address. */
  pages: readonly { title: string; href: string }[];
  /** Where somebody begins who has read nothing. */
  first: { title: string; href: string } | undefined;
  labels: { begin: string; goOn: string };
}

/** One line: the page that was read last, or the first one. It offers, and opens nothing by itself. */
export function DocsHomeWayOn({ pages, first, labels }: DocsHomeWayOnProps) {
  const {
    value: { last },
    known,
  } = useRead();
  const own = pages.find(({ href }) => href === last);
  const page = own ?? first;
  if (!page) return null;
  return (
    // Two lines are kept on a phone, so the page that comes in moves nothing.
    <p
      className={cn(
        "mt-6 min-h-12 text-muted-foreground @xl/home:min-h-6",
        !known && "invisible noscript:visible",
      )}
    >
      {own ? labels.goOn : labels.begin}{" "}
      <Link href={page.href} className="font-medium">
        {page.title}
      </Link>
    </p>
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
