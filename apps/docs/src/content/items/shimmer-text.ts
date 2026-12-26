import type { ShimmerTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const shimmerTextProps: PropDocs<ShimmerTextOwnProps> = {
  colors: {
    type: "readonly string[]",
    default: "the theme's cobalt and coral",
    description:
      "Two colours: the body of the light, and its front edge. One colour does for both. The defaults are deepened to stay readable.",
  },
  duration: {
    type: "number",
    default: "3.2",
    description:
      "Seconds per cycle: the light crosses, then rests. A bigger number is slower, and 0 leaves the light out.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Puts the light out until it is false again. Then it starts from the beginning.",
  },
};

export default {
  kind: "effect",
  id: "shimmer-text",
  title: "Shimmer Text",
  description: "Muted text with a light that crosses it, rests, and crosses again.",
  category: "text-effects",
  keywords: ["shiny text", "loading text", "thinking", "status", "shine", "text shimmer", "sheen"],
  imports: ["ShimmerText"],
  usage:
    'export function Status() {\n  return (\n    <p role="status">\n      <ShimmerText>Working on it</ShimmerText>\n    </p>\n  );\n}',
  notes: [
    {
      id: "resting-colour",
      title: "The resting colour",
      text: 'It is the text colour, so `className="text-foreground"` changes it. Without Tailwind, set `color` in `style`.',
    },
    {
      id: "small-text",
      title: "Small text",
      text: 'Below about 16 pixels, one or two coral letters can look like an error. Give a small status line one colour: `colors={["var(--primary)"]}`.',
    },
    {
      id: "emoji",
      title: "Emoji",
      text: "Keep emoji outside the component: inside it they lose their colours and show as a flat shape.",
    },
    {
      id: "inside",
      title: "Elements inside it",
      text: 'Bold words, links and other plain inline elements are lit with the rest. Kbd, Badge and our other components keep their own colours. The words disappear in an element of your own that has a background, and in Safari also in an inline-block or inline-flex one. Give such an element `style={{ WebkitTextFillColor: "currentColor" }}`.',
    },
    {
      id: "long-text",
      title: "Long text",
      text: "It is for a line or a heading. In a block made with `render` that has more than about ten lines, a few letters stay lit while the light rests.",
    },
    {
      id: "cut-off",
      title: "A line that is cut off",
      text: "Put `truncate` on Shimmer Text itself, with `render={<p />}`. On an element around it, Firefox paints letters under the three dots. On Shimmer Text itself, Firefox cuts the line cleanly but shows no dots.",
    },
  ],
  examples: ["shimmer-text-working-on-it", "shimmer-text-your-own-light"],
  props: [{ component: "ShimmerText", rows: shimmerTextProps, inherits: renderNote("span") }],
  // Its props take any colour and pace, so there are no looks to list.
  variants: null,
  accessibility:
    'It is ordinary text. If it tells people that something is loading, put it in an element with role="status". The default colours keep their contrast in light and dark mode. Check your own.',
  motion:
    "It stops off screen and when paused is set. With reduced motion or paused, the light is out and the text rests in its own colour. If it stays for more than five seconds, give people a button that sets paused, or take it away when the work is done.",
  variables: [
    {
      name: "--glowyx-shimmer-text-duration",
      type: "time",
      default: "3.2s",
      description:
        "How long a cycle takes, in which the light crosses and rests; the duration prop comes before it.",
      part: ">span",
    },
  ],
} as const satisfies Item;
