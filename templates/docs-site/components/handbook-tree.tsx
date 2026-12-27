"use client";

import { NavList, NavListGroup, NavListItem, NavListLabel, NavListLink } from "glowyx-ui";
import { words } from "@/content/words";

export interface TreeSheet {
  number: string;
  title: string;
  chapter: string;
  href: string;
}

const ChapterName = ({ number, name }: { number: string | undefined; name: string }) => (
  <NavListLabel>
    <span className="inline-block w-8 font-mono">{number}</span>
    {name}
  </NavListLabel>
);

/** All sheets of a version by chapter, with the open one marked. */
export function HandbookTree({ sheets, path }: { sheets: readonly TreeSheet[]; path: string }) {
  const chapters = [...new Set(sheets.map(({ chapter }) => chapter))];
  return (
    <NavList label={words.handbook} path={path} size="sm" variant="line">
      {chapters.map((chapter) => {
        const own = sheets.filter((sheet) => sheet.chapter === chapter);
        const [number] = own[0]?.number.split(".") ?? [];
        return (
          <NavListGroup key={chapter} label={<ChapterName number={number} name={chapter} />}>
            {own.map(({ number, title, href }) => (
              <NavListItem key={href}>
                <NavListLink href={href} match="exact">
                  <span className="w-6 shrink-0 translate-y-px font-mono text-muted-foreground text-xs">
                    {number}
                  </span>
                  {title}
                </NavListLink>
              </NavListItem>
            ))}
          </NavListGroup>
        );
      })}
    </NavList>
  );
}
