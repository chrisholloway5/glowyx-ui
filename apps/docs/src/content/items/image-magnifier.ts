import type { ImageMagnifierOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<ImageMagnifierOwnProps> = {
  largeSrc: {
    type: "string",
    description:
      "The address of a larger file of the same picture. It is loaded when somebody first looks closer; until then, and if it fails, the small one is enlarged.",
  },
  zoom: { type: "number", default: "2.5", description: "How many times larger." },
  active: {
    type: "boolean",
    description:
      "Whether the button is on, which magnifies for a finger and for keys. Use with onActiveChange to control it. A mouse needs no button, and doesn't change this.",
  },
  defaultActive: {
    type: "boolean",
    default: "false",
    description: "Whether the button is on at first, when you do not control it.",
  },
  onActiveChange: {
    type: "(active: boolean) => void",
    description: "Called when the button is pressed, and when Escape ends it.",
  },
  view: {
    type: '"lens" | "inside" | "beside"',
    default: '"lens"',
    description:
      "lens: a round glass over the picture. inside: the detail fills the picture's own box. beside: a panel next to it, or the same as inside where there are less than 256px for it.",
  },
  lensSize: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The glass is 96, 144 or 208px wide, and grows with the text.",
  },
  side: {
    type: '"start" | "end"',
    default: '"end"',
    description: "Where the panel of beside stands.",
  },
  disabled: { type: "boolean", default: "false", description: "Nothing is magnified." },
  label: { type: "string", default: '"Magnify"', description: "The name of the button." },
  hintLabel: {
    type: "string",
    default: '"Move with the arrow keys. Escape ends it."',
    description: "Read by screen readers with the button while it is on.",
  },
  children: {
    type: "ReactNode",
    description:
      "What to magnify in place of a picture, such as a drawing. It is drawn twice, so it must not move, take presses or have an id.",
  },
  className: classNameRow,
  style: { type: "CSSProperties", description: "Styles for the box around it all." },
};

export default {
  kind: "component",
  id: "image-magnifier",
  title: "Image Magnifier",
  description: "Shows the detail under the pointer larger, in a lens or in a panel beside it.",
  category: "media",
  keywords: ["zoom", "image zoom", "magnifying glass", "loupe", "product image zoom", "hover zoom"],
  imports: ["ImageMagnifier"],
  usage: `<ImageMagnifier
  src="/wool.jpg"
  largeSrc="/wool-large.jpg"
  alt="Blue twill with a fine orange check"
  width={480}
  height={320}
/>`,
  examples: ["image-magnifier-lens", "image-magnifier-beside", "image-magnifier-inside"],
  picture: { example: "image-magnifier-beside", hover: "A wristwatch" },
  exampleTitles: {
    "image-magnifier-lens": "A glass over the picture",
    "image-magnifier-beside": "The detail beside it",
    "image-magnifier-inside": "Inside its own frame",
  },
  props: [
    {
      component: "ImageMagnifier",
      rows: props,
      inherits: {
        text: "Every other prop goes to the picture, such as src, alt, ratio, shape and darkSrc. They are those of",
        label: "Image",
        href: "/docs/components/image/",
      },
    },
  ],
  variants: {
    axes: {
      view: ["lens", "inside", "beside"],
      lensSize: ["sm", "md", "lg"],
      state: ["rest", "active", "disabled"],
    },
    except: [
      {
        when: { view: ["inside", "beside"], lensSize: ["sm", "lg"] },
        why: "Only a lens has a size.",
      },
      {
        when: { state: ["rest", "disabled"], lensSize: ["sm", "lg"] },
        why: "Without the lens its size doesn't show.",
      },
      {
        when: { state: ["rest", "disabled"], view: ["inside", "beside"] },
        why: "Until something is magnified every view is the picture alone.",
      },
    ],
  },
  notes: [
    {
      id: "large-file",
      title: "Enough pixels",
      text: "A picture that is as large as its box has no more detail to show, and looks soft when it is magnified; in development a warning says so. For a box of 480px and a zoom of 2.5, give `src` or `largeSrc` a file 1,200px wide, or twice that for sharp screens. `largeSrc` is asked for once, when somebody first looks closer, so it costs nobody else anything.",
    },
    {
      id: "touch",
      title: "With a finger",
      text: "A finger on the picture scrolls the page, as everywhere. The button in the corner turns the magnifier on: then the finger moves the lens, which stands above it, where the hand doesn't cover it. Another press on the button gives the page its scroll back.",
    },
    {
      id: "room",
      title: "The panel beside it",
      text: "It lies over what stands next to the picture, as large as the picture or as the room up to the edge of the window. An element around it that cuts off what is outside, with `overflow-hidden`, cuts off the panel too: take `inside` there.",
    },
    {
      id: "size",
      title: "Its size",
      text: "`className` and `style` are for the box around it all, and the picture fills it. With a `width` it is that wide, or as wide as there is room.",
    },
  ],
  keyboard: [
    { keys: "Space or Enter", action: "On the button, turns the magnifier on and off." },
    { keys: "Arrow keys", action: "While it is on, move the detail by a tenth of the picture." },
    { keys: "Shift + Arrow keys", action: "Move it by a fiftieth." },
    { keys: "Escape", action: "Takes the detail away, also one that the mouse brought." },
  ],
  accessibility:
    "The detail is extra: it is hidden from screen readers, and the alt text says what the picture shows. If the detail matters, such as a small print, write it out as well. The button is a toggle with a name, so whoever uses a keyboard or a finger gets the same as with a mouse. In forced colours the lens has a plain line around it.",
  motion:
    "The detail fades in within 150 ms and then follows the pointer without a delay. With reduced motion it is there at once.",
  size: {
    limit: 3900,
    why: "Mouse, finger and arrow keys move one detail, which has three places to be shown, one of them measured.",
  },
  variables: [
    {
      name: "--glowyx-image-magnifier-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description:
        "The corner of the enlarged part beside the picture. The picture's own is `--glowyx-image-radius`.",
      part: "image-magnifier-panel",
    },
  ],
} as const satisfies Item;
