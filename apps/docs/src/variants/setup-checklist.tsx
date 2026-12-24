import {
  SetupChecklist,
  SetupChecklistAction,
  SetupChecklistContent,
  SetupChecklistHeader,
  SetupChecklistItem,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type setupChecklist from "../content/items/setup-checklist.ts";

export default function SetupChecklistVariant({
  variant,
  progress,
  item,
  size,
}: CombinationOf<typeof setupChecklist>) {
  // One page draws all of them, and each region needs a name of its own.
  const name = `${variant}, ${progress}, ${item}, ${size}`;
  const list = (
    <SetupChecklist
      variant={variant}
      strategy="absolute"
      progress={progress}
      size={size}
      value={item === "done" ? ["logo", "team"] : ["logo"]}
      defaultItem={item === "open" ? "team" : null}
      aria-label={name}
    >
      <SetupChecklistHeader>First steps</SetupChecklistHeader>
      <SetupChecklistItem id="logo" title="Add your logo" />
      <SetupChecklistItem
        id="team"
        title="Invite your team"
        optional={item === "optional"}
        disabledReason={item === "locked" ? "Only an owner can do this" : undefined}
      >
        <SetupChecklistContent>
          <p>Up to five people work with you.</p>
          <SetupChecklistAction href="#team">Invite people</SetupChecklistAction>
        </SetupChecklistContent>
      </SetupChecklistItem>
      <SetupChecklistItem id="bank" title="Connect your bank" />
    </SetupChecklist>
  );
  if (variant !== "floating") return <div className="w-80 max-w-full">{list}</div>;
  return (
    <div className="relative h-32 w-80 max-w-full rounded-lg border border-border border-dashed">
      {list}
    </div>
  );
}
