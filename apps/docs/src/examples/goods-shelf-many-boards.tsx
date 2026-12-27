import {
  GoodsShelf,
  GoodsShelfGood,
  GoodsShelfItem,
  GoodsShelfName,
  GoodsShelfTag,
  Price,
  SampleGood,
  sampleProducts,
} from "glowyx-ui";

const goods = sampleProducts.filter(({ category }) => category === "bowls" || category === "lamps");

export default function GoodsShelfManyBoards() {
  return (
    <GoodsShelf
      sizes={goods.map(({ size }) => size)}
      size="sm"
      aria-label="Bowls, mugs and lamps"
      className="w-full"
    >
      {goods.map(({ id, name, size, pictures: [picture], variants: [variant] }) => {
        const isSoldOut = variant?.stock === 0;
        return (
          <GoodsShelfItem key={id}>
            <GoodsShelfGood size={size} dimmed={isSoldOut}>
              {picture && "good" in picture && picture.good && (
                <SampleGood good={picture.good} color={picture.color} fit="stand" label="" />
              )}
            </GoodsShelfGood>
            <GoodsShelfTag>
              <GoodsShelfName href={`#${id}`}>{name}</GoodsShelfName>
              <Price
                value={variant?.price}
                was={variant?.was}
                currency="EUR"
                locale="en-IE"
                size="sm"
              />
            </GoodsShelfTag>
          </GoodsShelfItem>
        );
      })}
    </GoodsShelf>
  );
}
