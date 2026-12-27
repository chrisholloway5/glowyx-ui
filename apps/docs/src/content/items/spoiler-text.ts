import type { SpoilerTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const spoilerTextProps: PropDocs<SpoilerTextOwnProps> = {
  open: {
    type: "boolean",
    description: "Whether the words can be seen, when you hold it yourself.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether they can be seen at first.",
  },
  onOpenChange: {
    type: "(open: boolean, details: SpoilerTextOpenChangeDetails) => void",
    description:
      "Called when the reader uncovers the words or covers them again. `details.cancel()` leaves them as they are.",
  },
  variant: {
    type: '"dust" | "blur" | "bar"',
    default: '"dust"',
    description: "The cover: still grains, a soft blur, or a solid bar.",
  },
  label: {
    type: "string",
    default: '"Show hidden text"',
    description: "What a screen reader calls the cover. Say what is under it: `Show the ending`.",
  },
  hideAgain: {
    type: "boolean",
    default: "false",
    description: "Puts a small button behind the open words that covers them again.",
  },
  hideLabel: {
    type: "string",
    default: '"Hide text"',
    description: "The name of that button.",
  },
};

export default {
  kind: "effect",
  id: "spoiler-text",
  title: "Spoiler Text",
  description: "Covers a few words until the reader asks to see them.",
  category: "text-effects",
  keywords: [
    "hidden text",
    "reveal on click",
    "redacted",
    "blurred text",
    "censored",
    "quiz answer",
    "hide balance",
  ],
  imports: ["SpoilerText"],
  usage:
    'export function Review() {\n  return (\n    <p>\n      In the end <SpoilerText label="Show the ending">the lighthouse keeper did it</SpoilerText>.\n    </p>\n  );\n}',
  notes: [
    {
      id: "no-secrets",
      title: "Not for secrets",
      text: "It hides words from the eye and not from the page: anybody can read them in its source, and how long they are can be seen. A password or a key has no place in it. Load such a thing only when somebody asks for it.",
    },
    {
      id: "inside",
      title: "What goes inside",
      text: "Words, with bold ones, links or a small picture among them. While they are covered they can't be selected, found by a search in the page, or reached with the Tab key. With `blur` a very large text can still be guessed, so take `dust` or `bar` for a heading.",
    },
    {
      id: "no-script",
      title: "Without a script",
      text: "Where scripts are switched off the words are simply shown, since nobody could lift the cover. On paper they stay covered unless they are open.",
    },
  ],
  examples: ["spoiler-text-film", "spoiler-text-answers", "spoiler-text-balance"],
  exampleTitles: {
    "spoiler-text-film": "The end of a film",
    "spoiler-text-answers": "Answers of a quiz",
    "spoiler-text-balance": "An amount that can be covered again",
  },
  props: [{ component: "SpoilerText", rows: spoilerTextProps, inherits: renderNote("span") }],
  // It counts only at the start, so a switch would do nothing.
  panel: { controls: { SpoilerText: { defaultOpen: false } } },
  variants: {
    axes: {
      variant: ["dust", "blur", "bar"],
      state: ["covered", "open"],
      hideAgain: ["no", "yes"],
    },
    except: [
      {
        when: { state: ["covered"], hideAgain: ["yes"] },
        why: "The button that hides the words comes with them.",
      },
    ],
  },
  accessibility:
    "Covered, it is a button that is named by `label`, and a screen reader isn't told the words. A press, Enter or Space opens it. Then it is plain text with the focus on it, so it is what is read next. With `hideAgain` a button follows, which covers the words and gives the focus back to the cover. The cover wraps over lines like the words under it. In forced colours each variant is a bar.",
  motion:
    "The grains stand still. When it opens they blow away in a quarter of a second, towards the place that was pressed. With reduced motion the words are there at once.",
  variables: [
    {
      name: "--glowyx-spoiler-text-radius",
      type: "radius",
      default: "0.25em",
      description: "The corner of the cover.",
      part: ">span",
    },
  ],
} as const satisfies Item;
