import type { BarsLoaderOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { loaderColour, loaderRows, loaderStatus } from "../shared/loaders.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<BarsLoaderOwnProps> = {
  variant: {
    type: '"wave" | "center" | "fade" | "level"',
    default: '"wave"',
    description:
      "How the bars move: up from the ground, out from the middle, in strength alone, or unevenly like a song that plays.",
  },
  size: {
    type: '"xs" | "sm" | "md" | "lg"',
    default: '"md"',
    description: "12, 16, 24 or 40px high. It grows with the reader's text.",
  },
  count: {
    type: "number",
    default: "4",
    description:
      "How many bars there are, from 3 to 7. Any other number is brought back into that.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Lets the bars sink to a low rest, for a track that is paused.",
  },
  ...loaderRows,
};

export default {
  kind: "component",
  id: "bars-loader",
  title: "Bars Loader",
  description: "Upright bars that rise and fall while something loads or plays.",
  category: "feedback",
  keywords: ["loading bars", "equalizer", "now playing", "audio bars", "sound wave", "busy"],
  imports: ["BarsLoader"],
  usage: "export function Loading() {\n  return <BarsLoader />;\n}",
  examples: ["bars-loader-basic", "bars-loader-now-playing", "bars-loader-late"],
  exampleTitles: {
    "bars-loader-basic": "Four ways to move",
    "bars-loader-now-playing": "The song that plays",
    "bars-loader-late": "Only when it takes a while",
  },
  notes: [
    {
      id: "playing",
      title: "A mark for what plays",
      text: "`level` has a fixed pattern that looks like music. It doesn't listen to any sound: for that there is Waveform. Pass `paused` when the player is paused, and the bars sink to a quarter within 200 ms.",
      code: '<BarsLoader variant="level" size="sm" label="Playing" paused={paused} />',
    },
    loaderColour,
  ],
  props: [{ component: "BarsLoader", rows, inherits: renderNote("span") }],
  variants: {
    axes: {
      variant: ["wave", "center", "fade", "level"],
      size: ["xs", "sm", "md", "lg"],
      count: [3, 4, 5, 7],
      state: ["running", "paused"],
    },
  },
  accessibility: `${loaderStatus} For something that plays, say so in the label, or make the bars decorative when the row says it in words. Bars that move beside a text for as long as a song lasts need a way to stop them: the player's own pause button is one, through paused.`,
  motion:
    "A round takes one second, and in level each bar has its own. It is CSS on transform and opacity alone, so the page is never laid out again for it, and it goes on while the page's script is busy. With reduced motion the bars stand still at uneven heights.",
} as const satisfies Item;
