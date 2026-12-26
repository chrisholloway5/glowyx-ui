import type {
  MediaButtonOwnProps,
  MediaControlsOwnProps,
  MediaElementOwnProps,
  MediaPlayerOwnProps,
  MediaSeekByOwnProps,
  MediaSeekOwnProps,
  MediaTimeOwnProps,
  MediaVolumeOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const player: PropDocs<MediaPlayerOwnProps> = {
  label: {
    type: "string",
    description: 'What is played, such as "The harbour in winter". Required: it names the player.',
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the buttons: 32, 40 or 44px.",
  },
  surface: {
    type: '"over-video" | "card"',
    default: '"over-video"',
    description:
      "Where the parts stand: on the picture, light on a dark ground in both modes, or on a card in the page's own colours.",
  },
  shortcuts: {
    type: "boolean",
    default: "true",
    description:
      "Whether the keys below work while the focus is in the player. The seek bar's own keys always do.",
  },
  group: {
    type: "string",
    description: "A name that several players share: when one starts, the others pause.",
  },
  storageKey: {
    type: "string",
    description:
      "Keeps the volume and the speed under this name in the browser. It doesn't keep whether the sound is off.",
  },
  chapters: {
    type: "{ start: number; text: string }[]",
    description:
      "The named parts of the recording, for the seek bar and the title. What parseVtt reads from a file of chapters fits.",
  },
  duration: {
    type: "number",
    description:
      "The length in seconds, if you know it, so that it shows before the file is loaded.",
  },
  store: {
    type: "MediaStore",
    description: "A store of your own from createMediaStore, for buttons elsewhere on the page.",
  },
  labels: {
    type: "Partial<MediaPlayerLabels>",
    description: "Your words in place of the English ones.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of times that are read aloud. Default the reader's own.",
  },
  onError: {
    type: '(kind: "network" | "decode" | "unsupported" | "aborted") => void',
    description: "Called when the recording can't be played, with the reason.",
  },
};

const element: PropDocs<MediaElementOwnProps> = {
  kind: {
    type: '"video" | "audio"',
    default: '"video"',
    description: "Which element it is.",
  },
  src: { type: "string", description: "The address of the file." },
  sources: {
    type: "{ src: string; type?: string; media?: string }[]",
    description:
      "The same recording in several formats: the browser takes the first it can play. A new list is loaded at once.",
  },
  tracks: {
    type: "{ src: string; kind?: string; srcLang?: string; label?: string; default?: boolean }[]",
    description:
      "Captions and other texts that go with it, as WebVTT files. The one with default shows from the start.",
  },
};

const controls: PropDocs<MediaControlsOwnProps> = {
  autoHide: {
    type: "number | false",
    default: "3",
    description:
      "After how many seconds without a movement the bar hides over a video that plays. It stays while it is in use, and false keeps it for good.",
  },
};

const seek: PropDocs<MediaSeekOwnProps> = {
  thumbnails: {
    type: "MediaCue[]",
    description: "Small pictures for the places on the bar, from parseVtt.",
  },
  thumbnailsUrl: {
    type: "string",
    description: "The address of the file they came from, where the pictures' own addresses start.",
  },
};

const seekBy: PropDocs<MediaSeekByOwnProps> = {
  seconds: {
    type: "number",
    default: "-10",
    description: "How far to go, in seconds. Below 0 it goes back.",
  },
};

const time: PropDocs<MediaTimeOwnProps> = {
  show: {
    type: '"both" | "current" | "duration" | "remaining"',
    default: '"both"',
    description: "Which time: where it is, the whole length, what is left, or the first two.",
  },
};

const volume: PropDocs<MediaVolumeOwnProps> = {
  slider: {
    type: "boolean",
    default: "true",
    description:
      "Whether a slider stands beside the button. It is left out in a narrow bar, and on an iPhone, where only the phone's own buttons change the volume.",
  },
};

const button: PropDocs<MediaButtonOwnProps> = {
  label: {
    type: "string",
    description: "What a press does: its name, and the words of its tooltip. Required.",
  },
  shortcut: {
    type: "string",
    description:
      'The key that does the same, such as "m", for the tooltip and for screen readers. It only says so: the key is yours to listen for.',
  },
  tooltip: {
    type: "boolean",
    default: "true",
    description: "Whether the label shows in a tooltip.",
  },
};

const buttonProps = {
  text: "It takes children for another icon, tooltip={false}, and the props of",
  label: "Button",
  href: "/docs/components/button/",
};

export default {
  kind: "component",
  id: "media-player",
  title: "Media Player",
  description: "The parts of a video or audio player, to put together in your own order.",
  category: "media",
  keywords: [
    "video player",
    "audio player",
    "podcast",
    "seek bar",
    "scrubber",
    "chapters",
    "live stream",
    "keyboard shortcuts",
  ],
  imports: [
    "MediaControls",
    "MediaElement",
    "MediaError",
    "MediaPlay",
    "MediaPlayer",
    "MediaSeek",
    "MediaSpinner",
    "MediaTime",
    "MediaVolume",
  ],
  usage: `<MediaPlayer label="The harbour in winter">
  <MediaElement src="/harbour.mp4" poster="/harbour.jpg" />
  <MediaSpinner />
  <MediaControls>
    <MediaSeek className="basis-full" />
    <MediaPlay />
    <MediaVolume />
    <MediaTime />
  </MediaControls>
  <MediaError />
</MediaPlayer>`,
  examples: [
    "media-player-own-video",
    "media-player-own-audio",
    "media-player-chapters",
    "media-player-streaming",
  ],
  exampleTitles: {
    "media-player-own-audio": "A sound on a card",
    "media-player-chapters": "Chapters",
    "media-player-streaming": "A live stream",
  },
  notes: [
    {
      id: "parts",
      title: "The parts",
      text: "MediaPlayer holds what the others share, and each may be left out. MediaElement is the file, MediaControls the bar that hides over a video, and in it stand MediaPlay, MediaSeekBy, MediaSeek, MediaTime, MediaTitle, MediaVolume and MediaFullscreen, in the order you write them. MediaSpinner turns while it waits for data and MediaError says why nothing plays. `basis-full` gives a part a row of its own.",
    },
    {
      id: "streaming-library",
      title: "With a streaming library",
      text: "`ref` on MediaElement is the video itself, so a library such as hls.js can take it. Live is found out by itself. Of a stream that keeps half a minute or more the seek bar goes back that far.",
      code: 'const video = useRef<HTMLMediaElement>(null);\n\nuseEffect(() => {\n  if (!video.current) return;\n  const hls = new Hls();\n  hls.loadSource("https://example.com/live.m3u8");\n  hls.attachMedia(video.current);\n  return () => hls.destroy();\n}, []);\n\n<MediaElement ref={video} />',
    },
    {
      id: "button-of-your-own",
      title: "A button of your own",
      text: "MediaButton has the player's size, and a tooltip that shows in full screen too. `useMediaPlayer` gives the store with everything the player can do, your labels and the `container`, which a menu needs to be seen in full screen.",
      code: 'function Slower() {\n  const { store } = useMediaPlayer();\n  return (\n    <MediaButton label="Half speed" onClick={() => store.actions.setRate(0.5)}>\n      <TurtleIcon aria-hidden="true" />\n    </MediaButton>\n  );\n}',
    },
    {
      id: "before-the-script",
      title: "Before the script runs",
      text: "The server's HTML has the browser's own controls, so the recording plays without JavaScript. The parts keep their room meanwhile, and take over once React is there.",
    },
    {
      id: "right-to-left",
      title: "Right to left",
      text: "The seek bar and the volume run the other way in a `DirectionProvider`. The arrows on the buttons and the clock don't turn: time runs forward in every script.",
    },
  ],
  props: [
    {
      component: "MediaPlayer",
      rows: player,
      inherits: {
        text: "Every other prop goes to the div. Its attributes are in",
        label: "MDN's page on div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
    {
      component: "MediaElement",
      rows: element,
      inherits: {
        text: "It also takes poster, muted, loop, autoPlay, crossOrigin and the others in",
        label: "MDN's page on video",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video",
      },
    },
    { component: "MediaControls", rows: controls },
    {
      component: "MediaSeek",
      rows: seek,
      inherits: {
        text: "The bar is built on",
        label: "Base UI's Slider",
        href: "https://base-ui.com/react/components/slider",
      },
    },
    { component: "MediaSeekBy", rows: seekBy, inherits: buttonProps },
    { component: "MediaTime", rows: time },
    { component: "MediaVolume", rows: volume },
    { component: "MediaButton", rows: button, inherits: buttonProps },
  ],
  variants: {
    axes: {
      surface: ["over-video", "card"],
      size: ["md", "sm", "lg"],
      state: ["paused", "playing", "waiting", "live", "error"],
    },
  },
  keyboard: [
    { keys: "K", action: "Plays or pauses. So does Space on the picture or the seek bar." },
    { keys: "J or L", action: "Goes back or forward by 10 seconds." },
    { keys: "M", action: "Turns the sound off or on." },
    { keys: "F", action: "Fills the screen with a video, or leaves it." },
    { keys: "Arrow keys on the seek bar", action: "Go 5 seconds." },
    {
      keys: "Page Up, Page Down or Shift + Arrow keys on the seek bar",
      action: "Go a tenth of the length.",
    },
    { keys: "Home or End on the seek bar", action: "Go to the start or the end." },
    {
      keys: "Escape while dragging",
      action: "Gives the drag up, and goes back to where it was.",
    },
  ],
  accessibility:
    "A video is a region and a sound a group, both with your label. The seek bar says its place in words, “1 minute 5 seconds of 4 minutes” with the chapter, and stays silent while it plays. The letters work only while the focus is in the player, never in a field or a menu, and the buttons name them. The bar doesn't hide while the focus shows in it or a pointer rests on it. A video with speech needs captions: hand them to tracks, one of them with default: true. They stand above the bar while it shows, but not in Firefox.",
  motion:
    "The bar fades in 200 ms, and the lines grow by 2px under the pointer. With reduced motion both happen at once.",
  size: {
    limit: 8000,
    why: "It is twelve parts and the state that they share. A player needs most of them.",
  },
  variables: [
    {
      name: "--glowyx-media-player-radius",
      type: "radius",
      default: "var(--glowyx-radius-media, calc(var(--radius) * 1.25))",
      description: "The corner of a film, and of the card round a sound.",
    },
    {
      name: "--glowyx-media-player-fill",
      type: "color",
      default: "var(--primary)",
      description: "The played part of the line.",
      part: "media-seek-played",
    },
  ],
} as const satisfies Item;
