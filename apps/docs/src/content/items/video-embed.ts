import type { VideoEmbedLabels, VideoEmbedOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<VideoEmbedOwnProps> = {
  src: {
    type: "string",
    description:
      "The address that the other site gives for embedding. Only http and https, or a page of your own site: anything else is refused, with a warning in development.",
  },
  title: {
    type: "string",
    description:
      "What it is, such as the name of the video. Required: it names the button and the frame.",
  },
  poster: {
    type: "string",
    description:
      "Your own picture of it. Without one a plain surface shows: none is fetched from the other site.",
  },
  ratio: { type: "number", default: "16 / 9", description: "Width divided by height." },
  kind: {
    type: '"video" | "map" | "other"',
    default: '"video"',
    description: "What it is, which changes the drawing and the words.",
  },
  notice: {
    type: "ReactNode | false",
    description:
      "The line that says what a press does; false for none. It may hold a link. Default a sentence with the host of src, and none for a page of your own site.",
  },
  allowed: {
    type: "boolean",
    description:
      "Whether the visitor has already agreed to content from there. true takes the notice away, and the press stays. Going back to false takes the frame out again.",
  },
  onAllow: {
    type: "() => void",
    description: "Called on a press while allowed isn't true: the press is the agreement.",
  },
  autoPlayParam: {
    type: "string",
    description:
      'What is added to the address on a press, so that one press is enough; "" for nothing. Default "autoplay=1" for a video.',
  },
  href: {
    type: "string",
    description:
      "The page of the video itself: where a ctrl-click leads, and a press without JavaScript. Default src.",
  },
  duration: { type: "number", description: "Its length in seconds." },
  allow: {
    type: "string",
    description:
      'What the frame may do. Default "autoplay; encrypted-media; picture-in-picture; fullscreen" for a video, else "fullscreen".',
  },
  labels: {
    type: "Partial<VideoEmbedLabels>",
    description: "Replaces the words it writes. They are listed below.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "For the length in words. Default the visitor's own language.",
  },
};

const labels: PropDocs<VideoEmbedLabels> = {
  button: {
    type: "(title, kind, duration?) => string",
    default: '"Play video: …", "Show map: …" or "Show content: …"',
    description: "The name of the button over the whole box. The duration is in words already.",
  },
  mark: {
    type: "(kind) => string",
    default: '"Show map" or "Show content"',
    description: "The word on the button for a map and for other things.",
  },
  notice: {
    type: "(host, kind) => string",
    default: '"Playing loads content from …"',
    description: "What a press will do.",
  },
};

export default {
  kind: "component",
  id: "video-embed",
  title: "Video Embed",
  description: "Another site's video that loads only when somebody presses play.",
  category: "media",
  keywords: ["iframe", "facade", "lite embed", "consent", "privacy", "map embed", "third party"],
  imports: ["VideoEmbed"],
  usage:
    '<VideoEmbed\n  src="https://videos.example.com/embed/42"\n  title="How a canal lock lifts a boat"\n  poster="/lock.jpg"\n/>',
  examples: ["video-embed-video", "video-embed-consent", "video-embed-map"],
  exampleTitles: {
    "video-embed-video": "With a poster of your own",
    "video-embed-consent": "Tied to a cookie choice",
    "video-embed-map": "A map",
  },
  props: [
    { component: "VideoEmbed", rows: props, inherits: renderNote("div") },
    { component: "VideoEmbedLabels", rows: labels },
  ],
  variants: {
    axes: {
      kind: ["video", "map", "other"],
      poster: ["image", "none"],
      notice: ["shown", "hidden"],
    },
  },
  notes: [
    {
      id: "poster",
      title: "The poster is yours",
      text: "Many such players fetch the still from the video site. That request alone tells the site who is reading your page. So save the still beside your other pictures and pass it as `poster`.",
    },
    {
      id: "second-press",
      title: "When a second press is needed",
      text: "The press is made on your page, and the player is on another. Browsers mostly let it start; on an iPhone or iPad the site may still wait for a press of its own. Other sites also call their parameter something else: say it in `autoPlayParam`.",
    },
    {
      id: "scripts",
      title: "A form or a post",
      text: "With `kind=\"other\"` it holds anything that has an address for a frame. What a site only offers as a script can't be held back this way. A frame can't tell its height either: give the box a `ratio` that fits.",
    },
  ],
  keyboard: [
    { keys: "Enter, Space", action: "Load it and move the focus into the frame." },
    { keys: "Ctrl or Cmd + Enter", action: "Open the page of the video in a new tab." },
  ],
  accessibility:
    "One button covers the box. Its name is “Play video: ” and the title, with the length in words, and the notice describes it. After the press the focus is in the frame, which has the same title, and not back at the top of the page. Without JavaScript the button is a link to the video. On paper the poster, the title and the address stay.",
  motion:
    "The play button grows a little under the pointer, and a circle turns on it until the frame has loaded. With reduced motion both stand still.",
  variables: [
    {
      name: "--glowyx-video-embed-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner.",
    },
    {
      name: "--glowyx-video-embed-fill",
      type: "color",
      default: "var(--primary)",
      description: "The button that plays it.",
      part: "video-embed-mark",
    },
  ],
} as const satisfies Item;
