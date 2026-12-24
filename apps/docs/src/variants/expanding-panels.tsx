import { ExpandingPanel, ExpandingPanelContent, ExpandingPanels } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type expandingPanels from "../content/items/expanding-panels.ts";

const days = [
  { title: "Friday", sky: "linear-gradient(#33507f, #e59a7c)" },
  { title: "Saturday", sky: "linear-gradient(#7fa8c4, #dcebf5)" },
  { title: "Sunday", sky: "linear-gradient(#4d7d5b, #cfe0d2)" },
  { title: "Monday", sky: "linear-gradient(#141d3b, #2b3d6e)" },
];

/** In a narrow place, where `narrow` can be told. */
export default function ExpandingPanelsVariant({
  direction,
  background,
  narrow,
}: CombinationOf<typeof expandingPanels>) {
  return (
    <ExpandingPanels
      direction={direction}
      narrow={narrow}
      label={`The weekend, ${direction}, ${background}, ${narrow}`}
      className={direction === "row" && narrow === "scroll" ? "h-64 w-72" : "h-96 w-72"}
    >
      {days.map(({ title, sky }) => (
        <ExpandingPanel
          key={title}
          value={title}
          title={title}
          background={
            background === "picture" ? (
              <div className="size-full" style={{ backgroundImage: sky }} />
            ) : undefined
          }
        >
          <ExpandingPanelContent>A walk, a swim and a late supper.</ExpandingPanelContent>
        </ExpandingPanel>
      ))}
    </ExpandingPanels>
  );
}
