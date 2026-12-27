import type { ListItemOwnProps, ListOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const listProps: PropDocs<ListOwnProps> = {
  marker: {
    type: '"disc" | "dash" | "number" | "letter" | "roman" | "check" | "cross" | "none"',
    default: '"disc"',
    description:
      "The mark before each item. number, letter and roman make an ol, the others a ul. In another list, the default is the mark that follows the outer one's: disc and dash take turns, and number, letter and roman.",
  },
  start: {
    type: "number",
    default: "1",
    description: "The number of the first item, for a list that counts.",
  },
  reversed: {
    type: "boolean",
    default: "false",
    description: "Counts down, for a list that counts.",
  },
  spacing: {
    type: '"tight" | "normal" | "roomy"',
    default: '"normal"',
    description: "The room between the items. In another list, the default is the outer one's.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the text. In another list, the default is the text around it.",
  },
  tone: {
    type: '"muted" | "primary" | "success"',
    default: '"muted"',
    description:
      'The colour of the marks. For check the default is "success", and in another list the outer one\'s.',
  },
};

const itemProps: PropDocs<ListItemOwnProps> = {
  marker: {
    type: '"disc" | "dash" | "check" | "cross" | "none"',
    default: "the list's",
    description: "Another mark than the list's, such as a cross among checks.",
  },
  icon: {
    type: "ReactNode",
    description:
      "A picture instead of the mark, such as an icon. Screen readers skip it, unless it has a markerLabel.",
  },
  value: {
    type: "number",
    description: "The number of this item in a list that counts. The next items go on from there.",
  },
  markerLabel: {
    type: "string",
    default: '"Yes" for check, "No" for cross',
    description:
      'What the mark says to screen readers, before the item\'s words. "" leaves it out.',
  },
};

export default {
  kind: "component",
  id: "list",
  title: "List",
  description: "Bulleted, numbered and icon lists for text, with marks that line up at any length.",
  category: "typography",
  keywords: [
    "bullet points",
    "numbered list",
    "ordered list",
    "unordered list",
    "checklist",
    "feature list",
    "icon list",
    "steps",
  ],
  imports: ["List", "ListItem"],
  usage:
    'export function Method() {\n  return (\n    <List marker="number">\n      <ListItem>Mix flour, water and salt.</ListItem>\n      <ListItem>Let the dough rest for an hour.</ListItem>\n    </List>\n  );\n}',
  examples: ["list-bullets", "list-steps", "list-included", "list-icons", "list-paragraphs"],
  exampleTitles: {
    "list-bullets": "Bullets, and a list in a list",
    "list-steps": "Numbered steps",
    "list-included": "What a plan includes",
    "list-icons": "An icon for each item",
    "list-paragraphs": "Items with a heading and paragraphs",
  },
  notes: [
    {
      id: "which-list",
      title: "Numbers only where the order counts",
      text: 'A screen reader says the numbers, and people refer to them: "I\'m stuck at step 4". For things in no order take `disc` or `dash`. For rows with pictures and buttons a list for text is the wrong tool, and so it is for tasks that people tick off.',
    },
    {
      id: "marks-that-speak",
      title: "Say what a tick means",
      text: 'A tick and a cross say "Yes" and "No" to screen readers. Give them the words of your page, such as "Included" and "Not included", and those of its language.',
      code: '<ListItem marker="cross" markerLabel="Not included">\n  Phone support\n</ListItem>',
    },
    {
      id: "own-numbers",
      title: "Go on where another list ended",
      text: "`start` begins a list at any number, `value` changes the number of one item, and `reversed` counts down. The browser does the counting, so an item that you leave out doesn't leave a gap.",
      code: '<List marker="number" start={4}>\n  <ListItem>Fourth</ListItem>\n  <ListItem value={10}>Tenth</ListItem>\n  <ListItem>Eleventh</ListItem>\n</List>',
    },
    {
      id: "digits",
      title: "Digits of other languages",
      text: 'Browsers number every list with 1, 2, 3. With the stylesheet `glowyx-ui/language-styles.css`, a list in a part with `lang="fa"`, `lang="ar-EG"` or `lang="bn"` has the digits that people read there.',
    },
  ],
  props: [
    { component: "List", rows: listProps, inherits: partsNote },
    { component: "ListItem", rows: itemProps },
  ],
  variants: {
    axes: {
      marker: ["disc", "dash", "number", "letter", "roman", "check", "cross", "none"],
      spacing: ["tight", "normal", "roomy"],
      size: ["sm", "md", "lg"],
      tone: ["muted", "primary", "success"],
    },
    except: [
      {
        when: { marker: ["none"], tone: ["primary", "success"] },
        why: "Without marks there is nothing to colour.",
      },
    ],
  },
  accessibility:
    "Renders a native ul or ol, and says so to Safari, which takes a list without the browser's own marks for plain text. The numbers are the browser's and are read out. Bullets and icons are silent. A tick and a cross have a hidden word before the item. In forced colours all marks stay.",
  variables: [
    {
      name: "--glowyx-list-gap",
      default: "0.5em",
      description: "The space between two items.",
    },
    {
      name: "--glowyx-list-mark-gap",
      default: "0.625em",
      description:
        "The space between the mark and the words. After a number the browser leaves some of its own beside it.",
      part: ["list", "list-item"],
    },
  ],
} as const satisfies Item;
