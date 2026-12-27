import {
  GoodsShelf,
  GoodsShelfGood,
  GoodsShelfItem,
  GoodsShelfName,
  GoodsShelfTag,
  Price,
  SampleGood,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type goodsShelf from "../content/items/goods-shelf.ts";

const plant = { width: 42, height: 52 };
const mug = { width: 10, height: 10 };

export default function GoodsShelfVariant({ size, arrange }: CombinationOf<typeof goodsShelf>) {
  return (
    <GoodsShelf sizes={[plant, mug]} size={size} arrange={arrange} className="w-104 max-w-full">
      <GoodsShelfItem>
        <GoodsShelfGood size={plant}>
          <SampleGood good="plant" color="var(--chart-2)" fit="stand" label="" />
        </GoodsShelfGood>
        <GoodsShelfTag>
          <GoodsShelfName>Large plant</GoodsShelfName>
          <Price value="34.00" currency="EUR" locale="en-IE" size="sm" />
        </GoodsShelfTag>
      </GoodsShelfItem>
      <GoodsShelfItem>
        <GoodsShelfGood size={mug}>
          <SampleGood good="mug" color="var(--chart-3)" fit="stand" label="" />
        </GoodsShelfGood>
        <GoodsShelfTag>
          <GoodsShelfName>Mug</GoodsShelfName>
          <Price value="19.00" currency="EUR" locale="en-IE" size="sm" />
        </GoodsShelfTag>
      </GoodsShelfItem>
    </GoodsShelf>
  );
}
