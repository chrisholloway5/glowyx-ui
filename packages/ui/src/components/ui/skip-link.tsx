"use client";

import { cn } from "cn";
import { forwardRef, type MouseEvent, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { focusTarget } from "../../lib/skip-link-target.js";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/** One of the links of a `SkipLink` with several. */
export interface SkipLinkItem {
  /** "#" and the id of a part of the page. */
  href: string;
  /** The link's words, such as "Skip to search". */
  label: string;
}

export interface SkipLinkOwnProps {
  /** "#" and the id of the part to jump to. Default "#main". */
  href?: string | undefined;
  /** The link's words. Default "Skip to content". */
  children?: ReactNode | undefined;
  /** Several links instead of one: they stand in a row, and `href` and `children` aren't used. */
  links?: readonly SkipLinkItem[] | undefined;
  /** Accessible name of the navigation landmark round several links. Default "Skip links". */
  label?: string | undefined;
}
export type SkipLinkProps = SkipLinkOwnProps & Omit<PartProps<"a">, keyof SkipLinkOwnProps>;

/**
 * Hidden by clipping, so it is there for the keyboard and for screen readers. Fixed, so it neither
 * moves the page nor makes it scroll. Over popups and toasts, since it shows only when it is used.
 * It also stays for a press: Safari takes the focus off a link while the pointer is down on it.
 */
const place =
  "fixed start-2 top-2 z-70 max-w-[calc(100%-1rem)] not-focus-within:not-active:[clip-path:inset(50%)] print:hidden";

const pill = cn(
  "box-border inline-flex min-h-10 items-center rounded-(--glowyx-skip-link-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) border border-border bg-popover px-4 py-2 font-medium text-popover-foreground text-sm no-underline wrap-anywhere hover:bg-muted focus-visible:outline-hidden focus:ring-(length:--glowyx-ring-width,3px) focus:ring-ring",
  popupClasses.shadow,
);

const warned = new Set<string>();

/** In development, says once for each address that a press moves no focus. */
function warnAbout(href: string) {
  try {
    if (warned.has(href) || process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  warned.add(href);
  console.warn(
    `SkipLink: "${href}" leads to nothing that can take the focus. Give the part it skips to the id "${href.slice(1)}", and make sure it isn't hidden or disabled.`,
  );
}

/** What a hash leads to: the id as it is written, or else decoded, as browsers look for it. */
function findTarget(link: Element, hash: string): HTMLElement | null {
  const root = link.getRootNode() as Document | ShadowRoot;
  const find = (id: string) => root.getElementById(id) ?? link.ownerDocument.getElementById(id);
  const target = find(hash);
  if (target) return target;
  try {
    return find(decodeURIComponent(hash));
  } catch {
    return null; // A lone percent sign.
  }
}

/**
 * A browser's own jump scrolls but gives the focus to nothing, and a router that reads the hash
 * would take it for a page. So we make the jump ourselves, and leave it to the browser when we can't.
 */
function jump(event: MouseEvent<HTMLElement>) {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }
  const link = event.currentTarget;
  const href = link.getAttribute("href");
  // "#" alone is the top of the page.
  if (!href?.startsWith("#") || href === "#") return;
  const target = findTarget(link, href.slice(1));
  if (!target || !focusTarget(target)) {
    warnAbout(href);
    return;
  }
  event.preventDefault();
  // It heeds scroll-padding and scroll-behavior, as the browser's own jump does. jsdom lacks it.
  target.scrollIntoView?.();
}

const SkipLinkAnchor = forwardRef<HTMLElement, PartProps<"a">>(function SkipLinkAnchor(props, ref) {
  return usePart("a", "skip-link", pill, props, ref, { onClick: jump });
});

type GroupProps = PartProps<"nav"> & { label: string; links: readonly SkipLinkItem[] };

const SkipLinkGroup = forwardRef<HTMLElement, GroupProps>(function SkipLinkGroup(
  { label, links, ...props },
  ref,
) {
  const children = (
    <ul data-slot="skip-link-list" className="m-0 flex list-none flex-wrap gap-2 p-0">
      {links.map(({ href, label }) => (
        <li key={href} data-slot="skip-link-item" className="min-w-0 max-w-full">
          <SkipLinkAnchor href={href}>{label}</SkipLinkAnchor>
        </li>
      ))}
    </ul>
  );
  return usePart("nav", "skip-link-group", place, { ...props, children }, ref, {
    "aria-label": label,
  });
});

/**
 * Lets people who use a keyboard pass the header and go straight to the content. Put it first in the
 * body. It is out of sight until it has the focus.
 */
export const SkipLink = forwardRef<HTMLElement, SkipLinkProps>(function SkipLink(
  {
    href = "#main",
    children = "Skip to content",
    links,
    label = "Skip links",
    className,
    ...props
  },
  ref,
) {
  if (links) {
    if (links.length === 0) return null;
    const rest = props as PartProps<"nav">;
    return <SkipLinkGroup {...rest} className={className} label={label} links={links} ref={ref} />;
  }
  return (
    <SkipLinkAnchor {...props} href={href} className={cn(place, className)} ref={ref}>
      {children}
    </SkipLinkAnchor>
  );
});
