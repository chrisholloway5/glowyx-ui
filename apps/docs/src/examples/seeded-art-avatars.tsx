import { Avatar, AvatarFallback, initialsOf, SeededArt } from "glowyx-ui";

const people = [
  { name: "Ana Silva", role: "Owner" },
  { name: "Ben Okafor", role: "Editor" },
  { name: "Chloé Martin", role: "Editor" },
  { name: "Dev Patel", role: "Viewer" },
];

export default function SeededArtAvatars() {
  return (
    <ul className="flex w-full max-w-xs flex-col gap-4 text-sm">
      {people.map(({ name, role }) => (
        <li key={name} className="flex items-center gap-3">
          <Avatar>
            <AvatarFallback>
              <SeededArt
                seed={name}
                initials={initialsOf(name)}
                ratio="square"
                detail="low"
                className="size-full"
              />
            </AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1 font-medium">{name}</span>
          <span className="text-muted-foreground">{role}</span>
        </li>
      ))}
    </ul>
  );
}
