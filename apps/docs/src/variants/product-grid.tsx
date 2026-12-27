import {
  Button,
  MoneyProvider,
  Price,
  ProductCard,
  ProductCardBody,
  ProductCardFooter,
  ProductCardImage,
  ProductCardMedia,
  ProductCardSkeleton,
  ProductCardTitle,
  ProductGrid,
  ProductGridEmpty,
  ProductGridItem,
  ProductGridMore,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type productGrid from "../content/items/product-grid.ts";

type Variant = CombinationOf<typeof productGrid>;

const picture = (ground: string, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><path fill="${ground}" d="M0 0h400v400H0z"/>${shapes}</svg>`)}`;

const products = [
  {
    name: "Oak stool",
    price: "64.00",
    src: picture(
      "#e9e6df",
      '<path fill="#a87d57" d="M110 130h180v26H110zM128 156h20l-20 156h-20zM252 156h20l20 156h-20z"/>',
    ),
  },
  {
    name: "Willow basket",
    price: "42.00",
    src: picture(
      "#e6ebe3",
      '<path fill="#b99a6b" d="M104 170h192l-22 142H126z"/><path fill="none" stroke="#96794f" stroke-width="13" d="M136 170c0-96 128-96 128 0"/>',
    ),
  },
];

const load = async () => {};

export default function ProductGridVariant({ view, density, state }: Variant) {
  const size = density === "compact" ? "sm" : "md";
  const orientation = view === "list" ? "horizontal" : "vertical";
  const isLoading = state === "loading more";
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ProductGrid
        aria-label="For the home"
        view={view}
        density={density}
        columns={2}
        loading={state === "loading"}
        placeholders={2}
        placeholder={<ProductCardSkeleton size={size} orientation={orientation} ratio={1} />}
        busy={state === "applying a filter"}
        empty={
          <ProductGridEmpty size="md">
            <Button variant="outline">Take the filters away</Button>
          </ProductGridEmpty>
        }
        more={
          (isLoading || state === "failed") && (
            <ProductGridMore
              onLoadMore={load}
              hasMore
              loaded={2}
              total={12}
              loading={isLoading}
              error={state === "failed"}
            />
          )
        }
      >
        {state !== "loading" &&
          state !== "empty" &&
          products.map(({ name, price, src }) => (
            <ProductGridItem key={name}>
              <ProductCard size={size} orientation={orientation}>
                <ProductCardBody>
                  <ProductCardTitle>{name}</ProductCardTitle>
                </ProductCardBody>
                <ProductCardFooter>
                  <Price value={price} size={size} />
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
