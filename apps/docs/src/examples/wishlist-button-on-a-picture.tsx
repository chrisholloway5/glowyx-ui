import { LinkArea, LinkOverlay, WishlistButton } from "glowyx-ui";

const goods = [
  { name: "Clay vase", price: "€38", colours: "#7c2d12, #ea580c, #fed7aa" },
  { name: "Sea green bowl", price: "€24", colours: "#134e4a, #0d9488, #ccfbf1" },
];

export default function WishlistButtonOnAPicture() {
  return (
    <ul className="grid w-full max-w-md grid-cols-2 gap-4">
      {goods.map(({ name, price, colours }) => (
        // The whole card is a link. The heart lies beside it in the page and over it on the screen.
        <LinkArea key={name} render={<li />} className="flex flex-col gap-3 rounded-lg">
          <div className="relative">
            {/* Your photo stands here. */}
            <div
              className="aspect-4/5 rounded-lg"
              style={{ backgroundImage: `linear-gradient(160deg, ${colours})` }}
            />
            <WishlistButton variant="overlay" itemName={name} className="absolute end-2 top-2" />
          </div>
          <div className="text-sm">
            <h3 className="font-medium">
              <LinkOverlay href="#product" variant="quiet" tone="default">
                {name}
              </LinkOverlay>
            </h3>
            <p className="text-muted-foreground">{price}</p>
          </div>
        </LinkArea>
      ))}
    </ul>
  );
}
