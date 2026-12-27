import { type Person, PersonCard, SamplePortrait } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type personParts from "../content/items/person-parts.ts";

const person: Person = {
  id: "ines",
  name: "Ines Farrow",
  role: "Head of boats",
  links: [
    { kind: "email", href: "ines@kelpworth.example" },
    { kind: "phone", href: "+44 20 7946 0018" },
  ],
  picture: <SamplePortrait seed={5} crop="half" />,
};

export default function PersonPartsVariant({
  layout,
  size,
  ratio,
  shape,
}: CombinationOf<typeof personParts>) {
  return (
    <div className={layout === "start" ? "w-72 max-w-full" : "w-56 max-w-full"}>
      <PersonCard person={person} layout={layout} size={size} ratio={ratio} shape={shape} />
    </div>
  );
}
