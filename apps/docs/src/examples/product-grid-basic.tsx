import {
  MoneyProvider,
  Price,
  ProductCard,
  ProductCardBody,
  ProductCardFooter,
  ProductCardImage,
  ProductCardMedia,
  ProductCardTitle,
  ProductGrid,
  ProductGridItem,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/vase.jpg". */
const picture = (ground: string, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><path fill="${ground}" d="M0 0h400v500H0z"/><ellipse cx="200" cy="394" rx="120" ry="12" fill="#000" opacity=".1"/>${shapes}</svg>`)}`;

const products = [
  {
    name: "Clay vase",
    price: "38.00",
    src: picture(
      "#ece4da",
      '<path fill="#b8755a" d="M172 130h56v52c0 30 62 50 62 118 0 56-40 92-90 92s-90-36-90-92c0-68 62-88 62-118z"/>',
    ),
  },
  {
    name: "Table lamp with a linen shade",
    price: "89.00",
    src: picture(
      "#dfe5ea",
      '<path fill="#5a6673" d="M192 262h16v112h44v18H148v-18h44z"/><path fill="#f6efdf" d="M150 128h100l44 138H106z"/>',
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
  {
    name: "Oak stool",
    price: "64.00",
    src: picture(
      "#e9e6df",
      '<path fill="#a87d57" d="M110 210h180v26H110zM128 236h20l-20 156h-20zM252 236h20l20 156h-20z"/><path fill="#8a6443" d="M132 312h136v14H132z"/>',
    ),
  },
  {
    name: "Willow basket",
    price: "42.00",
    src: picture(
      "#e6ebe3",
      '<path fill="#b99a6b" d="M104 250h192l-22 142H126z"/><path fill="none" stroke="#96794f" stroke-width="13" d="M136 250c0-96 128-96 128 0"/>',
    ),
  },
];

export default function ProductGridBasic() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ProductGrid aria-label="New for the home" maxColumns={4}>
        {products.map(({ name, price, src }) => (
          <ProductGridItem key={name}>
            <ProductCard>
              <ProductCardBody>
                <ProductCardTitle href={`#${name.toLowerCase().replaceAll(" ", "-")}`}>
                  {name}
                </ProductCardTitle>
              </ProductCardBody>
              <ProductCardFooter>
                <Price value={price} />
              </ProductCardFooter>
              <ProductCardMedia ratio={1}>
                <ProductCardImage src={src} />
              </ProductCardMedia>
            </ProductCard>
          </ProductGridItem>
        ))}
      </ProductGrid>
    </MoneyProvider>
  );
}
