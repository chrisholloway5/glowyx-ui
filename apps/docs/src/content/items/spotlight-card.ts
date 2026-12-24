import type { SpotlightCardOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const spotlightCardProps: PropDocs<SpotlightCardOwnProps> = {
  colors: {
    type: "readonly string[]",
    default: "the theme's glows",
    description:
      "Three colours hidden in the card, from its top left to its bottom right. With fewer, the last one repeats.",
  },
  size: {
    type: "number",
    default: "220",
    description:
      "Radius of the light, in pixels, from 1 to 1000. The card also lights up from this far outside it.",
  },
  intensity: {
    type: "number",
    default: "0.14, and 0.1 in dark mode",
    description:
      "How much light the surface lets through, from 0 to 1. The edge always gets all of it. A number you give counts in both modes.",
  },
};

export default {
  kind: "effect",
  id: "spotlight-card",
  title: "Spotlight Card",
  description: "A card with colour hidden in it, which the pointer lights up.",
  category: "interactive-effects",
  keywords: ["hover card effect", "glow card", "cursor glow", "feature cards", "border glow"],
  imports: ["CardContent", "CardHeader", "CardTitle", "SpotlightCard"],
  usage:
    'export function Features() {\n  return (\n    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>\n      <SpotlightCard>\n        <CardHeader>\n          <CardTitle render={<h2 />}>Fast</CardTitle>\n        </CardHeader>\n        <CardContent>Pages arrive ready to read.</CardContent>\n      </SpotlightCard>\n      <SpotlightCard>\n        <CardHeader>\n          <CardTitle render={<h2 />}>Yours</CardTitle>\n        </CardHeader>\n        <CardContent>Copy the source and change it.</CardContent>\n      </SpotlightCard>\n    </div>\n  );\n}',
  notes: [
    {
      id: "how-strong",
      title: "How strong",
      text: "Keep `intensity` at 0.2 or less under muted text, and leave it at its default under coloured text such as an error. A card of pictures can take 0.4.",
    },
    {
      id: "background-and-pictures",
      title: "Background and pictures",
      text: "Any solid background works: the light shows through it. Without Tailwind, set it in `style`. On `--muted`, `--secondary` or `--accent`, leave `intensity` at its default, and put no error text there: it falls below 4.5:1 when it is lit. A picture that fills the card hides the light except at the edge, and `overflow-hidden` on the card cuts that edge off, so round the picture itself.",
    },
    {
      id: "whole-card-link",
      title: "The whole card as a link",
      text: 'Pass `render={<a href="…" />}`. The light then sits in the middle of the card while the link has the focus. For the focus ring that Button has, add `className="focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"`.',
    },
    {
      id: "scaled-parent",
      title: "In a scaled parent",
      text: "Inside a parent with `transform: scale()` the light isn't under the pointer, because it is placed in the page's own pixels. Use Card there.",
    },
    {
      id: "many-cards",
      title: "Many cards",
      text: "Only the cards near the pointer are drawn again. With more than about 50 on one page, put a single Spotlight Card around them all instead.",
    },
  ],
  examples: ["spotlight-card-feature-row", "spotlight-card-one-colour"],
  props: [{ component: "SpotlightCard", rows: spotlightCardProps, inherits: renderNote("div") }],
  // Its props take any colour, radius and strength, so there are no looks to list.
  picture: { hover: "Accessible" },
  variants: null,
  accessibility:
    "Spotlight Card is a Card, and the light is hidden from screen readers. Tabbing to a control inside lights it as hovering does, and the control keeps its own focus ring. On a touch screen it stays a plain card, but for a text field in it that has the focus. On the card's own background, muted and error text keep 4.5:1 in the brightest spot. With a higher intensity error text may not, and above 0.2 muted text doesn't either.",
  motion:
    "The light is repainted only while the pointer moves nearby. With reduced motion it stays at the top of the card and fades in.",
} as const satisfies Item;
