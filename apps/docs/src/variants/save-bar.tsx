import { SaveBar } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type saveBar from "../content/items/save-bar.ts";

export default function SaveBarVariant({
  variant,
  side,
  state,
  size,
}: CombinationOf<typeof saveBar>) {
  return (
    // At the top it lies over what comes after it, and takes no room.
    <div className={side === "top" ? "h-28 w-[26rem] max-w-full" : "w-[26rem] max-w-full"}>
      <SaveBar
        dirty={3}
        guard={false}
        shortcut={false}
        onSave={() => {}}
        onDiscard={() => {}}
        variant={variant}
        side={side}
        size={size}
        saving={state === "saving"}
        error={state === "error" && "The server didn’t answer."}
      />
    </div>
  );
}
