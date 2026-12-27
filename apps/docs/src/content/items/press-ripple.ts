import type { PressRippleOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const pressRippleProps: PropDocs<PressRippleOwnProps> = {
  color: {
    type: "string",
    default: '"currentColor"',
    description: "Colour of the light. By default it is that of the text it is put beside.",
  },
  intensity: {
    type: "number",
    default: "0.16",
    description: "How strong the light is, from 0 to 1.",
  },
  origin: {
    type: '"pointer" | "center"',
    default: '"pointer"',
    description:
      "Where a wave starts: under the pointer, or in the middle, which suits a round icon button.",
  },
  duration: {
    type: "number",
    default: "0.5",
    description:
      "Seconds a wave takes to cover the element, and to fade once the press is over. A long press holds it.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "Set false for presses that shouldn't be answered.",
  },
};

export default {
  kind: "effect",
  id: "press-ripple",
  title: "Press Ripple",
  description: "A soft wave of light from the point where something is pressed.",
  category: "interactive-effects",
  keywords: ["ripple", "tap feedback", "press effect", "touch feedback", "ink", "button effect"],
  imports: ["Button", "PressRipple"],
  usage: "<Button>\n  Save\n  <PressRipple />\n</Button>",
  notes: [
    {
      id: "where-it-goes",
      title: "Where it goes",
      text: "Put it last inside a button, a link, a card or a row, whether that is ours or your own. It fills its parent, takes on its corners and listens for its presses. The parent needs no class: if it has no `position`, it gets `relative` for as long as a wave is on view.",
    },
    {
      id: "buttons-inside",
      title: "Buttons inside",
      text: "In a card or a row that holds other buttons or links, a press on one of those sets nothing off, so give each a Press Ripple of its own if it should have one. A parent that is disabled, or a Button that is `loading`, shows none.",
    },
    {
      id: "colour",
      title: "Colour",
      text: 'The light has the colour of the text, so it is bright on a solid button and a shade on an outlined one. For one of the theme\'s colours, pass `color="var(--primary)"`.',
    },
  ],
  examples: [
    "press-ripple-buttons",
    "press-ripple-list-row",
    "press-ripple-icon-button",
    "press-ripple-card-link",
  ],
  picture: { example: "press-ripple-card-link", press: "Round the reservoir", after: 60 },
  exampleTitles: {
    "press-ripple-list-row": "Rows on a phone",
    "press-ripple-icon-button": "From the middle",
    "press-ripple-card-link": "A whole card as a link",
  },
  props: [{ component: "PressRipple", rows: pressRippleProps, inherits: renderNote("span") }],
  // It can't be seen until something is pressed, and no prop holds a wave still.
  variants: null,
  accessibility:
    "It is decoration: hidden from assistive tech, without a tab stop, and the click goes through it. Enter and Space set off a wave from the middle. Don't let it be the only sign of a press or of what came of it; Button has a pressed look of its own. In forced colours it isn't shown.",
  motion:
    "A wave grows while the element is pressed and fades once it is let go. It moves with transform and opacity, and there are never more than three at once. A finger that scrolls the page sets none off. When the visitor has asked their system for reduced motion, nothing grows: a flat tint fades in and out instead.",
} as const satisfies Item;
