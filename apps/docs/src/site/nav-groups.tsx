"use client";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "glowyx-ui";
import { type MouseEventHandler, useState } from "react";
import { wear } from "./looks";
import {
  beside,
  categoryAt,
  docsHref,
  isCurrent,
  isInside,
  type NavCategory,
  type NavDoor,
  type NavPage,
} from "./nav";
import { SiteLink } from "./site-link";

export interface NavLists {
  guides: readonly NavPage[];
  doors: readonly NavDoor[];
  categories: readonly NavCategory[];
}

const GUIDES = "guides";

/** Its classes are in app/styles/nav.css, once for the list: a page may have a hundred of these links. */
function NavLink({ page, pathname }: { page: NavPage | NavDoor; pathname: string }) {
  const [path, title, count] = page;
  const current = isCurrent(page, pathname) ? "page" : isInside(page, pathname) || undefined;
  return (
    <SiteLink href={docsHref(path)} aria-current={current}>
      {count === undefined ? (
        title
      ) : (
        <>
          {title} <span>{count.toLocaleString("en")}</span>
        </>
      )}
    </SiteLink>
  );
}

function Links({ pages, pathname }: { pages: readonly (NavPage | NavDoor)[]; pathname: string }) {
  return (
    <ul>
      {pages.map((page) => (
        <li key={page[0]}>
          <NavLink page={page} pathname={pathname} />
        </li>
      ))}
    </ul>
  );
}

/**
 * Every page of the docs, for the sidebar and the menu: the guides, a link for each kind with its
 * number, and a group for each category that opens and closes. Only the group you are in starts open,
 * and only open groups are in the page, so it stays small however many pieces there are. A group that
 * somebody opens or closes stays so until they go to a page inside it.
 */
export function NavGroups({
  guides,
  doors,
  categories,
  pathname,
  onClick,
}: NavLists & { pathname: string; onClick?: MouseEventHandler<HTMLDivElement> }) {
  const [chosen, setChosen] = useState<{ at: string; open: Readonly<Record<string, boolean>> }>({
    at: pathname,
    open: {},
  });
  const current = guides.some((page) => isCurrent(page, pathname))
    ? GUIDES
    : categoryAt(categories, pathname);

  // While drawing and not in an effect, or the group would be closed for a moment.
  if (chosen.at !== pathname) {
    const { [current ?? ""]: _, ...open } = chosen.open;
    setChosen({ at: pathname, open });
  }

  const group = (id: string, title: string, pages: readonly NavPage[], all?: NavPage) => (
    <Collapsible
      key={id}
      open={chosen.open[id] ?? id === current}
      onOpenChange={(open) =>
        setChosen((before) => ({ ...before, open: { ...before.open, [id]: open } }))
      }
    >
      <h2>
        <CollapsibleTrigger {...wear("look-nav-group")}>
          {title} {all ? <span>{pages.length}</span> : null}
          {/* Lucide's chevron-down. A page has twenty, so what all have is in the stylesheet. */}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </CollapsibleTrigger>
      </h2>
      {/* As high as its list from the start: the sidebar needs to know where the current link ends up,
          and a panel that is still opening has no height yet. */}
      <CollapsibleContent className="h-auto transition-none data-starting-style:h-auto data-starting-style:overflow-visible">
        <Links pages={all ? [all, ...pages] : pages} pathname={pathname} />
      </CollapsibleContent>
      {/* Without script nothing opens, so each group has a way to its pieces there. */}
      {id === current ? null : (
        <noscript>
          <Links pages={all ? [all] : pages} pathname={pathname} />
        </noscript>
      )}
    </Collapsible>
  );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: hears of the links inside, which take the keys
    // biome-ignore lint/a11y/useKeyWithClickEvents: Enter on a link is a click
    <div className="docs-nav" onClick={onClick}>
      {guides.length > 0 ? group(GUIDES, "Guides", guides) : null}
      <Links pages={[...doors, ...beside]} pathname={pathname} />
      {categories.map(({ id, title, pages, all }) => group(id, title, pages, all))}
    </div>
  );
}
