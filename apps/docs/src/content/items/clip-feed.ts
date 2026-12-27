import type { ClipFeedItemOwnProps, ClipFeedOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const feed: PropDocs<ClipFeedOwnProps> = {
  label: {
    type: "string",
    description: 'Required. What is in it, for screen readers, such as "Clips from the harbour".',
  },
  value: { type: "string", description: "The value of the clip in view, when you hold it." },
  defaultValue: {
    type: "string",
    description: "The value of the clip to begin with. By default the first one.",
  },
  onValueChange: {
    type: "(value: string) => void",
    description: "Called with the value of the clip that has come into view.",
  },
  autoPlay: {
    type: "boolean",
    default: "true",
    description:
      "Whether the clip in view plays by itself. With reduced motion or saved data each clip waits for a press all the same.",
  },
  muted: { type: "boolean", description: "Whether all clips are silent, when you hold it." },
  defaultMuted: {
    type: "boolean",
    default: "true",
    description: "Whether they begin silent. Browsers let nothing else start by itself.",
  },
  onMutedChange: {
    type: "(muted: boolean) => void",
    description:
      "Called when somebody turns the sound on or off, and when the browser refused the sound.",
  },
  actions: {
    type: '"over" | "beside"',
    default: '"over"',
    description:
      "Where ClipFeedActions stand if there is room beside the clip. On a phone they are always over it.",
  },
  hasMore: { type: "boolean", default: "false", description: "Whether more clips may come." },
  onLoadMore: {
    type: "() => unknown",
    description:
      "Called once when two clips are left, to put more behind yours. If it returns a promise, a spinner shows until it settles, and a rejection offers to try again.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "More clips are on their way, if onLoadMore returns no promise.",
  },
  labels: {
    type: "Partial<ClipFeedLabels>",
    description:
      "Your words in place of the English ones: play, pause, mute, unmute, captions, next, previous, loading, loadingMore, loadError, error and retry.",
  },
  children: {
    type: "ReactNode",
    description:
      "The clips. Each child is one: a ClipFeedItem, or a component of yours that draws one.",
  },
};

const item: PropDocs<ClipFeedItemOwnProps> = {
  value: {
    type: "string",
    description: "Required. What tells this clip from the others for good, such as its id.",
  },
  label: { type: "string", description: "Required. What it shows. It names the clip." },
  src: {
    type: "string",
    description: "The address of the film. As long as there is none, the poster stands there.",
  },
  sources: {
    type: "{ src: string; type?: string; media?: string }[]",
    description: "The same film in several formats: the browser takes the first it can play.",
  },
  poster: {
    type: "string",
    description: "The address of the picture that stands until it plays, in the shape of the film.",
  },
  captions: {
    type: "{ src: string; srcLang?: string; label?: string; default?: boolean }[]",
    description: "WebVTT files with captions. They show from the start, as the sound is off.",
  },
  ratio: {
    type: "number",
    default: "9 / 16",
    description:
      "Width by height of the film. An upright one fills the clip, and a little of its sides may be cut. One wider than 2 to 3 is shown whole on black.",
  },
  crossOrigin: {
    type: '"anonymous" | "use-credentials"',
    description:
      "For films from another host: how they are asked for. Captions from there need it, and that host's leave.",
  },
  mediaRef: {
    type: "Ref<HTMLMediaElement>",
    description: "The video element, while there is one, for a streaming library.",
  },
  children: {
    type: "ReactNode",
    description: "The text at the lower edge, and ClipFeedActions.",
  },
};

export default {
  kind: "component",
  id: "clip-feed",
  title: "Clip Feed",
  description: "Short upright videos one under the other; the one in view plays.",
  category: "media",
  keywords: [
    "short videos",
    "vertical video",
    "reels",
    "stories",
    "swipe",
    "video feed",
    "infinite scroll",
    "9:16",
  ],
  imports: ["ClipFeed", "ClipFeedActions", "ClipFeedItem", "LikeButton"],
  usage: `<ClipFeed label="Clips from the harbour">
  <ClipFeedItem value="fog" label="Fog comes in over the pier" src="/fog.mp4" poster="/fog.jpg">
    <p>Fog comes in over the pier</p>
    <ClipFeedActions>
      <LikeButton size="lg" defaultCount={1240} />
    </ClipFeedActions>
  </ClipFeedItem>
  <ClipFeedItem value="rope" label="Coil a rope" src="/rope.mp4" poster="/rope.jpg">
    <p>Coil a rope so that it never tangles</p>
  </ClipFeedItem>
</ClipFeed>`,
  examples: ["clip-feed-basic", "clip-feed-captions", "clip-feed-shop", "clip-feed-inline"],
  picture: { whole: true },
  exampleTitles: {
    "clip-feed-basic": "With a like button",
    "clip-feed-captions": "With captions",
    "clip-feed-shop": "With a product below, and the buttons beside",
    "clip-feed-inline": "In a page, with more to come",
  },
  notes: [
    {
      id: "height",
      title: "Its height",
      text: "By itself it is as high as the window. In a page give it a height with `className`, such as `h-[40rem]`. The clips are as high as the feed and upright; on a phone they go from edge to edge.",
    },
    {
      id: "films",
      title: "How many films are loaded",
      text: "The clip in view, the next one and the one seen before it hold a video, so there are never more than three. All others are their poster, so give each clip one. The next film is fetched once the one in view runs. Somebody who saves data or asks for reduced motion loads no film before they press play.",
    },
    {
      id: "sound",
      title: "Sound",
      text: "One switch turns it on for all clips. If a browser refuses the sound of the next clip, that one plays without, and the switch says so. Until then captions carry what is said, so give clips with speech `captions`. The other button turns them off for all.",
    },
    {
      id: "wheel",
      title: "The wheel and a trackpad",
      text: "One turn or one roll goes one clip further, however far it was, as a swipe does. At the first and the last clip the page scrolls on. Something in a clip that scrolls by itself, such as a list of comments, keeps the wheel.",
    },
    {
      id: "hold-the-place",
      title: "Keep the place in the address",
      text: "Hold `value` yourself and write it to the address in `onValueChange`, so that people can share a clip and come back to it. New clips above the one in view don't move it.",
    },
    {
      id: "your-own-button",
      title: "A button of your own",
      text: "`useClipFeed` gives the clip in view, the way to the next and the last one, the sound and the store of the film, for any part inside the feed.",
      code: "function Skip() {\n  const { next, hasNext } = useClipFeed();\n  return (\n    <Button onClick={next} disabled={!hasNext}>\n      Not for me\n    </Button>\n  );\n}",
    },
    {
      id: "streaming",
      title: "With a streaming library",
      text: "`mediaRef` is called with the video when the clip comes near, and with `null` when it is taken away again. Attach and end the stream there, and leave `src` out only if your library sets it on the element itself.",
    },
  ],
  props: [
    { component: "ClipFeed", rows: feed, inherits: renderNote("div") },
    {
      component: "ClipFeedItem",
      rows: item,
      inherits: {
        text: "It also takes locale and onError as",
        label: "Media Player",
        href: "/docs/components/media-player/",
      },
    },
    {
      component: "ClipFeedActions",
      rows: {
        children: {
          type: "ReactNode",
          description: "The buttons, one above the other: a LikeButton, or icon buttons.",
        },
      },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: { actions: ["over", "beside"], state: ["playing", "paused", "loading"] },
    except: [
      { when: { actions: ["beside"], state: ["loading"] }, why: "There are no buttons yet." },
    ],
  },
  keyboard: [
    {
      keys: "Page Down or Page Up",
      action: "Goes to the next or the last clip, with the focus. So do the arrow keys on a clip.",
    },
    { keys: "Space on a clip, or K", action: "Pauses or plays." },
    { keys: "M", action: "Turns the sound of all clips off or on." },
    { keys: "C", action: "Turns the captions of all clips off or on." },
    {
      keys: "Ctrl + Home or Ctrl + End",
      action: "Leaves the clips, to what is before or after them.",
    },
  ],
  accessibility:
    "It is a feed of articles, each named by its label and with its place among them. The buttons to pause, for captions, sound, the last and the next clip stand before the feed. On a phone the last two can't be seen until the keyboard reaches them, but a screen reader finds them. When a button goes to another clip its name is read out, as the focus stays on the button. Nothing moves for more than a moment that can't be paused, and a clip that somebody has paused stays so.",
  motion:
    "The next clip glides in when a button or a key goes there. With reduced motion it is there at once, and no clip plays before a press.",
  size: {
    limit: 6600,
    why: "It is a whole player for many films: which of them are held, what plays, the place while clips come and go, the keys, and the sound and captions of all.",
  },
  variables: [
    {
      name: "--glowyx-clip-feed-radius",
      type: "radius",
      default: "var(--glowyx-radius-media, calc(var(--radius) * 1.25))",
      description: "The corners of a clip where there is room around it.",
      part: "clip-feed-item",
    },
    {
      name: "--glowyx-clip-feed-line-fill",
      type: "color",
      default: "#fff",
      description: "The line that shows how much of a clip is over.",
      part: "clip-feed-line-played",
    },
  ],
} as const satisfies Item;
