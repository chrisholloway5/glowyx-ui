import { MessageActions, MessageVersions } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type messageVersions from "../content/items/message-versions.ts";

const places = { first: 0, middle: 1, last: 2, disabled: 1 };

export default function MessageVersionsVariant({
  size,
  state,
}: CombinationOf<typeof messageVersions>) {
  return (
    <MessageActions size={size}>
      <MessageVersions count={3} defaultIndex={places[state]} disabled={state === "disabled"} />
    </MessageActions>
  );
}
