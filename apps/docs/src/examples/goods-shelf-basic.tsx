import {
  GoodsShelf,
  GoodsShelfGood,
  GoodsShelfItem,
  GoodsShelfName,
  GoodsShelfTag,
  Price,
  SampleGood,
  type SampleGoodName,
} from "glowyx-ui";

const goods: {
  name: string;
  good: SampleGoodName;
  color: string;
  price: string;
  size: { width: number; height: number };
}[] = [
  {
    name: "Reading lamp",
    good: "lamp",
    color: "#c46a45",
    price: "78.00",
    size: { width: 42, height: 48 },
  },
  {
    name: "Drinking bottle",
    good: "bottle",
    color: "#4f7a63",
    price: "24.00",
    size: { width: 10, height: 25 },
  },
  {
    name: "Mixing bowl",
    good: "bowl",
    color: "#d2a23f",
    price: "38.00",
    size: { width: 28, height: 14 },
  },
  {
    name: "Stoneware mug",
    good: "mug",
    color: "#4a6f9c",
    price: "19.00",
    size: { width: 10, height: 10 },
  },
];

export default function GoodsShelfBasic() {
  return (
    <GoodsShelf
      sizes={goods.map(({ size }) => size)}
      arrange="spread"
      aria-label="For the kitchen table"
      className="w-full max-w-3xl"
    >
      {goods.map(({ name, good, color, price, size }) => (
        <GoodsShelfItem key={name}>
          <GoodsShelfGood size={size}>
            {/* Yours is a photograph that is cut out: <img src="/lamp.webp" alt="" />. */}
            <SampleGood good={good} color={color} fit="stand" label="" />
          </GoodsShelfGood>
          <GoodsShelfTag>
            <GoodsShelfName href={`#${good}`}>{name}</GoodsShelfName>
            <Price value={price} currency="EUR" locale="en-IE" size="sm" />
          </GoodsShelfTag>
        </GoodsShelfItem>
      ))}
    </GoodsShelf>
  );
}
