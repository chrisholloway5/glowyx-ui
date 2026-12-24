import type { AvatarMarkOwnProps, AvatarNameOwnProps, AvatarProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const size = {
  type: '"xs" | "sm" | "md" | "lg" | "xl" | "2xl"',
  default: '"md"',
  description: "24, 32, 40, 48, 64 or 96px.",
};

const shape = {
  type: '"circle" | "square"',
  default: '"circle"',
  description:
    "A circle for people. A square, whose corners are a quarter of its size, for companies, teams and apps.",
};

const avatarProps = { size, shape } satisfies Partial<PropDocs<AvatarProps>>;

const markProps: PropDocs<AvatarMarkOwnProps> = {
  mark: {
    type: "ReactNode",
    description:
      "What stands in the corner. An element with nothing in it, such as a span with a background, is a dot. A picture or an icon is larger. A number is a count: above 99 it shows 99+, and 0 shows nothing. Pass null or false while there is no mark: the avatar stays, and its picture isn't loaded again.",
  },
  label: {
    type: "string | ((count: number) => string)",
    description:
      'What the mark means, read after the avatar\'s name. For a count, a function that gets the true number. Pass "" when the page says it elsewhere. In development, a mark without a label logs a warning.',
  },
  position: {
    type: '"bottom-end" | "top-end"',
    default: '"bottom-end"',
    description: "The corner. The end is on the left where people read from right to left.",
  },
};

const nameProps: PropDocs<AvatarNameOwnProps> = {
  name: {
    type: "string",
    description:
      "The person's or the company's name. Its initials stand in for the picture. An empty one shows a person.",
  },
  detail: {
    type: "ReactNode",
    description: "A second line in small, quiet text, such as a job or an address.",
  },
  src: { type: "string", description: "The picture's address." },
  size: { ...size, description: "The avatar's size, which the text follows." },
  shape,
  mark: { type: "ReactNode", description: "A mark in the avatar's corner, as on AvatarMark." },
  markLabel: {
    type: "string | ((count: number) => string)",
    description: "What the mark means, read after the name, as label on AvatarMark.",
  },
};

export default {
  kind: "component",
  id: "avatar-extras",
  title: "Avatar Extras",
  description: "Avatars in more sizes and shapes, with a corner mark or a name beside them.",
  category: "media",
  keywords: [
    "avatar with name",
    "user card",
    "online status",
    "avatar badge",
    "unread count",
    "initials",
    "square avatar",
    "company logo",
  ],
  imports: ["AvatarName"],
  usage:
    'export function Author() {\n  return <AvatarName name="Ana María López" detail="Product designer" href="/people/ana" />;\n}',
  examples: [
    "avatar-extras-names",
    "avatar-extras-sizes-and-shapes",
    "avatar-extras-mark",
    "avatar-extras-in-a-table",
    "avatar-extras-links",
  ],
  exampleTitles: { "avatar-extras-links": "Links with a count" },
  notes: [
    {
      id: "initials",
      title: "Initials from a name",
      text: "`initialsOf` gives the letters for `AvatarFallback`: AL for Ana María López, one letter for one word, and the first character of a Chinese, Japanese or Korean name. Without a name it gives an empty text, for which `AvatarFallback` draws a person. It runs on a server too. If you copied the source, import it there from `@/lib/avatar-initials`.",
      code: "<Avatar>\n  <AvatarImage src={user.picture} alt={user.name} />\n  <AvatarFallback>{initialsOf(user.name)}</AvatarFallback>\n</Avatar>",
    },
    {
      id: "colour",
      title: "More than a colour",
      text: "The label tells people who listen what a mark means. People who look but can't tell green from amber need another sign: give each state a shape of its own, a full dot and a ring, or write the state beside the avatar, as in `detail`.",
    },
    {
      id: "count-colour",
      title: "The colour of a count",
      text: "A count has the primary colour. To change it, reach it by its `data-slot`:",
      code: '<AvatarMark\n  mark={3}\n  label="3 missed calls"\n  className="**:data-[slot=avatar-mark-badge]:bg-destructive **:data-[slot=avatar-mark-badge]:text-destructive-foreground"\n>\n  <Avatar />\n</AvatarMark>',
    },
    {
      id: "own-size",
      title: "A size of your own",
      text: "The mark follows the avatar's `size`. An avatar whose size comes from a class needs a mark that knows of it:",
      code: '<AvatarMark\n  mark={<span className="bg-success" />}\n  label="Online"\n  className="[--glowyx-avatar-mark-across:5rem]"\n>\n  <Avatar className="size-20" />\n</AvatarMark>',
    },
    {
      id: "long-names",
      title: "Long names",
      text: "`AvatarName` is never wider than what it stands in, and cuts a long line off. A table's cell grows with its content instead, so give it a width there, such as `max-w-44`.",
    },
    {
      id: "router",
      title: "With a router",
      text: "Pass your router's link to `render`, and the address to both:",
      code: '<AvatarName name="Ana López" href="/people/ana" render={<Link href="/people/ana" />} />',
    },
  ],
  props: [
    {
      component: "AvatarName",
      rows: nameProps,
      inherits: {
        ...renderNote("span"),
        text: "With href it is a link. Also takes any attribute of a link. More on render in",
      },
    },
    { component: "AvatarMark", rows: markProps, inherits: renderNote("span") },
    { component: "Avatar", rows: avatarProps, inherits: everyPropOf("avatar", "Base UI Avatar") },
  ],
  variants: {
    axes: {
      size: ["xs", "sm", "md", "lg", "xl", "2xl"],
      shape: ["circle", "square"],
      mark: ["none", "dot", "image", "count"],
    },
    except: [
      { when: { size: ["xs", "sm"], mark: ["image"] }, why: "The picture would be too small." },
      { when: { size: ["xs"], mark: ["count"] }, why: "The number would hide the avatar." },
    ],
  },
  accessibility:
    "A mark is hidden from screen readers and its label is read after the avatar's name: \"Ana María López, Online\". A mark isn't for pressing: put a button that changes the picture beside the avatar. In AvatarName the avatar is hidden, since the name stands beside it, and a name that is cut off is read whole. A link holds the avatar, the mark and both lines, so it is one Tab stop. In forced colours a dot keeps its colour and gets a line around it.",
} as const satisfies Item;
