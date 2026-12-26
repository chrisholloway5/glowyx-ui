import type {
  ReactionAddOwnProps,
  ReactionButtonOwnProps,
  ReactionItem,
  ReactionsLabels,
  ReactionsOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const reactions: PropDocs<ReactionsOwnProps> = {
  label: {
    type: "string",
    description: "What they are about, for screen readers: Reactions to Ana's comment. Required.",
  },
  items: { type: "readonly ReactionItem[]", description: "The reactions so far. Required." },
  onToggle: {
    type: "(id: string, mine: boolean) => unknown",
    description:
      "Saves the visitor's choice. Return a promise, and a rejected one takes the choice back. Without it nobody can react.",
  },
  choices: {
    type: "readonly { id; symbol; name }[]",
    default: "defaultReactions",
    description: "What the picker offers. By default like, love, laugh, wow, sad and thanks.",
  },
  single: {
    type: "boolean",
    default: "false",
    description:
      "One reaction for each person: a new one takes the place of the last. onToggle is called for the new one alone.",
  },
  max: {
    type: "number",
    default: "8",
    description: "So many reactions are shown. The rest is behind a button.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "24 or 28px high." },
  variant: {
    type: '"pill" | "plain" | "summary"',
    default: '"pill"',
    description:
      "Grey pills, or no box until one is the visitor's own. The summary joins the most frequent three and the sum, and lists all of them in a popover.",
  },
  showAdd: {
    type: "boolean",
    default: "true",
    description: "Whether there is a button that adds a reaction. The summary has none.",
  },
  renderPicker: {
    type: "(choose: (choice) => void) => ReactNode",
    description:
      "Draws a picker of your own in the popover. Call choose with the id, the symbol and the name.",
  },
  disabled: { type: "boolean", default: "false", description: "Dims it and takes it out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the reactions without buttons.",
  },
  labels: {
    type: "Partial<ReactionsLabels>",
    description: "The words, for another language.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the counts. Default: the visitor's.",
  },
};

const item: PropDocs<ReactionItem> = {
  id: {
    type: "string",
    description: "One of the choices, or any other together with a symbol and a name. Required.",
  },
  count: {
    type: "number",
    description: "How many people chose it, the visitor included. Required.",
  },
  mine: {
    type: "boolean",
    default: "false",
    description: "Whether the visitor is one of them.",
  },
  people: {
    type: "readonly string[]",
    description:
      "Names of others who chose it. There may be fewer than the count: the rest is told as a number.",
  },
  symbol: { type: "ReactNode", description: "A character or a drawing." },
  name: { type: "string", description: "What it means, in a word." },
};

const button: PropDocs<ReactionButtonOwnProps> = {
  symbol: { type: "ReactNode", description: "A character or a drawing. Required." },
  name: {
    type: "string",
    description: "What it means. Screen readers read this and the count. Required.",
  },
  count: {
    type: "number",
    description: "How many people chose it, the visitor included. Over 999 it is short. Required.",
  },
  pressed: { type: "boolean", default: "false", description: "Whether the visitor chose it." },
  onPressedChange: {
    type: "(pressed: boolean) => void",
    description: "Called on a press. Change the count together with pressed.",
  },
  people: {
    type: "readonly string[]",
    description: "Names of others who chose it, on hover, on focus and after a long press.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "24 or 28px high." },
  variant: {
    type: '"pill" | "plain"',
    default: '"pill"',
    description: "A grey pill, or no box until it is the visitor's own.",
  },
  readOnly: { type: "boolean", default: "false", description: "Shows it without a button." },
  disabled: { type: "boolean", default: "false", description: "Dims it and takes it out of use." },
  labels: {
    type: "Partial<ReactionsLabels>",
    description: "The words, for another language: reaction and people.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the count. Default: the visitor's.",
  },
};

const add: PropDocs<ReactionAddOwnProps> = {
  choices: {
    type: "readonly { id; symbol; name }[]",
    default: "defaultReactions",
    description: "What to choose from.",
  },
  value: {
    type: "readonly string[]",
    default: "[]",
    description: "The ids that the visitor has chosen.",
  },
  onToggle: {
    type: "(choice: ReactionChoice, mine: boolean) => void",
    description: "Called with what was pressed, and whether it is the visitor's now.",
  },
  single: {
    type: "boolean",
    default: "false",
    description: "One reaction for each person.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "24 or 28px high." },
  variant: {
    type: '"pill" | "plain"',
    default: '"pill"',
    description: "As the reactions beside it.",
  },
  label: {
    type: "string",
    default: '"Add a reaction"',
    description: "Names the button and the picker.",
  },
  renderPicker: {
    type: "(choose: (choice) => void) => ReactNode",
    description: "Draws a picker of your own in the popover.",
  },
};

const labels: PropDocs<ReactionsLabels> = {
  add: {
    type: "string",
    default: '"Add a reaction"',
    description: "Names the button that opens the picker, and the picker.",
  },
  reaction: {
    type: "(reaction: { name; count }) => string",
    default: '"Love, 4"',
    description: "Names a reaction. The count comes as it is shown, such as 1.2K.",
  },
  people: {
    type: "(people: { mine; names; others }, format) => string",
    default: '"You, Ana Silva and 4 others"',
    description:
      "Says who chose a reaction. others is a number, and format writes it in the visitor's language.",
  },
  more: {
    type: "(count: number) => string",
    default: '"Show 3 more"',
    description: "Names the button that shows those beyond max.",
  },
  summary: {
    type: "(total: number, format) => string",
    default: '"12 reactions"',
    description: "Names the button of the summary. format writes the total as it is shown.",
  },
  failed: {
    type: "(name: string) => string",
    default: '"Love was not saved"',
    description: "What a screen reader says when a promise was rejected.",
  },
};

export default {
  kind: "component",
  id: "reactions",
  title: "Reactions",
  description: "Small reactions with counts below a message, a comment or a post.",
  category: "data-display",
  keywords: ["emoji reactions", "like button", "thumbs up", "comments", "chat", "emoji picker"],
  imports: ["Reactions"],
  usage: `export function PhotoReactions() {
  return (
    <Reactions
      label="Reactions to the photo"
      items={[
        { id: "love", count: 4, mine: true },
        { id: "wow", count: 1 },
      ]}
      onToggle={(id, mine) => fetch(\`/reactions/\${id}\`, { method: mine ? "PUT" : "DELETE" })}
    />
  );
}`,
  clientUsage: true,
  size: {
    limit: 5400,
    why: "The six drawings, the choice that shows before it is saved, the picker, the names and the summary are all in the one file.",
  },
  examples: ["reactions-comment", "reactions-single", "reactions-own-set", "reactions-summary"],
  exampleTitles: {
    "reactions-comment": "Below a comment",
    "reactions-single": "One for each person",
    "reactions-own-set": "Symbols of your own",
  },
  notes: [
    {
      id: "saving",
      title: "Saving",
      text: "A press counts at once. Return a promise from `onToggle`: when it is rejected, the count goes back and a screen reader says so. `fetch` doesn't reject for an error of the server, so check `ok` and throw. While a request runs, only the last of further presses is kept, so on, off and on again is one request.",
    },
    {
      id: "order",
      title: "The order stays",
      text: "The reactions stand in the order in which they came first, also when you sort `items` by count. One that falls to 0 stays while the pointer or the keyboard is in the row. Otherwise the next one would slide under the finger and get the press.",
    },
    {
      id: "characters",
      title: "Emoji look different everywhere",
      text: "Each system draws its own emoji, and screen readers name them in their own words. So a symbol is always hidden from them and its `name` is read. The six built-in ones are drawings and look the same everywhere. Import `defaultReactions` to add to them.",
    },
    {
      id: "own-picker",
      title: "A picker with all emoji",
      text: "The popover holds what `renderPicker` returns. Call `choose` with an id, a symbol and a name, and the reaction is there, before your data has it.",
      code: "<Reactions\n  renderPicker={(choose) => (\n    <EmojiPicker\n      onPick={(emoji) => choose({ id: emoji.id, symbol: emoji.native, name: emoji.name })}\n    />\n  )}\n  …\n/>",
    },
    {
      id: "read-only",
      title: "Names, when nobody can press",
      text: "A read-only reaction isn't a button, so its names show under a mouse only, and to screen readers. Where everybody should reach them, take the summary: it lists them in a popover.",
    },
  ],
  props: [
    {
      component: "Reactions",
      rows: reactions,
      inherits: {
        text: "className, ref and any other attribute of a div go to the element around them. For a layout of your own there are",
        label: "ReactionButton and ReactionAdd",
        href: "#reactionbutton-props",
      },
    },
    { component: "ReactionItem", rows: item },
    { component: "ReactionButton", rows: button },
    { component: "ReactionAdd", rows: add },
    { component: "ReactionsLabels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["pill", "plain", "summary"],
      size: ["sm", "md"],
      state: ["default", "mine", "read-only", "disabled"],
      add: ["off", "on"],
    },
    except: [
      {
        when: { variant: ["summary"], state: ["mine", "read-only", "disabled"] },
        why: "The summary can't be pressed, and doesn't mark the visitor's own.",
      },
      { when: { variant: ["summary"], add: ["on"] }, why: "The summary has no such button." },
      {
        when: { state: ["read-only"], add: ["on"] },
        why: "What can't be changed has no such button.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To each reaction and the button that adds one." },
    { keys: "Enter, Space", action: "Turns a reaction on or off, or opens the picker." },
    { keys: "Arrow keys", action: "In the picker: from one symbol to the next." },
    { keys: "Escape", action: "Closes the picker or the names." },
  ],
  accessibility:
    "A named group of toggle buttons. Each is called by its name and its count, Love, 4, and says whether it is pressed. Who chose it is its description. The picker is one tab stop and gives the focus back to its button. A new count isn't announced by itself, since the button is read with it; that a reaction wasn't saved is. The buttons are at least 24px high.",
  motion:
    "The symbol grows for a quarter of a second when it is chosen. With reduced motion it doesn't.",
  variables: [
    {
      name: "--glowyx-reactions-height",
      default: "1.75rem",
      description: "The height of a reaction.",
      part: "reaction-button",
    },
    {
      name: "--glowyx-reactions-gap",
      default: "0.375rem",
      description: "The space between two reactions.",
    },
    {
      name: "--glowyx-reactions-fill",
      type: "color",
      default: "var(--primary)",
      description: "The edge and the tint of a reaction of one's own.",
      part: "reaction-button",
    },
  ],
} as const satisfies Item;
