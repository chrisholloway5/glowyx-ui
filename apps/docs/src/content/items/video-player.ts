import type { VideoPlayerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const player: PropDocs<VideoPlayerOwnProps> = {
  label: {
    type: "string",
    description: 'What is shown, such as "The harbour in winter". Required: it names the player.',
  },
  src: { type: "string", description: "The address of the film." },
  sources: {
    type: "{ src: string; type?: string; media?: string }[]",
    description: "The same film in several formats: the browser takes the first it can play.",
  },
  poster: { type: "string", description: "The address of the picture that shows until it plays." },
  ratio: {
    type: "number",
    default: "16 / 9",
    description:
      "Width by height of the box, which has it before anything is loaded. A film of another shape is shown whole on black.",
  },
  captions: {
    type: "{ src: string; srcLang?: string; label?: string; default?: boolean }[]",
    description:
      "WebVTT files with captions, each in another language. The one with default shows from the start.",
  },
  controls: {
    type: '"full" | "minimal" | "none"',
    default: '"full"',
    description:
      "The whole bar, one short row, or only the picture with a large button that plays and pauses.",
  },
  autoPlay: {
    type: "boolean",
    default: "false",
    description:
      "Starts by itself, at first without sound, as browsers allow it. Not for somebody who asks the system for reduced motion.",
  },
  loop: { type: "boolean", default: "false", description: "Begins again at the end." },
  preload: {
    type: '"none" | "metadata" | "auto"',
    default: '"metadata"',
    description: "What is loaded before somebody presses play.",
  },
  startAt: { type: "number", default: "0", description: "Where it begins, in seconds." },
  thumbnails: {
    type: "MediaCue[]",
    description: "Small pictures for the places on the seek bar, from parseVtt.",
  },
  thumbnailsUrl: {
    type: "string",
    description: "The address of the file they came from, where the pictures' own addresses start.",
  },
  qualities: {
    type: "{ value: string; label: string; detail?: string }[]",
    description:
      'The qualities that your streaming library offers, for the settings. detail stands muted at the end, such as "720p" beside "Automatic".',
  },
  quality: { type: "string", description: "The value of the quality that is chosen." },
  onQualityChange: {
    type: "(quality: string) => void",
    description: "Called with the value of the quality that somebody chose.",
  },
  crossOrigin: {
    type: '"anonymous" | "use-credentials"',
    description:
      "For files from another host: how they are asked for. Captions from there need it, and that host's leave.",
  },
  mediaRef: {
    type: "Ref<HTMLMediaElement>",
    description: "The video element itself, for a streaming library.",
  },
  onEnded: { type: "() => void", description: "Called when it has played to its end." },
  onProgressPoint: {
    type: "(percent: 25 | 50 | 75 | 95) => void",
    description:
      "Called once each when so many percent of it have gone by while it plays. A jump ahead calls those it passes.",
  },
  endContent: {
    type: "ReactNode",
    description: "Shown over the picture when it is over, such as what to watch next.",
  },
  labels: {
    type: "Partial<VideoPlayerLabels>",
    description: "Your words in place of the English ones, those of the settings too.",
  },
  children: {
    type: "ReactNode",
    description:
      "More buttons for the bar. The parts of Media Player work in it, such as MediaRemote. Without a bar they stand in the upper corner of the picture.",
  },
};

export default {
  kind: "component",
  id: "video-player",
  title: "Video Player",
  description: "A video with captions, chapters, speed, picture in picture and fullscreen.",
  category: "media",
  keywords: ["film", "movie", "mp4", "subtitles", "poster", "autoplay", "streaming", "watch next"],
  imports: ["VideoPlayer"],
  usage: `<VideoPlayer
  label="The harbour in winter"
  src="/harbour.mp4"
  poster="/harbour.jpg"
  captions={[{ src: "/harbour.en.vtt", srcLang: "en", label: "English", default: true }]}
/>`,
  examples: [
    "video-player-basic",
    "video-player-chapters",
    "video-player-minimal",
    "video-player-ended",
    "video-player-streaming",
  ],
  exampleTitles: {
    "video-player-basic": "With a poster and captions",
    "video-player-chapters": "A lesson in parts",
    "video-player-minimal": "A short clip in a card",
    "video-player-ended": "What to watch next",
    "video-player-streaming": "A live stream",
  },
  notes: [
    {
      id: "own-arrangement",
      title: "Another arrangement",
      text: "This is the finished form of Media Player. For other buttons in another order, put its parts together yourself. For one button more, write it as a child.",
    },
    {
      id: "captions-and-transcript",
      title: "Captions, and more than captions",
      text: "Speech needs `captions`. Somebody who can't see needs what the picture alone tells: offer a second version with it spoken, or put a Transcript beside the player that names it. Both may share a `store` from `createMediaStore`.",
    },
    {
      id: "autoplay",
      title: "Starting by itself",
      text: "With `autoPlay` the sound is off at first, or browsers would refuse. When somebody turns it on, it stays on for the next film in the same player. If a browser refuses all the same, the poster and the large play sign are still there. With reduced motion it waits for a press, and then has its sound.",
    },
    {
      id: "streaming",
      title: "With a streaming library",
      text: "`mediaRef` is the video itself. Leave `src` out, and hand on the qualities that the library knows.",
      code: 'const video = useRef<HTMLMediaElement>(null);\n\nuseEffect(() => {\n  if (!video.current) return;\n  const hls = new Hls();\n  hls.loadSource("https://example.com/harbour.m3u8");\n  hls.attachMedia(video.current);\n  return () => hls.destroy();\n}, []);\n\n<VideoPlayer label="The harbour in winter" mediaRef={video} poster="/harbour.jpg" />',
    },
    {
      id: "without-controls",
      title: "Without controls",
      text: "`none` leaves one large button. While the film plays it can't be seen, but the keyboard finds it and it shows then. Give people a way to turn on captions and sound if the film has any: `MediaCaptionsToggle` and `MediaVolume` as children stand in the upper corner of the picture.",
    },
    {
      id: "no-script",
      title: "Before the script runs, and on paper",
      text: "The server's HTML has the browser's own controls and the poster, so the film plays without JavaScript. On paper only the poster is left.",
    },
  ],
  props: [
    {
      component: "VideoPlayer",
      rows: player,
      inherits: {
        text: "It also takes size, chapters, group, storageKey, store, shortcuts, locale and onError as",
        label: "Media Player",
        href: "/docs/components/media-player/",
      },
    },
  ],
  variants: {
    axes: {
      controls: ["full", "minimal", "none"],
      size: ["md", "sm", "lg"],
      state: ["poster", "playing", "paused", "waiting", "ended", "error"],
    },
    except: [
      {
        when: { controls: ["none"], state: ["playing"], size: ["sm", "lg"] },
        why: "Only the picture shows, and that has no size of its own.",
      },
      {
        when: { controls: ["none"], state: ["waiting", "error"] },
        why: "They look as they do with a bar.",
      },
    ],
  },
  keyboard: [
    { keys: "K", action: "Plays or pauses. So does Space on the picture or the seek bar." },
    { keys: "J or L", action: "Goes back or forward by 10 seconds." },
    { keys: "M", action: "Turns the sound off or on." },
    { keys: "C", action: "Turns the captions off or on." },
    { keys: "F", action: "Fills the screen, or leaves it." },
    { keys: "Arrow keys on the seek bar", action: "Go 5 seconds." },
    {
      keys: "Page Up, Page Down or Shift + Arrow keys on the seek bar",
      action: "Go a tenth of the length.",
    },
    { keys: "Home or End on the seek bar", action: "Go to the start or the end." },
  ],
  accessibility:
    "The player is a region with your label. The large play sign is only a sign: a press on it goes to the picture, and the keyboard has the button in the bar, so there is one stop and not two. The bar hides after 3 seconds of playing, comes back when Tab moves into it, and stays while the focus shows in it or a menu is open. With a finger, a tap calls the bar and two taps at a side go 10 seconds; the seek bar and the keys do the same. Below 28rem captions and picture in picture are in the settings, below 18rem only play, the seek bar and full screen are left. An error is read out with its reason. When `endContent` comes, the focus goes from the bar to the player, right before it.",
  motion:
    "The bar fades in 200 ms, and the large sign grows a little under the pointer. With reduced motion both happen at once, and `autoPlay` doesn't start the film.",
  size: {
    limit: 3600,
    why: "It is a whole player: the presses and taps on the picture, the poster, the bar in two forms, the end and the points of progress.",
  },
  variables: [
    {
      name: "--glowyx-video-player-fill",
      type: "color",
      default: "var(--primary)",
      description: "The large button in the middle.",
      part: ["video-player-sign", "video-player-play"],
    },
  ],
} as const satisfies Item;
