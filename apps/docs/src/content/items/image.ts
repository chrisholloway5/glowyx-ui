import type { ImageOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<ImageOwnProps> = {
  src: {
    type: "string | null",
    description:
      "The address of the picture. Without one the fallback shows, and nothing is asked for.",
  },
  alt: {
    type: "string",
    description:
      'What the picture shows, in words. Required: pass "" for decoration, which a screen reader then passes over.',
  },
  ratio: {
    type: 'number | "square" | "video" | "portrait" | "wide"',
    description:
      "Width divided by height, or a name for it: 1, 16 / 9, 3 / 4 and 21 / 9. Wins over width and height. Default what those two give, and 1 for a circle.",
  },
  fit: {
    type: '"cover" | "contain"',
    default: '"cover"',
    description: "Whether the picture fills its box and is cut to it, or is shown whole.",
  },
  focalPoint: {
    type: "{ x: number; y: number }",
    default: "{ x: 0.5, y: 0.5 }",
    description:
      "What must stay in sight when the picture is cut, as fractions of its width and height from the upper left.",
  },
  shape: {
    type: '"rounded" | "square" | "circle"',
    default: '"rounded"',
    description: "The corners.",
  },
  placeholder: {
    type: '"surface" | "shimmer" | "none" | { color: string } | { src: string }',
    default: '"surface"',
    description:
      "What the box shows until the picture is there: a grey surface, one with a light running over it, nothing, a colour of yours, or a tiny version of the picture, which is drawn blurred.",
  },
  fallback: {
    type: "ReactNode",
    description:
      "What stands in the box when no picture could be loaded. Default an ImagePlaceholder. It may hold a button.",
  },
  fallbackSrc: {
    type: "string",
    description: "The address of another picture, tried once when src can't be loaded.",
  },
  darkSrc: { type: "string", description: "The address of the picture for dark mode." },
  frame: {
    type: '"none" | "line" | "glow"',
    default: '"none"',
    description:
      "A thin line over the edge, so that a white picture ends somewhere on a white page, or a soft light under the box.",
  },
  onStatusChange: {
    type: '(status: "idle" | "loading" | "loaded" | "error") => void',
    description:
      "Called with every new status, but not with the first one. It says error only when fallbackSrc has failed too.",
  },
  className: {
    type: "string",
    description: "Classes for the box, such as its width or its height.",
  },
  style: { type: "CSSProperties", description: "Styles for the box." },
  imageClassName: { type: "string", description: "Classes for the img." },
  render: {
    type: "ReactElement | ((props) => ReactElement)",
    description: "Draws the img with another component, such as a framework's own.",
  },
};

export default {
  kind: "component",
  id: "image",
  title: "Image",
  description: "A picture that keeps its place while it loads and fails without a broken icon.",
  category: "media",
  keywords: [
    "img",
    "picture",
    "photo",
    "lazy loading",
    "blur up",
    "image fallback",
    "aspect ratio",
    "layout shift",
  ],
  imports: ["Image"],
  usage: '<Image src="/boat.jpg" alt="A blue boat on the beach" ratio="video" />',
  examples: [
    "image-basic",
    "image-blur-up",
    "image-broken",
    "image-focal-point",
    "image-frames",
    "image-dark-mode",
  ],
  exampleTitles: {
    "image-blur-up": "A blurred preview first",
    "image-broken": "When a picture fails",
    "image-focal-point": "One photo in three shapes",
    "image-dark-mode": "Another drawing in dark mode",
  },
  notes: [
    {
      id: "room",
      title: "The room it takes",
      text: "Give it a `ratio`, or the picture's own `width` and `height`, and the page doesn't jump when it arrives. With a `width` the box is that wide, or as wide as there is room; without one it fills its parent. A class with a height, such as `h-40`, does as well. Without any of these a warning in development says so.",
    },
    {
      id: "first-picture",
      title: "The first large picture",
      text: 'Pictures are loaded when they come near the window. That is wrong for the one people see first, which they would wait for longer: give it `loading="eager"` and `fetchPriority="high"`.',
      code: '<Image\n  src="/harbour.jpg"\n  alt="The harbour at dawn"\n  ratio="wide"\n  loading="eager"\n  fetchPriority="high"\n/>',
    },
    {
      id: "without-a-script",
      title: "Before the script runs",
      text: "The server sends an img that can be seen, so a picture shows without JavaScript too. Only one that hasn't begun to show by the time React runs fades in. When `src` changes, the old picture stays until the new one is there.",
    },
    {
      id: "framework",
      title: "With a framework's own component",
      text: "Hand it to `render`. It gets the address, also the second one after a failure, and all props that aren't named below. For `next/image`, give Image the `width` and `height`, and leave its own `placeholder` and `fill` out.",
      code: 'import NextImage from "next/image";\nimport boat from "./boat.jpg";\n\n<Image\n  src={boat.src}\n  alt="A blue boat on the beach"\n  width={boat.width}\n  height={boat.height}\n  placeholder={boat.blurDataURL ? { src: boat.blurDataURL } : "surface"}\n  render={(props) => <NextImage {...(props as React.ComponentProps<typeof NextImage>)} />}\n/>',
    },
    {
      id: "dark-mode",
      title: "Two pictures for two modes",
      text: "With `darkSrc` both pictures are in the HTML and the class `dark` hides one, so nothing flashes, and a dark part of a light page is right too. Browsers don't load a lazy picture that isn't displayed. With `loading=\"eager\"` they load both, and `onStatusChange` tells of both. `srcSet` and `sizes` belong to `src` alone.",
    },
  ],
  props: [
    {
      component: "Image",
      rows: props,
      inherits: {
        text: "Every other prop goes to the img, ref too. Its attributes are in",
        label: "MDN's page on img",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img",
      },
    },
  ],
  variants: {
    axes: {
      shape: ["rounded", "square", "circle"],
      frame: ["none", "line", "glow"],
      fit: ["cover", "contain"],
      state: ["loaded", "loading", "error"],
    },
    except: [
      {
        when: { shape: ["circle"], fit: ["contain"] },
        why: "A circle cuts the corners off a whole picture.",
      },
      {
        when: { fit: ["contain"], state: ["loading", "error"] },
        why: "There is no picture to fit.",
      },
    ],
  },
  accessibility:
    "The img keeps its alt while it loads, and nothing says “loading”: dozens of pictures would talk at once. When it can't be loaded, an image with the same name takes its place, and one without a name stays silent. What you put into fallback is read after that name, and a button in it can be pressed.",
  motion:
    "A picture that comes late fades in within 200 ms, and the shimmer runs until then. With reduced motion there is no fade, and the surface stands still.",
  variables: [
    {
      name: "--glowyx-image-radius",
      type: "radius",
      default: "var(--glowyx-radius-media, calc(var(--radius) * 1.25))",
      description: "The corner of a `rounded` one.",
    },
  ],
} as const satisfies Item;
