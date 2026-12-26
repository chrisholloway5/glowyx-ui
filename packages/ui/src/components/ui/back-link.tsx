"use client";

import { cn } from "cn";
import { ArrowLeftIcon } from "lucide-react";
import { forwardRef, type MouseEvent } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { linkClick } from "../../lib/link-click.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";

export interface BackLinkOwnProps {
  /** The page above this one, such as the list that an entry is from. */
  href: string;
  /**
   * "parent" leads to the page that `href` names, with the filters and the place it was left with, if
   * people came from there. "previous" leads to whichever page of this site they came from, and to `href`
   * if there is none. Default "parent".
   */
  to?: "parent" | "previous" | undefined;
  /**
   * Whether an earlier page is the one to go back to. Default: with "parent" the page at the path of
   * `href`, whatever its query, and with "previous" any other than this one.
   */
  match?: ((earlier: URL) => boolean) | undefined;
  /**
   * Called before it leads away: with "history" when it goes back to an earlier page, with "link" when it
   * is followed as any link. `event.preventDefault()` stops both.
   */
  onNavigate?: ((way: "history" | "link", event: MouseEvent<HTMLElement>) => void) | undefined;
  /** Small quiet text, a button, or a button with the arrow alone and a tooltip. Default "plain". */
  variant?: "plain" | "button" | "icon" | undefined;
  /** Default "md". */
  size?: "sm" | "md" | undefined;
}
export type BackLinkProps = BackLinkOwnProps & Omit<PartProps<"a">, keyof BackLinkOwnProps>;

/** What is read of the Navigation API, which TypeScript 5 doesn't know. */
interface PageHistory {
  /** The pages of this site that one can go to without leaving it in between, from the first to the last. */
  entries(): { key: string; url: string | null }[];
  currentEntry: { index: number } | null;
  traverseTo(key: string): { committed: Promise<unknown>; finished: Promise<unknown> };
}
const historyOf = () => (window as { navigation?: PageHistory }).navigation;

/** A path as two addresses of the same page have it, with a slash at the end or without. */
const pathOf = ({ pathname }: URL | Location) => pathname.replace(/\/+$/, "");

/** The page to go back to, past the places and the queries of this one. None if another page is in between. */
function earlierPage(history: PageHistory, fits: (url: URL) => boolean): string | undefined {
  const before = history.entries().slice(0, history.currentEntry?.index ?? 0);
  for (const { key, url } of before.reverse()) {
    // A page may keep its address to itself.
    if (!url) return;
    const page = new URL(url);
    const isHere = pathOf(page) === pathOf(location);
    // Only another place on this page: "#reviews".
    if (isHere && page.search === location.search) continue;
    if (fits(page)) return key;
    if (!isHere) return;
  }
}

/**
 * A link to the page above. If people came from there, it takes them back in the history, so that the
 * list has the filters and the place they left it with. Else it is followed as any link.
 */
export const BackLink = forwardRef<HTMLElement, BackLinkProps>(function BackLink(
  {
    href,
    to = "parent",
    match,
    onNavigate,
    variant = "plain",
    size = "md",
    children = "Back",
    ...props
  },
  ref,
) {
  const onClick = (event: MouseEvent<HTMLElement>) => {
    // A click with a key held, or one that somebody has taken, isn't ours.
    const followed = linkClick(event.nativeEvent);
    if (!followed) return;
    const history = historyOf();
    const isParent = (page: URL) =>
      page.origin === followed.url.origin && pathOf(page) === pathOf(followed.url);
    const isOther = (page: URL) => pathOf(page) !== pathOf(location);
    const page = history && earlierPage(history, match ?? (to === "previous" ? isOther : isParent));
    onNavigate?.(page ? "history" : "link", event);
    if (!page || event.defaultPrevented) return;
    event.preventDefault();
    // By its key and not by a step back: a second press leads to the same page, and no further.
    const { committed, finished } = history.traverseTo(page);
    // The app may hold people back, for changes that aren't saved. Then they stay, and that is all.
    for (const end of [committed, finished]) end.catch(() => {});
  };

  const isIcon = variant === "icon";
  const link = usePart(
    "a",
    "back-link",
    cn(
      "group/back-link",
      variant === "plain"
        ? [
            "relative box-border inline-flex min-h-6 w-fit max-w-full cursor-(--glowyx-cursor-action,pointer) items-center gap-1.5 rounded-sm text-muted-foreground no-underline underline-offset-4 pointer-coarse:min-h-11",
            "transition-colors duration-150 hover:text-foreground hover:underline motion-reduce:transition-none",
            "focus-visible:text-foreground focus-visible:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
            size === "sm" ? "text-[0.8125rem]/5" : "text-sm/5",
          ]
        : [
            buttonVariants({
              variant: "ghost",
              size: isIcon ? (size === "sm" ? "icon-sm" : "icon") : size,
            }),
            isIcon
              ? "pointer-coarse:min-h-11 pointer-coarse:min-w-11"
              : [
                  "h-auto max-w-full whitespace-normal py-1 ps-3 text-start pointer-coarse:min-h-11",
                  size === "sm"
                    ? "min-h-(--glowyx-button-height-sm,var(--glowyx-control-sm,--spacing(8)))"
                    : "min-h-(--glowyx-button-height-md,var(--glowyx-control-md,--spacing(10)))",
                ],
          ],
    ),
    {
      ...props,
      children: (
        <>
          <ArrowLeftIcon
            aria-hidden="true"
            data-slot="back-link-arrow"
            className="size-4 shrink-0 transition-[translate] duration-150 group-hover/back-link:-translate-x-0.5 motion-reduce:transition-none rtl:-scale-x-100 rtl:group-hover/back-link:translate-x-0.5"
          />
          <span
            data-slot="back-link-text"
            className={cn(isIcon ? "sr-only" : "min-w-0 wrap-anywhere")}
          >
            {children}
          </span>
        </>
      ),
    },
    ref,
    { href, onClick, "data-variant": variant, "data-size": size },
  );
  if (!isIcon) return link;
  return (
    <Tooltip>
      <TooltipTrigger id={props.id} data-slot={undefined} render={link} />
      <TooltipContent>{children}</TooltipContent>
    </Tooltip>
  );
});
