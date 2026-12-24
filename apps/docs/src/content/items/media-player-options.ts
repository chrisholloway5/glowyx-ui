import type {
  MediaCaptionsOwnProps,
  MediaCaptionsToggleOwnProps,
  MediaChaptersOwnProps,
  MediaDownloadOwnProps,
  MediaLiveOwnProps,
  MediaSettingsOwnProps,
  MediaSpeedOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const captions: PropDocs<MediaCaptionsOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "How large the words are, by the width of the player. lg is twice md. What somebody chooses in MediaSettings wins over it.",
  },
  backdrop: {
    type: '"text" | "solid"',
    default: '"text"',
    description:
      "The black behind the words: only behind each line, or a band over the whole width. What somebody chooses in MediaSettings wins over it.",
  },
  showSpeakers: {
    type: "boolean",
    default: "true",
    description: "Whether the name stands before the words when the file says who speaks.",
  },
  storageKey: {
    type: "string",
    description:
      "Keeps the language, the size and the backdrop under this name in the browser. It may be the player's own storageKey.",
  },
  children: {
    type: "ReactNode",
    description:
      "Words from elsewhere, such as live speech recognition. They take the place of the file's.",
  },
};

const toggle: PropDocs<MediaCaptionsToggleOwnProps> = {
  label: {
    type: "string",
    default: '"Captions"',
    description: "Its name, and the words of its tooltip.",
  },
  offLabel: {
    type: "string",
    default: '"Off"',
    description: "The first entry of the menu, for no captions.",
  },
};

const settings: PropDocs<MediaSettingsOwnProps> = {
  speeds: {
    type: "number[]",
    default: "[0.5, 0.75, 1, 1.25, 1.5, 2]",
    description: "The speeds to choose from. With fewer than two there is no such choice.",
  },
  qualities: {
    type: "{ value: string; label: string; detail?: string }[]",
    description:
      'The qualities that your streaming library offers. detail stands muted at the end, such as "720p" beside "Automatic".',
  },
  quality: { type: "string", description: "The value of the quality that is chosen." },
  onQualityChange: {
    type: "(quality: string) => void",
    description: "Called with the value of the quality that somebody chose.",
  },
  audioTracks: {
    type: "{ value: string; label: string; detail?: string }[]",
    description: "The sound tracks that your streaming library offers, such as other languages.",
  },
  audioTrack: { type: "string", description: "The value of the sound track that is chosen." },
  onAudioTrackChange: {
    type: "(audioTrack: string) => void",
    description: "Called with the value of the sound track that somebody chose.",
  },
  labels: {
    type: "Partial<MediaSettingsLabels>",
    description: "Your words in place of the English ones.",
  },
  children: {
    type: "ReactNode",
    description: "Items of your own at the end of the menu, such as a MenuItem.",
  },
};

const speed: PropDocs<MediaSpeedOwnProps> = {
  speeds: {
    type: "number[]",
    default: "[1, 1.5, 2]",
    description: "The speeds that it goes round, in order. With fewer than two it draws nothing.",
  },
  label: {
    type: "(speed: string) => string",
    default: '(speed) => "Speed " + speed',
    description: 'Its name. The speed is written already, as "1.5×".',
  },
};

const chapters: PropDocs<MediaChaptersOwnProps> = {
  chapters: {
    type: "{ start: number; text: string }[]",
    description: "The chapters. Default the player's own.",
  },
  store: {
    type: "MediaStore",
    description:
      "The store that you gave to the player. With it the list may stand outside of the player, such as beside it.",
  },
  layout: {
    type: '"list" | "row"',
    default: '"list"',
    description: "One below the other, or in a row that scrolls sideways.",
  },
  thumbnails: {
    type: "MediaCue[]",
    description: "Small pictures, from parseVtt: the same as for MediaSeek.",
  },
  thumbnailsUrl: {
    type: "string",
    description: "The address of the file they came from, where the pictures' own addresses start.",
  },
  label: { type: "string", default: '"Chapters"', description: "Names the list." },
  chapterLabel: {
    type: "(number: number, name: string, time: string) => string",
    description:
      'The name of a button, "Chapter 2, The first cut, from 41 seconds". The time is in words already.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of times that are read aloud. Default the player's, or the reader's own.",
  },
};

const live: PropDocs<MediaLiveOwnProps> = {
  label: {
    type: "string",
    default: '"Live"',
    description: "What it says, and its name while what is seen happens now.",
  },
  behindLabel: {
    type: "string",
    default: '"Go to live"',
    description: "The name of the button while it is behind.",
  },
};

const download: PropDocs<MediaDownloadOwnProps> = {
  href: { type: "string", description: "The address of the file. Required." },
  download: {
    type: "string | boolean",
    default: "true",
    description:
      "The name that the file gets, or true for its own. Browsers follow it only for a file from your own site.",
  },
  label: {
    type: "string",
    default: '"Download"',
    description: "Its name, and the words of its tooltip.",
  },
  tooltip: {
    type: "boolean",
    default: "true",
    description: "Whether the label shows in a tooltip.",
  },
  variant: { type: "string", default: '"ghost"', description: "Button's look." },
  size: { type: "string", description: "Button's icon sizes. Default the player's size." },
};

const buttonProps = {
  text: "It takes children for another icon, tooltip={false}, and the props of",
  label: "Button",
  href: "/docs/components/button/",
};

export default {
  kind: "component",
  id: "media-player-options",
  title: "Media Player Options",
  description: "Captions, settings, chapters, live, casting and picture in picture for a player.",
  category: "media",
  keywords: [
    "subtitles",
    "closed captions",
    "playback speed",
    "video quality",
    "chapters",
    "chromecast",
    "airplay",
    "pip",
  ],
  imports: [
    "MediaCaptions",
    "MediaCaptionsToggle",
    "MediaControls",
    "MediaElement",
    "MediaPictureInPicture",
    "MediaPlay",
    "MediaPlayer",
    "MediaRemote",
    "MediaSeek",
    "MediaSettings",
  ],
  usage: `<MediaPlayer label="The harbour in winter">
  <MediaElement
    src="/harbour.mp4"
    tracks={[
      { src: "/harbour.en.vtt", srcLang: "en", label: "English", default: true },
      { src: "/harbour.de.vtt", srcLang: "de", label: "Deutsch" },
    ]}
  />
  <MediaControls>
    <MediaSeek className="basis-full" />
    <MediaPlay />
    <MediaCaptionsToggle className="ms-auto" />
    <MediaSettings />
    <MediaPictureInPicture />
    <MediaRemote />
  </MediaControls>
  <MediaCaptions />
</MediaPlayer>`,
  examples: [
    "media-player-options-captions",
    "media-player-options-chapters",
    "media-player-options-live",
    "media-player-options-quality",
  ],
  exampleTitles: {
    "media-player-options-chapters": "A list beside a lesson",
    "media-player-options-live": "A live camera",
    "media-player-options-quality": "Quality and sound track",
  },
  notes: [
    {
      id: "only-what-works",
      title: "Only what works is there",
      text: "Each part finds out in the browser whether it has something to do, and draws nothing otherwise: MediaCaptionsToggle without captions, MediaPictureInPicture in Firefox, which has a button of its own, MediaRemote without a television in the house, MediaLive for a recording. So put in all that you want, and don't build your layout on one of them being there.",
    },
    {
      id: "captions",
      title: "Captions",
      text: "MediaCaptions draws the captions itself, so that they look the same everywhere, stand above the bar and grow in full screen. Without it the browser draws them, and MediaCaptionsToggle still turns them on and off. In an iPhone's own full screen the phone shows them. Put it after MediaControls, or the shade of the bar lies over the words. A cue may have italics, bold, underline and the name of who speaks; all other markup is left out. A caption file from another host needs `crossOrigin` on MediaElement.",
    },
    {
      id: "quality",
      title: "Quality and sound tracks",
      text: "A browser doesn't choose between qualities, a streaming library does. MediaSettings shows what you hand it and tells you what somebody chose. For the automatic choice, `detail` says which quality is playing.",
      code: '<MediaSettings\n  qualities={[\n    { value: "-1", label: "Automatic", detail: playing },\n    ...hls.levels.map(({ height }, i) => ({ value: String(i), label: height + "p" })),\n  ]}\n  quality={quality}\n  onQualityChange={(value) => {\n    hls.currentLevel = Number(value);\n    setQuality(value);\n  }}\n/>',
    },
    {
      id: "beside-the-player",
      title: "Beside the player",
      text: "All parts stand inside of MediaPlayer but MediaChapters, which may stand anywhere: give the same `store` from `createMediaStore` to both.",
    },
    {
      id: "feedback",
      title: "What a key just did",
      text: "MediaFeedback shows a sign in the middle of the picture for a moment when a key or a tap on the picture played, paused, jumped or changed the sound or the speed. Buttons show their work themselves, so it stays away then.",
    },
  ],
  props: [
    { component: "MediaCaptions", rows: captions },
    { component: "MediaCaptionsToggle", rows: toggle, inherits: buttonProps },
    { component: "MediaSettings", rows: settings, inherits: buttonProps },
    { component: "MediaSpeed", rows: speed, inherits: buttonProps },
    {
      component: "MediaChapters",
      rows: chapters,
      inherits: {
        text: "Every other prop goes to the ol. Its attributes are in",
        label: "MDN's page on ol",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/ol",
      },
    },
    {
      component: "MediaLive",
      rows: live,
      inherits: {
        text: "It also takes the props of",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
    {
      component: "MediaPictureInPicture, MediaRemote and MediaLoop",
      rows: {
        label: {
          type: "string",
          description:
            'The name of each and the words of its tooltip: "Picture in picture", "Play on another screen" and "Repeat".',
        },
      },
      inherits: buttonProps,
    },
    {
      component: "MediaDownload",
      rows: download,
      inherits: {
        text: "Every other prop goes to the link. Its attributes are in",
        label: "MDN's page on a",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a",
      },
    },
  ],
  variants: {
    axes: {
      state: ["captions", "chapters", "live", "behind"],
      size: ["md", "sm", "lg"],
      backdrop: ["text", "solid"],
      layout: ["list", "row"],
    },
    except: [
      {
        when: { state: ["chapters", "live", "behind"], size: ["sm", "lg"] },
        why: "The size is that of the captions.",
      },
      {
        when: { state: ["chapters", "live", "behind"], backdrop: ["solid"] },
        why: "The backdrop is that of the captions.",
      },
      {
        when: { state: ["captions", "live", "behind"], layout: ["row"] },
        why: "The layout is that of the chapters.",
      },
    ],
  },
  keyboard: [
    {
      keys: "C",
      action: "Turns the captions off or on, in the language that was on last.",
    },
    { keys: "Enter or Space on a button", action: "Presses it, or opens its menu." },
    {
      keys: "Arrow keys in a menu",
      action: "Go through the entries, and into and out of a menu inside of it.",
    },
    { keys: "Escape", action: "Closes the menu." },
  ],
  accessibility:
    "The captions are hidden from screen readers, which would read them over the sound: give those readers a Transcript. A button that turns something on keeps its name and has `aria-pressed`, with a line under the icon. Several languages are a menu of radio items. A chapter's button says its number, its name and where it begins, and the present one has `aria-current`. The largest captions are twice the usual size, and a line of Arabic or Hebrew runs its own way.",
  motion:
    "The captions rise with the bar in 200 ms, a sign of MediaFeedback fades in 300 ms, and a row of chapters glides to the present one. With reduced motion all of it happens at once.",
  size: {
    limit: 8000,
    why: "It is eleven parts, and most apps take several of them. What a bundle doesn't use is left out.",
  },
} as const satisfies Item;
