"use client";

import { cn } from "cn";
import {
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  NavList,
  NavListBadge,
  NavListGroup,
  NavListItem,
  NavListLink,
  NavListSub,
  NavListSubTrigger,
  useEdgeInset,
  useIsomorphicLayoutEffect,
  useStableCallback,
} from "glowyx-ui";
import { MenuIcon } from "lucide-react";
import { type MouseEvent, useRef, useState } from "react";
import type { DocsTreeGroup, DocsTreePage, labels as ourLabels } from "./docs-page-data";
import { pagesIn, plainPath } from "./docs-page-places";

export interface DocsTreeProps {
  tree: readonly DocsTreeGroup[];
  path: string;
  labels: typeof ourLabels;
}

/** Up to here all pages are in sight, and more than these fold up by group. */
const MOST_OPEN = 24;

/** What the page before left behind. */
interface Left {
  open: readonly string[];
  /** How far down the list was. */
  scroll: number;
  /** The link in it that led here, and how far below the top of the list it stood. */
  pressed?: { href: string; top: number } | undefined;
}

/** A list is known by its first page: the guide and the API have a place each. */
const keyOf = (tree: readonly DocsTreeGroup[]) => `docs-page-tree ${pagesIn(tree)[0]?.href}`;

/** Where the browser keeps nothing, it lasts as long as the pages change without a reload. */
const inMemory = new Map<string, Left>();

function readLeft(key: string): Left | undefined {
  try {
    const left = JSON.parse(sessionStorage.getItem(key) ?? "null") as Left | null;
    if (left && typeof left.scroll === "number" && Array.isArray(left.open)) return left;
    return undefined;
  } catch {
    // Turned off, or not ours.
    return inMemory.get(key);
  }
}

function leave(key: string, left: Left) {
  try {
    sessionStorage.setItem(key, JSON.stringify(left));
  } catch {
    // Full, or turned off.
    inMemory.set(key, left);
  }
}

/** By then all groups are open that open with the page, in ms. */
const SETTLED = 600;
const HOLDS = ["pointerdown", "wheel", "touchstart", "keydown", "click"] as const;

const groupKey = (title: string) => `group ${title}`;

/** The branches that have to be open for the current page to be in sight. */
function wayTo(tree: readonly DocsTreeGroup[], path: string) {
  const own = pagesIn(tree).find(({ href }) => plainPath(href) === plainPath(path));
  return own ? [groupKey(own.section), ...own.above.map(({ href }) => href), own.href] : [];
}

/** What is open at first: in a short list all, in a long one the way to the current page. */
function openAtFirst(tree: readonly DocsTreeGroup[], path: string) {
  const all = pagesIn(tree);
  return all.length <= MOST_OPEN ? all.map(({ href }) => href) : wayTo(tree, path);
}

function Page({ page, path, labels }: { page: DocsTreePage } & Omit<DocsTreeProps, "tree">) {
  const { title, href, mark, pages = [] } = page;
  const link = (
    <NavListLink href={href} current={plainPath(href) === path}>
      {title}
      {mark && <NavListBadge>{mark}</NavListBadge>}
    </NavListLink>
  );
  if (pages.length === 0) return <NavListItem>{link}</NavListItem>;
  return (
    <NavListItem value={href}>
      {link}
      <NavListSubTrigger label={`${labels.unfold} ${title}`} />
      <NavListSub>
        {pages.map((each) => (
          <Page key={each.href} page={each} path={path} labels={labels} />
        ))}
      </NavListSub>
    </NavListItem>
  );
}

interface ListProps extends DocsTreeProps {
  open: readonly string[];
  setOpen: (open: readonly string[]) => void;
}

/** All pages by group, with the open one marked. */
function List({ tree, path: address, labels, open, setOpen }: ListProps) {
  const path = plainPath(address);
  const folds = pagesIn(tree).length > MOST_OPEN;
  return (
    <NavList
      label={labels.tree}
      size="sm"
      variant="line"
      openGroups={open}
      onOpenGroupsChange={setOpen}
      // What is folded can't be unfolded without scripts.
      className="noscript:[&_[hidden]]:[content-visibility:visible]! noscript:[&_[hidden]]:block! noscript:[&_[hidden]]:h-auto!"
    >
      {tree.map(({ title, pages }) => (
        <NavListGroup key={title} label={title} collapsible={folds} value={groupKey(title)}>
          {pages.map((page) => (
            <Page key={page.href} page={page} path={path} labels={labels} />
          ))}
        </NavListGroup>
      ))}
    </NavList>
  );
}

/** What is open, with the way to the current page always among it. */
function useOpenBranches({ tree, path }: DocsTreeProps) {
  const [at, setAt] = useState(path);
  const [open, setOpen] = useState<readonly string[]>(() => openAtFirst(tree, path));
  /** What was open is so again, and the way to the page is open too. */
  const goOn = (before: readonly string[]) =>
    setOpen([...new Set([...before, ...wayTo(tree, path)])]);
  if (at !== path) {
    setAt(path);
    goOn(open);
  }
  return { open, setOpen, goOn };
}

/**
 * The list beside the text. It scrolls by itself, and stands on the next page where it stood on this one,
 * whichever link led there: one that was pressed in it is still under the pointer.
 */
export function DocsTreeColumn({ skipTo, ...props }: DocsTreeProps & { skipTo: string }) {
  const { path } = props;
  const key = keyOf(props.tree);
  const box = useRef<HTMLDivElement>(null);
  const { open, setOpen, goOn } = useOpenBranches(props);
  /** The page whose list has been put in its place, and which list that is. */
  const [placed, setPlaced] = useState<{ path: string; key: string; isOther: boolean }>();
  const pressed = useRef<Left["pressed"]>(undefined);

  const topOf = (link: Element) =>
    link.getBoundingClientRect().top - (box.current?.getBoundingClientRect().top ?? 0);
  const keep = useStableCallback(() => {
    // Not before it has found its own place, or that of the page before would be lost.
    if (placed === undefined || !box.current) return;
    leave(placed.key, { open, scroll: box.current.scrollTop, pressed: pressed.current });
  });

  // First what was open, and then the place, which is only right with that.
  useIsomorphicLayoutEffect(() => {
    keep();
    goOn(readLeft(key)?.open ?? openAtFirst(props.tree, path));
    setPlaced({ path, key, isOther: placed !== undefined && placed.key !== key });
  }, [path]);
  useIsomorphicLayoutEffect(() => {
    const list = box.current;
    if (placed === undefined || !list) return;
    const left = readLeft(placed.key);
    pressed.current = undefined;
    // Without a place of its own it is where the browser has put it.
    const start = left || placed.isOther ? (left?.scroll ?? 0) : list.scrollTop;
    const put = () => {
      list.scrollTop = start;
      const link = list.querySelector<HTMLElement>("[aria-current=page]");
      if (!link) return;
      const top = topOf(link);
      const room = list.clientHeight - link.offsetHeight;
      if (left?.pressed?.href === plainPath(placed.path)) list.scrollTop += top - left.pressed.top;
      else if (top < 0 || top > room) list.scrollTop += top - room / 2;
    };
    put();
    // A group opens over a few frames, and until then the list is too short for its place.
    // Whoever takes hold of it in the meantime has it.
    const grown = new ResizeObserver(put);
    for (const each of list.children) grown.observe(each);
    const end = () => grown.disconnect();
    const timer = setTimeout(end, SETTLED);
    for (const type of HOLDS) list.addEventListener(type, end, { capture: true, passive: true });
    return () => {
      end();
      clearTimeout(timer);
      for (const type of HOLDS) list.removeEventListener(type, end, { capture: true });
    };
  }, [placed]);
  // However people leave: by a link in the text, the search or the button Back.
  useIsomorphicLayoutEffect(() => {
    window.addEventListener("pagehide", keep);
    return () => {
      window.removeEventListener("pagehide", keep);
      keep();
    };
  }, [keep]);

  const note = ({ target }: MouseEvent) => {
    const link = (target as Element).closest<HTMLAnchorElement>("nav a");
    if (!link) return;
    pressed.current = { href: plainPath(link.pathname), top: topOf(link) };
    keep();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only notes which of its links was pressed
    // biome-ignore lint/a11y/useKeyWithClickEvents: Enter on a link is a click too
    <div
      ref={box}
      onClick={note}
      className={cn(
        "min-w-0 overflow-y-auto overscroll-contain",
        "lg:sticky lg:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--docs-bar,0px))] lg:max-h-[calc(100dvh-var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+var(--docs-bar,0px))] lg:self-start lg:py-8 lg:pe-2",
        // Before the script the browser itself brings the current page into sight, where it can do that.
        // It would do so again with each group that opens, so it ends once the list has its place.
        placed === undefined &&
          "[&_[aria-current=page]]:[scroll-initial-target:nearest] [&_[aria-current=page]]:[scroll-snap-align:center]",
        // On a phone a button opens it. Without scripts it is a small window above the text.
        "max-lg:hidden max-lg:noscript:mt-4 max-lg:noscript:block max-lg:noscript:max-h-56 max-lg:noscript:rounded-lg max-lg:noscript:border max-lg:noscript:border-border max-lg:noscript:p-3 print:hidden!",
      )}
    >
      <a
        href={skipTo}
        className="sr-only focus-visible:not-sr-only focus-visible:mb-3 focus-visible:block focus-visible:rounded-md focus-visible:px-2 focus-visible:py-1.5 focus-visible:text-sm focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring"
      >
        {props.labels.skipTree}
      </a>
      <List {...props} {...{ open, setOpen }} />
    </div>
  );
}

/**
 * On a phone: the name of the page, which opens the list. It lies over the start of the bar with the
 * page's headings and so takes no room of its own. Without that bar it is one.
 */
export function DocsTreeButton({ title, ...props }: DocsTreeProps & { title: string }) {
  const inset = useEdgeInset("top", { order: 99 });
  const { open, setOpen } = useOpenBranches(props);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [isShown, setIsShown] = useState(false);
  const [side, setSide] = useState<"left" | "right">("left");
  return (
    <div
      ref={inset}
      data-slot="docs-page-bar"
      // The page keeps clear of what is under the bar, and would jump for its own button without this.
      className="*:scroll-mt-[calc(-1rem-var(--glowyx-inset-top,0px))] sticky top-[var(--glowyx-inset-before,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px)))] z-20 -mx-(--glowyx-container-side) h-11 border-border border-b bg-background has-[~[data-slot=table-of-contents]]:h-0 has-[~[data-slot=table-of-contents]]:border-0 lg:hidden noscript:hidden print:hidden"
    >
      <Drawer
        open={isShown}
        onOpenChange={(next) => {
          if (trigger.current)
            setSide(getComputedStyle(trigger.current).direction === "rtl" ? "right" : "left");
          setIsShown(next);
        }}
        side={side}
      >
        <DrawerTrigger
          ref={trigger}
          aria-label={`${props.labels.tree}: ${title}`}
          className="flex h-11 w-[45%] cursor-(--glowyx-cursor-action,pointer) items-center gap-2 ps-(--glowyx-container-side) pe-2 text-start font-medium text-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring"
        >
          <MenuIcon aria-hidden="true" className="size-4 shrink-0" />
          <span className="min-w-0 truncate">{title}</span>
        </DrawerTrigger>
        <DrawerContent
          size="sm"
          closeLabel={props.labels.close}
          initialFocus={() =>
            list.current?.querySelector<HTMLElement>("[aria-current=page]") ?? true
          }
        >
          <DrawerTitle>{props.labels.tree}</DrawerTitle>
          {/* biome-ignore lint/a11y/noStaticElementInteractions: a link in it closes it */}
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: Enter on a link is a click too */}
          <div
            ref={list}
            onClick={({ target }) => {
              // After the browser or the router has set off.
              if ((target as Element).closest("a")) setTimeout(() => setIsShown(false));
            }}
          >
            <List {...props} {...{ open, setOpen }} />
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
