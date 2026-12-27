import type { ShowMoreChangeDetails, ShowMoreOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<ShowMoreOwnProps> = {
  children: { type: "ReactNode", description: "The text or the block." },
  lines: {
    type: "number",
    default: "4",
    description: "How many lines of text stay in sight. The last one ends in dots.",
  },
  height: {
    type: "number | string",
    description:
      "For anything but text: how much stays in sight, in px or as a CSS length. Takes the place of lines.",
  },
  open: {
    type: "boolean",
    description: "Whether all of it shows, when you hold that yourself.",
  },
  defaultOpen: { type: "boolean", default: "false", description: "Whether it begins open." },
  onOpenChange: {
    type: "(open: boolean, details: ShowMoreChangeDetails) => void",
    description: "Called when it opens or folds, with what made it do so.",
  },
  moreLabel: {
    type: "string",
    default: '"Show more"',
    description: "The button's words while it is folded.",
  },
  lessLabel: {
    type: "string | false",
    default: '"Show less"',
    description: "The button's words while it is open. With false it can't be folded again.",
  },
  hiddenLabel: {
    type: "string",
    description:
      'Words that only screen readers add to the button\'s own, such as "about Ana Silva".',
  },
  fade: {
    type: "boolean",
    default: "true with height, else false",
    description: "Lets the last lines in sight fade out, on any background.",
  },
  align: {
    type: '"start" | "center" | "end"',
    default: '"start"',
    description: "Where the button stands. In the centre it has an outline, and lies on the fade.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The size of the button." },
  tolerance: {
    type: "number",
    default: "1",
    description: "So many lines too many are simply shown: they aren't worth a button.",
  },
  button: {
    type: "ReactElement",
    description:
      "A button of your own. Without children it gets the words and the arrow. align and size are then its own affair.",
  },
};

const details: PropDocs<ShowMoreChangeDetails> = {
  reason: {
    type: '"trigger-press" | "focus" | "scroll"',
    description:
      "The button; something in the hidden part that took the focus; or the browser's search, a link to a place in it or a selection.",
  },
  event: { type: "Event", description: "The browser's own event." },
};

export default {
  kind: "component",
  id: "show-more",
  title: "Show More",
  description: "Folds a long text or block after some lines and opens it with a button.",
  category: "data-display",
  keywords: [
    "read more",
    "show less",
    "line clamp",
    "expand text",
    "truncate paragraph",
    "collapsible text",
    "fade out",
  ],
  imports: ["ShowMore"],
  usage: `<ShowMore lines={4}>
  <p>
    We stayed for four nights in May. The room looks over the harbour, and in the morning you hear the
    boats go out before the bakery opens. The path along the cliffs starts right behind the house.
  </p>
</ShowMore>`,
  examples: ["show-more-text", "show-more-block", "show-more-reviews", "show-more-own-button"],
  picture: { example: "show-more-reviews", press: false },
  exampleTitles: {
    "show-more-text": "A text of several paragraphs",
    "show-more-block": "A block cut at a height",
    "show-more-reviews": "Several, with names that differ",
    "show-more-own-button": "Your own button and state",
  },
  notes: [
    {
      id: "when",
      title: "When there is a button",
      text: "Only when something is hidden. It is measured once the page is there, and again when the width, the text, a font or a picture changes. A rest of one line is shown rather than hidden behind a button: `tolerance` says how much.",
    },
    {
      id: "server",
      title: "On a server",
      text: "A server can't know how many lines a text takes. It sends the text folded and keeps the button's place free, so that a long text doesn't move the page. For a text that turns out to fit, that place goes. Without a script, and on paper, all of the text is shown.",
    },
    {
      id: "names",
      title: "More than one on a page",
      text: 'Ten buttons called "Show more" can\'t be told apart in a screen reader\'s list of buttons. Give each its `hiddenLabel`, such as "of the review by Ana Silva".',
    },
    {
      id: "others",
      title: "Something else to fold",
      text: "For sections with a heading of their own take Collapsible or Accordion, for a row of tags or buttons Overflow List, and for one line Truncate.",
    },
  ],
  props: [
    {
      component: "ShowMore",
      rows: { ...props, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
    { component: "ShowMoreChangeDetails", rows: details },
  ],
  variants: {
    axes: {
      by: ["lines", "height"],
      fade: ["off", "on"],
      align: ["start", "center", "end"],
      size: ["sm", "md"],
      state: ["folded", "open", "fits"],
    },
    except: [
      {
        when: { state: ["fits"], fade: ["on"] },
        why: "A fade needs something that is hidden.",
      },
      {
        when: { state: ["fits"], align: ["center", "end"] },
        why: "There is no button to place when everything fits.",
      },
      {
        when: { state: ["fits"], size: ["sm"] },
        why: "There is no button when everything fits.",
      },
      {
        when: { state: ["fits"], by: ["height"] },
        why: "What fits looks the same, whichever way it is measured.",
      },
      {
        when: { state: ["open"], by: ["height"] },
        why: "What is open looks the same, whichever way it folds.",
      },
      {
        when: { state: ["open"], fade: ["on"] },
        why: "Nothing fades once it is open.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter / Space", action: "On the button: opens or folds the text. The focus stays." },
    { keys: "Tab", action: "Passes by the links and fields that are out of sight." },
  ],
  accessibility:
    "The button comes after the text and says whether it is open with `aria-expanded`. It stays the same button when its words change, and keeps the focus. Screen readers read the whole text, also while it is folded. What is hidden can't be reached with Tab. When it takes the focus some other way, or the browser's search finds something in it, it opens. Folding keeps the button where it is on the screen, so nobody is left far below. With `lessLabel={false}` the button goes, and the focus is put on the text.",
  motion: "It opens in 200 ms and folds at once. With reduced motion it opens at once too.",
} as const satisfies Item;
