import type { VideoThumbnailLabels, VideoThumbnailOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<VideoThumbnailOwnProps> = {
  src: {
    type: "string | null",
    description:
      "The still. Without one, or when it fails, a plain surface stands there, with a play sign if it can be played.",
  },
  alt: {
    type: "string",
    default: '""',
    description: "What the still shows, when that matters beside the title.",
  },
  title: {
    type: "string",
    description:
      "The title of the video. Required: it names the link. It isn't shown, that is for the card around it.",
  },
  href: {
    type: "string",
    description: "Where the video is. Without it the thumbnail is a button.",
  },
  duration: {
    type: "number",
    description: "Its length in seconds. One that isn't known, NaN or 0, shows nothing.",
  },
  progress: {
    type: "number",
    default: "0",
    description:
      "How much was watched, from 0 to 1. From 0.95 on it counts as watched, and says so.",
  },
  status: {
    type: '"none" | "live" | "upcoming" | "new" | "locked"',
    default: '"none"',
    description:
      "Live and upcoming stand in place of the length, new and locked in the upper corner. An upcoming or locked one has no play sign and no preview.",
  },
  statusLabel: {
    type: "string",
    description: "Other words for the status, such as “Today, 18:00” for an upcoming one.",
  },
  preview: {
    type: "{ src: string } | { thumbnails: MediaCue[]; count?: number; baseUrl?: string }",
    description:
      "What runs once while the pointer or the focus rests on it: a short clip, or 6 stills from the cues that parseVtt reads. With reduced motion and on touch there is none.",
  },
  playMark: {
    type: '"hover" | "always" | "none"',
    default: '"hover"',
    description:
      "When the play sign shows: under the pointer and with the focus, always, or never.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The size of the play sign and of the words on the picture. The width is that of its place.",
  },
  ratio: { type: "number", default: "16 / 9", description: "Width divided by height." },
  actions: {
    type: "ReactNode",
    description:
      "Buttons for the upper corner, such as “Watch later”. They stand beside the link, not in it.",
  },
  labels: {
    type: "Partial<VideoThumbnailLabels>",
    description: "Replaces the words it writes. They are listed below.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "For the length in words. Default the visitor's own language.",
  },
  className: { type: "string", description: "Classes for the box, such as its width." },
  style: { type: "CSSProperties", description: "Styles for the box." },
};

const labels: PropDocs<VideoThumbnailLabels> = {
  live: { type: "string", default: '"Live"', description: "The status live." },
  upcoming: { type: "string", default: '"Upcoming"', description: "The status upcoming." },
  new: { type: "string", default: '"New"', description: "The status new." },
  locked: { type: "string", default: '"Locked"', description: "The status locked." },
  watched: {
    type: "string",
    default: '"Watched"',
    description: "On the picture and in the name, from 95% on.",
  },
  partWatched: {
    type: "(percent: number) => string",
    default: '"40% watched"',
    description: "In the name only, with a whole number from 1 to 94.",
  },
};

export default {
  kind: "component",
  id: "video-thumbnail",
  title: "Video Thumbnail",
  description: "The still of a video with its length, how much was watched, and a short preview.",
  category: "media",
  keywords: ["video card", "poster", "hover preview", "duration", "watch progress", "live badge"],
  imports: ["VideoThumbnail"],
  usage:
    '<VideoThumbnail\n  src="/stills/wheel.jpg"\n  title="Centring on the wheel"\n  href="/lessons/2"\n  duration={968}\n  progress={0.4}\n/>',
  examples: [
    "video-thumbnail-grid",
    "video-thumbnail-preview",
    "video-thumbnail-live",
    "video-thumbnail-with-actions",
  ],
  exampleTitles: {
    "video-thumbnail-grid": "The lessons of a course",
    "video-thumbnail-preview": "A preview under the pointer",
    "video-thumbnail-live": "On now and later today",
    "video-thumbnail-with-actions": "With a button in the corner",
  },
  props: [
    {
      component: "VideoThumbnail",
      rows: props,
      inherits: {
        text: "Every other prop goes to the link or button, render and ref too. More on render in",
        label: "Base UI's useRender",
        href: "https://base-ui.com/react/utils/use-render",
      },
    },
    { component: "VideoThumbnailLabels", rows: labels },
  ],
  variants: {
    axes: {
      playMark: ["hover", "always", "none"],
      size: ["sm", "md", "lg"],
      state: ["default", "watched", "live", "upcoming", "new", "locked"],
    },
    except: [
      {
        when: { playMark: ["always", "none"], state: ["upcoming", "locked"] },
        why: "There is nothing to play, so there is never a play sign.",
      },
    ],
  },
  notes: [
    {
      id: "preview",
      title: "What a preview costs",
      text: "Nothing until the pointer or the focus has rested on the picture for 300 ms, so a pointer that crosses a page of forty asks for nothing. Then the clip is fetched, runs without sound for at most 6 seconds and gives way to the still. Only one runs at a time on a page, and none for people who ask their browser to save data. If it can't be played, the still stays.",
    },
    {
      id: "cues",
      title: "Stills from your player's file",
      text: "A WebVTT file with preview pictures for the seek bar does here as well: read it with `parseVtt` and pass its address as `baseUrl` if the pictures in it have relative ones.",
      code: 'const file = "/films/wheel/previews.vtt";\nconst thumbnails = parseVtt(await (await fetch(file)).text());\n\n<VideoThumbnail preview={{ thumbnails, baseUrl: file }} … />',
    },
    {
      id: "small",
      title: "Very small ones",
      text: "The signs are laid out by the width of the thumbnail and not of the window. Under 120px only the length and the line stay, and `actions` are hidden: put them beside the thumbnail there.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Go to the link, and from there to the actions." },
    { keys: "Enter", action: "Follow the link. Space too, when it is a button." },
  ],
  accessibility:
    "One link or button, whose name is the title, the length in words and the state: “The first cut, 4 minutes 7 seconds, 50% watched”. The clock, the line and the play sign are hidden from screen readers. The preview says nothing new, so nobody misses it without a pointer; it also comes with the focus.",
  motion:
    "The play sign fades in within 150 ms. The preview runs for at most 6 seconds and stops when the pointer or the focus leaves. With reduced motion there is none, and neither while Pause Motion holds the page still.",
  size: {
    limit: 3300,
    why: "It plays two kinds of preview, a clip and stills cut from one large picture, and holds that only one runs on a page and none longer than six seconds.",
  },
  variables: [
    {
      name: "--glowyx-video-thumbnail-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner.",
    },
    {
      name: "--glowyx-video-thumbnail-fill",
      type: "color",
      default: "var(--primary)",
      description: "The line that shows how much was watched.",
      part: "video-thumbnail-progress-part",
    },
  ],
} as const satisfies Item;
