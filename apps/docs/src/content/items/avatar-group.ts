import type { AvatarGroupMoreOwnProps, AvatarGroupOwnProps, AvatarGroupPerson } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const sizes = '"xs" | "sm" | "md" | "lg" | "xl" | "2xl"';

const groupProps: PropDocs<AvatarGroupOwnProps> = {
  label: {
    type: "string",
    description:
      'Names the group, such as "Crew". For people who listen it is then a list with that name.',
  },
  people: {
    type: "AvatarGroupPerson[]",
    description:
      "The people, in place of children. Each is read by name, and is a link when it has an href.",
  },
  max: {
    type: "number",
    description:
      "The most avatars it shows before a number stands for the rest. One more is simply shown.",
  },
  total: {
    type: "number",
    description: "How many there are, when not all of them are loaded.",
  },
  size: {
    type: sizes,
    default: '"md"',
    description: "The size of every avatar in it that has none of its own.",
  },
  shape: {
    type: '"circle" | "square"',
    default: '"circle"',
    description:
      "The shape of every avatar in it that has none of its own. Squares are for companies and teams.",
  },
  overlap: {
    type: '"none" | "small" | "large"',
    default: '"small"',
    description: "How far each lies over the other: about a fifth, twice that, or not at all.",
  },
  order: {
    type: '"last-on-top" | "first-on-top"',
    default: '"last-on-top"',
    description: "Which of two lies over the other.",
  },
  more: {
    type: "ReactNode | ((rest: AvatarGroupRest) => ReactNode)",
    description:
      "What stands for the rest. With <AvatarGroupMore /> a press on the number lists everybody. By default it is the number alone, and with null there is nothing.",
  },
  moreLabel: {
    type: "(count: number) => string",
    default: '"3 more people"',
    description: "What the number says to people who listen.",
  },
  emptyLabel: {
    type: "ReactNode",
    description: "Shown in its place while there is nobody. By default nothing is.",
  },
};

const moreProps: PropDocs<AvatarGroupMoreOwnProps> = {
  count: {
    type: "number",
    description: "How many it stands for. By default those that the group doesn't show.",
  },
  people: {
    type: "AvatarGroupPerson[]",
    description:
      "Whom the list names. By default the people of the group. Without any it is a plain number.",
  },
  total: {
    type: "number",
    description:
      "How many there are in all. The list ends with how many of them it doesn't name. By default the group's.",
  },
  listLabel: {
    type: "string",
    default: '"People"',
    description: "What stands over the list. The label of the group comes first.",
  },
  moreLabel: {
    type: "(count: number) => string",
    default: '"3 more people"',
    description: "The name of the button. The group's own comes first.",
  },
  size: { type: sizes, default: '"md"', description: "By default the size of the group." },
  shape: {
    type: '"circle" | "square"',
    default: '"circle"',
    description:
      "Its shape, and that of the avatars in the list. By default the shape of the group.",
  },
  open: {
    type: "boolean",
    description: "Whether the list is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the list is open at first.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when the list opens or closes. The place to load those who are missing.",
  },
  children: {
    type: "ReactNode",
    description: "What stands on it. By default the number, such as +3.",
  },
};

const personProps: PropDocs<AvatarGroupPerson> = {
  name: {
    type: "string",
    description: "Read to people who listen. Its initials stand in for the picture.",
  },
  src: { type: "string", description: "The picture's address." },
  href: { type: "string", description: "Where a press on the avatar, or on the name, leads." },
  detail: { type: "string", description: "A second line in the list, such as a job." },
};

export default {
  kind: "component",
  id: "avatar-group",
  title: "Avatar Group",
  description: "The first few avatars of a group, a number for the rest, and a list of everybody.",
  category: "data-display",
  keywords: [
    "avatar stack",
    "facepile",
    "overlapping avatars",
    "assignees",
    "participants",
    "attendees",
    "+3",
    "team members",
  ],
  imports: ["AvatarGroup", "AvatarGroupMore"],
  usage:
    'export function Crew({ people }: { people: { name: string; src?: string }[] }) {\n  return <AvatarGroup label="Crew" people={people} max={5} more={<AvatarGroupMore />} />;\n}',
  examples: [
    "avatar-group-basic",
    "avatar-group-in-a-table",
    "avatar-group-total-known",
    "avatar-group-own-children",
  ],
  exampleTitles: {
    "avatar-group-basic": "Five of nine",
    "avatar-group-total-known": "Three loaded of 128",
    "avatar-group-own-children": "Avatars of your own",
  },
  notes: [
    {
      id: "one-more",
      title: "There is no +1",
      text: "The number takes the place of one avatar. When a single person is left, that person is shown there instead, so a group with `max={5}` can show six. If the one who is left isn't loaded, a person is drawn in their place.",
    },
    {
      id: "children",
      title: "Avatars of your own",
      text: "For a tooltip, a mark or a menu on each, pass avatars as children. Any of them can stand in a link or a button. Give the size to the group, so that the number has it too. Each child is one of the people: pass a list of them, not a fragment around them.",
    },
    {
      id: "load-the-rest",
      title: "Loading the rest",
      text: "The list names those that you gave to the group, and says how many are missing. Load them when somebody wants to see them:",
      code: '<AvatarGroup\n  label="Going"\n  people={people}\n  total={128}\n  max={4}\n  more={<AvatarGroupMore onOpenChange={(open) => open && loadAll()} />}\n/>',
    },
    {
      id: "ground",
      title: "On a card or a picture",
      text: "The gaps are cut out of the avatars, so they show whatever is behind the group. An `AvatarGroup` with none of these props draws a ring in the page's colour instead, as it did before it had them, and `[&>*]:ring-card` still changes that ring.",
    },
  ],
  props: [
    {
      component: "AvatarGroup",
      rows: groupProps,
      inherits: renderNote("div"),
    },
    { component: "AvatarGroupMore", rows: moreProps, inherits: renderNote("button") },
    { component: "AvatarGroupPerson", rows: personProps },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      overlap: ["none", "small", "large"],
      order: ["last-on-top", "first-on-top"],
    },
    except: [
      {
        when: { overlap: ["none"], order: ["first-on-top"] },
        why: "Without an overlap none lies on top.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Goes to the number, and to each avatar that is a link. Other avatars are no stops.",
    },
    {
      keys: "Enter or Space",
      action: "On the number, opens the list and moves the focus into it.",
    },
    { keys: "Escape", action: "Closes the list and gives the focus back to the number." },
  ],
  accessibility:
    'With a label or people it is a list. Each avatar is read by its person\'s name, and the number as "3 more people". The names stand in a list that a finger and the keyboard can open, not in tooltips that only a mouse finds. An avatar with the focus comes to the front and shows its whole ring.',
  motion: "The list fades and scales in over 150 ms; with reduced motion it appears at once.",
  variables: [
    {
      name: "--glowyx-avatar-group-list-height",
      default: "21.25rem",
      description: "The most height of the list of the others before it scrolls.",
      part: "popover-body",
    },
  ],
} as const satisfies Item;
