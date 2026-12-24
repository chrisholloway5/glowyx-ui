import { Avatar, AvatarFallback, Presence } from "glowyx-ui";

const team = [
  { name: "Ana Reyes", initials: "AR", status: "online" },
  { name: "Ben Okafor", initials: "BO", status: "away" },
  { name: "Chloé Martin", initials: "CM", status: "busy" },
  { name: "David Lindqvist", initials: "DL", status: "offline" },
] as const;

export default function PresenceBasic() {
  return (
    <ul className="flex flex-wrap gap-6">
      {team.map(({ name, initials, status }) => (
        <li key={name}>
          <Presence status={status}>
            <Avatar size="lg" role="img" aria-label={name}>
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          </Presence>
        </li>
      ))}
    </ul>
  );
}
