"use client";

import type { CSSProperties } from "react";
import { pictureSrc } from "../picture-src";
import { SiteLink } from "../site-link";
import { LivePiece } from "./live-piece";

/** A piece of the wall: its id, its title, and `true` where no picture of it has been taken. */
export type Tile = readonly [id: string, title: string, bare?: true];

/** These are drawn on the page itself, in the visitor's colour, once they are near. */
const live = {
  "line-chart": "line",
  "donut-chart": "donut",
  "bar-chart": "bars",
  sparkline: "sparkline",
  aurora: "light",
} as const;

/** A row with a gap at its end looks unfinished: a few pieces fill it with larger pictures. */
const across = (count: number) => Math.max(4, Math.min(6, count));

/**
 * The pictures of a row, each a link. The pictures are `Picture` without its class names: the page has
 * 150 of them, and home.css dresses them all. The row comes to the browser as this short list, and not
 * as markup a second time, which took a quarter of the page.
 */
export function WallPieces({ tiles }: { tiles: readonly Tile[] }) {
  return (
    // Safari drops a list's role with its bullets.
    // biome-ignore lint/a11y/noRedundantRoles: for Safari
    <ul role="list" style={{ "--across": across(tiles.length) } as CSSProperties}>
      {tiles.map(([id, title, bare]) => {
        const runs = live[id as keyof typeof live];
        const picture = bare
          ? null
          : (["light", "dark"] as const).map((mode) => (
              // biome-ignore lint/performance/noImgElement: a static export has nothing that makes other sizes
              <img key={mode} src={pictureSrc(id, mode)} alt="" loading="lazy" decoding="async" />
            ));
        return (
          <li key={id} className="home-piece">
            <SiteLink href={`/docs/components/${id}/`}>
              <div className="home-plate">
                {runs ? <LivePiece runs={runs}>{picture}</LivePiece> : picture}
              </div>
              <span>{title}</span>
            </SiteLink>
          </li>
        );
      })}
    </ul>
  );
}
