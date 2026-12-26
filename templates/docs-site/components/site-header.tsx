"use client";

import {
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
import { useState } from "react";
import { Brand } from "@/components/brand";
import { HandbookTree } from "@/components/handbook-tree";
import { VersionMenu } from "@/components/version-menu";
import { addressOf } from "@/content/product";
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

/** The strip at the top, ruled into cells like the head of a drawing: name, version, search, news, day or night. */
export function SiteHeader({ home, news, outline }: SiteHeaderProps) {
  const path = usePathname();
  const { version } = placeIn(path);
  const { setMode } = useTheme();
  const [searching, setSearching] = useState(false);
  const [wanted, setWanted] = useState(false);
  const openSearch = () => {
    setWanted(true);
    setSearching(true);
  };
  // Once the search is there, it listens for its keys itself.
  useHotkey(wanted ? null : "mod+k", openSearch);

  const { folder = "", sheets = [] } = outline.find(({ id }) => id === version) ?? {};
  const theme = <ThemeToggle shape="square" onValueChange={(mode) => setMode(mode)} />;
  return (
    <Navbar
      variant="line"
      width="full"
      className="bg-background backdrop-blur-none after:hidden *:data-[slot=navbar-row]:items-stretch *:data-[slot=navbar-row]:gap-0 *:data-[slot=navbar-row]:p-0"
    >
      <NavbarBrand href={home} className="grow px-4 md:grow-0 lg:w-68 lg:px-6">
        <Brand />
      </NavbarBrand>
      <div className={`${cell} max-md:hidden`}>
        <VersionMenu outline={outline} path={path} />
      </div>
      <button
        type="button"
        aria-keyshortcuts="Control+K Meta+K"
        onClick={openSearch}
        onPointerEnter={loadSearch}
        className="flex min-h-11 min-w-12 max-md:ms-auto max-md:justify-center cursor-(--glowyx-cursor-action,pointer) items-center gap-3 border-s px-4 text-muted-foreground hover:bg-accent focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset md:grow"
      >
        <SearchIcon aria-hidden="true" className="size-4.5 shrink-0" />
        <span className="truncate max-md:sr-only">{words.search}</span>
        <Kbd aria-hidden="true" className="ms-auto max-md:hidden">
          Ctrl K
        </Kbd>
      </button>
      <a
        href={news.href}
        aria-current={path.startsWith("/changelog") ? "page" : undefined}
        className={`${cell} items-center px-4 font-medium hover:bg-accent focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset aria-[current=page]:text-primary max-md:hidden`}
      >
        {news.title}
      </a>
      <div className={`${cell} items-center px-2 max-md:hidden`}>{theme}</div>
      <MobileNav path={addressOf(path as `/${string}`)}>
        <div className={`${cell} items-center px-1 lg:hidden`}>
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
            <VersionMenu outline={outline} path={path} />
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
