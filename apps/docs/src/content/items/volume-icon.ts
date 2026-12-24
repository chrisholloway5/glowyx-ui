import type { VolumeIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const volumeIconProps: PropDocs<VolumeIconOwnProps> = {
  level: {
    type: "number",
    default: "1",
    description:
      "The volume, from 0 to 1. At 0 there is no wave, up to a half one, above it both. Bars come at 0, a third and two thirds. A value that is no number counts as 0.",
  },
  muted: {
    type: "boolean",
    default: "false",
    description: "Shows a cross in place of the waves, whatever the level.",
  },
  kind: {
    type: '"waves" | "bars"',
    default: '"waves"',
    description: "What stands beside the speaker: two waves or three rising bars.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "volume-icon",
  title: "Volume Icon",
  description: "A speaker whose waves follow the volume.",
  category: "icons",
  keywords: ["speaker", "sound", "mute", "audio", "loudness", "player"],
  imports: ["VolumeIcon"],
  usage:
    'export function Volume({ percent }: { percent: number }) {\n  return (\n    <p className="flex items-center gap-2">\n      <VolumeIcon level={percent / 100} />\n      {percent}%\n    </p>\n  );\n}',
  examples: ["volume-icon-basic", "volume-icon-slider", "volume-icon-bars"],
  notes: [
    {
      id: "muted",
      title: "Muted isn't a volume of 0",
      text: "Keep the two apart: pass `muted` and leave `level` as it is. After unmuting, the waves are the ones from before.",
    },
    {
      id: "border",
      title: "No flicker at a border",
      text: "The second wave comes just above a half and goes just below it. So the icon rests while a slider does, even when its value trembles.",
    },
  ],
  props: [{ component: "VolumeIcon", rows: volumeIconProps, inherits: svgNote }],
  variants: {
    axes: {
      level: ["none", "low", "high", "muted"],
      kind: ["waves", "bars"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
    except: [
      {
        when: { level: ["none", "muted"], kind: ["bars"] },
        why: "Without a wave or a bar beside it the speaker is the same.",
      },
    ],
  },
  accessibility:
    "Hidden from screen readers: the slider says its value, and the mute button has `aria-pressed`. The speaker opens to the right in right-to-left text too, as in every player.",
  motion:
    "A wave grows out of the one inside it, and a bar out of its middle, in 150 ms. Nothing plays when the page opens. With reduced motion they come and go at once.",
} as const satisfies Item;
