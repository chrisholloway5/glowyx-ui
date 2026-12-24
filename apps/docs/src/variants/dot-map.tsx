import { DotMap } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/dot-map.ts";

const points = [
  { id: "lim", name: "Lima", longitude: -77, latitude: -12 },
  { id: "osl", name: "Oslo", longitude: 10.8, latitude: 59.9 },
  { id: "bkk", name: "Bangkok", longitude: 100.5, latitude: 13.8 },
];
const links = [
  { from: "osl", to: "lim" },
  { from: "osl", to: "bkk" },
];

export default function DotMapVariant({
  density,
  dot,
  pulse,
  size,
  state,
}: CombinationOf<typeof item>) {
  return (
    <DotMap
      points={points}
      links={links}
      density={density}
      dot={dot}
      pulse={pulse}
      size={size}
      decorative={state === "decorative"}
      defaultValue={state === "selected" ? "osl" : undefined}
      label="Three places"
      className="w-[32rem] max-w-[80vw]"
    />
  );
}
