import { Avatar, AvatarFallback, AvatarGroup, Presence } from "glowyx-ui";

const here = [
  { name: "Ana Reyes", initials: "AR", status: "online" },
  { name: "Ben Okafor", initials: "BO", status: "online" },
  { name: "Chloé Martin", initials: "CM", status: "busy" },
  { name: "David Lindqvist", initials: "DL", status: "away" },
] as const;

export default function PresenceWhoIsHere() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <AvatarGroup role="group" aria-label="In this document">
        {here.map(({ name, initials, status }) => (
          <Presence key={name} status={status}>
            <Avatar role="img" aria-label={name}>
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          </Presence>
        ))}
      </AvatarGroup>
      <span className="text-muted-foreground text-sm">and 5 others are here</span>
    </div>
  );
}
