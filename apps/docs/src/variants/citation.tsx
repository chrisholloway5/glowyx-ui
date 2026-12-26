import { Citation } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type citation from "../content/items/citation.ts";

export default function CitationVariant(props: CombinationOf<typeof citation>) {
  return (
    <p className={props.size === "sm" ? "text-sm" : "text-base"}>
      Bees fly from about 10 °C.
      <Citation
        {...props}
        source={{ title: "The year of a beekeeper", href: "https://bees.example/year" }}
      />
    </p>
  );
}
