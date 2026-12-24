import type { TiltCardOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const tiltCardProps: PropDocs<TiltCardOwnProps> = {
  tilt: {
    type: "number",
    default: "6",
    description: "The furthest it turns, in degrees, from 0 to 20.",
  },
  glare: {
    type: "boolean",
    default: "true",
    description: "Shows the light. Without it the card still turns, over the same shadow.",
  },
  colors: {
    type: "readonly string[]",
    default: "the theme's glows",
    description:
      "Three colours: the light's body, then the two halves of its bright edge. With fewer, the last one repeats.",
  },
};

export default {
  kind: "effect",
  id: "tilt-card",
  title: "Tilt Card",
  description: "A card that turns towards the pointer while a blade of light slides through it.",
  category: "interactive-effects",
  keywords: ["3D card", "hover card effect", "parallax card", "glare", "perspective", "pricing"],
  imports: ["CardContent", "CardHeader", "CardTitle", "TiltCard"],
  usage:
    "<TiltCard>\n  <CardHeader>\n    <CardTitle>Team plan</CardTitle>\n  </CardHeader>\n  <CardContent>Everything in Solo, for up to ten people.</CardContent>\n</TiltCard>",
  notes: [
    {
      id: "parts",
      title: "The parts inside",
      text: "What goes inside is what goes inside Card: `CardHeader`, `CardContent` and `CardFooter`. If you copy the source, add Card as well, or keep the one you have.",
    },
    {
      id: "how-far-to-tilt",
      title: "How far to tilt",
      text: "Keep `tilt` at 12 or less, and at 2 on a card wider than about 600 pixels: its ends travel further.",
    },
    {
      id: "background-and-pictures",
      title: "Background and pictures",
      text: "Any solid background works: the light shows through it. Without Tailwind, set it in `style`. A picture that fills the card hides the light except at the edge. To round it, round the picture itself, because `overflow-hidden` on the card cuts off the bright edge and the shadow.",
    },
    {
      id: "whole-card-link",
      title: "The whole card as a link",
      text: "Make the card the link with `render`, and don't put it inside one. Add `focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring`, so the keyboard shows where it is.",
    },
  ],
  examples: ["tilt-card-pricing-card", "tilt-card-whole-card-as-a-link"],
  props: [{ component: "TiltCard", rows: tiltCardProps, inherits: renderNote("div") }],
  // At rest every combination of its props looks like a Card, so there are no looks to list.
  variants: null,
  accessibility:
    "Tilt Card is a Card, and screen readers and the keyboard use it as one. The light stays behind the words: the default colours keep 4.5:1 in light and dark mode. Touch leaves it flat.",
  motion:
    "One transform turns the card and one gradient slides the light, only while the pointer is over it. With reduced motion the card stays flat and the light fades in.",
} as const satisfies Item;
