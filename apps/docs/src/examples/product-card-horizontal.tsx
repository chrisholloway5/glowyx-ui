import {
  MoneyProvider,
  Price,
  ProductCard,
  ProductCardAction,
  ProductCardBody,
  ProductCardFooter,
  ProductCardImage,
  ProductCardMedia,
  ProductCardMeta,
  ProductCardTitle,
  RatingDisplay,
  StockStatus,
  type StockStatusValue,
  WishlistButton,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/lamp.jpg". */
const picture = (color: string, shape: string, shadow: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><path fill="#eceae5" d="M0 0h400v500H0z"/><path fill="${color}" fill-rule="evenodd" d="${shape}"/><path opacity=".18" d="${shadow}"/></svg>`)}`;

const results: {
  name: string;
  id: string;
  src: string;
  price: string;
  rating: number;
  reviews: number;
  stock: StockStatusValue;
}[] = [
  {
    name: "Reading lamp with a jointed arm",
    id: "lamp",
    src: picture(
      "#bd6a4c",
      "M110 410v-16h50l-8-138 92-100-12-14 36-28 74 46-36 70-40-40-86 94 8 110h52v16z",
      "M110 410v-8h130v8z",
    ),
    price: "64.00",
    rating: 4.4,
    reviews: 86,
    stock: "in-stock",
  },
  {
    name: "Oak chair",
    id: "chair",
    src: picture(
      "#ab8b66",
      "M122 96h16v14h124V96h16v314h-16v-92H138v92h-16zM138 132v44h124v-44zM138 198v44h124v-44z",
      "M122 262h156v16H122z",
    ),
    price: "120.00",
    rating: 4.7,
    reviews: 41,
    stock: "low",
  },
];

export default function ProductCardHorizontal() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul className="grid w-full max-w-md gap-3">
        {results.map(({ name, id, src, price, rating, reviews, stock }) => (
          <ProductCard key={name} render={<li />} orientation="horizontal" variant="outlined">
            <ProductCardBody>
              <ProductCardTitle href={`#${id}`}>{name}</ProductCardTitle>
              <ProductCardMeta>
                <RatingDisplay size="sm" value={rating} count={reviews} locale="en-IE" />
              </ProductCardMeta>
            </ProductCardBody>
            <ProductCardFooter>
              <Price value={price} />
              <StockStatus size="sm" status={stock} />
            </ProductCardFooter>
            <ProductCardAction>
              <WishlistButton size="sm" itemName={name} />
            </ProductCardAction>
            <ProductCardMedia ratio={1}>
              <ProductCardImage src={src} />
            </ProductCardMedia>
          </ProductCard>
        ))}
      </ul>
    </MoneyProvider>
  );
}
