import type { MoodFaceIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const moodFaceIconProps: PropDocs<MoodFaceIconOwnProps> = {
  value: {
    type: "number",
    description:
      "How good the mood is, from min to max. Left out, or not a number, the face is neutral.",
  },
  min: {
    type: "number",
    default: "0",
    description:
      "The value of the unhappiest face. It may be the larger one, where less is better.",
  },
  max: { type: "number", default: "1", description: "The value of the happiest face." },
  look: {
    type: '"line" | "solid"',
    default: '"line"',
    description: "solid fills the face and cuts its mouth and eyes out of it.",
  },
  blink: {
    type: "boolean",
    default: "false",
    description:
      "Closes the eyes for a moment every six seconds or so. Only for a face that stands alone.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "mood-face-icon",
  title: "Mood Face Icon",
  description: "A face whose mouth follows a value from unhappy to happy.",
  category: "icons",
  keywords: ["smiley", "emotion", "feedback", "satisfaction", "rating", "happy", "sad"],
  imports: ["MoodFaceIcon"],
  usage:
    'export function Verdict({ stars }: { stars: number }) {\n  return (\n    <p className="flex items-center gap-2">\n      <MoodFaceIcon value={stars} min={1} max={5} />\n      {stars} of 5\n    </p>\n  );\n}',
  examples: [
    "mood-face-icon-basic",
    "mood-face-icon-slider",
    "mood-face-icon-rating",
    "mood-face-icon-averages",
    "mood-face-icon-blink",
  ],
  exampleTitles: {
    "mood-face-icon-averages": "Averages, as solid faces",
    "mood-face-icon-blink": "A face that blinks",
    "mood-face-icon-rating": "In a Rating",
    "mood-face-icon-slider": "Every step in between",
  },
  notes: [
    {
      id: "scale",
      title: "A scale of your own",
      text: "`value` goes from 0 to 1. For stars pass `min={1}` and `max={5}`, for a scale around zero `min={-2}` and `max={2}`. Where less is better, turn it round: pain from 0 to 10 is `min={10}` and `max={0}`. An average such as 4.6 has a face of its own too.",
      code: "<MoodFaceIcon value={average} min={1} max={5} />",
    },
    {
      id: "words",
      title: "Words beside it",
      text: "People read faces differently, and two that are near each other look alike at 16 px. Put the number or a word beside each. Colour is your choice: the face has that of the text around it.",
    },
    {
      id: "blinking",
      title: "Blinking",
      text: "`blink` is for one face that stands for somebody, such as an assistant or an empty page. Several faces would all blink at once and draw the eye all the time. A Pause Motion button doesn't reach it: pass `blink={!paused}`, with `paused` from `useMotionScope`.",
    },
  ],
  props: [{ component: "MoodFaceIcon", rows: moodFaceIconProps, inherits: svgNote }],
  variants: {
    axes: {
      mood: ["1", "2", "3", "4", "5"],
      look: ["line", "solid"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
    except: [],
  },
  accessibility:
    'Hidden from screen readers, so put the mood in words or as a number beside it. Where it stands alone, say it in label: "Very good". Mouth and eyes both change, so it needs no colour.',
  motion:
    "The mouth and the eyes bend to the new mood in 250 ms. Older browsers that can't move the line of a path show the new face at once. With blink the eyes close for a fifth of a second every 6.4 seconds. With reduced motion every change is there at once, and nothing blinks.",
} as const satisfies Item;
