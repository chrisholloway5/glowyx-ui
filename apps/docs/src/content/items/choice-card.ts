import type {
  ChoiceCardGroupOwnProps,
  ChoiceCardMediaOwnProps,
  ChoiceCardMetaOwnProps,
  ChoiceCardOwnProps,
  RadioCardProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, everyPropOf, partsNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const cardProps = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The room inside, 12, 16 or 20px, and the text.",
  },
  layout: {
    type: '"row" | "stack"',
    default: '"row"',
    description: "An icon or a picture beside the text, or above it.",
  },
  indicator: {
    type: '"start" | "end" | "corner" | "none"',
    default: '"start"',
    description:
      "Where the radio button or the checkbox stands: before the text, after it, or in the top corner. none is for pictures: a tick shows in the corner of what is chosen. On a SwitchCard it is start or end, and end is the default.",
  },
  className: { ...classNameRow, description: "Classes for the card, added after its own." },
} satisfies Partial<PropDocs<ChoiceCardOwnProps>>;

const radioProps = {
  value: { type: "Value", description: "What the card stands for. Any type, one for each." },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes the card out of use. Its description can say why, and isn't dimmed.",
  },
} satisfies Partial<PropDocs<RadioCardProps>>;

const checkedProps = {
  value: {
    type: "string",
    description: "What the card stands for in a CheckboxGroup, and what a form gets.",
  },
  checked: { type: "boolean", description: "Whether it is on, when you control it." },
  defaultChecked: {
    type: "boolean",
    default: "false",
    description: "Whether it is on at the start, and after a form's reset.",
  },
  onCheckedChange: {
    type: "(checked, details) => void",
    description: "Runs when somebody turns it on or off.",
  },
  name: {
    type: "string",
    description: "The name it is sent under. In a Field, set it there.",
  },
};

const mediaProps: PropDocs<ChoiceCardMediaOwnProps> = {
  variant: {
    type: '"icon" | "picture"',
    default: '"icon"',
    description:
      "An icon in a quiet square, or a picture of 16 by 9. In a stack the picture runs to the card's edges.",
  },
};

const metaProps: PropDocs<ChoiceCardMetaOwnProps> = {
  interactive: {
    type: "boolean",
    default: "false",
    description:
      "Set it when a link, a button or another control is inside. A press there does its own work and doesn't choose the card, and it isn't read with the choice.",
  },
};

const groupProps: PropDocs<ChoiceCardGroupOwnProps> = {
  columns: {
    type: "1 | 2 | 3 | 4",
    default: "1",
    description: "The most columns there are. There are fewer when the group is too narrow.",
  },
  minWidth: {
    type: "string",
    default: '"14rem"',
    description: "The narrowest a card may get before a column goes.",
  },
};

export default {
  kind: "component",
  id: "choice-card",
  title: "Choice Card",
  description: "Radio buttons, checkboxes and switches as whole cards, with a title and a picture.",
  category: "forms",
  keywords: ["radio card", "checkbox card", "plan picker", "pricing", "tile", "option", "add-ons"],
  imports: ["ChoiceCardDescription", "ChoiceCardTitle", "RadioCard", "RadioGroup"],
  usage:
    'export function Delivery() {\n  return (\n    <RadioGroup aria-label="Delivery" name="delivery" defaultValue="post">\n      <RadioCard value="post">\n        <ChoiceCardTitle>By post</ChoiceCardTitle>\n        <ChoiceCardDescription>Two to three days.</ChoiceCardDescription>\n      </RadioCard>\n      <RadioCard value="pickup">\n        <ChoiceCardTitle>Pick up</ChoiceCardTitle>\n        <ChoiceCardDescription>Ready in an hour.</ChoiceCardDescription>\n      </RadioCard>\n    </RadioGroup>\n  );\n}',
  examples: [
    "choice-card-plans",
    "choice-card-pictures",
    "choice-card-checkboxes",
    "choice-card-switches",
    "choice-card-with-link",
  ],
  exampleTitles: {
    "choice-card-checkboxes": "Several, with a price each",
    "choice-card-with-link": "A link in a card",
  },
  notes: [
    {
      id: "parts",
      title: "The parts",
      text: "Write the media first, then the title, the description and the meta, such as a price. Any of them can be left out but the title, which is the name. A card without one needs an `aria-label`. For a list of features, pass `render={<div />}` to `ChoiceCardDescription`.",
      code: '<RadioCard value="team">\n  <ChoiceCardMedia><UsersIcon aria-hidden="true" /></ChoiceCardMedia>\n  <ChoiceCardTitle>Team</ChoiceCardTitle>\n  <ChoiceCardDescription>Up to ten people.</ChoiceCardDescription>\n  <ChoiceCardMeta>€29</ChoiceCardMeta>\n</RadioCard>',
    },
    {
      id: "groups",
      title: "Which group goes around them",
      text: "`RadioCard` goes in a RadioGroup, which holds the value. `CheckboxCard` goes in a CheckboxGroup, or stands alone, as `SwitchCard` does. `ChoiceCardGroup` only lays them out, inside of those. It goes by its own width and not the window's, so it works in a side panel too.",
    },
  ],
  props: [
    {
      component: "RadioCard",
      rows: { ...radioProps, ...cardProps },
      inherits: everyPropOf("radio-group", "Base UI Radio"),
    },
    {
      component: "CheckboxCard",
      rows: { ...checkedProps, ...cardProps },
      inherits: everyPropOf("checkbox", "Base UI Checkbox"),
    },
    {
      component: "SwitchCard",
      rows: { ...checkedProps, ...cardProps },
      inherits: everyPropOf("switch", "Base UI Switch"),
    },
    { component: "ChoiceCardGroup", rows: groupProps },
    { component: "ChoiceCardMedia", rows: mediaProps },
    { component: "ChoiceCardMeta", rows: metaProps },
    {
      component: "ChoiceCardTitle, ChoiceCardDescription",
      rows: { render: renderRow, className: classNameRow },
      inherits: partsNote,
    },
  ],
  variants: {
    axes: {
      control: ["radio", "checkbox", "switch"],
      size: ["sm", "md", "lg"],
      layout: ["row", "stack"],
      indicator: ["start", "end", "corner", "none"],
      media: ["none", "icon", "picture"],
      state: ["default", "selected", "invalid", "disabled"],
    },
    except: [
      {
        when: { control: ["switch"], indicator: ["corner", "none"] },
        why: "A switch stands before the text or after it.",
      },
      { when: { control: ["switch"], media: ["picture"] }, why: "A setting has no picture." },
      {
        when: { indicator: ["none"], media: ["none", "icon"] },
        why: "Without a picture it wouldn't look like something to choose.",
      },
      {
        when: { indicator: ["none"], control: ["radio"], state: ["invalid"] },
        why: "The error is the group's, and no mark is there to turn red.",
      },
      { when: { layout: ["row"], media: ["picture"] }, why: "A picture is made for a stack." },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the chosen radio card, or to each checkbox and switch." },
    { keys: "Arrow keys", action: "Choose the next or the previous radio card." },
    { keys: "Space", action: "Chooses the card, or turns it on and off." },
  ],
  accessibility:
    "They are the radio buttons, checkboxes and switches of the library. The title alone is the name. The description and the meta follow as the description, so that people who go through the cards with the arrow keys don't hear a paragraph each time before they know where they are. The focus ring goes around the whole card. What is chosen shows by its mark and a thicker border, not by colour alone. Text in a card can be marked and copied without choosing it.",
  motion:
    "Colours change over 150 ms, and at once with reduced motion. No card moves its neighbours.",
  size: {
    limit: 3_100,
    why: "Radio buttons, checkboxes and switches in one frame, in two layouts and four places for the control, whose corner is reckoned from the room inside.",
  },
  variables: [
    {
      name: "--glowyx-choice-card-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of a card.",
    },
    {
      name: "--glowyx-choice-card-pad",
      default: "1rem",
      description: "The space inside a card.",
    },
    {
      name: "--glowyx-choice-card-gap",
      default: "0.75rem",
      description: "The space between the cards of a group.",
      part: "choice-card-group",
    },
  ],
} as const satisfies Item;
