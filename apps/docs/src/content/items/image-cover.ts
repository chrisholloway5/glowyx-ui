import type { ImageCoverOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, partsNote, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const cover: PropDocs<ImageCoverOwnProps> = {
  src: { type: "string", description: "The address of the picture." },
  alt: {
    type: "string",
    default: '""',
    description:
      "What the picture shows. Beside words that say it, a picture is decoration, and a screen reader passes over it.",
  },
  srcSet: { type: "string", description: "Files of other widths, as an img takes them." },
  sizes: {
    type: "string",
    description:
      "How wide the cover is on which page, so that the browser can choose among those files.",
  },
  focalPoint: {
    type: "{ x: number; y: number }",
    default: "{ x: 0.5, y: 0.5 }",
    description:
      "What stays in sight when the picture is cut, as fractions of its width and height from the upper left.",
  },
  priority: {
    type: "boolean",
    default: "false",
    description: "Loads the picture at once: for the one at the head of a page.",
  },
  picture: {
    type: "ReactNode",
    description:
      "A picture of your own in place of `src`: a `<picture>`, a framework's image, a drawing. It fills the cover.",
  },
  scrim: {
    type: '"gradient" | "even" | "panel" | "blur"',
    default: '"gradient"',
    description:
      "What makes the words readable: a shade that rises behind them and ends a little after them, one over the whole picture, a card, or a frosted band.",
  },
  placement: {
    type: '"bottom-start" | "bottom" | "center" | "start" | "top-start"',
    default: '"bottom-start"',
    description: 'Where the words stand. On a phone `"start"` is `"bottom-start"`.',
  },
  tone: {
    type: '"dark" | "light"',
    default: '"dark"',
    description:
      "Light words on a dark shade, or dark words on a light one, in both modes of the page. A panel has the page's own colours by default.",
  },
  ratio: {
    type: 'number | "square" | "video" | "portrait" | "wide"',
    default: "4 / 3",
    description:
      'Width divided by height, or a name for it: 1, 16 / 9, 3 / 4 and 21 / 9. More words make the cover higher. With `minHeight` or `height="screen"` there is none unless you give it.',
  },
  minHeight: {
    type: "string | number",
    description:
      'The least height, such as `"28rem"`: for a wide cover, which a ratio would make too high or too low.',
  },
  height: {
    type: '"content" | "screen"',
    default: '"content"',
    description:
      "As high as its ratio and its words ask for, or at least as high as the window. The bars of a phone's browser don't make it jump.",
  },
  zoomOnHover: {
    type: "boolean",
    default: "false",
    description: "The picture comes a little closer under the pointer.",
  },
};

export default {
  kind: "component",
  id: "image-cover",
  title: "Image Cover",
  description: "Puts words on a picture so that they can be read whatever the picture shows.",
  category: "media",
  keywords: [
    "text over image",
    "text on photo",
    "image overlay",
    "scrim",
    "hero image",
    "tile",
    "cover card",
  ],
  imports: ["Heading", "ImageCover", "ImageCoverContent", "Text"],
  usage: `<ImageCover src="/harbour.jpg" ratio="portrait">
  <ImageCoverContent>
    <Heading level={3} size="title-lg">Kelpworth</Heading>
    <Text size="body-sm">Five nights above the harbour</Text>
  </ImageCoverContent>
</ImageCover>`,
  examples: [
    "image-cover-card",
    "image-cover-hero",
    "image-cover-panel",
    "image-cover-link",
    "image-cover-light",
  ],
  picture: { example: "image-cover-light" },
  exampleTitles: {
    "image-cover-card": "A card",
    "image-cover-hero": "At the head of a page",
    "image-cover-panel": "Long words on a busy picture",
    "image-cover-link": "Covers that lead somewhere",
    "image-cover-light": "Dark words on a frosted band",
  },
  panel: {
    example: "image-cover-card",
    stage: "center",
    controls: {
      ImageCover: {
        src: false,
        alt: false,
        srcSet: false,
        sizes: false,
        picture: false,
        priority: false,
        height: false,
      },
    },
  },
  notes: [
    {
      id: "readable",
      title: "Why it can be read",
      text: "Others lay one fixed shade over the lower third of every picture. Three lines, or letters twice as large, then run out of it. Here the shade belongs to the words: it is as high as they are, and it is strong enough for the worst case, a white picture under light words. That holds for headings, text, `Link`s and quiet text. A colour of your own on them is yours to check.",
    },
    {
      id: "room",
      title: "Room for the words",
      text: "The cover keeps its `ratio` as long as the words fit, and grows when they don't, so nothing is cut on a phone or with larger letters. With a height of your own, such as the class `h-64`, the ratio gives way. The picture fills the cover at any height; say with `focalPoint` what must stay in sight. Below 28rem of its own width a panel stands under the picture and not on it.",
    },
    {
      id: "links",
      title: "A cover that leads somewhere",
      text: "Put a `LinkOverlay` into the heading, and all of the cover opens it. The link is called by the heading alone, and other buttons on the cover can still be pressed. Give the content no position of its own, such as `relative`: the link could then cover only that.",
      code: '<ImageCover src="/studio.jpg" zoomOnHover>\n  <ImageCoverContent>\n    <Heading level={3} size="title-sm">\n      <LinkOverlay href="/rooms/studio">The studio</LinkOverlay>\n    </Heading>\n  </ImageCoverContent>\n</ImageCover>',
    },
    {
      id: "head-of-a-page",
      title: "At the head of a page",
      text: 'Pass `priority`, or the browser fetches the largest picture of the page last. From edge to edge it needs no round corners: `className="rounded-none"`. For a whole section with other content on it, or with several layers behind it, take a Backdrop.',
    },
    {
      id: "own-picture",
      title: "A framework's image",
      text: "Give it as `picture`, and it fills the cover.",
      code: '<ImageCover picture={<NextImage src={harbour} alt="" fill sizes="20rem" />}>…</ImageCover>',
    },
  ],
  props: [
    { component: "ImageCover", rows: cover, inherits: partsNote },
    {
      component: "ImageCoverContent",
      rows: {
        children: {
          type: "ReactNode",
          description: "The words, and the buttons that belong to them, below each other.",
        },
        render: renderRow,
        className: classNameRow,
      },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      scrim: ["gradient", "even", "panel", "blur"],
      placement: ["bottom-start", "bottom", "center", "start", "top-start"],
      tone: ["dark", "light"],
    },
    except: [
      {
        when: { scrim: ["panel"], placement: ["center"] },
        why: "A card in the middle hides what the picture is about.",
      },
      {
        when: { scrim: ["blur"], placement: ["top-start"] },
        why: "A frosted band at the top reads as the bar of a window.",
      },
    ],
  },
  accessibility:
    "Words have a contrast of at least 4.5:1 on a white picture, a black one and a chequered one, which a browser test measures. The picture is passed over by a screen reader unless `alt` says something. A cover with a LinkOverlay is one link that is called by its heading, and its focus ring goes round the whole cover, outside the picture. In forced colours the words stand on the reader's own ground.",
  motion:
    "With `zoomOnHover` the picture grows by 4% in half a second. With reduced motion it stands still.",
  variables: [
    {
      name: "--glowyx-image-cover-radius",
      type: "radius",
      default: "var(--glowyx-radius-media, calc(var(--radius) * 1.25))",
      description: "The corner of the picture.",
    },
  ],
} as const satisfies Item;
