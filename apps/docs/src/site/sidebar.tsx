"use client";

import { cn } from "cn";
import { Button, Collapsible, CollapsibleContent, CollapsibleTrigger } from "glowyx-ui";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { withBasePath } from "./base-path";
import { categoryAt, docsHref, type NavCategory, type NavPage, placesOf } from "./nav";

const row =
  "block rounded-md px-3 py-1.5 text-muted-foreground focus-visible:outline-hidden hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring aria-[current=page]:bg-muted aria-[current=page]:font-medium aria-[current=page]:text-foreground";

/** Links to pages of the docs. Without prefetching: hundreds would each fetch a page nobody asked for. */
function Pages({
  pages,
  pathname,
  onChoose,
}: {
  pages: readonly NavPage[];
  pathname: string;
  onChoose: () => void;
}) {
  return (
    <ul className="flex flex-col gap-0.5">
      {pages.map(([path, title]) => (
        <li key={path}>
          <Link
            href={docsHref(path)}
            prefetch={false}
            aria-current={pathname === docsHref(path) ? "page" : undefined}
            onClick={onChoose}
            className={row}
          >
            {title}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The docs sidebar: the guides, then a group for each category that opens and closes. Only the group
 * you are in starts open, and only open groups are in the page, so it stays small however many pages
 * there are. A group that somebody opens or closes stays so until they go to a page inside it.
 *
 * On small screens the list folds away behind a "Browse docs" button. On wider ones it stays beside
 * the page and scrolls on its own.
 */
export function Sidebar({
  guides,
  categories,
}: {
  guides: readonly NavPage[];
  categories: readonly NavCategory[];
}) {
  const pathname = usePathname();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [groups, setGroups] = useState<{ at: string; set: Readonly<Record<string, boolean>> }>({
    at: pathname,
    set: {},
  });
  const navRef = useRef<HTMLElement>(null);
  const current = categoryAt(categories, pathname);

  if (groups.at !== pathname) {
    const { [current ?? ""]: _, ...set } = groups.set;
    setGroups({ at: pathname, set });
  }

  // Brings the current page's link into view. scrollIntoView could move the page as well.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the current link changes with the path
  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector("[aria-current=page]");
    if (!nav || !link) return;
    const box = nav.getBoundingClientRect();
    const { top, bottom } = link.getBoundingClientRect();
    if (top < box.top || bottom > box.bottom)
      nav.scrollTop += (top + bottom) / 2 - (box.top + box.bottom) / 2;
  }, [pathname]);

  const close = () => setOpen(false);

  return (
    <nav
      ref={navRef}
      aria-label="Docs"
      // The padding, and the margin that makes up for it, keep the focus rings whole.
      className="text-sm md:sticky md:top-25 md:-m-1 md:max-h-[calc(100dvh-6.5rem)] md:scroll-py-1 md:overflow-y-auto md:overscroll-contain md:p-1"
    >
      <Button
        variant="ghost"
        aria-expanded={open}
        aria-controls={listId}
        data-needs-script=""
        onClick={() => setOpen((value) => !value)}
        className="w-full justify-between px-3 md:hidden"
      >
        Browse docs
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 transition-transform motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </Button>
      <div
        id={listId}
        data-docs-list=""
        className={cn("flex-col gap-1 pt-4 md:flex md:pt-0", open ? "flex" : "hidden")}
      >
        <Pages pages={guides} pathname={pathname} onChoose={close} />
        <div className="mt-4 flex flex-col gap-1">
          {categories.map(({ id, title, pages }) => (
            <Collapsible
              key={id}
              open={groups.set[id] ?? id === current}
              onOpenChange={(next) =>
                setGroups((before) => ({ ...before, set: { ...before.set, [id]: next } }))
              }
            >
              <h2>
                <CollapsibleTrigger
                  data-needs-script=""
                  className="group/trigger flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-start font-semibold hover:bg-muted"
                >
                  {title}
                  <span className="ms-auto font-normal text-muted-foreground tabular-nums">
                    {pages.length}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground group-data-panel-open/trigger:rotate-180"
                  />
                </CollapsibleTrigger>
                {/* A closed group's pages aren't in the page, so without a script its name leads to them. */}
                <noscript>
                  {placesOf({ id, title, pages }).map((place, _, { length }) => (
                    <a key={place} href={withBasePath(docsHref(place))} className={row}>
                      {length > 1
                        ? `${title}: ${guides.find(([path]) => place.startsWith(path))?.[1]}`
                        : title}
                    </a>
                  ))}
                </noscript>
              </h2>
              {/* As high as its list from the start: the effect above needs to know where the current link
                  ends up, and a panel that is still opening has no height yet. */}
              <CollapsibleContent className="h-auto transition-none data-starting-style:h-auto data-starting-style:overflow-visible">
                <div className="p-1 pb-3">
                  <Pages pages={pages} pathname={pathname} onChoose={close} />
                </div>
              </CollapsibleContent>
            </Collapsible>
          ))}
        </div>
      </div>
    </nav>
  );
}
