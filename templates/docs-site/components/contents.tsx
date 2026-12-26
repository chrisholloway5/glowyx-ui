"use client";

import {
  TableOfContents,
  type TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsProgress,
} from "glowyx-ui";
import { useRef } from "react";
import { usePen } from "@/components/use-pen";
import { words } from "@/content/words";

interface Heading {
  item: TableOfContentsItem;
  inside: TableOfContentsItem[];
}

/** Each heading with the smaller ones below it. */
function nest(items: readonly TableOfContentsItem[]): Heading[] {
  const top: Heading[] = [];
  for (const item of items) {
    const last = top.at(-1);
    if (item.level === 3 && last) last.inside.push(item);
    else top.push({ item, inside: [] });
  }
  return top;
}

const Entry = ({ id, label }: TableOfContentsItem) => (
  <TableOfContentsLink href={`#${encodeURIComponent(id)}`}>{label}</TableOfContentsLink>
);

/**
 * What is on a sheet. Beside the list a pen draws a line as far as somebody has read, with a curl at each
 * heading. When they scroll back, the pen goes with them and its ink stays.
 */
export function Contents({ items }: { items: readonly TableOfContentsItem[] }) {
  const list = useRef<HTMLElement>(null);
  const pen = usePen(list);
  return (
    <TableOfContents
      items={items}
      label={words.contents}
      variant="plain"
      size="sm"
      wideFrom="xl"
      className="[--glowyx-inset-before:3.5rem] print:hidden"
    >
      <TableOfContentsProgress className="xl:hidden" />
      <TableOfContentsList ref={list} className="xl:ms-0 xl:pt-4">
        {nest(items).map(({ item, inside }) => (
          <li key={item.id} className="xl:ps-5">
            <Entry {...item} />
            {inside.length > 0 && (
              <ul>
                {inside.map((each) => (
                  <li key={each.id} className="ps-3">
                    <Entry {...each} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
        <li aria-hidden="true" className="pointer-events-none absolute inset-0 max-xl:hidden">
          <svg
            className="size-full overflow-visible rtl:-scale-x-100"
            fill="none"
            aria-hidden="true"
          >
            <path ref={pen.guide} className="stroke-foreground/30" />
            <path ref={pen.ink} className="stroke-2 stroke-primary" strokeLinecap="round" />
            {/* The nib, whose point is at 0, 0. */}
            <g ref={pen.nib} className="invisible">
              <path
                d="M0 0l2.5-8.5l5.5-4l3.5 3.5l-4 5.5zM3.6-3.6l3-3"
                className="fill-background stroke-[1.25] stroke-foreground"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        </li>
      </TableOfContentsList>
    </TableOfContents>
  );
}
