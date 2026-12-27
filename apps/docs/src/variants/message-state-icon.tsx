import { MessageStateIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type messageStateIcon from "../content/items/message-state-icon.ts";

export default function MessageStateIconVariant(props: CombinationOf<typeof messageStateIcon>) {
  return <MessageStateIcon {...props} />;
}
