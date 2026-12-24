import type {
  EyeToggleIconOwnProps,
  MicToggleIconOwnProps,
  SlashToggleIconOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { onRow, stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const slashToggleIconProps: PropDocs<SlashToggleIconOwnProps> = {
  on: onRow("The thing is on, so the icon isn't struck through."),
  invert: {
    type: "boolean",
    default: "false",
    description:
      'For a button that says the opposite, such as "Mute": the icon is struck through while the button is pressed. It changes nothing when on is set.',
  },
  ...stateIconRows,
};

const eyeToggleIconProps: PropDocs<EyeToggleIconOwnProps> = {
  lid: {
    type: "boolean",
    default: "false",
    description: "Closes the eye to a lid with lashes instead of striking it through.",
  },
  ...slashToggleIconProps,
};

const micToggleIconProps: PropDocs<MicToggleIconOwnProps> = {
  level: {
    type: "number",
    description:
      "How loud the voice is, from 0 to 1. The microphone fills with it while it is on. Left out, it stays empty. A value that is no number counts as 0.",
  },
  ...slashToggleIconProps,
};

export default {
  kind: "icon",
  id: "slash-toggle-icons",
  title: "Slash Toggle Icons",
  description: "Eye, microphone, camera, bell and others that are struck through when off.",
  category: "icons",
  keywords: ["mute", "microphone", "camera", "show password", "eye", "bell", "speaker", "slash"],
  imports: ["EyeToggleIcon", "Toggle"],
  usage:
    'export function ShowPassword() {\n  return (\n    <Toggle size="icon" aria-label="Show password">\n      <EyeToggleIcon />\n    </Toggle>\n  );\n}',
  examples: [
    "slash-toggle-icons-basic",
    "slash-toggle-icons-password",
    "slash-toggle-icons-call-bar",
    "slash-toggle-icons-speaking",
  ],
  notes: [
    {
      id: "on",
      title: "What on means",
      text: 'The icon shows how things are, not what a press will do: a struck-through microphone is off. A button named "Microphone" is pressed while it is on, and the icon follows it. A button named "Mute" is pressed while the microphone is off: give its icon `invert`.',
      code: '<Toggle aria-label="Mute" size="icon">\n  <MicToggleIcon invert />\n</Toggle>',
    },
    {
      id: "level",
      title: "The loudness of a voice",
      text: "`level` takes a number from 0 to 1 as often as you like. An AnalyserNode of the Web Audio API gives one: read its samples in each frame, and take the root of their mean square. Voices are quiet on that scale, so multiply by three or four.",
      code: "analyser.getFloatTimeDomainData(samples);\nconst power = samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length;\nsetLevel(Math.min(1, Math.sqrt(power) * 4));",
    },
  ],
  props: [
    { component: "EyeToggleIcon", rows: eyeToggleIconProps, inherits: svgNote },
    { component: "MicToggleIcon", rows: micToggleIconProps, inherits: svgNote },
    { component: "CameraToggleIcon", rows: slashToggleIconProps, inherits: svgNote },
    { component: "BellToggleIcon", rows: slashToggleIconProps, inherits: svgNote },
    { component: "SpeakerToggleIcon", rows: slashToggleIconProps, inherits: svgNote },
    { component: "ScreenShareToggleIcon", rows: slashToggleIconProps, inherits: svgNote },
    { component: "LocationToggleIcon", rows: slashToggleIconProps, inherits: svgNote },
    { component: "CaptionsToggleIcon", rows: slashToggleIconProps, inherits: svgNote },
  ],
  variants: {
    axes: {
      icon: ["eye", "mic", "camera", "bell", "speaker", "screen-share", "location", "captions"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      state: ["on", "off"],
    },
  },
  accessibility:
    'Hidden from screen readers: the button says it, "Show password" or "Mute" with `aria-pressed`. The line is a difference in shape, so nobody has to see a colour. It leans the same way in right-to-left text. The loudness isn\'t said aloud.',
  motion:
    "The line draws itself in 180 ms and runs back when the thing comes on. The bell swings once when it comes on. It is CSS alone, so nothing plays when the page opens. With reduced motion the change is instant.",
  size: { limit: 2_200, why: "Eight drawings share the line and its gap, so they are one file." },
} as const satisfies Item;
