import { Avatar, AvatarFallback, Presence, PresenceDot } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type presence from "../content/items/presence.ts";

export default function PresenceVariant({ status, size, look }: CombinationOf<typeof presence>) {
  if (look === "dot") return <PresenceDot status={status} size={size} />;
  if (look === "words") return <Presence status={status} size={size} />;
  return (
    <Presence status={status} size={size} showLabel={look === "avatar and words"}>
      <Avatar size={size} role="img" aria-label="Ana Reyes">
        <AvatarFallback>AR</AvatarFallback>
      </Avatar>
    </Presence>
  );
}
