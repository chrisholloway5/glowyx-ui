import type { ButtonGroupOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const buttonGroupProps: PropDocs<ButtonGroupOwnProps> = {
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "Side by side, or one below the other.",
  },
  attached: {
    type: "boolean",
    default: "true",
    description:
      "Whether the parts are one shape with a line between them. false leaves a gap of 6px, and each part its own corners: for ghost buttons, and around other groups.",
  },
  collapse: {
    type: '"wrap" | "scroll" | "none"',
    default: '"wrap"',
    description:
      'What a horizontal group does when its parts don\'t fit side by side. "wrap": they come apart and go on to the next line. "scroll": they stay in one line, which scrolls. "none": they stay in one line and stick out.',
  },
};

export default {
  kind: "component",
  id: "button-group",
  title: "Button Group",
  description: "Joins buttons, inputs and selects that act together into one shape.",
  category: "forms",
  keywords: ["joined buttons", "input with button", "action bar", "button row", "split button"],
  imports: ["Button", "ButtonGroup"],
  usage:
    'export function Pages() {\n  return (\n    <ButtonGroup aria-label="Pages">\n      <Button variant="outline">Previous</Button>\n      <Button variant="outline">Next</Button>\n    </ButtonGroup>\n  );\n}',
  examples: [
    "button-group-basic",
    "button-group-icons",
    "button-group-with-input",
    "button-group-with-menu",
    "button-group-vertical",
    "button-group-nested",
  ],
  notes: [
    {
      id: "which",
      title: "When to take something else",
      text: "The buttons here do something when they are pressed. For buttons that stay pressed, such as bold and italic, take Toggle Group. For a choice that a form submits, take Radio Group.",
    },
    {
      id: "looks",
      title: "Size and variant",
      text: "Each button keeps its own `variant` and `size`: give all of them the same size. Outline buttons share one line between them. Filled ones have no border, so put a `ButtonGroupSeparator` between them. Ghost buttons show no shape until they are pointed at, and look best with `attached={false}`.",
    },
    {
      id: "parts",
      title: "What can go inside",
      text: "Buttons, an Input, a Select's trigger, a Number Field, and `ButtonGroupText` for a quiet word. The corners follow from a part's place, so a Tooltip or a Menu around a button changes nothing, and neither does a part that isn't there. An element of your own around several parts has to draw no box: give it the class `contents`. A group with an Input is as wide as its place, and the Input takes the room that is left: `className=\"w-20 flex-none\"` keeps one short. With `render`, the text can be the field's label:",
      code: '<ButtonGroup aria-label="Shop address">\n  <ButtonGroupText render={<label htmlFor="shop" />}>shops.example/</ButtonGroupText>\n  <Input id="shop" name="shop" />\n</ButtonGroup>',
    },
    {
      id: "groups",
      title: "Several groups in a row",
      text: "Put them into a group with `attached={false}`, as in the last example. It gives them a gap and a name of their own. A joined group never joins the groups inside it.",
    },
  ],
  props: [{ component: "ButtonGroup", rows: buttonGroupProps, inherits: partsNote }],
  variants: {
    axes: {
      orientation: ["horizontal", "vertical"],
      size: ["sm", "md", "lg"],
      variant: ["default", "secondary", "outline", "ghost"],
      attached: [true, false],
      content: ["text", "icons", "input", "menu"],
    },
    except: [
      {
        when: { content: ["input"], variant: ["default", "secondary", "ghost"] },
        why: "An input has a border, and only an outline button continues it.",
      },
      {
        when: { content: ["input"], orientation: ["vertical"] },
        why: "Below each other, an input and its button are a form and not one control.",
      },
      {
        when: { content: ["menu"], orientation: ["vertical"] },
        why: "The arrow of a menu belongs beside its button, and is narrower than the button above it.",
      },
      {
        when: { variant: ["ghost"], attached: [true] },
        why: "Ghost buttons have no edge that could be joined.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the next button or field: each is a stop of its own." },
  ],
  accessibility:
    "The group has role group. Give it an aria-label that says what its buttons are about, and give each button with only an icon an aria-label too. The separators are hidden from screen readers. The focus ring of a button in the middle lies over its neighbours, so all of it shows.",
} as const satisfies Item;
