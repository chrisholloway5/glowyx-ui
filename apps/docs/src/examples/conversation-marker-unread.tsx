import { ConversationMarker } from "glowyx-ui";

export default function ConversationMarkerUnread() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4 text-sm">
      <p>Aisha: Both trays are gone.</p>
      <p>Mara: Already? It isn't even nine.</p>
      <ConversationMarker kind="unread">2 new messages</ConversationMarker>
      <p>Aisha: I'm making four tomorrow.</p>
      <p>Jonas: Then I'll order more flour today.</p>
    </div>
  );
}
