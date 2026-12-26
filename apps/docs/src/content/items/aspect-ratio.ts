import type { AspectRatioOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<AspectRatioOwnProps> = {
  ratio: {
    type: 'Responsive<number | "square" | "video" | "photo" | "portrait" | "wide">',
    default: '"video"',
    description:
      "Width divided by height, or a name for it: 1, 16/9, 3/2, 3/4 and 21/9. An object has one for each width it changes at.",
  },
  fit: {
    type: '"cover" | "contain" | "none"',
    default: '"cover"',
    description:
      "How a picture directly inside fills the box. cover cuts off what is too much, contain shows all of it with bars beside it, none leaves everything inside as it is.",
  },
  position: {
    type: "Responsive<string>",
    default: '"50% 50%"',
    description:
      'Which part of the picture stays in view when some is cut off, as in CSS object-position: "top", or "30% 20%".',
  },
  minHeight: {
    type: "Responsive<number | string>",
    description:
      "The least height, for a wide ratio on a narrow screen. A number counts quarter rems, as in Tailwind.",
  },
  respondTo: {
    type: '"screen" | "container"',
    default: '"screen"',
    description:
      "Whether the widths in the other props are widths of the screen or of the nearest container around the box.",
  },
};

export default {
  kind: "component",
  id: "aspect-ratio",
  title: "Aspect Ratio",
  description: "Holds a fixed shape for a picture, video or map, so that the page doesn't jump.",
  category: "layout",
  keywords: ["ratio", "16:9", "responsive image", "video embed", "layout shift", "crop", "frame"],
  imports: ["AspectRatio"],
  usage:
    'export function Cover() {\n  return (\n    <AspectRatio ratio="photo">\n      <img src="/lake.jpg" alt="A lake at dawn" />\n    </AspectRatio>\n  );\n}',
  examples: [
    "aspect-ratio-basic",
    "aspect-ratio-by-screen-width",
    "aspect-ratio-player",
    "aspect-ratio-caption",
    "aspect-ratio-whole-picture",
    "aspect-ratio-text",
  ],
  exampleTitles: {
    "aspect-ratio-player": "A player that loads on demand",
    "aspect-ratio-caption": "Words over a picture",
    "aspect-ratio-whole-picture": "The whole picture",
    "aspect-ratio-text": "Text that may grow",
  },
  notes: [
    {
      id: "what-is-filled",
      title: "What is filled",
      text: 'An `img`, `picture`, `video`, `iframe`, `svg` or `canvas` directly inside fills the box, without classes of its own. A class on the picture still decides how it is cut, such as `object-left`. Everything else lies on top, in one cell: `self-end` puts it at the bottom and `place-self-center` in the middle. An icon that shouldn\'t fill the box goes inside another element. A drawing written as `svg` is always shown whole; give it `preserveAspectRatio="xMidYMid slice"` to have it cut.',
    },
    {
      id: "by-height",
      title: "From a height",
      text: "The box is as wide as its parent and its height follows. To have it the other way round, give it a height and `w-auto`, and the width follows.",
      code: '<AspectRatio ratio="square" className="h-24 w-auto">\n  <img src="/cover.jpg" alt="Cover of the album" />\n</AspectRatio>',
    },
    {
      id: "text-inside",
      title: "Text inside",
      text: "The ratio is a wish, not a cage: when words need more height, as at 200% text size, the box grows and nothing is cut off. A fixed height from a class takes that away.",
    },
  ],
  props: [
    {
      component: "AspectRatio",
      rows: { ...props, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      ratio: ["square", "video", "photo", "portrait", "wide"],
      fit: ["cover", "contain", "none"],
    },
  },
  accessibility:
    'It has no role of its own. The picture inside brings its `alt`, and a frame its `title`. While a picture loads, or when it fails, its alternative text wraps inside the box. Words over a picture need a shade behind them, as in the example, since nobody can promise the contrast of a photograph. As a link, with `render={<a href="…" />}`, it shows its focus ring outside the clipped corners.',
  variables: [
    {
      name: "--glowyx-aspect-ratio-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner.",
    },
  ],
} as const satisfies Item;
