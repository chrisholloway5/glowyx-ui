import type { PromptSuggestionOwnProps, PromptSuggestionsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const listProps: PropDocs<PromptSuggestionsOwnProps> = {
  layout: {
    type: '"wrap" | "scroll" | "stack" | "grid"',
    default: '"wrap"',
    description:
      "Chips on as many lines as they need, chips on one line that scrolls sideways, full-width rows, or cards in one, two or four columns, by the list's own width.",
  },
  onSuggestionClick: {
    type: "(value: string, event: MouseEvent) => void",
    description:
      "Called with the value of the suggestion that was pressed. Send it, or put it into the prompt. A double click counts once.",
  },
  variant: {
    type: '"outline" | "soft"',
    default: '"outline"',
    description: "A border, or a quiet fill.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the text and the room around it. Chips are 32, 36 and 44px high.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Shows placeholders instead, while the suggestions are on their way.",
  },
  loadingCount: {
    type: "number",
    default: "3, in a grid 4",
    description: "How many placeholders.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes all of them out of use, as while an answer runs. They keep the focus.",
  },
  label: {
    type: "string",
    default: '"Suggestions"',
    description:
      "The name of the list, for screen readers. With a heading in sight, pass its id as aria-labelledby.",
  },
};

const suggestionProps: PropDocs<PromptSuggestionOwnProps> = {
  value: { type: "string", description: "What is asked: onSuggestionClick gets it." },
  children: { type: "ReactNode", default: "the value", description: "What is shown." },
  description: {
    type: "ReactNode",
    description: "A second line. Rows and cards have room for it; chips don't show it.",
  },
  icon: {
    type: "ReactNode",
    description: "An icon before the words. Screen readers pass over it.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes this one out of use." },
};

export default {
  kind: "component",
  id: "prompt-suggestions",
  title: "Prompt Suggestions",
  description:
    "Questions people can ask with one press, before the first message or after an answer.",
  category: "ai",
  keywords: [
    "conversation starters",
    "follow-up questions",
    "suggested prompts",
    "quick replies",
    "example prompts",
    "chips",
    "chat",
  ],
  imports: ["PromptSuggestion", "PromptSuggestions"],
  usage:
    'export function FollowUps() {\n  return (\n    <PromptSuggestions onSuggestionClick={(value) => console.log(value)}>\n      <PromptSuggestion value="Can I freeze it?" />\n      <PromptSuggestion value="What goes with it?" />\n    </PromptSuggestions>\n  );\n}',
  clientUsage: true,
  examples: [
    "prompt-suggestions-follow-ups",
    "prompt-suggestions-starters",
    "prompt-suggestions-scroll",
    "prompt-suggestions-fill-the-prompt",
    "prompt-suggestions-loading",
  ],
  exampleTitles: {
    "prompt-suggestions-follow-ups": "After an answer",
    "prompt-suggestions-starters": "Cards on an empty chat",
    "prompt-suggestions-scroll": "One row over the prompt",
    "prompt-suggestions-fill-the-prompt": "Fill the prompt instead of sending",
    "prompt-suggestions-loading": "While the next ones are on their way",
  },
  notes: [
    {
      id: "send-or-fill",
      title: "Send or fill",
      text: "What a press does is up to `onSuggestionClick`. Send the value where it is a whole question. Where people have to add something of their own, put it into the prompt with `usePromptInput().setText` and move the focus there. The value can say more than the words on the button.",
    },
    {
      id: "replace",
      title: "When others come",
      text: "Give each suggestion its text as `key`. If the one with the focus goes, the list takes the focus, so that Tab leads to the first of the new ones. With no suggestions and no `loading` the list draws nothing and can't keep the focus: move it to the prompt when the last ones go after a press.",
    },
    {
      id: "long",
      title: "Long questions",
      text: "A chip shows two lines and cuts the rest, which stands in its tooltip and in its name. Rows and cards show everything. A chip in a row that scrolls is never as wide as the row, so the next one shows.",
    },
    {
      id: "center",
      title: "In the middle",
      text: 'Chips begin at the start of the line. Under a centred heading, pass `className="justify-center-safe"`: a row that is too long still begins at its start, and all of it can be scrolled to.',
    },
  ],
  props: [
    {
      component: "PromptSuggestions",
      rows: listProps,
      inherits: { ...renderNote("div"), text: "Also takes any ul attribute. More on render in" },
    },
    {
      component: "PromptSuggestion",
      rows: suggestionProps,
      inherits: everyPropOf("button", "Base UI's Button"),
    },
  ],
  variants: {
    axes: {
      layout: ["wrap", "scroll", "stack", "grid"],
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft"],
      state: ["default", "loading"],
    },
    except: [
      {
        when: { state: ["loading"], variant: ["soft"] },
        why: "Placeholders look the same in both variants.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the next suggestion. A row that scrolls follows." },
    { keys: "Enter or Space", action: "Presses it." },
  ],
  accessibility:
    "A list with a name, and in it one button for each suggestion, named after all its words, a second line included. Icons are hidden. Nothing is announced when suggestions appear, since they are an offer and no result. While they load the list is aria-busy and the placeholders are hidden. With disabled on the list, the buttons can still be reached and say that they are out of use.",
  motion:
    "The suggestions fade in one after the other, all within 270 ms. With reduced motion they are there at once, and the placeholders don't pulse.",
  variables: [
    {
      name: "--glowyx-prompt-suggestions-radius",
      type: "radius",
      default: "min(calc(var(--radius) * 4), 1.125rem)",
      description: "The corner of a suggestion, in every `layout`.",
      part: ["prompt-suggestion", "skeleton"],
    },
    {
      name: "--glowyx-prompt-suggestions-gap",
      default: "0.5rem",
      description: "The space between two suggestions.",
    },
  ],
} as const satisfies Item;
