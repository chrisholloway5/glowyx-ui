import type { TiltCardOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const tiltCardProps: PropDocs<TiltCardOwnProps> = {
  tilt: {
    type: "number",
    default: "6",
    description:
      "The furthest it turns, in degrees, from 0 to 20. A card larger than about 340 by 220 pixels turns less.",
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
      text: "Keep `tilt` at 12 or less. A wide or a tall card turns less by itself, so that its ends move no further than a small one's. In a panel that scrolls, leave 8 pixels of padding around the card, and 16 at a `tilt` of 12: its raised edge brings scrollbars where there is no room.",
    },
    {
      id: "background-and-pictures",
      title: "Background and pictures",
      text: "Any solid background works: the light shows through it. Without Tailwind, set it in `style`. On `--muted`, `--secondary` or `--accent`, put no link or error text: it can fall below 4.5:1 where the light crosses it. A picture that fills the card hides the light except at the edge. To round it, round the picture itself, because `overflow-hidden` on the card cuts off the bright edge and the shadow.",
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
  picture: { hover: "Team" },
  variants: null,
  accessibility:
    "Tilt Card is a Card, and screen readers and the keyboard use it as one. The light stays behind the words: on the card's own background, the default colours leave muted, link and error text at 4.5:1 or more, in light and dark mode. Touch leaves it flat.",
  motion:
    "One transform turns the card and one gradient slides the light, only while the pointer is over it. With reduced motion the card stays flat and the light fades in.",
  variables: [
    {
      name: "--glowyx-tilt-card-shadow",
      type: "shadow",
      default: "0 18px 36px -18px oklch(0 0 0 / calc(0.3 + 0.7 * var(--glow-dark, 0)))",
      description: "The shadow below the card while it tilts.",
      part: "card>span",
    },
  ],
} as const satisfies Item;
