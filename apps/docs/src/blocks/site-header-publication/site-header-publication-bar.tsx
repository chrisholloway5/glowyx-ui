"use client";

import { cn } from "cn";
import { Navbar, NavbarContent, type NavbarProps, ScrollProgress, useInView } from "glowyx-ui";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

/** The article, or its title: found by its id, as it stands in another part of the page. */
function useArticle(id: string, what?: string) {
  const [times, look] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another element is another target
  const article = useMemo(
    () => ({
      get current(): Element | null {
        const found = document.getElementById(id);
        return what ? (found?.querySelector(what) ?? null) : found;
      },
    }),
    // eslint-disable-next-line -- another element is another target
    [id, what, times],
  );
  useEffect(() => {
    let last = article.current;
    // It may come later than the bar, as with a page that arrives in parts, and another may take its place
    // while the bar stays, as with a router.
    const watcher = new MutationObserver(() => {
      if (article.current === last) return;
      last = article.current;
      look((before) => before + 1);
    });
    watcher.observe(document.body, { childList: true, subtree: true });
    return () => watcher.disconnect();
  }, [article]);
  return article;
}

export interface TitlePieceProps {
  /** The date, the name and what stands beside it. It scrolls away as any part of the page does. */
  piece: ReactNode;
  /** The row of sections below it. */
  sections: ReactNode;
  /** The bar that stays once the name has gone. */
  bar: ReactNode;
  path: NavbarProps["path"];
}

/**
 * The large name and the slim bar are two things, and nothing shrinks while people scroll: a header that gets
 * lower takes height out of the page under somebody's eyes. The bar lies over the page and takes no room.
 */
export function TitlePiece({ piece, sections, bar, path }: TitlePieceProps) {
  const large = useRef<HTMLDivElement>(null);
  const isLarge = useInView(large, { initial: true });
  return (
    <>
      <div ref={large}>{piece}</div>
      {sections}
      <Navbar
        render={<div />}
        path={path}
        variant="line"
        className={cn(
          "@container/bar fixed inset-x-0 transition-[opacity,visibility] duration-150",
          // Out of sight it is out of the way of Tab and of a screen reader too: its links are the ones above.
          // Not while somebody goes through it with the keys: they would be thrown back to the page's start.
          isLarge && "invisible opacity-0 has-focus-visible:visible has-focus-visible:opacity-100",
        )}
      >
        {bar}
      </Navbar>
    </>
  );
}

/** The sections in a row. On a phone it is pushed sideways, and begins at the one that people are in. */
export function SectionsRow({
  label,
  path,
  children,
}: {
  label: string;
  path: NavbarProps["path"];
  children: ReactNode;
}) {
  const row = useRef<HTMLElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another page may have another current link
  useEffect(() => {
    const current = row.current?.querySelector<HTMLElement>("[aria-current=page]");
    const list = current?.closest("ul");
    if (!current || !list) return;
    const [at, room] = [current.getBoundingClientRect(), list.getBoundingClientRect()];
    // Only the row moves, and never the page.
    list.scrollLeft += (at.left + at.right - room.left - room.right) / 2;
  }, [path]);
  return (
    <NavbarContent
      ref={row}
      label={label}
      className={cn(
        "md:justify-center md:[&>ul]:justify-center",
        // From one edge of the screen to the other, so that a cut word says that there is more.
        "max-md:[&>ul]:mx-[calc(-1*var(--glowyx-container-reach,0px))] max-md:[&>ul]:w-[calc(100%+2*var(--glowyx-container-reach,0px))] max-md:[&>ul]:max-w-none max-md:[&>ul]:flex-nowrap max-md:[&>ul]:justify-start max-md:[&>ul]:overflow-x-auto max-md:[&>ul]:overscroll-x-contain max-md:[&>ul]:px-[calc(var(--glowyx-container-reach,0px)-0.75rem)] max-md:[&>ul]:[scrollbar-width:none]",
      )}
    >
      {children}
    </NavbarContent>
  );
}

export interface ArticleMiddleProps {
  /** The id of the article's element. */
  id: string;
  title: ReactNode;
  /** What stands there until the title of the article has gone out of sight. */
  children: ReactNode;
}

/** The middle of the bar over an article: first the sections, then what one is reading. */
export function ArticleMiddle({ id, title, children }: ArticleMiddleProps) {
  const isAtTitle = useInView(useArticle(id, "h1, h2"), { initial: true });
  return (
    <div className="grid min-w-0 grow basis-0 *:col-start-1 *:row-start-1 @max-[14rem]/bar:hidden">
      <div className={cn("min-w-0", !isAtTitle && "invisible")}>{children}</div>
      <p
        // The title stands in the page already.
        aria-hidden="true"
        className={cn(
          "min-w-0 self-center truncate font-medium text-sm transition-opacity duration-150 motion-reduce:transition-none",
          isAtTitle && "invisible opacity-0",
        )}
      >
        {title}
      </p>
    </div>
  );
}

/** How far one has read: full at the article's end, whatever comes below it. */
export function ReadingLine({ id }: { id: string }) {
  return (
    <div className="absolute inset-x-0 bottom-0">
      <ScrollProgress target={useArticle(id)} edge="inline" />
    </div>
  );
}
