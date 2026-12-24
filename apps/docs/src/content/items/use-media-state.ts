import type { MediaState } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<MediaState> = {
  paused: { type: "boolean", description: "Whether it stands still. Also true at the end." },
  ended: { type: "boolean", description: "Whether it has played to its end." },
  waiting: {
    type: "boolean",
    description: "Whether it should play but has had no data for 300 ms: time for a spinner.",
  },
  seeking: { type: "boolean", description: "Whether it is on its way to another time." },
  time: {
    type: "number",
    description:
      "Where it is, in seconds. Changes about four times a second: useMediaTime renders less often.",
  },
  duration: {
    type: "number | null",
    description: "Its length in seconds. null until it is known, and for a live stream.",
  },
  seekable: {
    type: "MediaRange | null",
    description: "Where one can go, as start and end in seconds. null until it is known.",
  },
  buffered: { type: "readonly MediaRange[]", description: "What has been loaded." },
  volume: { type: "number", description: "From 0 to 1." },
  muted: { type: "boolean", description: "Whether the sound is off, whatever the volume." },
  rate: { type: "number", description: "The speed. 1 is the usual one." },
  readyState: {
    type: "number",
    description: "The element's own readyState, from 0 (nothing) to 4 (plays through).",
  },
  live: { type: "boolean", description: "Whether it is a stream without an end." },
  error: {
    type: '"network" | "decode" | "unsupported" | "aborted" | null',
    description: "Why it can't be played. Also set when none of several <source> elements works.",
  },
  autoplayBlocked: {
    type: "boolean",
    description:
      "Whether the browser refused play() because nobody had pressed anything yet. false again once it plays.",
  },
  canSetVolume: {
    type: "boolean",
    description:
      "false on an iPhone, where only its own buttons change the volume. Leave out your slider then.",
  },
};

export default {
  kind: "hook",
  id: "use-media-state",
  title: "useMediaState",
  description: "Follows a video or audio element: playing, time, length, volume, speed, errors.",
  category: "hooks",
  keywords: ["video", "audio", "player", "play button", "playback speed", "buffering", "autoplay"],
  imports: ["Button", "createMediaStore", "useMediaState"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    'export function Episode() {\n  const [store] = useState(createMediaStore);\n  const paused = useMediaState(store, (state) => state.paused);\n\n  return (\n    <>\n      <audio ref={store.attach} src="/episode.mp3" />\n      <Button onClick={store.actions.toggle}>{paused ? "Play" : "Pause"}</Button>\n    </>\n  );\n}',
  clientUsage: true,
  examples: [
    "use-media-state-basic",
    "use-media-state-custom-button",
    "use-media-state-speed",
    "use-media-state-error",
  ],
  exampleTitles: {
    "use-media-state-basic": "A play button of your own",
    "use-media-state-custom-button": "A button elsewhere on the page",
    "use-media-state-speed": "Speed, and a step back",
    "use-media-state-error": "A file that can't be played",
  },
  notes: [
    {
      id: "store",
      title: "One store for each element",
      text: "`createMediaStore` follows one element, for any number of components. Make it with `useState(createMediaStore)` and hand it down, or outside your components when a button elsewhere needs it. Give `store.attach` to the element as its `ref`. A headset's button, the browser's own controls and other scripts change the same element, so your button is right after them too.",
    },
    {
      id: "actions",
      title: "What it can do",
      text: "`store.actions` has `play`, `pause`, `toggle`, `seek(time)`, `seekBy(seconds)`, `setVolume(volume)`, `setMuted(muted)`, `setRate(rate)` and `retry`. They never throw, and before the element is there they do nothing. `setVolume` above 0 also lifts the mute, the speed stays for the next file in the same element, and `retry` loads the file again after an error and goes on where it stopped.",
    },
    {
      id: "time",
      title: "The time, without many renders",
      text: "`useMediaTime(store)` gives the time in whole seconds, so it renders once a second. `every` sets other steps in seconds, and `0` follows as closely as the browser tells, about four times a second, for a bar that moves.",
      code: "const time = useMediaTime(store, { every: 0 });",
    },
    {
      id: "several",
      title: "Several answers at once",
      text: "The component renders only when what you select changes. A selector may return an object too: then what is in it is compared.",
      code: "const { paused, waiting } = useMediaState(store, ({ paused, waiting }) => ({ paused, waiting }));",
    },
    {
      id: "autoplay",
      title: "Starting without a press",
      text: "Most browsers refuse sound until somebody has pressed something on the page. Call `store.actions.play()` and look at `autoplayBlocked`: when it is true, show a play button. The `autoplay` attribute gives no sign when it is refused, so the hook can't know.",
    },
  ],
  signature:
    "useMediaState<T>(store: MediaStore, selector: (state: MediaState) => T): T\nuseMediaTime(store: MediaStore, options?: UseMediaTimeOptions): number\ncreateMediaStore(): MediaStore",
  parameters: {
    store: {
      type: "MediaStore",
      description: "From createMediaStore. The element gets its attach as ref.",
    },
    selector: {
      type: "(state: MediaState) => T",
      description: "Picks what the component shows. It may be a new function in every render.",
    },
    "options.every": {
      type: "number",
      default: "1",
      description: "For useMediaTime: in steps of how many seconds.",
    },
  },
  returns: {
    type: "T",
    description:
      "What the selector picked from the state below. On the server and until the element is there, it is paused at 0.",
    rows,
  },
  accessibility:
    "None of its own. Name your buttons by what they do now, Play or Pause, and don't announce the time as it goes on. What is spoken needs captions or a transcript.",
  size: {
    limit: 2100,
    why: "It holds the store for one element as well as the two hooks: every fact, every action, and what browsers do differently.",
  },
} as const satisfies Item;
