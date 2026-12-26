import type {
  AvatarFallbackProps,
  AvatarGroupProps,
  AvatarImageProps,
  AvatarProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, everyPropOf, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const avatarProps = {
  size: {
    type: '"xs" | "sm" | "md" | "lg" | "xl" | "2xl"',
    default: '"md"',
    description: "24, 32, 40, 48, 64 or 96px.",
  },
  shape: {
    type: '"circle" | "square"',
    default: '"circle"',
    description:
      "A circle for people. A square, whose corners are a quarter of its size, for companies, teams and apps.",
  },
} satisfies Partial<PropDocs<AvatarProps>>;

const avatarImageProps = {
  src: {
    type: "string",
    description: "The picture's address. The picture is drawn only once it has loaded.",
  },
  alt: {
    type: "string",
    description: "The person's name, or an empty string when the name is next to the avatar.",
  },
} satisfies Partial<PropDocs<AvatarImageProps>>;

const avatarFallbackProps = {
  delay: {
    type: "number",
    default: "0",
    description:
      "How long to wait before showing the fallback, in milliseconds. A delay stops the initials flashing before a picture that loads fast.",
  },
} satisfies Partial<PropDocs<AvatarFallbackProps>>;

const avatarGroupProps = {
  render: renderRow,
  className: {
    ...classNameRow,
    description:
      "Classes added after the component's own, so yours win. On a card, pass [&>*]:ring-card so the gaps match it.",
  },
} satisfies Partial<PropDocs<AvatarGroupProps>>;

export default {
  kind: "component",
  id: "avatar",
  title: "Avatar",
  description:
    "A person's picture, with their initials when there is no picture, alone or in a group.",
  category: "data-display",
  keywords: ["profile picture", "user image", "initials", "avatar group", "avatar stack"],
  imports: ["Avatar", "AvatarFallback", "AvatarImage"],
  usage:
    "export function UserAvatar({ user }: { user: { name: string; initials: string; picture?: string } }) {\n  return (\n    <Avatar>\n      <AvatarImage src={user.picture} alt={user.name} />\n      <AvatarFallback>{user.initials}</AvatarFallback>\n    </Avatar>\n  );\n}",
  examples: ["avatar-basic", "avatar-group"],
  props: [
    { component: "Avatar", rows: avatarProps, inherits: everyPropOf("avatar", "Base UI Avatar") },
    { component: "AvatarImage", rows: avatarImageProps },
    { component: "AvatarFallback", rows: avatarFallbackProps },
    {
      component: "AvatarGroup",
      rows: avatarGroupProps,
      inherits: {
        ...renderNote("div"),
        text: 'Put words such as "+5 others" after the group, not in it. The page of Avatar Group has its other props: people, a limit and a number for the rest. Also takes any div attribute. More on render in',
      },
    },
  ],
  variants: { axes: { size: ["sm", "md", "lg"], group: [false, true] } },
  accessibility:
    "Give AvatarImage an alt with the person's name. Until the picture loads, or if it fails, the fallback's initials show instead. When the name is written next to the avatar, pass alt=\"\" and aria-hidden on Avatar so the name isn't read twice.",
  variables: [
    {
      name: "--glowyx-avatar-size-sm",
      default: "2rem",
      description: "The width and height of a small one.",
    },
    {
      name: "--glowyx-avatar-size-md",
      default: "2.5rem",
      description: "The width and height of the middle one.",
    },
    {
      name: "--glowyx-avatar-size-lg",
      default: "3rem",
      description: "The width and height of a large one.",
    },
    {
      name: "--glowyx-avatar-radius",
      type: "radius",
      default: "calc(infinity * 1px)",
      description: "The corner of a round one, for people as squares.",
      part: ["avatar", "avatar-fallback"],
    },
    {
      name: "--glowyx-avatar-ring",
      default: "2px",
      description: "The ring that parts the pictures of a group.",
    },
    {
      name: "--glowyx-avatar-overlap",
      default: "0.5rem",
      description: "How far a group's pictures lie over each other, at every size.",
      part: "avatar-group",
    },
  ],
} as const satisfies Item;
