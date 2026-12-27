import {
  GoodsShelf,
  GoodsShelfGood,
  GoodsShelfItem,
  GoodsShelfName,
  type GoodsShelfProps,
  GoodsShelfTag,
  SampleGood,
  type SampleGoodName,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const goods: [name: string, good: SampleGoodName, width: number, height: number][] = [
  ["Floor lamp", "lamp", 115, 130],
  ["Reading lamp", "lamp", 42, 48],
  ["Bicycle", "bicycle", 149, 104],
  ["Mug", "mug", 10, 10],
  ["Mixing bowl with a lip for pouring and two handles", "bowl", 28, 14],
  ["Plant", "plant", 42, 52],
  ["Bottle", "bottle", 10, 25],
];

const shelf = (props: Pick<GoodsShelfProps, "aria-label" | "arrange">, among: typeof goods) => (
  <GoodsShelf sizes={among.map(([, , width, height]) => ({ width, height }))} {...props}>
    {among.map(([name, good, width, height], at) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: the longest list has some of them twice.
      <GoodsShelfItem key={at}>
        <GoodsShelfGood size={{ width, height }}>
          <SampleGood good={good} fit="stand" label="" />
        </GoodsShelfGood>
        <GoodsShelfTag>
          <GoodsShelfName href={`#${good}`}>{name}</GoodsShelfName>
        </GoodsShelfTag>
      </GoodsShelfItem>
    ))}
  </GoodsShelf>
);

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    {shelf({ "aria-label": "Goods" }, goods)}
    {[2, 4, 5, 6, 7, 10].map((count) => (
      <section key={count}>
        {shelf(
          { "aria-label": `Spread ${count}`, arrange: "spread" },
          [...goods, ...goods].slice(0, count),
        )}
      </section>
    ))}
  </>,
);
