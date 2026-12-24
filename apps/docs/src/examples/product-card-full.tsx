"use client";

import {
  AddToCartButton,
  Badge,
  MoneyProvider,
  Price,
  ProductCard,
  ProductCardAction,
  ProductCardBadges,
  ProductCardBody,
  ProductCardFooter,
  ProductCardImage,
  ProductCardMedia,
  ProductCardMeta,
  ProductCardTitle,
  RatingDisplay,
  WishlistButton,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/coat.jpg". */
const picture = (color: string, shape: string, shadow: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><path fill="#eceae5" d="M0 0h400v500H0z"/><path fill="${color}" fill-rule="evenodd" d="${shape}"/><path opacity=".18" d="${shadow}"/></svg>`)}`;

interface Product {
  id: string;
  name: string;
  brand: string;
  src: string;
  price: string;
  was?: string;
  rating: number;
  reviews: number;
  badge?: string;
  soldOut?: boolean;
}

const products: Product[] = [
  {
    id: "coat",
    name: "Wool coat with a wide collar",
    brand: "Everyday",
    src: picture(
      "#54667f",
      "M150 96 92 132l-26 190 44 8 14-92v176h152V238l14 92 44-8-26-190-58-36-50 56z",
      "M198 152h4v262h-4zM150 96l50 92 50-92-50 56z",
    ),
    price: "149.00",
    was: "189.00",
    rating: 4.6,
    reviews: 128,
    badge: "Sale",
  },
  {
    id: "shirt",
    name: "Linen shirt",
    brand: "Everyday",
    src: picture(
      "#c5bf9c",
      "M148 110 84 144l-30 84 50 20 16-36v186h160V212l16 36 50-20-30-84-64-34c-8 26-96 26-104 0z",
      "M148 110c8 26 96 26 104 0l12 6c-16 40-112 40-128 0zM198 146h4v252h-4z",
    ),
    price: "49.00",
    rating: 4.2,
    reviews: 57,
    badge: "New",
  },
  {
    id: "bag",
    name: "Canvas bag for the market, with a pocket inside and a zip",
    brand: "Workshop",
    src: picture(
      "#b0765a",
      "M100 200h48c0-110 104-110 104 0h48l16 210H84zM162 200h76c0-90-76-90-76 0z",
      "M98 224h204l1 12H97z",
    ),
    price: "35.00",
    rating: 4.8,
    reviews: 203,
    soldOut: true,
  },
];

/** Stands for your server. */
const wait = () => new Promise((resolve) => setTimeout(resolve, 800));

export default function ProductCardFull() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul className="grid w-full max-w-4xl grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-5">
        {products.map((product) => (
          <ProductCard key={product.id} render={<li />} variant="outlined">
            <ProductCardBody>
              <ProductCardTitle href={`#${product.id}`}>{product.name}</ProductCardTitle>
              <ProductCardMeta>{product.brand}</ProductCardMeta>
              <ProductCardMeta>
                <RatingDisplay
                  size="sm"
                  value={product.rating}
                  count={product.reviews}
                  locale="en-IE"
                />
              </ProductCardMeta>
            </ProductCardBody>
            <ProductCardFooter>
              <Price value={product.price} was={product.was} />
              <AddToCartButton
                size="sm"
                shape="icon"
                itemName={product.name}
                availability={product.soldOut ? "sold-out" : "available"}
                onAdd={wait}
              />
            </ProductCardFooter>
            <ProductCardAction>
              <WishlistButton variant="overlay" itemName={product.name} />
            </ProductCardAction>
            <ProductCardMedia dimmed={product.soldOut}>
              <ProductCardImage src={product.src} />
              <ProductCardBadges>
                {product.badge && <Badge>{product.badge}</Badge>}
                {product.soldOut && (
                  <Badge variant="outline" className="bg-card">
                    Sold out
                  </Badge>
                )}
              </ProductCardBadges>
            </ProductCardMedia>
          </ProductCard>
        ))}
      </ul>
    </MoneyProvider>
  );
}
