import { Avatar, AvatarFallback, Presence } from "glowyx-ui";

export default function Person() {
  return (
    <Presence status="online">
      <Avatar size="lg" role="img" aria-label="Ana Reyes">
        <AvatarFallback>AR</AvatarFallback>
      </Avatar>
    </Presence>
  );
}
