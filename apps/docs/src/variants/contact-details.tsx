import { ContactDetails, type PlaceFacts } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type contactDetails from "../content/items/contact-details.ts";

const place: PlaceFacts = {
  name: "Kelpworth Boats",
  kind: "shop",
  url: "https://kelpworth.example/",
  phone: "+44 117 496 0114",
  email: "yard@kelpworth.example",
  address: { lines: ["4 Quayside Row"], city: "Bristol", postcode: "BS1 4ST", country: "GB" },
  area: ["Bristol", "Bath"],
};

export default function ContactDetailsVariant({
  layout,
  size,
  icons,
}: CombinationOf<typeof contactDetails>) {
  return (
    <div className={layout === "grid" ? "w-244 max-w-full" : "w-64 max-w-full"}>
      <ContactDetails
        place={place}
        from="GB"
        layout={layout}
        size={size}
        icons={icons === "icons"}
      />
    </div>
  );
}
