import { WorkspaceSwitcher, WorkspaceSwitcherContent, WorkspaceSwitcherTrigger } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/workspace-switcher.ts";

const teams = [
  { id: "harbour", name: "Harbour Team", detail: "12 people" },
  { id: "lakeside", name: "Lakeside Clinic", detail: "38 people" },
];

export default function WorkspaceSwitcherVariant({
  variant,
  size,
  state,
}: CombinationOf<typeof entry>) {
  return (
    <div className="w-60 max-w-full">
      <WorkspaceSwitcher
        items={state === "loading" ? [] : teams}
        defaultValue="harbour"
        switching={state === "switching"}
        loading={state === "loading"}
        collapsed={state === "collapsed"}
      >
        <WorkspaceSwitcherTrigger variant={variant} size={size} />
        <WorkspaceSwitcherContent />
      </WorkspaceSwitcher>
    </div>
  );
}
