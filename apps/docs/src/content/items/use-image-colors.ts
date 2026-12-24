import type { UseImageColorsOptions, UseImageColorsReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseImageColorsOptions> = {
  count: { type: "number", default: "5", description: "How many colours at most." },
  crossOrigin: {
    type: '"anonymous" | "use-credentials" | null',
    default: '"anonymous"',
    description:
      "How a picture of another site is asked for. Give the img beside it the same, or the browser may load it twice.",
  },
  fallback: {
    type: "ImageColors",
    description:
      "What to show on the server, while the first picture loads, and when it can't be read: colours worked out beforehand with `imageColors`. Without it, the theme's own surface and text.",
  },
};

const rows: PropDocs<UseImageColorsReturn> = {
  status: {
    type: '"idle" | "loading" | "loaded" | "blocked" | "error"',
    description:
      "`idle` without an address, `blocked` when the picture's site doesn't let yours read it, and `error` when there is no picture at the address.",
  },
  main: {
    type: "string | undefined",
    description:
      "The most colourful one that covers at least 5%, or `undefined` for a picture that is nearly grey.",
  },
  colors: {
    type: "readonly ImageColor[]",
    description:
      "The colours, the largest first. Each has a `color`, as CSS writes it, and a `share` from 0 to 1.",
  },
  style: {
    type: "CSSProperties",
    description:
      "For the `style` of a card: `--glowyx-image-surface`, `--glowyx-image-ink` and `--glowyx-image-color`.",
  },
};

export default {
  kind: "hook",
  id: "use-image-colors",
  title: "useImageColors",
  description: "Finds a picture's main colours, and tones of them that text can be read on.",
  category: "hooks",
  keywords: [
    "dominant color",
    "color palette",
    "extract colors",
    "vibrant",
    "color thief",
    "album cover",
    "tint",
  ],
  imports: ["useImageColors"],
  usage:
    'export function Song({ cover, title }: { cover: string; title: string }) {\n  const { style } = useImageColors(cover);\n\n  return (\n    <article\n      style={style}\n      className="rounded-xl bg-(--glowyx-image-surface) p-4 text-(--glowyx-image-ink)"\n    >\n      <img src={cover} alt="" crossOrigin="anonymous" />\n      <h3>{title}</h3>\n    </article>\n  );\n}',
  clientUsage: true,
  examples: ["use-image-colors-song", "use-image-colors-profile", "use-image-colors-stored"],
  exampleTitles: {
    "use-image-colors-song": "A card that takes its cover's colours",
    "use-image-colors-profile": "A banner that goes with a portrait",
    "use-image-colors-stored": "Colours stored with the picture",
  },
  notes: [
    {
      id: "variables",
      title: "Three colours for a card",
      text: "Put `style` on the card. `--glowyx-image-surface` is a quiet ground in the picture's hue, `--glowyx-image-ink` is for text on it, and `--glowyx-image-color` is the picture's own colour for a line, an icon or a bar. They change with the dark theme by themselves, also in a part of the page that has the class `dark`. For a grey picture they are the theme's own colours.",
    },
    {
      id: "main-as-ground",
      title: "Not main under text",
      text: "`main` and `colors` are what is in the picture, bright or dark, so nobody can say which text is readable on them. Use them for swatches, and the variables for everything with words.",
      code: '// White words on a yellow cover can\'t be read.\n<article style={{ background: main, color: "white" }}>\n\n// These always can.\n<article style={style} className="bg-(--glowyx-image-surface) text-(--glowyx-image-ink)">',
    },
    {
      id: "other-sites",
      title: "Pictures from another site",
      text: "A browser only lets a page read a picture of another site when that site answers with `Access-Control-Allow-Origin`. Most stores for files have a setting for it. Without it the status is `blocked`, the picture itself still shows, and the card has the theme's colours. To a script a missing picture on another site looks the same, so that is `blocked` too.",
    },
    {
      id: "beforehand",
      title: "Colours from the first moment on",
      text: "In the browser the colours come after the picture. To have them in the page the server sends, work them out once, when the picture is uploaded: `imageColors` takes the pixels that any image library gives, and its result is plain data to store. Pass it as `fallback`, or use its `style` without the hook.",
      code: 'import { imageColors } from "glowyx-ui";\n\nconst { data, info } = await sharp(file)\n  .resize(48, 48, { fit: "fill" })\n  .ensureAlpha()\n  .raw()\n  .toBuffer({ resolveWithObject: true });\n\nconst colors = imageColors(data, info.width, info.height);',
    },
    {
      id: "what-counts",
      title: "What counts as a colour",
      text: "Light and shade on one thing are one colour. Clear pixels, a plain white or black border and specks below 2.5% are left out. The same picture always gives the same colours.",
    },
  ],
  signature:
    "useImageColors(src: string | undefined, options?: UseImageColorsOptions): UseImageColorsReturn",
  parameters: {
    src: {
      type: "string | undefined",
      description: "The picture's address. While it is `undefined`, nothing is loaded.",
    },
    "options.count": options.count,
    "options.crossOrigin": options.crossOrigin,
    "options.fallback": options.fallback,
  },
  returns: {
    type: "UseImageColorsReturn",
    description:
      "The colours, and what to put on the card. While the next picture loads, the last one's colours stay.",
    rows,
  },
  accessibility:
    "`--glowyx-image-ink` has a contrast of at least 4.5 to 1 on `--glowyx-image-surface`, and `--glowyx-image-color` at least 3 to 1, in the light and in the dark. Nothing else is promised: don't write with `--glowyx-image-color`. Never let a colour alone say something.",
} as const satisfies Item;
