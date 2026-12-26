import { SwipeAction, SwipeActions } from "glowyx-ui";
import { ArchiveIcon, FlagIcon, Trash2Icon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type swipeActions from "../content/items/swipe-actions.ts";

const words = ["Archive", "Flag", "Delete"];
const icons = [ArchiveIcon, FlagIcon, Trash2Icon];

export default function SwipeActionsVariant({
  side,
  tone,
  actions,
  state,
}: CombinationOf<typeof swipeActions>) {
  const drawn = words.slice(0, actions).map((label, at) => {
    const Icon = icons[at] ?? ArchiveIcon;
    return <SwipeAction key={label} tone={tone} label={label} icon={<Icon />} />;
  });
  return (
    <SwipeActions
      label={`The row, ${side}, ${tone}, ${actions}, ${state}`}
      open={state === "open" ? side : null}
      start={side === "start" && drawn}
      end={side === "end" && drawn}
      className="w-72 rounded-lg bg-muted"
    >
      <p className="p-4 text-sm">Two tickets left for Thursday</p>
    </SwipeActions>
  );
}
