import { Avatar, AvatarFallback, Indicator } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type indicator from "../content/items/indicator.ts";

const contents = {
  number: { count: 3, label: "3 unread" },
  "over the maximum": { count: 128, label: "128 unread" },
  dot: { dot: true, label: "something new" },
  word: { content: "New", label: "new" },
} as const;

export default function IndicatorVariant({
  tone,
  size,
  position,
  content,
}: CombinationOf<typeof indicator>) {
  return (
    <Indicator {...contents[content]} tone={tone} size={size} position={position}>
      <Avatar>
        <AvatarFallback>MO</AvatarFallback>
      </Avatar>
    </Indicator>
  );
}
