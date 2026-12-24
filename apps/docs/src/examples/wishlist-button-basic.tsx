import { WishlistButton } from "glowyx-ui";

export default function WishlistButtonBasic() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <WishlistButton itemName="Linen shirt" />
      <WishlistButton itemName="Oak stool" shape="label" variant="outline" defaultSaved />
    </div>
  );
}
