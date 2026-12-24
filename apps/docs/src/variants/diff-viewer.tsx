import { DiffViewer } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type diffViewer from "../content/items/diff-viewer.ts";

const before = `const beds = 4;
const garden = { side: "north", rows: 12, seeds: ["leek", "chard"] };
plant(garden);
`;
const after = `const beds = 6;
const garden = { side: "north", rows: 18, seeds: ["leek", "chard"] };
plant(garden, beds);
`;

export default function DiffViewerVariant({
  layout,
  words,
  wrap,
  state,
  size,
}: CombinationOf<typeof diffViewer>) {
  const isProse = layout === "prose";
  return (
    <div className={layout === "split" ? "w-168 max-w-full" : "w-88 max-w-full"}>
      <DiffViewer
        before={isProse ? "The garden has four beds." : before}
        after={state === "equal" ? before : isProse ? "The garden has six beds." : after}
        title={isProse ? "About the garden" : "garden.ts"}
        layout={isProse ? "unified" : layout}
        prose={isProse}
        words={words === "on"}
        wrap={wrap === "on"}
        size={size}
        limit={state === "too-long" ? 2 : undefined}
      />
    </div>
  );
}
