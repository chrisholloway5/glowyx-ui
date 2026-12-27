import type { UseMediaSessionOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseMediaSessionOptions> = {
  track: {
    type: "MediaSessionTrack | null",
    required: true,
    description:
      "What plays: `title`, and `artist`, `album` and `artwork` (`{ src, sizes, type }[]`) if you have them. `null` while there is nothing to play.",
  },
  playing: {
    type: "boolean",
    required: true,
    description: "Whether it plays now. Take it from the events of the sound and not from presses.",
  },
  position: { type: "number", default: "0", description: "Where it is, in seconds." },
  duration: {
    type: "number",
    description: "How long it is, in seconds. Leave it out for a live stream.",
  },
  rate: { type: "number", default: "1", description: "How fast it plays." },
  onPlay: { type: "() => void", description: "Called by the play button." },
  onPause: { type: "() => void", description: "Called by the pause button." },
  onNext: { type: "() => void", description: "Called by the button for the next one." },
  onPrevious: { type: "() => void", description: "Called by the button for the one before." },
  onSeek: {
    type: "(seconds: number) => void",
    description:
      "Called with a place in seconds, also for the buttons that go some seconds back and forward. Always between the beginning and the end.",
  },
  onStop: { type: "() => void", description: "Called by the stop button." },
  enabled: {
    type: "boolean",
    default: "true",
    description: "`false` leaves the lock screen to other players of the page.",
  },
};

export default {
  kind: "hook",
  id: "use-media-session",
  title: "useMediaSession",
  description: "Shows what plays on the lock screen, and lets its buttons drive your player.",
  category: "hooks",
  keywords: [
    "lock screen",
    "media keys",
    "now playing",
    "music",
    "podcast",
    "headset",
    "mediaSession",
  ],
  imports: ["useMediaSession"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Podcast() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useMediaSession({
    track: { title: "Episode 12", artist: "Harbour Talks" },
    playing,
    onPlay: () => audio.current?.play(),
    onPause: () => audio.current?.pause(),
  });

  return (
    <audio
      ref={audio}
      controls
      src="/episode-12.mp3"
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
    />
  );
}`,
  clientUsage: true,
  examples: ["use-media-session-basic", "use-media-session-live"],
  exampleTitles: {
    "use-media-session-basic": "Songs",
    "use-media-session-live": "A radio, without an end",
  },
  notes: [
    {
      id: "sound",
      title: "Only while something plays",
      text: "Browsers show it while an `<audio>` or a `<video>` of the page plays, and some leave out sounds of a few seconds. The hook plays nothing itself. Audio Player shows its own track already.",
    },
    {
      id: "buttons",
      title: "The buttons",
      text: "There is one for each function that you give. Which of them people see is up to their system: a phone may show the next song or ten seconds forward, not both.",
    },
    {
      id: "many",
      title: "Many players on a page",
      text: "There is one lock screen. It belongs to the player that began to play last, and when that goes, the one before gets it back. `enabled: false` keeps a player off it, such as one for short sounds.",
    },
  ],
  signature: "useMediaSession(options: UseMediaSessionOptions): void",
  parameters: {
    "options.track": options.track,
    "options.playing": options.playing,
    "options.position": options.position,
    "options.duration": options.duration,
    "options.rate": options.rate,
    "options.onPlay": options.onPlay,
    "options.onPause": options.onPause,
    "options.onNext": options.onNext,
    "options.onPrevious": options.onPrevious,
    "options.onSeek": options.onSeek,
    "options.onStop": options.onStop,
    "options.enabled": options.enabled,
  },
  returns: { type: "void", description: "Nothing. After unmounting the lock screen is empty." },
  accessibility:
    "It adds ways and replaces none: the page keeps its own buttons for the sound, each with a name.",
} as const satisfies Item;
