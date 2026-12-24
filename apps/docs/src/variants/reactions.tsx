import { Reactions } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type reactions from "../content/items/reactions.ts";

export default function ReactionsVariant({
  state,
  add,
  ...props
}: CombinationOf<typeof reactions>) {
  return (
    <Reactions
      label="Reactions to the photo"
      items={[
        { id: "like", count: 3 },
        { id: "love", count: 12, mine: state === "mine" },
        { id: "laugh", count: 1 },
      ]}
      onToggle={() => {}}
      readOnly={state === "read-only"}
      disabled={state === "disabled"}
      showAdd={add === "on"}
      {...props}
    />
  );
}
