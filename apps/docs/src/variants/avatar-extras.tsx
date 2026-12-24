import { Avatar, AvatarFallback, AvatarImage, AvatarMark } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type avatarExtras from "../content/items/avatar-extras.ts";

const logo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#0f766e"/><path d="M22 66 48 26l26 40z" fill="#ccfbf1"/></svg>',
)}`;

const marks = {
  none: { mark: null, label: "" },
  dot: { mark: <span className="bg-success" />, label: "Online" },
  image: {
    mark: (
      <Avatar>
        <AvatarImage src={logo} alt="" />
      </Avatar>
    ),
    label: "Fjordline Travel",
  },
  count: { mark: 12, label: "12 unread" },
} as const;

export default function AvatarExtrasVariant({
  size,
  shape,
  mark,
}: CombinationOf<typeof avatarExtras>) {
  return (
    <AvatarMark {...marks[mark]}>
      <Avatar size={size} shape={shape}>
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
    </AvatarMark>
  );
}
