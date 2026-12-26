import type { ImageGalleryOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<ImageGalleryOwnProps> = {
  items: {
    type: "ImageGalleryItem[]",
    description:
      "The pictures and videos, in order. Required. When the list changes, a picture that both have stays on view, and otherwise the first one comes.",
  },
  label: {
    type: "string",
    description: "What the pictures are of, such as the name of the product. Required.",
  },
  index: {
    type: "number",
    description: "The picture on view, counted from 0. Use with onIndexChange to hold it yourself.",
  },
  defaultIndex: {
    type: "number",
    default: "0",
    description: "The picture it begins with, when you do not control it.",
  },
  onIndexChange: {
    type: "(index: number) => void",
    description: "Called with the picture on view, after a swipe and in the lightbox too.",
  },
  thumbnails: {
    type: '"below" | "start" | "end"',
    default: '"below"',
    description: "Where the thumbnails are.",
  },
  ratio: {
    type: "number",
    default: "1",
    description: "Width by height of the stage. It is the same for every picture.",
  },
  fit: {
    type: '"contain" | "cover"',
    default: '"contain"',
    description: "Shows all of a picture, or fills the stage with it.",
  },
  zoom: {
    type: '"none" | "lens" | "lightbox"',
    default: '"none"',
    description:
      "lens: a round glass under the pointer, and a button that brings it for a finger and for keys. lightbox: a press opens the picture large.",
  },
  mobileThumbnails: {
    type: "boolean",
    default: "false",
    description: "Keeps the thumbnails on a phone, where a count takes their place otherwise.",
  },
  labels: {
    type: "Partial<ImageGalleryLabels>",
    description: "The words it says, for another language.",
  },
  children: {
    type: "ReactNode",
    description:
      "An ImageGalleryStage and ImageGalleryThumbnails, when you want to put something on the stage or leave a part out.",
  },
};

export default {
  kind: "component",
  id: "image-gallery",
  title: "Image Gallery",
  description: "One large picture with thumbnails to switch it, as on a product page.",
  category: "media",
  keywords: ["product gallery", "product images", "thumbnails", "image carousel", "shop", "photos"],
  imports: ["ImageGallery"],
  usage: `<ImageGallery
  label="Enamel mug"
  items={[
    { src: "/mug-front.jpg", alt: "The mug from the front" },
    { src: "/mug-inside.jpg", alt: "The white inside", label: "Inside" },
    { src: "/mug-box.jpg", alt: "The mug in its box" },
  ]}
/>`,
  examples: [
    "image-gallery-product",
    "image-gallery-vertical",
    "image-gallery-by-color",
    "image-gallery-with-video",
  ],
  exampleTitles: {
    "image-gallery-product": "A product with a badge and a lightbox",
    "image-gallery-vertical": "Thumbnails at the side and a lens",
    "image-gallery-by-color": "Pictures that follow a colour",
    "image-gallery-with-video": "A video among the photos",
  },
  notes: [
    {
      id: "items",
      title: "What an item can have",
      text: "`src` and `alt` are enough. Give `thumbnail` a small file, or each thumbnail is the large one again. `largeSrc` is for the lens and the lightbox, and is fetched when somebody looks closer. `picture` takes a drawing of your own in place of a file, such as an `<svg>`, and `src` then only says which one it is.",
      code: 'const items: ImageGalleryItem[] = [\n  {\n    src: "/mug-front.jpg",\n    srcSet: "/mug-front.jpg 800w, /mug-front-1600.jpg 1600w",\n    sizes: "(min-width: 64rem) 32rem, 100vw",\n    thumbnail: "/mug-front-128.jpg",\n    largeSrc: "/mug-front-2400.jpg",\n    alt: "The mug from the front",\n    label: "Front",\n  },\n  {\n    type: "video",\n    src: "/mug.mp4",\n    poster: "/mug-poster.jpg",\n    alt: "Tea being poured into the mug",\n    tracks: [{ src: "/mug.vtt", srcLang: "en", label: "English" }],\n  },\n];',
    },
    {
      id: "still",
      title: "Its size, and why nothing jumps",
      text: "The gallery is as wide as the box it stands in; in a row give it a width, such as `w-1/2`. All pictures share one `ratio`, so what stands below or beside it stays in its place. A pointer that passes over the thumbnails changes nothing: a press does.",
    },
    {
      id: "colour",
      title: "Another colour, other pictures",
      text: "Give it other `items` when somebody chooses a colour. A picture with the same `src` in both lists, such as that of the box, stays on view. Otherwise the first of the new ones is there at once, without a slide across. To go to one picture of a longer list, set `index`.",
    },
    {
      id: "loading",
      title: "When the pictures are loaded",
      text: "The one on view at once, and the others when somebody reaches for the gallery: with the pointer or the focus on the thumbnails, or a finger on the stage.",
    },
    {
      id: "phones",
      title: "On a phone",
      text: "In a window below 640px a count takes the place of the thumbnails, as a swipe is nearer than a small picture. `mobileThumbnails` keeps them. There they stay where `thumbnails` puts them, also at the side.",
    },
    {
      id: "or",
      title: "Image Gallery, Carousel or Lightbox",
      text: "Image Gallery shows several pictures of one thing. For slides with anything in them, or several in view, take Carousel. For a page full of pictures that open large, take Lightbox alone.",
    },
  ],
  props: [
    { component: "ImageGallery", rows: root, inherits: renderNote("div") },
    {
      component: "ImageGalleryStage",
      rows: {
        children: {
          type: "ReactNode",
          description: "Laid over the upper corner, such as a Badge that says New.",
        },
        render: renderRow,
        className: classNameRow,
      },
      inherits: renderNote("div"),
    },
    {
      component: "ImageGalleryThumbnails",
      rows: { render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      thumbnails: ["below", "start", "end"],
      fit: ["contain", "cover"],
      zoom: ["none", "lens", "lightbox"],
    },
    except: [
      {
        when: { fit: ["cover"], zoom: ["lens"] },
        why: "A lens is for a picture that is shown whole.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Comes to the picture, its buttons, and once to the thumbnails." },
    {
      keys: "Arrow keys",
      action:
        "On the thumbnails, along their row, and each picture shows as its thumbnail is reached. On the picture, to the one before or after.",
    },
    { keys: "Home and End", action: "To the first and the last picture." },
  ],
  accessibility:
    "The thumbnails are a list of tabs, and the pictures their panels. A thumbnail is named by `label` or `alt`, or else by its number, and a video says that it is one. Where the thumbnails are hidden the pictures are the slides of a carousel, each with its number. A video never starts by itself, and stops when another picture comes. With reduced motion a picture changes at once. The lightbox has a button of its own; a press on the picture does the same.",
  size: {
    limit: 4_100,
    why: "The stage, the thumbnails, videos and both ways to look closer belong to one gallery.",
  },
  variables: [
    {
      name: "--glowyx-image-gallery-thumbnail-size",
      default: "4rem",
      description: "How large a small picture is.",
      part: "image-gallery-thumbnail",
    },
    {
      name: "--glowyx-image-gallery-thumbnail-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of a small picture.",
      part: "image-gallery-thumbnail",
    },
  ],
} as const satisfies Item;
