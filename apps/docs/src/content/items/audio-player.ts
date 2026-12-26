import type { AudioPlayerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const player: PropDocs<AudioPlayerOwnProps> = {
  label: {
    type: "string",
    description:
      'What is played, such as "Morning Walk". Required: it is the title, and names the player.',
  },
  src: {
    type: "string",
    description: "The address of the file. Another one goes on playing if the last one did.",
  },
  sources: {
    type: "{ src: string; type?: string; media?: string }[]",
    description: "The same recording in several formats: the browser takes the first it can play.",
  },
  subtitle: { type: "string", description: "Who it is by, or which show it is from." },
  cover: {
    type: "{ src: string; alt: string }",
    description:
      "The picture beside the title. A bubble has none. Its alt may be empty when the title says it all.",
  },
  tint: {
    type: "boolean",
    default: "false",
    description: "Whether the player takes a wash of the cover's colour.",
  },
  layout: {
    type: '"row" | "card" | "bubble" | "bar"',
    default: '"row"',
    description:
      "A row for a list, a card with a large cover, a bubble for a chat, or a bar over the whole width at the foot of an app.",
  },
  seek: {
    type: '"bar" | "waveform"',
    default: '"bar", in a bubble "waveform"',
    description:
      "What one seeks with: a thin bar, or a drawing of how loud it is. The bar layout always has the thin one.",
  },
  peaks: {
    type: "number[] | null",
    description:
      "For the waveform: numbers from 0 to 1, from audioPeaks or your server. Without them it draws silence, and still seeks.",
  },
  speeds: {
    type: "number[]",
    default: "[1, 1.5, 2] in a card and a bubble, else []",
    description: "The speeds that a button goes round. With fewer than two there is no button.",
  },
  skip: {
    type: "number",
    description:
      "Adds two buttons that go back and forward by so many seconds. 15 is usual for speech.",
  },
  download: {
    type: "boolean | string",
    default: "false",
    description: "Adds a link that saves the file, under this name if you give one.",
  },
  onPrevious: {
    type: "() => void",
    description: "Adds a button to the one before. The system's media keys call it too.",
  },
  onNext: {
    type: "() => void",
    description: "Adds a button to the next one. The system's media keys call it too.",
  },
  onEnded: { type: "() => void", description: "Called when it has played to its end." },
  preload: {
    type: '"none" | "metadata" | "auto"',
    default: '"none" with a duration, else "metadata"',
    description: "What is loaded before somebody presses play.",
  },
  mediaRef: { type: "Ref<HTMLMediaElement>", description: "The audio element itself." },
  labels: {
    type: "Partial<AudioPlayerLabels>",
    description:
      "Your words in place of the English ones. Those of the play button are functions that get the title.",
  },
  children: {
    type: "ReactNode",
    description:
      "More buttons, at the end of the others. The parts of Media Player work in it, such as MediaVolume.",
  },
};

export default {
  kind: "component",
  id: "audio-player",
  title: "Audio Player",
  description: "Plays a song, an episode or a voice note, from one small row to a full card.",
  category: "media",
  keywords: [
    "music player",
    "podcast",
    "voice message",
    "sound",
    "now playing",
    "mini player",
    "waveform",
    "mp3",
  ],
  imports: ["AudioPlayer"],
  usage: `<AudioPlayer
  label="From nets to radios"
  subtitle="Harbour Radio, episode 12"
  src="/episode-12.mp3"
  duration={2712}
/>`,
  examples: [
    "audio-player-row",
    "audio-player-card",
    "audio-player-bubble",
    "audio-player-chapters",
    "audio-player-many",
    "audio-player-bar",
  ],
  exampleTitles: {
    "audio-player-card": "A song with its cover",
    "audio-player-bubble": "Voice messages",
    "audio-player-chapters": "A long talk",
    "audio-player-many": "A list of episodes",
    "audio-player-bar": "At the foot of an app",
  },
  notes: [
    {
      id: "requests",
      title: "No requests before play",
      text: "With a `duration` from your data nothing is asked for until somebody presses play, so a page with forty episodes makes no forty requests. Without one the browser reads the head of each file to learn its length.",
    },
    {
      id: "one-at-a-time",
      title: "One at a time",
      text: 'When one starts, the others pause: all are in the group "audio". Give another `group` to those that may sound together with them.',
    },
    {
      id: "across-pages",
      title: "Playing on between pages",
      text: "The sound stops when the player leaves the page. One that should go on belongs where your app doesn't take it away: in the layout around the pages, with what plays in a state up there. In Next.js that is `app/layout.tsx`. A player in a row then only says what to play.",
      code: 'export function AppLayout({ children }: { children: ReactNode }) {\n  const { song, next, previous } = useQueue();\n  return (\n    <>\n      {children}\n      {song && (\n        <AudioPlayer\n          layout="bar"\n          label={song.title}\n          src={song.src}\n          duration={song.length}\n          onNext={next}\n          onPrevious={previous}\n          onEnded={next}\n          className="sticky bottom-0"\n        />\n      )}\n    </>\n  );\n}',
    },
    {
      id: "own-recordings",
      title: "Recordings made in a browser",
      text: "Such a file often says that it has no end. The player then looks for the end once and shows the true length. With a `duration` it takes yours.",
    },
    {
      id: "bubble-colours",
      title: "The colours of a bubble",
      text: "All that is inside a bubble has the colour of its text, so it can take any ground: `bg-primary text-primary-foreground` for your own messages. In a bubble that is there already, take its own ground away with `bg-transparent p-0 text-inherit`.",
    },
    {
      id: "tint",
      title: "The cover's colour",
      text: "`tint` has to read the picture. One from another host needs that host's leave, by its CORS headers. Without it the cover shows all the same, and the player keeps the theme's colours.",
    },
    {
      id: "system-panel",
      title: "The system's media panel",
      text: "Once it plays, the lock screen and the media keys know the title, the subtitle and the cover, and reach `onPrevious` and `onNext`. When the player goes it takes that back, unless another one has it by then.",
    },
  ],
  props: [
    {
      component: "AudioPlayer",
      rows: player,
      inherits: {
        text: "It also takes size, group, duration, chapters, storageKey, store, shortcuts, locale and onError as",
        label: "Media Player",
        href: "/docs/components/media-player/",
      },
    },
  ],
  variants: {
    axes: {
      layout: ["row", "card", "bubble", "bar"],
      size: ["md", "sm", "lg"],
      seek: ["bar", "waveform"],
      state: ["paused", "playing", "waiting", "error"],
    },
    except: [
      {
        when: { layout: ["bar"], seek: ["waveform"] },
        why: "The bar has its seek bar on its edge, where a waveform has no room.",
      },
      {
        when: { state: ["error"], seek: ["waveform"] },
        why: "The reason stands in place of the waveform.",
      },
    ],
  },
  keyboard: [
    {
      keys: "K",
      action: "Plays or pauses while the focus is in the player. So does Space on the seek bar.",
    },
    { keys: "J or L", action: "Goes back or forward by 10 seconds." },
    { keys: "M", action: "Turns the sound off or on." },
    { keys: "Arrow keys on the seek bar or the waveform", action: "Go 5 seconds." },
    {
      keys: "Page Up, Page Down or Shift + Arrow keys there",
      action: "Go a tenth of the length.",
    },
    { keys: "Home or End there", action: "Go to the start or the end." },
  ],
  accessibility:
    "The player is a group named by its title. Only a bar, of which a page has one, is a region that people can jump to. The play button is “Play, Morning Walk”, so ten players in a list differ, and it stays the same button when it pauses, plays again or tries again, so the focus stays on it. The waveform is the same slider as the bar, and says its place in words. When a file can't be played, the reason is read out and stands where the seek bar was. In a bar narrower than 40rem only the cover, the title, the play button and the seek bar are left; the keys still work. A recording with speech needs a transcript: see Transcript.",
  motion:
    "The play icon turns into a pause icon, a tint fades in over 300 ms, and a ring turns while the player waits. With reduced motion it all changes at once, and the ring stands still.",
  size: {
    limit: 4600,
    why: "It is four finished layouts, the repair of recordings without a length, and the system's media panel.",
  },
  variables: [
    {
      name: "--glowyx-audio-player-radius",
      type: "radius",
      default: "1.75rem",
      description: "The corner of a player that looks like a bubble.",
      part: "media-player",
    },
    {
      name: "--glowyx-audio-player-picture-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of the picture.",
      part: "image",
    },
  ],
} as const satisfies Item;
