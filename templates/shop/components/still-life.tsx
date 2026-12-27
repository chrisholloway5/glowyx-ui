import { GoodsShelf, GoodsShelfGood, GoodsShelfItem } from "glowyx-ui";
import type { CSSProperties } from "react";
import type { DepartmentId } from "@/content/shop";
import { articleOf, fileOf } from "@/lib/goods";
import { Wall } from "./wall";

export interface StillLifeProps {
  /** The wall behind them. */
  of: DepartmentId;
  /** What stands there, from the left: the end of its address, and its colour where it has some. */
  things: readonly (readonly [slug: string, colour?: string])[];
}

/** A few goods on a board, for a picture without words. It fills the box around it, whatever its shape. */
export function StillLife({ of, things }: StillLifeProps) {
  const known = things.flatMap(([slug, colour]) => {
    const article = articleOf(slug);
    return article ? [{ article, colour }] : [];
  });
  return (
    <Wall of={of} aria-hidden="true" className="grid content-end [container-type:size]">
      <GoodsShelf
        role="presentation"
        sizes={known.map(({ article }) => article.size)}
        className="mb-[16cqh]"
        style={
          {
            "--goods-shelf-columns": `repeat(${known.length},minmax(0,1fr))`,
            "--glowyx-goods-shelf-height": "74cqh",
          } as CSSProperties
        }
      >
        {known.map(({ article, colour }) => (
          <GoodsShelfItem key={article.slug} role="presentation">
            <GoodsShelfGood size={article.size}>
              {/* biome-ignore lint/performance/noImgElement: a drawing of a few kilobytes */}
              <img
                src={fileOf(article, colour)}
                alt=""
                loading="lazy"
                className="object-contain object-bottom"
              />
            </GoodsShelfGood>
          </GoodsShelfItem>
        ))}
      </GoodsShelf>
    </Wall>
  );
}
