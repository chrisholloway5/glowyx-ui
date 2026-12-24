"use client";

import { cn } from "cn";
import { ArrowUpRightIcon } from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";

export interface LinkMarkProps {
  /** The address to compare with the page's. Without it the mark always stands. */
  href?: string | undefined;
  /** What to draw instead of the arrow. */
  children?: ReactNode | undefined;
}

const subscribeToNothing = () => () => {};
/** The page's host. A server doesn't know it: an address with a host of its own then counts as outside. */
const usePageHost = () =>
  useSyncExternalStore(
    subscribeToNothing,
    () => window.location.host,
    () => undefined,
  );

function leadsOutside(href: string, host: string | undefined): boolean {
  // An address without a host, a mail address and a phone number lead to no other site.
  const [, address] = /^\s*((?:https?:)?[\\/]{2}.*)$/is.exec(href) ?? [];
  if (address === undefined) return false;
  try {
    return new URL(address, "https://a.invalid").host !== host;
  } catch {
    return false;
  }
}

/** The sign after a link's words that it leads to another site. For the eye only. */
export function LinkMark({ href, children }: LinkMarkProps) {
  const host = usePageHost();
  if (href !== undefined && !leadsOutside(href, host)) return null;
  return (
    <span
      aria-hidden="true"
      data-slot="link-mark"
      className={cn(
        "select-none whitespace-nowrap text-muted-foreground [&_svg:not([class*='size-'])]:size-[0.8em] [&_svg]:ms-[0.15em] [&_svg]:inline-block [&_svg]:align-baseline",
        // The arrow points out of the text, whichever way it runs. Somebody's own icon may not turn.
        children === undefined && "rtl:[&_svg]:-scale-x-100",
      )}
    >
      {/* A word joiner: no line ends between it and the letter before, so the mark is never alone on the next. */}
      {"\u2060"}
      {children === undefined ? <ArrowUpRightIcon /> : children}
    </span>
  );
}
