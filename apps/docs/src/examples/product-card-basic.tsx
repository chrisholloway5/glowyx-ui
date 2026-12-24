import {
  MoneyProvider,
  Price,
  ProductCard,
  ProductCardBody,
  ProductCardFooter,
  ProductCardImage,
  ProductCardMedia,
  ProductCardTitle,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/vase.jpg". */
const picture = (ground: string, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><path fill="${ground}" d="M0 0h400v500H0z"/><ellipse cx="200" cy="392" rx="120" ry="14" fill="#000" opacity=".1"/>${shapes}</svg>`)}`;

const products = [
  {
    name: "Clay vase",
    price: "38.00",
    src: picture(
      "#ece4da",
      '<path fill="#b8755a" d="M172 130h56v52c0 30 62 50 62 118 0 56-40 92-90 92s-90-36-90-92c0-68 62-88 62-118z"/><path fill="#a56549" d="M228 130v52c0 30 62 50 62 118 0 56-40 92-90 92 30-14 52-46 52-92 0-60-44-84-44-118v-52z"/>',
    ),
  },
  {
    name: "Table lamp with a linen shade",
    price: "89.00",
    src: picture(
      "#dfe5ea",
      '<path fill="#5a6673" d="M192 262h16v112h44v18H148v-18h44z"/><path fill="#f6efdf" d="M150 128h100l44 138H106z"/><path fill="#e6dbc4" d="M226 128h24l44 138h-42z"/>',
    ),
  },
  {
    name: "Serving bowl",
    price: "24.50",
    src: picture(
      "#e3e8e0",
      '<path fill="#66806f" d="M82 250h236c0 78-44 126-88 134v8h-60v-8c-44-8-88-56-88-134z"/><ellipse cx="200" cy="250" rx="118" ry="24" fill="#4f6758"/>',
    ),
  },
];

export default function ProductCardBasic() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul className="grid w-full max-w-3xl grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3">
        {products.map(({ name, price, src }) => (
          <ProductCard key={name} render={<li />}>
            <ProductCardBody>
              <ProductCardTitle href={`#${name.toLowerCase().replaceAll(" ", "-")}`}>
                {name}
              </ProductCardTitle>
            </ProductCardBody>
            <ProductCardFooter>
              <Price value={price} />
            </ProductCardFooter>
            <ProductCardMedia>
              <ProductCardImage src={src} />
            </ProductCardMedia>
          </ProductCard>
        ))}
      </ul>
    </MoneyProvider>
  );
}
