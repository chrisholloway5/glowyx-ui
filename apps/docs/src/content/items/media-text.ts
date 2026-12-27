import type { MediaTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const mediaTextProps: PropDocs<MediaTextOwnProps> = {
  image: {
    type: "string",
    description: "The address of a picture that the letters show. It works on any surface.",
  },
  media: {
    type: "ReactNode",
    description:
      "Any element instead of image: a <video>, or moving light such as an Aurora. It fills the box of the words, which have to stand on a plain colour then.",
  },
  position: {
    type: "string",
    default: '"center"',
    description:
      'Which part of a picture or a video is seen, as CSS writes a background\'s position: "top", "30% 60%".',
  },
  motion: {
    type: '"still" | "drift" | "scroll"',
    default: '"still"',
    description:
      "Whether what the letters show stands, moves slowly to and fro, or shifts as the page scrolls.",
  },
  panel: {
    type: '"page" | "card"',
    default: '"page"',
    description: "With media: the surface that the words stand on.",
  },
  duration: {
    type: "number",
    default: "24",
    description:
      "Seconds for a drift there and back. A bigger number is slower, and 0 holds it still.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description:
      "Holds the drift, the videos, and every effect in media where they are. They go on from there.",
  },
  fallback: {
    type: "string",
    default: '"currentColor"',
    description: "The colour of the letters while a picture loads, and when it never comes.",
  },
};

export default {
  kind: "effect",
  id: "media-text",
  title: "Media Text",
  description: "Large letters that show a picture, a video or moving light.",
  category: "text-effects",
  keywords: [
    "image text",
    "video text",
    "text mask",
    "knockout text",
    "clipped text",
    "picture in letters",
    "headline",
  ],
  imports: ["MediaText"],
  usage:
    'export function Headline() {\n  return (\n    <MediaText\n      image="/paper.jpg"\n      render={<h1 />}\n      className="font-black text-8xl leading-none tracking-tight"\n    >\n      Paperworks\n    </MediaText>\n  );\n}',
  notes: [
    {
      id: "type",
      title: "Large, heavy type",
      text: "A picture needs room to be seen: take a black weight, from about 60 px on. The box is only as wide as its words, so that the picture isn't laid behind the empty rest of a line. To centre it, put `text-center` on its parent. A word that is too long for the screen breaks.",
    },
    {
      id: "contrast",
      title: "Contrast",
      text: "Large words need 3:1 against the page, at the palest place that a letter may show. If a picture is too light or too busy, lay some of the text's colour over it. This darkens it on a light page, and lightens it on a dark one.",
      code: '<MediaText\n  image="/harbour.jpg"\n  className="[--glowyx-media-text-shade:color-mix(in_oklab,var(--foreground)_40%,transparent)]"\n>\n  Harbour\n</MediaText>',
    },
    {
      id: "video",
      title: "Videos and moving light",
      text: "A video or another element can't be the background of letters. So the words stand on a panel in the page's own colour, and each letter is a hole in it. On a card, set `panel=\"card\"`, and on any other plain colour set `--glowyx-media-text-panel`. Over a picture or a gradient the panel would show: use `image` there. In a `<p>` put only what HTML allows in one, such as a video. An Aurora needs a heading or a `<div>`.",
      code: '<MediaText\n  render={<h1 />}\n  media={<video src="/tide.mp4" poster="/tide.jpg" autoPlay muted loop playsInline tabIndex={-1} />}\n>\n  High tide\n</MediaText>',
    },
  ],
  examples: ["media-text-basic", "media-text-drift", "media-text-light", "media-text-video"],
  exampleTitles: {
    "media-text-drift": "Several lines and a slow drift",
    "media-text-light": "Moving light",
    "media-text-video": "A video",
  },
  props: [{ component: "MediaText", rows: mediaTextProps, inherits: renderNote("span") }],
  variants: {
    axes: {
      source: ["image", "element"],
      panel: ["page", "card"],
      // "scroll" isn't here: a picture that stands still doesn't show it.
      motion: ["still", "drift"],
    },
    except: [
      {
        when: { source: ["image"], panel: ["card"] },
        why: "A picture is the background of the letters and needs no panel.",
      },
    ],
  },
  variables: [
    {
      name: "--glowyx-media-text-shade",
      type: "color",
      default: "transparent",
      description: "Lies over the picture, to calm it: part of the text's colour, for example.",
      part: [">p", ">span"],
    },
    {
      name: "--glowyx-media-text-panel",
      type: "color",
      default: "var(--background)",
      description: "The colour round the letters with media. The panel prop sets it for a card.",
      part: ">feFlood",
    },
  ],
  panel: {
    controls: {
      MediaText: {
        // Neither changes a picture that is there.
        panel: false,
        fallback: false,
        position: { options: ["top", "center", "bottom"] },
        duration: { range: [6, 60, 2] },
      },
    },
  },
  size: {
    limit: 2_600,
    why: "Browsers clip a picture to letters but no live element, so it makes a panel with holes in the shape of the letters, looks after the films behind it, which only a script can stop, and keeps a drift inside the picture.",
  },
  accessibility:
    "The words are read, copied and found as ordinary text, and what they show is hidden from screen readers. Until a picture is there, and if it never comes, the letters have the text's own colour. In forced colours and on paper they are plain text. Whether they can be read over your picture is for you to check. A drift or a video runs for longer than five seconds: give people a button that sets `paused`.",
  motion:
    "A video plays only while it is on screen, in a visible tab, and not paused. It goes on only if it ran before, and is always silent. A drift waits in the same way. Moving a `media` costs one transform, and moving a picture paints the letters anew in every frame. With reduced motion everything stands still, and a video shows its poster.",
} as const satisfies Item;
