import {
  Badge,
  MoneyProvider,
  Price,
  ProductCard,
  ProductCardBadges,
  ProductCardBody,
  ProductCardFooter,
  ProductCardImage,
  ProductCardMedia,
  ProductCardSkeleton,
  ProductCardTitle,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type productCard from "../content/items/product-card.ts";

const shirt = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><path fill="#eceae5" d="M0 0h400v500H0z"/><path fill="#6f86a3" d="M148 110 84 144l-30 84 50 20 16-36v186h160V212l16 36 50-20-30-84-64-34c-8 26-96 26-104 0z"/></svg>')}`;

const widths = { sm: "w-36", md: "w-44", lg: "w-56" };

export default function ProductCardVariant({
  orientation,
  variant,
  size,
  state,
}: CombinationOf<typeof productCard>) {
  const look = { orientation, variant, size };
  const isSoldOut = state === "sold out";
  const isOnSale = state === "on sale";
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <div className={orientation === "horizontal" ? "w-72 max-w-full" : widths[size]}>
        {state === "loading" ? (
          <ProductCardSkeleton {...look} ratio={1} />
        ) : (
          <ProductCard {...look}>
            <ProductCardBody>
              <ProductCardTitle href="#shirt">Linen shirt</ProductCardTitle>
            </ProductCardBody>
            <ProductCardFooter>
              <Price
                size={size === "lg" ? "md" : "sm"}
                value={isOnSale ? "39.00" : "49.00"}
                was={isOnSale ? "49.00" : undefined}
                tone={isOnSale ? "sale" : "default"}
              />
            </ProductCardFooter>
            <ProductCardMedia ratio={1} dimmed={isSoldOut}>
              <ProductCardImage src={shirt} />
              {(isSoldOut || isOnSale) && (
                <ProductCardBadges>
                  <Badge
                    variant={isOnSale ? "default" : "outline"}
                    className={isOnSale ? "" : "bg-card"}
                  >
                    {isOnSale ? "Sale" : "Sold out"}
                  </Badge>
                </ProductCardBadges>
              )}
            </ProductCardMedia>
          </ProductCard>
        )}
      </div>
    </MoneyProvider>
  );
}
