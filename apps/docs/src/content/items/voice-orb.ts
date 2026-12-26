import type { VoiceOrbOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<VoiceOrbOwnProps> = {
  state: {
    type: '"idle" | "connecting" | "listening" | "thinking" | "speaking" | "muted"',
    default: '"idle"',
    description: "What the assistant is doing. One state turns into the next within 400 ms.",
  },
  source: {
    type: "MediaStream | RefObject<HTMLMediaElement | null> | null",
    description:
      "Whose loudness moves it while it listens or speaks: the stream of a microphone or a call, or a player in the page by its ref.",
  },
  level: {
    type: "number | (() => number)",
    description:
      "How loud it is, from 0 to 1, if you measure it yourself. A function is asked on every frame. Without this and source it moves by itself, in a calm rhythm.",
  },
  variant: {
    type: '"glow" | "ring" | "bars" | "dots"',
    default: '"glow"',
    description:
      "A glass sphere with lights in it, a line of light, five bars, or a round grid of points.",
  },
  size: {
    type: '"sm" | "md" | "lg" | "xl"',
    default: '"md"',
    description: "32, 72, 144 or 240px. A class such as size-24 gives another.",
  },
  colors: {
    type: "string[]",
    description:
      "Up to three colours. The last one repeats. By default they are the theme's lights.",
  },
  label: {
    type: "string",
    description:
      'Who speaks, such as "Assistant". It makes the orb an image whose name says the state too. Without it, it is decoration.',
  },
  stateLabel: {
    type: "(label: string, state: VoiceOrbState) => string",
    description: 'The whole name, from label and the state. Default "Assistant is listening".',
  },
  paused: { type: "boolean", default: "false", description: "Holds it still." },
  children: {
    type: "ReactNode",
    description: "An icon for the middle, such as a square in a button that stops the answer.",
  },
};

export default {
  kind: "component",
  id: "voice-orb",
  title: "Voice Orb",
  description:
    "Shows whether a voice assistant listens, thinks or speaks, and moves with the sound.",
  category: "ai",
  keywords: [
    "voice assistant",
    "ai orb",
    "audio visualizer",
    "voice mode",
    "speaking indicator",
    "listening",
  ],
  imports: ["VoiceOrb"],
  usage: '<VoiceOrb state="listening" label="Assistant" />',
  examples: [
    "voice-orb-states",
    "voice-orb-follows-your-voice",
    "voice-orb-in-a-button",
    "voice-orb-small",
  ],
  exampleTitles: {
    "voice-orb-states": "Six states",
    "voice-orb-in-a-button": "Press to interrupt",
    "voice-orb-small": "Beside a message",
  },
  notes: [
    {
      id: "sound",
      title: "What it moves with",
      text: "While it listens give it the microphone's stream, while it speaks the player of the answer. It never asks for the microphone and never turns it off: both are yours to do. If your voice service sends its own loudness, give that as `level`.",
      code: '<VoiceOrb\n  state={state}\n  source={state === "speaking" ? player : microphone}\n/>',
    },
    {
      id: "states",
      title: "How the states differ",
      text: "Not by colour alone: listening draws its lights inward with your voice, thinking sends them round, speaking sends them out and grows, connecting is small and pale, and muted is grey, still and has an icon. Still write the state in words nearby: nobody knows on the first visit what a moving light means.",
    },
    {
      id: "button",
      title: "As a button",
      text: "`render` makes it a button. Its `aria-label` then says what a press does, such as Interrupt, and `label` isn't needed.",
      code: '<VoiceOrb\n  state="speaking"\n  aria-label="Interrupt"\n  render={<button type="button" onClick={interrupt} />}\n/>',
    },
  ],
  props: [{ component: "VoiceOrb", rows: props, inherits: renderNote("span") }],
  variants: {
    axes: {
      variant: ["glow", "ring", "bars", "dots"],
      size: ["md", "sm", "lg", "xl"],
      state: ["idle", "connecting", "listening", "thinking", "speaking", "muted"],
    },
  },
  accessibility:
    'With label it is an image named, for example, "Assistant is listening"; without it screen readers pass over it. It doesn\'t announce a change: put the state in a line with role="status" beside it, where everybody can read it. In forced colours it is a circle with an icon for its state.',
  motion:
    "All orbs of a page share one frame loop. It writes to the page without rendering, and stops when they are out of sight or the tab is hidden. With reduced motion nothing moves, and an icon says the state.",
  size: {
    limit: 4100,
    why: "It is four drawings in six states, which all blend into each other and follow a sound.",
  },
  variables: [
    {
      name: "--glowyx-voice-orb-size",
      default: "4.5rem",
      description: "How large it is.",
    },
  ],
} as const satisfies Item;
