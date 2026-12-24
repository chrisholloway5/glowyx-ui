import {
  MoneyProvider,
  Price,
  ProductCard,
  ProductCardBody,
  ProductCardFooter,
  ProductCardImage,
  ProductCardMedia,
  ProductCardMeta,
  ProductCardTitle,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files: src="/mug.jpg". */
const picture = (color: string, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" fill="${color}"><path fill="#fff" d="M0 0h400v400H0z"/>${shapes}</svg>`)}`;

const side =
  '<ellipse cx="190" cy="318" rx="96" ry="10" fill="#e9e9ec"/><path d="M276 166h26q38 0 38 46t-38 46h-26v-22h22q18 0 18-24t-18-24h-22z"/><path d="M104 120h172v150q0 48-48 48h-76q-48 0-48-48z"/><path fill="#000" opacity=".12" d="M236 120h40v150q0 48-48 48h-24q32-6 32-48z"/>';
const top =
  '<path d="M290 182h44q18 0 18 18t-18 18h-44z"/><circle cx="200" cy="200" r="106"/><circle cx="200" cy="200" r="92" fill="#000" opacity=".25"/><circle cx="200" cy="200" r="86" fill="#5b3a29"/>';

const products = [
  { id: "mug-moss", name: "Stoneware mug, moss", price: "16.00", color: "#75876a" },
  { id: "mug-clay", name: "Stoneware mug, clay", price: "16.00", color: "#b9785c" },
];

export default function ProductCardSecondPicture() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul className="grid w-full max-w-xl grid-cols-2 gap-5">
        {products.map(({ id, name, price, color }) => (
          <ProductCard key={id} render={<li />} variant="elevated">
            <ProductCardBody>
              <ProductCardTitle href={`#${id}`}>{name}</ProductCardTitle>
              <ProductCardMeta>Holds 300 ml</ProductCardMeta>
            </ProductCardBody>
            <ProductCardFooter>
              <Price value={price} />
            </ProductCardFooter>
            <ProductCardMedia ratio={1} fit="contain">
              <ProductCardImage src={picture(color, side)} hoverSrc={picture(color, top)} />
            </ProductCardMedia>
          </ProductCard>
        ))}
      </ul>
    </MoneyProvider>
  );
}
