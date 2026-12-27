import { AvatarGroup, AvatarGroupMore } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/avatar-group.ts";

const people = [
  { name: "Ana López" },
  { name: "Ben Okafor" },
  { name: "Chloé Martin" },
  { name: "Dev Patel" },
  { name: "Elif Yılmaz" },
  { name: "Finn Berg" },
];

export default function AvatarGroupVariant({ size, overlap, order }: CombinationOf<typeof item>) {
  return (
    <AvatarGroup
      label="Crew"
      people={people}
      max={3}
      size={size}
      overlap={overlap}
      order={order}
      more={<AvatarGroupMore />}
    />
  );
}
