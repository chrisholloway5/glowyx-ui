import type {
  RepeaterAddOwnProps,
  RepeaterItemOwnProps,
  RepeaterLabels,
  RepeaterOwnProps,
  RepeaterTools,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const repeaterProps: PropDocs<RepeaterOwnProps<unknown>> = {
  children: {
    type: "(item: Item, tools: RepeaterTools<Item>) => ReactNode",
    description:
      "Required. Draws an item: a RepeaterItem with its fields. The tools are in the table below.",
  },
  createItem: {
    type: "() => Item",
    description: "Required. Makes a new, empty item.",
  },
  value: {
    type: "readonly Item[]",
    description: "The items. Use it with onValueChange.",
  },
  defaultValue: {
    type: "readonly Item[]",
    description: "The items at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value: Item[], change: { reason, index, from? }) => void",
    description:
      "Called with the new list when an item is added, removed, moved, brought back or updated. The reason is add, remove, undo, move or update.",
  },
  getKey: {
    type: "(item: Item) => string | number",
    description:
      "What tells an item from the others, such as its id. Needed where value holds copies of the items, as from a store.",
  },
  name: {
    type: "string",
    description: "The name of the list in the form's data, such as guests.",
  },
  nameFormat: {
    type: "(name: string, number: number, field: string | undefined) => string",
    default: "guests[1].email",
    description: "Writes the name of a field in the way your server reads it.",
  },
  itemLabel: {
    type: "string | (item: Item, index: number) => string",
    default: '"Item"',
    description:
      "What an item is called. Guest gives Guest 1, Guest 2 and so on, above the item, on its buttons and for screen readers.",
  },
  min: {
    type: "number",
    default: "0",
    description:
      "How many have to stay. A list without value starts with as many, made by createItem.",
  },
  max: {
    type: "number",
    description: "How many there can be. After that the button to add one says so.",
  },
  order: {
    type: '"fixed" | "buttons" | "handle"',
    default: '"fixed"',
    description:
      "How people change the order: not at all, with a button up and one down, or with a handle to drag, which also opens a menu.",
  },
  layout: {
    type: '"card" | "row"',
    default: '"card"',
    description:
      "An item is a card, or a line of fields with the labels above the first. Where a line doesn't fit, it is a card.",
  },
  columns: {
    type: "readonly (number | string)[]",
    description:
      'How wide the fields of a row are: a number for a share of the room, a text for a width, such as [2, 1, "6rem"]. Without it all are the same. Give it for more than two, so that the row knows from which width on they fit.',
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The room in an item and the size of the buttons. Give the fields the same size.",
  },
  addLabel: {
    type: "ReactNode",
    default: '"Add"',
    description: "On the button that adds an item.",
  },
  empty: { type: "ReactNode", description: "Shown while there is no item." },
  footer: {
    type: "ReactNode",
    default: "<RepeaterAdd />",
    description:
      "What stands below the items, such as a RepeaterAdd beside a total. null for nothing.",
  },
  undoTime: {
    type: "number",
    default: "8000",
    description:
      "How long a removed item can be brought back, in ms. The time stands still while the pointer or the focus is on Undo. 0 removes an item for good.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Nothing can be changed, and nothing is sent with a form.",
  },
  labels: {
    type: "Partial<RepeaterLabels>",
    description: "The words, for another language.",
  },
};

const tools: PropDocs<RepeaterTools<unknown>> = {
  id: { type: "string", description: "Stays with the item, wherever it moves." },
  index: { type: "number", description: "The item's place, from 0." },
  name: {
    type: "(field?: string) => string | undefined",
    description:
      'The name for a field: name("email") is guests[1].email, and name() is guests[1], for an item that is one field.',
  },
  update: {
    type: "(next: Partial<Item> | ((item: Item) => Item)) => void",
    description:
      "Changes the item in the value: some of its fields, or all of it with a function. An item that is a text takes a new text.",
  },
  remove: { type: "() => void", description: "Removes the item, as its button does." },
  insert: {
    type: "(item: Item) => void",
    description: "Puts another item right behind this one, such as a copy, and the focus in it.",
  },
};

const itemProps: PropDocs<RepeaterItemOwnProps> = {
  title: {
    type: "ReactNode",
    description:
      "What stands above the fields. Default: what itemLabel says. null leaves it to screen readers.",
  },
  actions: {
    type: "ReactNode",
    description: "More buttons, before those that move and remove the item.",
  },
  removable: {
    type: "boolean",
    default: "true",
    description: "Whether people can remove it. Without it there is no button.",
  },
};

const addProps: PropDocs<RepeaterAddOwnProps> = {
  createItem: {
    type: "() => Item",
    description:
      "Makes the new item. Default: the createItem of its Repeater. For a second button that adds another kind.",
  },
};

const labels: PropDocs<RepeaterLabels> = {
  remove: {
    type: "(item: string) => string",
    default: '"Remove Guest 2"',
    description: "Names the button that removes an item.",
  },
  removed: {
    type: "(item: string) => string",
    default: '"Guest 2 removed"',
    description: "In the place of an item that was removed, and said to screen readers.",
  },
  undo: { type: "string", default: '"Undo"', description: "Beside it." },
  returned: {
    type: "(item: string) => string",
    default: '"Guest 2 is back"',
    description: "Said to screen readers.",
  },
  added: {
    type: "(item: string) => string",
    default: '"Guest 3 added"',
    description: "Said to screen readers.",
  },
  moveUp: {
    type: "(item: string) => string",
    default: '"Move Guest 2 up"',
    description: 'Names a button of order="buttons".',
  },
  moveDown: {
    type: "(item: string) => string",
    default: '"Move Guest 2 down"',
    description: 'Names a button of order="buttons".',
  },
  atLeast: {
    type: "(min: number) => string",
    default: '"At least 1"',
    description: "Why no more can be removed.",
  },
  atMost: {
    type: "(max: number) => string",
    default: '"6 at most"',
    description: "Why no more can be added.",
  },
  handle: {
    type: "(item: string) => string",
    default: '"Move Guest 2"',
    description: 'Names a handle of order="handle".',
  },
  up: { type: "string", default: '"Move up"', description: "In the handle's menu." },
  down: { type: "string", default: '"Move down"', description: "In the handle's menu." },
  toStart: { type: "string", default: '"Move to the start"', description: "In the handle's menu." },
  toEnd: { type: "string", default: '"Move to the end"', description: "In the handle's menu." },
  earlier: { type: "string", default: '"Move earlier"', description: "Not used here." },
  later: { type: "string", default: '"Move later"', description: "Not used here." },
  toGroup: {
    type: "(group: string) => string",
    default: '"Move to Later"',
    description: "Not used here.",
  },
  moved: {
    type: "(move: { item, position, count, group }) => string",
    default: '"Guest 3, moved to position 2 of 3"',
    description: "Said to screen readers after a move.",
  },
};

export default {
  kind: "component",
  id: "repeater",
  title: "Repeater",
  description: "A group of fields people can add, remove and put in order, as often as needed.",
  category: "forms",
  keywords: ["field array", "dynamic form", "repeating fields", "key value", "line items"],
  imports: ["Repeater", "RepeaterItem", "Field", "FieldLabel", "Input"],
  usage:
    '<Repeater\n  name="guests"\n  itemLabel="Guest"\n  addLabel="Add a guest"\n  createItem={() => ({ name: "", email: "" })}\n>\n  {(guest, { name }) => (\n    <RepeaterItem>\n      <Field name={name("name")}>\n        <FieldLabel>Name</FieldLabel>\n        <Input defaultValue={guest.name} />\n      </Field>\n      <Field name={name("email")}>\n        <FieldLabel>Email</FieldLabel>\n        <Input type="email" defaultValue={guest.email} />\n      </Field>\n    </RepeaterItem>\n  )}\n</Repeater>',
  clientUsage: true,
  examples: [
    "repeater-basic",
    "repeater-row",
    "repeater-totals",
    "repeater-sorted",
    "repeater-errors",
  ],
  exampleTitles: {
    "repeater-basic": "Guests",
    "repeater-row": "One line each",
    "repeater-totals": "Lines with a total",
    "repeater-sorted": "In an order",
    "repeater-errors": "A server's errors",
  },
  notes: [
    {
      id: "names",
      title: "Names in the form",
      text: "Give the Repeater a `name`, and each field the name that `name` makes of it, such as guests[1].email. On your server, `readFormData` turns such names back into a list. If your server reads other names, write them with `nameFormat`.",
      code: '<Repeater\n  name="guests"\n  nameFormat={(list, number, field) =>\n    list + "[" + number + "]" + (field ? "[" + field + "]" : "")\n  }',
    },
    {
      id: "text",
      title: "What people type",
      text: "A field with a `defaultValue` keeps its text by itself, whatever is removed or moved around it, and nothing has to be drawn again. That text isn't in `value`. If the page needs it while people type, such as for a total, call `update` in the field's handler, as in the example with a total.",
    },
    {
      id: "errors",
      title: "Errors of a server",
      text: "Give them to the `errors` of your `Form`, by the names that were sent. While a field is wrong, no item gets another number, so that an error never lands on another item when one is removed or moved. Names may have a gap then, which `readFormData` closes. As soon as the form is sent with nothing wrong in it, the numbers follow the order again.",
    },
    {
      id: "undo",
      title: "Undo",
      text: "A removed item stays in the page for a while, hidden and disabled, with all that people typed or chose in it. Nothing of it is sent. Once the form is sent, it can't come back. To ask before an item goes, leave out its button with `removable` and put your own in `actions`, which calls `remove`.",
    },
    {
      id: "form-library",
      title: "With a form library",
      text: "If a library holds the list of your fields, give its list as `value` and tell it what happened. Say what tells its items apart with `getKey`, and take `undoTime={0}`, because the text of a removed item is with the library.",
      code: 'const guests = useYourFieldArray("guests");\n\n<Repeater\n  value={guests.fields}\n  getKey={(guest) => guest.id}\n  undoTime={0}\n  createItem={() => ({ id: "", name: "" })}\n  onValueChange={(next, { reason, index, from = 0 }) => {\n    if (reason === "add") guests.insert(index, next[index]);\n    if (reason === "remove") guests.remove(index);\n    if (reason === "move") guests.move(from, index);\n  }}\n>',
    },
  ],
  props: [
    { component: "Repeater", rows: repeaterProps, inherits: renderNote("div") },
    { component: "RepeaterTools", rows: tools },
    {
      component: "RepeaterItem",
      rows: itemProps,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any attribute of a list item. More on render in",
      },
    },
    {
      component: "RepeaterAdd",
      rows: addProps,
      inherits: {
        text: "Its other props go to a Button. See",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
    { component: "RepeaterLabels", rows: labels },
  ],
  variants: {
    axes: {
      layout: ["card", "row"],
      size: ["sm", "md", "lg"],
      order: ["fixed", "buttons", "handle"],
      state: ["default", "empty", "at minimum", "at maximum", "invalid", "disabled"],
    },
    except: [
      {
        when: {
          size: ["sm", "lg"],
          state: ["empty", "at minimum", "at maximum", "invalid", "disabled"],
        },
        why: "The states look the same in every size.",
      },
      {
        when: {
          order: ["buttons", "handle"],
          state: ["empty", "at minimum", "at maximum", "invalid"],
        },
        why: "The buttons that move an item have nothing to do with these states.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the fields and the buttons of each item." },
    {
      keys: "Alt + Arrow up, Alt + Arrow down",
      action: 'On a handle of order="handle": moves the item by one place.',
    },
    { keys: "Enter, Space", action: "On a handle: opens the menu with the places it can go to." },
    { keys: "Escape", action: "During a drag: puts the item back." },
  ],
  accessibility:
    "A list, and each item in it is a group with a name, such as Guest 2. The buttons say which one they are for: Remove Guest 2. A new item gets the focus in its first field. After an item was removed the focus goes to the next one's button to remove it, or to the button that adds one, and stays where it is if it was elsewhere. What was added, removed, brought back or moved is said to screen readers. Nobody has to drag. In a row every field keeps its label for screen readers, also where only the first one shows it. A button that can't do anything because of min or max says why and keeps the focus. Give the Repeater an aria-label if no heading stands above it.",
  motion:
    "A new item fades in over 150 ms. While an item is dragged, the others make room over 200 ms. With reduced motion both happen at once.",
  size: {
    limit: 6_100,
    why: "It keeps text, focus, names and errors with their item through adding, removing, undo and moving, for an owner's list as for its own, and draws an item as a card or as a line that lines up.",
  },
  variables: [
    {
      name: "--glowyx-repeater-radius",
      type: "radius",
      default: "var(--glowyx-radius-card, calc(var(--radius) * 1.25))",
      description: "The corner of an item that has a frame.",
      part: "repeater-item",
    },
    {
      name: "--glowyx-repeater-pad",
      default: "1rem",
      description: "The space inside an item that has a frame.",
      part: "repeater-item",
    },
    {
      name: "--glowyx-repeater-gap",
      default: "1rem",
      description: "The space between two items, and between the fields of one.",
      part: ["repeater", "repeater-list", "repeater-item-fields"],
    },
  ],
} as const satisfies Item;
