import { PromptQueue } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type promptQueue from "../content/items/prompt-queue.ts";

const nothing = () => {};

export default function PromptQueueVariant({
  size,
  state,
  open,
}: CombinationOf<typeof promptQueue>) {
  return (
    <div className="w-72 max-w-full">
      <PromptQueue
        size={size}
        open={open === "open"}
        paused={state === "paused"}
        items={[
          { id: "1", text: "Add a map of the old town" },
          { id: "2", text: "Check the opening hours", attachments: 1 },
        ]}
        onItemsChange={nothing}
        onResume={nothing}
      />
    </div>
  );
}
