import type { WaveTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const waveTextProps: PropDocs<WaveTextOwnProps> = {
  children: {
    type: "string | number | (string | number)[]",
    description: "The text: a string, a number, or a mix such as `Hello {name}`. No elements.",
  },
  motion: {
    type: '"rise" | "light" | "both"',
    default: '"both"',
    description:
      "What the wave does: letters rise, a crest of light passes over them, or both at once.",
  },
  height: {
    type: '"low" | "high"',
    default: '"low"',
    description:
      "How far letters rise: a pixel or two in a line of text, or almost three times as far, for a large, playful heading.",
  },
  colors: {
    type: "readonly string[]",
    default: "the theme's cobalt and coral",
    description:
      "Two colours of the light: around the crest, and on it. One colour does for both. The defaults are deepened to stay readable.",
  },
  duration: {
    type: "number",
    default: "2.4",
    description:
      "Seconds per cycle: the wave passes, then rests. A bigger number is slower, and 0 leaves the wave out.",
  },
  rest: {
    type: "number",
    default: "0.4",
    description: "The share of a cycle in which nothing moves, from 0 to 0.95.",
  },
  repeat: {
    type: 'number | "always"',
    default: '"always"',
    description: "How many waves pass, from when the text is first seen. 1 greets once.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description:
      "Lays the wave to rest until it is false again. Then it starts from the first letter.",
  },
};

export default {
  kind: "effect",
  id: "wave-text",
  title: "Wave Text",
  description: "A soft wave that runs through the letters, for waiting or for play.",
  category: "text-effects",
  keywords: [
    "bouncing letters",
    "wavy text",
    "loading text",
    "jumping text",
    "letter animation",
    "swell",
  ],
  imports: ["WaveText"],
  usage:
    'export function Status() {\n  return (\n    <p role="status">\n      <WaveText>Working on it</WaveText>\n    </p>\n  );\n}',
  notes: [
    {
      id: "or-shimmer-text",
      title: "This or Shimmer Text",
      text: "Shimmer Text sweeps a light over a line with anything in it, bold words and links too. Wave Text takes plain text, and moves the letters themselves.",
    },
    {
      id: "resting-colour",
      title: "The resting colour",
      text: 'It is the text colour, so `className="text-foreground"` changes it. Without Tailwind, set `color` in `style`.',
    },
    {
      id: "length",
      title: "Long and short text",
      text: "About five letters rise at a time, and a cycle takes the same time for two letters as for sixty. With more than sixty letters the wave goes from word to word. It is for a line and not for a paragraph.",
    },
    {
      id: "scripts",
      title: "Arabic, Hindi, Japanese",
      text: "Words whose letters hang together rise as one, and in Arabic and Hebrew the wave runs from right to left. In a line that mixes both directions the letters stay in their place, and only the light passes.",
    },
  ],
  examples: ["wave-text-loading", "wave-text-greeting", "wave-text-motions"],
  exampleTitles: {
    "wave-text-loading": "While something loads",
    "wave-text-greeting": "One high wave",
    "wave-text-motions": "Rise, light, or both",
  },
  props: [{ component: "WaveText", rows: waveTextProps, inherits: renderNote("span") }],
  panel: {
    controls: {
      WaveText: {
        duration: { range: [1, 6, 0.2] },
        rest: { range: [0, 0.9, 0.1] },
        repeat: false,
      },
    },
  },
  variants: {
    axes: { motion: ["rise", "light", "both"], height: ["low", "high"] },
    except: [
      {
        when: { motion: ["light"], height: ["high"] },
        why: "The light moves nothing, so it has no height.",
      },
    ],
  },
  accessibility:
    'Screen readers get the text once, as one sentence, and people can select and copy it. If it tells them that something is loading, put it in an element with `role="status"`. The default colours keep their contrast in light and dark mode. Check your own.',
  motion:
    "It stops off screen and when paused is set. With reduced motion or paused, every letter rests in its place and its colour. If it goes on for more than five seconds and nothing is loading, give people a button that sets paused.",
} as const satisfies Item;
