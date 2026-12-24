import {
  ProductCard,
  ProductCardAction,
  ProductCardBadges,
  ProductCardBody,
  ProductCardFooter,
  ProductCardImage,
  ProductCardMedia,
  ProductCardMeta,
  type ProductCardProps,
  ProductCardSkeleton,
  ProductCardTitle,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const picture = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="100"><path fill="${color}" d="M0 0h80v100H0z"/></svg>`)}`;

function Card({
  name,
  src,
  ...props
}: Omit<ProductCardProps, "ref"> & { name: string; src?: string }) {
  return (
    <ProductCard variant="outlined" {...props}>
      <ProductCardBody>
        <ProductCardTitle href="#opened">{name}</ProductCardTitle>
      </ProductCardBody>
      <ProductCardFooter>
        <span>€49.00</span>
        <button type="button" aria-label={`Add ${name}`}>
          Add
        </button>
      </ProductCardFooter>
      <ProductCardAction onDemand>
        <button type="button" aria-label={`Save ${name}`}>
          Save
        </button>
      </ProductCardAction>
      <ProductCardMedia>
        <ProductCardImage src={src ?? picture("#c96")} hoverSrc={picture("#69c")} />
        <ProductCardBadges>New</ProductCardBadges>
      </ProductCardMedia>
    </ProductCard>
  );
}

const Plain = ({ size }: Pick<ProductCardProps, "size">) => (
  <ProductCard size={size}>
    <ProductCardBody>
      <ProductCardTitle href="#plain">Bowl</ProductCardTitle>
      <ProductCardMeta>Oak</ProductCardMeta>
    </ProductCardBody>
    <ProductCardFooter>€12.00</ProductCardFooter>
    <ProductCardMedia>
      <ProductCardImage src={picture("#c96")} />
    </ProductCardMedia>
  </ProductCard>
);

function Page() {
  return (
    <main style={{ width: 720 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
        <Card name="Short" />
        <Card name="A name that is long enough for three lines or even four in a card as narrow as this one, and then some" />
        <Card name="Gone" src="data:image/png;base64,AAAA" />
      </div>
      <div style={{ width: 200 }}>
        {(["sm", "md", "lg"] as const).map((size) => (
          <div key={size} data-size-pair={size}>
            <Plain size={size} />
            <ProductCardSkeleton size={size} lines={2} />
          </div>
        ))}
      </div>
      <div id="resized" style={{ width: 280 }}>
        <Card name="Auto" orientation="auto" />
      </div>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
