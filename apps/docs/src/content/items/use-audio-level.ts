import type { AudioLevel, UseAudioLevelOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseAudioLevelOptions> = {
  bands: {
    type: "number",
    default: "1",
    description:
      "Into how many bands bands() cuts the sound, from the low ones to the high ones, spread as the ear hears them between 80 and 8,000 Hz. At most 128.",
  },
  active: {
    type: "boolean",
    default: "true",
    description: "Whether to measure. While it is false the level is 0.",
  },
};

const rows: PropDocs<AudioLevel> = {
  get: {
    type: "() => number",
    description: "How loud it is now, from 0 to 1. Call it in an event or a frame, not in render.",
  },
  bands: {
    type: "() => readonly number[]",
    description: "How loud each band is now, from 0 to 1. With one band, the same as get().",
  },
  subscribe: {
    type: "(listener: (level: number, bands: readonly number[]) => void) => () => void",
    description:
      "Calls the listener with both, at once and then on every frame while there is sound to measure, without rendering. Returns the function that ends it.",
  },
};

export default {
  kind: "hook",
  id: "use-audio-level",
  title: "useAudioLevel",
  description: "Measures how loud a microphone or a player is, from 0 to 1, for drawing a voice.",
  category: "hooks",
  keywords: [
    "microphone level",
    "volume meter",
    "audio visualizer",
    "voice activity",
    "web audio",
    "analyser",
    "vu meter",
  ],
  imports: ["useAudioLevel"],
  usageImports: [{ from: "react", names: ["useEffect", "useRef"] }],
  usage:
    'export function Meter({ microphone }: { microphone: MediaStream | null }) {\n  const level = useAudioLevel(microphone);\n  const bar = useRef<HTMLDivElement>(null);\n\n  useEffect(\n    () => level.subscribe((loudness) => {\n      if (bar.current) bar.current.style.scale = loudness + " 1";\n    }),\n    [level],\n  );\n\n  return <div ref={bar} className="h-2 origin-left bg-primary" />;\n}',
  clientUsage: true,
  examples: ["use-audio-level-basic", "use-audio-level-player", "use-audio-level-check"],
  exampleTitles: {
    "use-audio-level-basic": "A bar that follows the microphone",
    "use-audio-level-player": "Bands of a player's sound",
    "use-audio-level-check": "Whether somebody can be heard",
  },
  notes: [
    {
      id: "microphone",
      title: "The microphone is yours",
      text: "The hook never asks for the microphone and never turns it off. Call `getUserMedia` when somebody presses a button, say what it is for, and stop the tracks when you are done, or the browser goes on showing that it listens. Browsers give out the microphone only on `https` pages and on `localhost`.",
      code: "for (const track of microphone.getTracks()) track.stop();",
    },
    {
      id: "first-press",
      title: "Nothing before the first press",
      text: "A browser lets a page work with sound only once somebody has pressed something on it. Until then the level is 0. It wakes by itself with the first press or key.",
    },
    {
      id: "other-sites",
      title: "Sound from another site",
      text: 'For a player, pass its ref. If its file comes from another site, the level stays 0 unless that site allows it: set `crossOrigin="anonymous"` on the player, and have the site send `Access-Control-Allow-Origin`. Set it before the first play. A player that has been measured once plays through the page\'s sound graph for good, so a later file without permission would be silent, and so would an address of your own that redirects to another site.',
      code: '<audio ref={player} src="https://cdn.example.com/episode.mp3" crossOrigin="anonymous" controls />',
    },
    {
      id: "own-graph",
      title: "With a sound graph of your own",
      text: "A browser connects a player to one graph only. If your app calls `createMediaElementSource` for it, the level stays 0. Measure a stream from your graph instead, from `createMediaStreamDestination`.",
    },
  ],
  signature:
    "useAudioLevel(source: AudioLevelSource | null | undefined, options?: UseAudioLevelOptions): AudioLevel",
  parameters: {
    source: {
      type: "MediaStream | RefObject<HTMLMediaElement | null> | null | undefined",
      description:
        "A stream from a microphone or a call, or the ref of an audio or video element. Several may measure the same one.",
    },
    "options.bands": options.bands,
    "options.active": options.active,
  },
  returns: {
    type: "AudioLevel",
    description:
      "The same object on every render. The level follows loudness in decibels, quick to rise and slow to fall. 0 on the server, without a source, and for a player that is paused, muted or turned down to nothing.",
    rows,
  },
  accessibility:
    "A level that only moves says nothing to a screen reader. Hide the drawing with `aria-hidden` and say in words whether the microphone is on, as the examples do.",
  motion:
    "The hook moves nothing. With reduced motion, draw bars and waves still: pass `active: false`, as the second example does. A small bar that shows that a microphone works may stay. It works only while there is sound to measure, and rests in a hidden tab.",
  size: {
    limit: 2_000,
    why: "It keeps one sound graph for the whole page, wakes it, and takes care never to silence a player.",
  },
} as const satisfies Item;
