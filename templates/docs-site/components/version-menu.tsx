"use client";

import { Menu, MenuContent, MenuLinkItem, MenuTrigger } from "glowyx-ui";
import { ChevronDownIcon } from "lucide-react";
import { versions } from "@/content/product";
import type { Outline } from "@/content/site";
import { words } from "@/content/words";
import { placeIn } from "@/lib/place";

/** Changes the version and stays on the sheet, or begins at the first one where a version lacks it. */
export function VersionMenu({ outline, path }: { outline: Outline; path: string }) {
  const here = placeIn(path);
  const shown = versions.find(({ id }) => id === here.version) ?? versions[0];
  return (
    <Menu modal={false}>
      <MenuTrigger
        aria-label={`${words.version} ${shown.name}. ${words.chooseVersion}`}
        className="flex h-full min-h-11 cursor-(--glowyx-cursor-action,pointer) items-center gap-2 px-4 text-start hover:bg-accent focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset"
      >
        <span>
          <span className="block text-muted-foreground text-xs/none">{words.version}</span>
          <span className="lettering block text-xl/none">{shown.name}</span>
        </span>
        <ChevronDownIcon aria-hidden="true" className="size-4 text-muted-foreground" />
      </MenuTrigger>
      <MenuContent align="start" className="w-64">
        {versions.map(({ id, name, note }) => {
          const { folder = "", sheets = [] } = outline.find((each) => each.id === id) ?? {};
          const [first] = sheets;
          const same = sheets.find((sheet) => sheet.path === here.sheet);
          const lacks = here.sheet && !same && first;
          return (
            <MenuLinkItem
              key={id}
              href={`${folder}/${(same ?? first)?.path}`}
              aria-current={id === shown.id && same ? "page" : undefined}
              className="items-start gap-3 aria-[current=page]:bg-accent"
            >
              <span className="lettering w-8 text-xl/none">{name}</span>
              <span className="text-muted-foreground text-sm">
                {note}
                {lacks && <span className="block text-xs">{words.notInVersion(first.title)}</span>}
              </span>
            </MenuLinkItem>
          );
        })}
      </MenuContent>
    </Menu>
  );
}
