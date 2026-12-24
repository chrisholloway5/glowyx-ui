import {
  SelectionBar,
  SelectionBarAction,
  SelectionBarActions,
  SelectionBarClear,
  SelectionBarCount,
} from "glowyx-ui";
import { ArchiveIcon, CopyIcon, FolderInputIcon, Trash2Icon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type selectionBar from "../content/items/selection-bar.ts";

export default function SelectionBarVariant({
  variant,
  labels,
  state,
  size,
}: CombinationOf<typeof selectionBar>) {
  return (
    <div className={state === "overflowing" ? "w-60 max-w-full" : "w-[34rem] max-w-full"}>
      <SelectionBar
        count={3}
        variant={variant}
        size={size}
        showLabels={labels === "text"}
        locale="en-GB"
        onClear={() => {}}
      >
        <SelectionBarCount />
        <SelectionBarActions>
          <SelectionBarAction icon={<FolderInputIcon />}>Move</SelectionBarAction>
          <SelectionBarAction icon={<CopyIcon />}>Copy</SelectionBarAction>
          <SelectionBarAction icon={<ArchiveIcon />} loading={state === "loading"}>
            Archive
          </SelectionBarAction>
          <SelectionBarAction icon={<Trash2Icon />} variant="destructive">
            Delete
          </SelectionBarAction>
        </SelectionBarActions>
        <SelectionBarClear />
      </SelectionBar>
    </div>
  );
}
