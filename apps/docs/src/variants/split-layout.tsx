import { SplitLayout, SplitLayoutAside, SplitLayoutMain } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type splitLayout from "../content/items/split-layout.ts";

export default function SplitLayoutVariant({
  side,
  equal,
  divided,
}: CombinationOf<typeof splitLayout>) {
  return (
    <div className="w-64 max-w-full">
      <SplitLayout
        side={side}
        equal={equal === "on"}
        divided={divided === "on"}
        asideWidth="5rem"
        stackBelow="never"
        gap={4}
      >
        <SplitLayoutMain className="h-20 rounded-md border border-primary/30 bg-primary/10 p-2 text-xs">
          Main
        </SplitLayoutMain>
        <SplitLayoutAside
          render={<div />}
          className="h-20 rounded-md border border-border bg-muted p-2 text-xs"
        >
          Aside
        </SplitLayoutAside>
      </SplitLayout>
    </div>
  );
}
