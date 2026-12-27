import type { TagGroupOwnProps, TagOwnProps, TagRemoveOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const tagProps: PropDocs<TagOwnProps> = {
  variant: {
    type: '"soft" | "outline" | "solid"',
    default: '"soft"',
    description: "Tinted, with a line round it, or filled. A tag in a TagGroup takes the group's.",
  },
  tone: {
    type: '"default" | "brand" | "info" | "success" | "warning" | "error" | "hue-1" … "hue-8"',
    default: '"default"',
    description:
      "What it means, or one of eight hues that mean nothing and only help the eye. hueFor(word) gives a word always the same hue.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "20, 24 or 28px high. A tag in a TagGroup takes the group's.",
  },
  icon: {
    type: "ReactNode",
    description: "Stands before the words. It is hidden from screen readers.",
  },
  href: { type: "string", description: "Where the tag leads to. For a router's link pass render." },
  onRemove: {
    type: "() => void",
    description:
      "Adds a cross, and is called when somebody presses it, or Delete or Backspace. Taking the tag away is up to you.",
  },
  removeLabel: {
    type: "string",
    default: '"Remove" and the text',
    description:
      "The cross's name. Needed when the words come from a component, whose text can't be seen from outside.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "It can't be followed or removed now.",
  },
};

const groupProps: PropDocs<TagGroupOwnProps> = {
  label: { type: "string", description: 'What the tags are, such as "Topics". Required.' },
  items: {
    type: "{ value, label, href?, tone?, icon?, disabled? }[]",
    description: "The tags as data. Or put Tags in it.",
  },
  onRemove: {
    type: "(value: string) => void",
    description:
      "Gives each of the items a cross, and is called with the value of the one that should go. A Tag of your own has its own onRemove.",
  },
  max: {
    type: "number",
    description: "Shows so many at first, and a button that shows the rest in place.",
  },
  empty: {
    type: "ReactNode",
    default: '"None"',
    description: "Shown when there is no tag. Pass null for nothing.",
  },
  variant: {
    type: '"soft" | "outline" | "solid"',
    default: '"soft"',
    description: "The look of the tags that don't say their own.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the tags that don't say their own.",
  },
  labels: {
    type: "Partial<TagGroupLabels>",
    default: "English",
    description:
      "The words for screen readers, as functions: remove(name) names a cross, removed(name) is said when a tag has gone, more(count) names the button that shows the rest.",
  },
};

const removeProps: PropDocs<TagRemoveOwnProps> = {
  label: {
    type: "string",
    description: 'Its name, with what it removes: "Remove Design". Required.',
  },
};

export default {
  kind: "component",
  id: "tag",
  title: "Tag",
  description: "A small label for a topic or a person that can be a link or be removed.",
  category: "data-display",
  keywords: ["chip", "label", "topic", "category", "keyword", "removable", "pill"],
  imports: ["Tag", "TagGroup"],
  usage:
    'export function Topics() {\n  return (\n    <TagGroup label="Topics">\n      <Tag href="/topics/gardening">Gardening</Tag>\n      <Tag href="/topics/beginners">Beginners</Tag>\n    </TagGroup>\n  );\n}',
  examples: ["tag-basic", "tag-looks", "tag-links", "tag-removable", "tag-too-many"],
  exampleTitles: {
    "tag-looks": "Tones and icons",
    "tag-links": "Links with a colour each",
    "tag-removable": "Tags to remove",
    "tag-too-many": "A group that folds",
  },
  notes: [
    {
      id: "tag-or-badge",
      title: "Tag, Badge or Status",
      text: "A Tag is a topic or a person, and can be pressed. A `Badge` holds a count or a short label that nobody touches. A `Status` says how something is, and changes with it.",
    },
    {
      id: "router-links",
      title: "With your router's links",
      text: "Pass the router's link as `render`, with the address on it. In a tag that has a cross too, it takes the place of the words, so that the link and the cross stand side by side.",
      code: '<Tag render={<Link href="/topics/gardening" />} onRemove={unfollow}>\n  Gardening\n</Tag>',
    },
    {
      id: "removing",
      title: "Removing",
      text: "`onRemove` asks, and your state decides. The group moves the focus and tells screen readers only when the tag has gone, however long that takes. If you keep it, nothing changes.",
    },
    {
      id: "hues",
      title: "The eight hues",
      text: "They are the colours of the charts, so they follow your theme, and text keeps its contrast on each. Two words can share one: a hue helps to find a word again, and never tells two apart by itself.",
    },
  ],
  props: [
    { component: "Tag", rows: tagProps, inherits: renderNote("span") },
    { component: "TagGroup", rows: groupProps, inherits: renderNote("div") },
    { component: "TagRemove", rows: removeProps, inherits: renderNote("button") },
  ],
  variants: {
    axes: {
      variant: ["soft", "outline", "solid"],
      tone: [
        "default",
        "brand",
        "info",
        "success",
        "warning",
        "error",
        "hue-1",
        "hue-2",
        "hue-3",
        "hue-4",
        "hue-5",
        "hue-6",
        "hue-7",
        "hue-8",
      ],
      size: ["sm", "md", "lg"],
      state: ["default", "removable", "disabled"],
    },
    except: [
      {
        when: { variant: ["solid"], state: ["removable", "disabled"] },
        why: "They are drawn for soft and outline.",
      },
      {
        when: {
          tone: [
            "info",
            "success",
            "warning",
            "error",
            "hue-3",
            "hue-4",
            "hue-5",
            "hue-6",
            "hue-7",
            "hue-8",
          ],
          state: ["removable", "disabled"],
        },
        why: "They are drawn for two tones and two hues.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the next link or cross. A tag without either is no stop." },
    { keys: "Enter, Space", action: "On a cross, removes the tag." },
    { keys: "Delete, Backspace", action: "Removes the tag that has the focus." },
    { keys: "Left, Right", action: "In a TagGroup, move from cross to cross." },
  ],
  accessibility:
    "A TagGroup is a group with a name and a list in it, so a screen reader says how many tags there are. Each cross is a button of its own, named after its tag, and takes a press on 24px in every size. When a tag has gone, the focus goes to the next one, else to the one before, else to the group, and a screen reader hears that it has gone. A text that is too long for its place is cut, with all of it in the title.",
  variables: [
    {
      name: "--glowyx-tag-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.75)",
      description: "The corner.",
    },
  ],
} as const satisfies Item;
