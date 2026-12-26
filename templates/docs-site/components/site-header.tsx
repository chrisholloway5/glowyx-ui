"use client";

import {
  hotkeyParts,
  isApple,
  Kbd,
  MobileNav,
  MobileNavContent,
  MobileNavFooter,
  MobileNavTrigger,
  Navbar,
  NavbarBrand,
  ThemeToggle,
  useHotkey,
  useTheme,
} from "glowyx-ui";
import { SearchIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Brand } from "@/components/brand";
import { HandbookTree } from "@/components/handbook-tree";
import { VersionMenu } from "@/components/version-menu";
import { addressOf, newest, versions } from "@/content/product";
import type { Outline, Page } from "@/content/site";
import { words } from "@/content/words";
import { placeIn } from "@/lib/place";

/** Its code and the words of the handbook wait until somebody wants to search. */
const loadSearch = () => import("@/components/search-palette");
const SearchPalette = dynamic(loadSearch, { ssr: false });

export interface SiteHeaderProps {
  home: string;
  news: Page;
  outline: Outline;
}

const cell = "flex shrink-0 border-s";
const press =
  "hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset";

const never = () => () => {};
const notApple = () => false;

/** The strip at the top, ruled into cells like the head of a drawing: name, version, search, news, day or night. */
export function SiteHeader({ home, news, outline }: SiteHeaderProps) {
  const path = usePathname();
  const asked = placeIn(path);
  const isThere = outline.some(
    ({ id, sheets }) => id === asked.version && sheets.some((sheet) => sheet.path === asked.sheet),
  );
  // One page answers every wrong address, and it was written before anybody asked: it shows the newest version.
  const place = isThere ? asked : { version: newest.id, sheet: undefined };
  const { version } = place;
  const { setMode } = useTheme();
  const [searching, setSearching] = useState(false);
  const [wanted, setWanted] = useState(false);
  const openSearch = () => {
    setWanted(true);
    setSearching(true);
  };
  // Once the search is there, it listens for its keys itself.
  useHotkey(wanted ? null : "mod+k", openSearch);
  const system = useSyncExternalStore(never, isApple, notApple) ? "apple" : "other";

  const { folder = "", sheets = [] } = outline.find(({ id }) => id === version) ?? {};
  const versionMenu = versions.length > 1 && <VersionMenu outline={outline} here={place} />;
  const theme = <ThemeToggle shape="square" onValueChange={(mode) => setMode(mode)} />;
  return (
    <Navbar
      variant="line"
      width="full"
      className="bg-background backdrop-blur-none after:hidden *:data-[slot=navbar-row]:items-stretch *:data-[slot=navbar-row]:gap-0 *:data-[slot=navbar-row]:p-0"
    >
      <NavbarBrand href={home} className="grow px-4 md:grow-0 lg:w-[min(17rem,30vw)] lg:px-6">
        <Brand />
      </NavbarBrand>
      {versionMenu && <div className={`${cell} max-md:hidden noscript:hidden`}>{versionMenu}</div>}
      <button
        type="button"
        aria-keyshortcuts="Control+K Meta+K"
        onClick={openSearch}
        onPointerEnter={loadSearch}
        className={`flex min-h-11 min-w-12 overflow-hidden max-md:ms-auto max-md:justify-center cursor-(--glowyx-cursor-action,pointer) items-center gap-3 border-s px-4 text-muted-foreground ${press} md:grow noscript:hidden`}
      >
        <SearchIcon aria-hidden="true" className="size-4.5 shrink-0" />
        <span className="truncate max-md:sr-only">{words.search}</span>
        {/* Where there is only a finger there are no keys to press. */}
        <Kbd
          aria-hidden="true"
          className="ms-auto shrink-0 max-md:hidden not-any-pointer-fine:hidden"
        >
          {hotkeyParts("mod+k", system).join(" ")}
        </Kbd>
      </button>
      {/* What needs a script isn't there without one, and the list of all sheets on the first page is. */}
      <a
        href={`${home}#contents`}
        className={`${cell} ${press} ms-auto hidden items-center px-4 font-medium noscript:flex`}
      >
        {words.menu}
      </a>
      <a
        href={news.href}
        aria-current={
          news.href === addressOf(path.replace(/(.)\/$/, "$1") as `/${string}`) ? "page" : undefined
        }
        className={`${cell} items-center px-4 font-medium ${press} aria-[current=page]:text-primary max-md:hidden`}
      >
        {news.title}
      </a>
      <div className={`${cell} items-center px-2 max-md:hidden noscript:hidden`}>{theme}</div>
      <MobileNav path={addressOf(path as `/${string}`)}>
        <div className={`${cell} items-center px-1 lg:hidden noscript:hidden`}>
          <MobileNavTrigger label={words.menu} hideFrom="lg" />
        </div>
        <MobileNavContent title={words.menu}>
          <div className="grow overflow-y-auto px-3 py-4">
            <HandbookTree
              path={addressOf(path as `/${string}`)}
              sheets={sheets.map((sheet) => ({ ...sheet, href: `${folder}/${sheet.path}` }))}
            />
          </div>
          <MobileNavFooter className="flex flex-wrap items-center justify-between gap-x-2 md:hidden">
            {versionMenu}
            <a href={news.href} className="px-3 py-2 font-medium underline underline-offset-4">
              {news.title}
            </a>
            {theme}
          </MobileNavFooter>
        </MobileNavContent>
      </MobileNav>
      {wanted && <SearchPalette version={version} open={searching} onOpenChange={setSearching} />}
    </Navbar>
  );
}
