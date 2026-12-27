import type { ImagePlaceholderOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<
  ImagePlaceholderOwnProps & { label?: string | undefined; children?: unknown }
> = {
  kind: {
    type: '"image" | "person" | "product" | "video" | "audio" | "file" | "map"',
    default: '"image"',
    description: "What is missing, which picks the drawing in the middle.",
  },
  tone: {
    type: '"muted" | "brand" | "outline"',
    default: '"muted"',
    description:
      "Its surface: grey, a wash of the theme's first two lights, or only a dashed line around it.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the drawing, 24, 40 or 64px, and of the caption.",
  },
  ratio: {
    type: 'number | "square" | "video" | "portrait" | "wide"',
    description:
      "Width divided by height, or a name for it: 1, 16 / 9, 3 / 4 and 21 / 9. A height from a class wins. Without a ratio the box fills its parent.",
  },
  label: {
    type: "string",
    description:
      "What a screen reader says, such as “No picture of this lamp yet”. Without it the box is decoration. Not together with children.",
  },
  children: {
    type: "ReactNode",
    description: "A caption, which is held to two lines, or a Button such as “Add a picture”.",
  },
};

export default {
  kind: "component",
  id: "image-placeholder",
  title: "Image Placeholder",
  description: "A calm stand-in where a picture is missing, still to come or not allowed.",
  category: "media",
  keywords: [
    "image fallback",
    "no image",
    "missing picture",
    "placeholder image",
    "broken image",
    "wireframe",
  ],
  imports: ["ImagePlaceholder"],
  usage: '<ImagePlaceholder kind="product" ratio="square" label="No picture of this lamp yet" />',
  examples: [
    "image-placeholder-basic",
    "image-placeholder-kinds",
    "image-placeholder-ratios",
    "image-placeholder-with-an-action",
    "image-placeholder-page-plan",
  ],
  exampleTitles: { "image-placeholder-page-plan": "A page before its pictures exist" },
  notes: [
    {
      id: "size-of-the-box",
      title: "The size of the box",
      text: "It is as wide as its parent. With `ratio` the height follows, so the page doesn't jump when the picture comes. Without one it is as high as its parent too, which needs a height of its own. Set the width or the height with a class, and the corners with `rounded-none` where the box stands at the edge of a card.",
    },
    {
      id: "small-boxes",
      title: "In a small box",
      text: "Under 48px a caption is hidden and only the drawing shows, and under 20px the drawing goes too. A button or a field is never hidden or cut.",
    },
    {
      id: "when-a-picture-fails",
      title: "When a picture fails",
      text: "It needs no request, so it can't fail as well. `useImageStatus` tells when to show it.",
      code: 'const { status, ...image } = useImageStatus(src);\n\nreturn status === "error" ? (\n  <ImagePlaceholder ratio="square" label={alt} />\n) : (\n  <img {...image} src={src} alt={alt} />\n);',
    },
  ],
  props: [{ component: "ImagePlaceholder", rows: props, inherits: renderNote("div") }],
  variants: {
    axes: {
      kind: ["image", "person", "product", "video", "audio", "file", "map"],
      tone: ["muted", "brand", "outline"],
      size: ["sm", "md", "lg"],
    },
  },
  accessibility:
    "Decoration by default: a screen reader passes over the drawing. Where the missing picture matters, give it a label, and it becomes an image with that name. An image hides what is inside it from screen readers, so the types allow a label or children, not both. A caption and a button are read as usual.",
  variables: [
    {
      name: "--glowyx-image-placeholder-radius",
      type: "radius",
      default: "var(--glowyx-radius-media, calc(var(--radius) * 1.25))",
      description: "The corner.",
    },
  ],
} as const satisfies Item;
