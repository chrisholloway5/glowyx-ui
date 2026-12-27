import {
  GoodsShelf,
  GoodsShelfGood,
  GoodsShelfItem,
  GoodsShelfName,
  GoodsShelfTag,
} from "glowyx-ui";
import type { CSSProperties } from "react";
import { articles } from "@/content/goods";
import { hero, wallWords } from "@/content/home";
import { shelfPage } from "@/content/pages";
import { departments } from "@/content/shop";
import { articleOf, fileOf } from "@/lib/goods";
import { Finder } from "./finder";
import { Wall } from "./wall";

const walls = departments.flatMap(({ id, sign }) => {
  const article = articleOf(sign);
  const page = shelfPage(id);
  if (!article || !page) return [];
  const colour = article.kinds[0]?.options.Colour;
  return [{ id, page, size: article.size, picture: fileOf(article, colour) }];
});

/**
 * The whole shop at one glance: its five walls beside each other, with one board along all of them. What stands on it is
 * as large beside the others as in life, and leads to its wall.
 */
export function Hero() {
  return (
    <div className="@container relative isolate grid grid-cols-1 overflow-clip border-enamel border-b-4">
      {/* The paint, behind it all. */}
      <div aria-hidden="true" className="-z-1 absolute inset-0 grid grid-cols-5 print:hidden">
        {walls.map(({ id }) => (
          <Wall key={id} of={id} />
        ))}
      </div>
      <Wall of="sweep" className="bg-none! bg-transparent!">
        <div className="mx-auto w-full max-w-6xl px-4 pt-10 @3xl:px-8 @3xl:pt-16">
          <h1 className="m-0 max-w-[14ch] text-[clamp(2.75rem,9cqw,6.75rem)] leading-[0.92]">
            {hero.title}
          </h1>
          <div className="mt-5 grid grid-cols-1 gap-x-12 gap-y-6 @4xl:grid-cols-2">
            <p className="m-0 max-w-[46ch] text-lg/7">{hero.text}</p>
            <Finder className="max-w-xl" />
          </div>
        </div>
      </Wall>
      <GoodsShelf
        sizes={walls.map(({ size }) => size)}
        size="lg"
        className="mt-4 pb-8 @3xl:-mt-8"
        style={
          {
            "--goods-shelf-columns": "repeat(5,minmax(0,1fr))",
            "--glowyx-goods-shelf-height": "clamp(11rem,27vw,25rem)",
          } as CSSProperties
        }
      >
        {walls.map(({ id, page, size, picture }) => (
          <GoodsShelfItem
            key={id}
            className="wall overflow-x-clip bg-transparent!"
            style={paint(id)}
          >
            <GoodsShelfGood size={size}>
              {/* biome-ignore lint/performance/noImgElement: a drawing of a few kilobytes */}
              <img src={picture} alt="" className="object-contain object-bottom" />
            </GoodsShelfGood>
            <GoodsShelfTag className="px-1 @sm:px-1.5 @3xl:px-5">
              <GoodsShelfName
                headingLevel={2}
                href={page.href}
                className="font-bold font-sign text-sm @sm:text-base @3xl:text-2xl"
              >
                {page.title}
              </GoodsShelfName>
              <p className="m-0 text-muted-foreground @max-2xl:sr-only">
                {wallWords.count(articles.filter(({ department }) => department === id).length)}
              </p>
            </GoodsShelfTag>
          </GoodsShelfItem>
        ))}
      </GoodsShelf>
    </div>
  );
}

const paint = (id: string) => {
  const wall = departments.find((each) => each.id === id)?.wall;
  return { "--wall-day": wall?.day, "--wall-night": wall?.night } as CSSProperties;
};
