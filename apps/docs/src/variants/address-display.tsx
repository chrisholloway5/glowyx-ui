import { AddressCard, AddressDisplay, RadioGroup } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type addressDisplay from "../content/items/address-display.ts";

const written = {
  name: "Hedwig Lindner",
  line1: "Kastanienallee 12",
  postalCode: "10435",
  city: "Berlin",
  country: "DE",
};

export default function AddressDisplayVariant({
  frame,
  layout,
  size,
  copy,
  state,
}: CombinationOf<typeof addressDisplay>) {
  const shared = {
    address: state === "empty" ? null : written,
    from: "DE",
    size,
    copyable: copy === "copyable",
  };
  if (frame === "text") return <AddressDisplay {...shared} layout={layout} />;
  const card = (
    <AddressCard
      {...shared}
      title="Home"
      className="w-60 max-w-full"
      warning={state === "with a warning" ? "Is the flat missing?" : undefined}
      value={state === "chosen" ? "home" : undefined}
    />
  );
  if (state !== "chosen") return card;
  return (
    <RadioGroup aria-label="Deliver to" defaultValue="home">
      {card}
    </RadioGroup>
  );
}
