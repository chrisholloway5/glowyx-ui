import { Avatar, AvatarFallback, AvatarGroup } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/avatar.ts";

const people = ["AL", "MK", "JD"];

export default function AvatarVariant({ size, group }: CombinationOf<typeof item>) {
  const avatars = people.slice(0, group ? 3 : 1).map((initials) => (
    <Avatar key={initials} size={size}>
      <AvatarFallback>{initials}</AvatarFallback>
    </Avatar>
  ));
  return group ? <AvatarGroup>{avatars}</AvatarGroup> : avatars;
}
