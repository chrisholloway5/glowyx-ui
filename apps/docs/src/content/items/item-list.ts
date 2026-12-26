import type {
  ItemActionsOwnProps,
  ItemDescriptionOwnProps,
  ItemListGroupOwnProps,
  ItemListOwnProps,
  ItemMediaOwnProps,
  ItemOwnProps,
  ItemTitleOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const listProps: PropDocs<ItemListOwnProps> = {
  variant: {
    type: '"lines" | "separated" | "card" | "plain"',
    default: '"lines"',
    description:
      "What holds the rows together: lines between them, one card around all, a small card for each, or nothing.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The least height of a row: 44px, 56px or 72px.",
  },
  columns: {
    type: '"1" | "auto"',
    default: '"1"',
    description: "auto sets the rows side by side, as many as have 18rem each.",
  },
  selectedValue: {
    type: "string | null",
    description: "The value of the chosen row, for a list beside a detail pane. null for none.",
  },
  defaultSelectedValue: {
    type: "string | null",
    default: "null",
    description: "The value of the row that is chosen at first, if the list keeps it itself.",
  },
  onSelectedValueChange: {
    type: "(value, { event }) => void",
    description: "Called when somebody chooses another row.",
  },
};

const groupProps: PropDocs<ItemListGroupOwnProps> = {
  label: { type: "ReactNode", description: "The heading above the rows, which names them." },
  sticky: {
    type: "boolean",
    default: "false",
    description: "Keeps the heading in sight while its rows scroll past.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the heading.",
  },
};

const itemProps: PropDocs<ItemOwnProps> = {
  href: {
    type: "string",
    description: "Makes the title a link that is pressed anywhere in the row.",
  },
  onClick: {
    type: "(event) => void",
    description:
      "Makes the title a button that is pressed anywhere in the row. With href, it runs before the link is followed.",
  },
  value: {
    type: "string",
    description: "Its name in the list's selectedValue. A row with a value can be chosen.",
  },
  selected: {
    type: "boolean",
    description:
      "Marks the row as the chosen one. Without it, the list knows from selectedValue and value.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Mutes the row, and its title can't be pressed. Its actions have a disabled of their own.",
  },
};

const mediaProps: PropDocs<ItemMediaOwnProps> = {
  shape: {
    type: '"square" | "circle"',
    default: '"square"',
    description: "The shape of an icon's tile and of an image. An Avatar has a shape of its own.",
  },
};

const titleProps: PropDocs<ItemTitleOwnProps> = {
  lines: {
    type: "1 | 2 | 3",
    default: "1",
    description: "After how many lines a long title is cut.",
  },
};

const descriptionProps: PropDocs<ItemDescriptionOwnProps> = {
  lines: {
    type: "1 | 2 | 3",
    default: "1",
    description:
      "After how many lines the text is cut. With more than one, the picture and the time stand at the first.",
  },
};

const actionsProps: PropDocs<ItemActionsOwnProps> = {
  visibility: {
    type: '"always" | "hover"',
    default: '"always"',
    description:
      "hover shows them under the pointer and while the focus is in the row, and always on a touch screen.",
  },
};

export default {
  kind: "component",
  id: "item-list",
  title: "Item List",
  description: "Rows with a picture or icon, a title, a line of detail and actions.",
  category: "data-display",
  keywords: [
    "list",
    "rows",
    "list item",
    "contacts",
    "inbox",
    "master detail",
    "stacked list",
    "clickable row",
  ],
  imports: ["Item", "ItemContent", "ItemDescription", "ItemList", "ItemTitle"],
  usage:
    'export function Rooms() {\n  return (\n    <ItemList aria-label="Rooms">\n      <Item href="/rooms/birch">\n        <ItemContent>\n          <ItemTitle>Birch</ItemTitle>\n          <ItemDescription>Six seats and a screen</ItemDescription>\n        </ItemContent>\n      </Item>\n    </ItemList>\n  );\n}',
  examples: [
    "item-list-people",
    "item-list-settings",
    "item-list-dashboard-panel",
    "item-list-list-and-detail",
    "item-list-groups",
  ],
  exampleTitles: {
    "item-list-people": "People",
    "item-list-settings": "Rows with a switch",
    "item-list-dashboard-panel": "A panel of a dashboard",
    "item-list-list-and-detail": "A list and its detail",
    "item-list-groups": "Groups under sticky letters",
  },
  notes: [
    {
      id: "press",
      title: "Rows that open something",
      text: "Give the `Item` an `href` or an `onClick`, not the title. The title becomes the link or the button, and its area covers the row. Buttons in `ItemActions` lie above it, so a press on one never opens the row, and no control stands inside another. The text of the description can still be selected. For the link of a router, render the title as one and keep the `href`:",
      code: '<Item href="/people/ana">\n  <ItemTitle render={<Link href="/people/ana" />}>Ana Silva</ItemTitle>\n</Item>',
    },
    {
      id: "choose",
      title: "A list beside a detail pane",
      text: "Give each `Item` a `value`. The list keeps the chosen one, or you do with `selectedValue`. If every row has a page of its own, give it an `href` as well and take `selectedValue` from the address. To tick several rows, put a `Checkbox` in `ItemMedia` instead.",
    },
    {
      id: "sticky",
      title: "Where sticky headings stand",
      text: "They stand below your own bars, at `--glowyx-sticky-top`. In a box that scrolls by itself, set that to zero on the box.",
      code: '<div className="h-80 overflow-y-auto [--glowyx-sticky-top:0px]">\n  <ItemList>\n    <ItemListGroup label="A" sticky>…</ItemListGroup>\n  </ItemList>\n</div>',
    },
    {
      id: "empty",
      title: "An empty list",
      text: "Without a row, the list draws nothing, not even its card. Say in its place what is missing and how to add the first one.",
    },
    {
      id: "picture-size",
      title: "The size of the picture",
      text: "Icons, images and avatars are 28px, 36px or 48px, as the size of the list says. Another size is one variable, on the list or on a row.",
      code: '<ItemList className="[&_[data-slot=item]]:[--glowyx-item-media:3.5rem]">…</ItemList>',
    },
  ],
  props: [
    { component: "ItemList", rows: listProps, inherits: partsNote },
    { component: "Item", rows: itemProps },
    { component: "ItemMedia", rows: mediaProps },
    { component: "ItemTitle", rows: titleProps },
    { component: "ItemDescription", rows: descriptionProps },
    { component: "ItemActions", rows: actionsProps },
    { component: "ItemListGroup", rows: groupProps },
  ],
  variants: {
    axes: {
      variant: ["lines", "separated", "card", "plain"],
      size: ["sm", "md", "lg"],
      media: ["none", "icon", "avatar", "image"],
      state: ["default", "selected", "disabled"],
    },
    except: [
      {
        when: { media: ["image"], size: ["sm"] },
        why: "At 28px nobody can tell what a picture shows.",
      },
      {
        when: { state: ["disabled"], variant: ["separated", "plain"] },
        why: "A row out of use looks the same in all four.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Goes to the title of each row that can be pressed, then to its actions.",
    },
    { keys: "Enter", action: "Follows the link, or presses the button, that the title is." },
    { keys: "Space", action: "Presses a title that is a button." },
  ],
  accessibility:
    'A real list, so a screen reader says how many rows there are. Its role is set as well, because Safari leaves it out for a list without bullets. Name the list with aria-label or aria-labelledby; a group is a list named by its heading. The chosen row has aria-current="true", on its title if that can be pressed. Name each action with its item, "Remove Ana Silva", or a screen reader hears the same word in every row. Actions that show on hover also show while the focus is in the row, and always on a touch screen. Say in words why a row is out of use.',
  size: {
    limit: 3300,
    why: "Nine parts in one file, and a row whose title, actions and description each take their own press.",
  },
  motion: "Colours and actions fade over 150 ms; at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-item-list-radius",
      type: "radius",
      default: "var(--glowyx-radius-card, calc(var(--radius) * 1.25))",
      description: "The corner of the frame round the rows, or of each row that has one.",
      part: ["item", "item-list"],
    },
    {
      name: "--glowyx-item-list-height",
      default: "3.5rem",
      description: "The least height of a row.",
      part: "item",
    },
    {
      name: "--glowyx-item-list-picture-size",
      default: "2.25rem",
      description: "How large the picture of a row is.",
      part: "item-media",
    },
  ],
} as const satisfies Item;
