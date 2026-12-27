import { SourceItem, Sources, SourcesList, SourcesTrigger } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type sources from "../content/items/sources.ts";

export default function SourcesVariant({ variant, size, open }: CombinationOf<typeof sources>) {
  return (
    <Sources
      variant={variant}
      size={size}
      defaultOpen={open === "open"}
      className={variant === "cards" ? "w-124 max-w-full" : "w-80 max-w-full"}
    >
      <SourcesTrigger />
      <SourcesList>
        <SourceItem
          title="Tides of the west coast"
          href="https://tides.example/west"
          date="2026-02-04"
          {...(variant !== "stack" && { quote: "Low water comes 50 minutes later each day." })}
        />
        <SourceItem title="Harbour rules" href="https://harbour.example/rules" score={0.84} />
        <SourceItem title="A walk at low water" href="https://journal.example/w" used={false} />
      </SourcesList>
    </Sources>
  );
}
