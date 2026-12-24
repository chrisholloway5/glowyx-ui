import { Dock, DockItem } from "glowyx-ui";
import { Search } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type dock from "../content/items/dock.ts";

export default function DockVariant({ side, state }: CombinationOf<typeof dock>) {
  return (
    <Dock label="App" side={side}>
      <DockItem
        label="Search"
        disabled={state === "disabled"}
        aria-current={state === "current" ? "page" : undefined}
      >
        <Search />
      </DockItem>
    </Dock>
  );
}
