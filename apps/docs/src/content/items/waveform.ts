import type { LiveWaveformOwnProps, WaveformOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const look = {
  variant: {
    type: '"bars" | "mirror" | "line"',
    default: '"bars"',
    description:
      "Bars that stand on a line, bars that grow up and down from the middle, or an outline.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "How high it is: 24, 40 or 64px.",
  },
  barWidth: { type: "number", default: "2", description: "How wide a bar is, in pixels." },
  gap: {
    type: "number",
    default: "2",
    description: "The room between two bars, in pixels. As many bars are drawn as fit.",
  },
};

const waveform: PropDocs<WaveformOwnProps> = {
  peaks: {
    type: "number[] | null",
    description:
      "How loud it is from start to end, as numbers from 0 to 1, from audioPeaks or your server. While there are none it draws silence.",
  },
  value: {
    type: "number",
    description: "Where the recording is, in seconds. What was played has the primary colour.",
  },
  duration: {
    type: "number | null",
    description:
      "How long the recording is, in seconds. Without it nothing shows as played and nothing can be sought.",
  },
  onSeek: {
    type: "(time: number) => void",
    description:
      "Called with the place to go to, in seconds: at each key, and once at the end of a drag. With it the waveform is a slider; without it a picture that takes no focus.",
  },
  label: {
    type: "string",
    description:
      'What it shows, for a screen reader. Without one a picture is decoration, and a slider is called "Seek".',
  },
  ...look,
  regions: {
    type: "{ start: number; end: number; label?: string; color?: 1 | 2 | 3 | 4 | 5 }[]",
    description:
      "Parts of the recording, in seconds, with a tint and a name above. They shouldn't overlap. They need duration.",
  },
  ruler: {
    type: "boolean",
    default: "false",
    description: "Whether a line of times stands below.",
  },
  position: {
    type: "(time: string, duration: string, region?: string) => string",
    description:
      'What a screen reader says for a place. The times are in words already. Default "1 minute of 4 minutes, Questions".',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of times that are read aloud. Default the reader's own.",
  },
};

const live: PropDocs<LiveWaveformOwnProps> = {
  stream: {
    type: "MediaStream | RefObject<HTMLMediaElement | null> | null",
    description:
      "What to listen to: the stream of a microphone or a call, or a player in the page by its ref.",
  },
  level: {
    type: "number | (() => number)",
    description:
      "How loud it is, from 0 to 1, if you measure it yourself. A function is asked on every frame.",
  },
  active: {
    type: "boolean",
    default: "true",
    description: "Whether it goes on. While it doesn't, the drawing stands still.",
  },
  history: {
    type: "number",
    default: "5",
    description: "How many seconds of the past it shows.",
  },
  ...look,
};

export default {
  kind: "component",
  id: "waveform",
  title: "Waveform",
  description: "Draws a recording's loudness to seek in, or a voice while somebody speaks.",
  category: "media",
  keywords: [
    "audio waveform",
    "voice message",
    "podcast",
    "recorder",
    "microphone",
    "peaks",
    "soundwave",
    "visualizer",
  ],
  imports: ["Waveform"],
  usage:
    '<Waveform peaks={[0.2, 0.7, 1, 0.5, 0.3, 0.8, 0.4]} label="A voice message of 12 seconds" />',
  examples: ["waveform-player", "waveform-shapes", "waveform-regions", "waveform-live"],
  exampleTitles: {
    "waveform-player": "In a player",
    "waveform-shapes": "Three drawings",
    "waveform-regions": "The parts of a talk",
    "waveform-live": "A voice as it speaks",
  },
  notes: [
    {
      id: "peaks",
      title: "Where the numbers come from",
      text: "`audioPeaks` works them out from a file in the browser. It decodes the whole sound, so for anything longer than some minutes do that once, when it is uploaded, and store the list. 200 to 1,000 numbers are enough: it draws as many bars as fit, and each keeps the loudest of its group.",
      code: "const peaks = await audioPeaks(file, 400);",
    },
    {
      id: "height",
      title: "Its height",
      text: "`size` is the height of the drawing alone. The names of the regions and the ruler come on top of that, and their room is there from the start. A class such as `h-24` is the height of everything together, and the drawing takes what the others leave.",
    },
    {
      id: "live",
      title: "A voice as it speaks",
      text: "LiveWaveform draws what is said now, the newest at the end. It never asks for the microphone and never turns it off: both are yours to do, as in the example. It measures only while it is on the screen.",
    },
  ],
  props: [
    {
      component: "Waveform",
      rows: waveform,
      inherits: {
        text: "Every other prop goes to the div. Its attributes are in",
        label: "MDN's page on div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
    { component: "LiveWaveform", rows: live },
  ],
  variants: {
    axes: {
      variant: ["bars", "mirror", "line"],
      size: ["md", "sm", "lg"],
      state: ["picture", "playing", "empty", "live"],
    },
  },
  keyboard: [
    {
      keys: "Arrow keys",
      action: "Go 5 seconds, or a tenth of something shorter than 50 seconds.",
    },
    { keys: "Page Up, Page Down or Shift + Arrow keys", action: "Go a tenth of the length." },
    { keys: "Home or End", action: "Go to the start or the end." },
    { keys: "Escape while dragging", action: "Gives the drag up." },
  ],
  accessibility:
    "With onSeek it is a slider that says its place in words, with the region it is in, and stays silent while it plays. A right-to-left page needs DirectionProvider around it. Without onSeek it is a picture with your label, or decoration without one. LiveWaveform is always decoration: say in words that the microphone is on. In forced colours the played part has the highlight colour.",
  motion:
    "Only LiveWaveform moves, once per frame while it is on the screen, and it never renders for that. With reduced motion it is a level that changes four times a second.",
  exceptions: [
    {
      check: "reduced-motion",
      example: "variants",
      why: "The live ones hear a voice made up for the table, and a level has to follow what it hears: here four times a second and without sliding.",
    },
  ],
  size: {
    limit: 3800,
    why: "It is two components, one for a recording and one for a voice, that share their drawing.",
  },
  variables: [
    {
      name: "--glowyx-waveform-height",
      default: "2.5rem",
      description: "The height, unless the element around a Waveform has one.",
      part: ["waveform-picture", "live-waveform"],
    },
    {
      name: "--glowyx-waveform-marker-fill",
      type: "color",
      default: "var(--primary)",
      description: "The line at the place that is playing.",
      part: "waveform-thumb",
    },
  ],
} as const satisfies Item;
