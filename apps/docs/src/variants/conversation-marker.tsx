import { ConversationMarker } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type conversationMarker from "../content/items/conversation-marker.ts";

const words = {
  day: "Yesterday",
  unread: "New messages",
  event: "Changed to Nova 3",
  checkpoint: "Saved at 14:32",
  summary: "Earlier messages were summarised",
};

export default function ConversationMarkerVariant(props: CombinationOf<typeof conversationMarker>) {
  return (
    <div className="w-72">
      <ConversationMarker {...props}>{words[props.kind]}</ConversationMarker>
    </div>
  );
}
