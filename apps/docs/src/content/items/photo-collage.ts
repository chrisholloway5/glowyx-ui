import type { PhotoCollageOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<PhotoCollageOwnProps> = {
  photos: {
    type: "(LightboxItem & { progress?: number | null })[]",
    description:
      "The photos and videos, in order, as Lightbox takes them. progress goes from 0 to 100 while one is being uploaded, and null means that it isn't known. Required.",
  },
  max: {
    type: "number",
    default: "4",
    description: "How many are shown at most, from 2 to 5.",
  },
  total: {
    type: "number",
    description:
      "How many there are in all, when photos holds only the first. Default the length of photos.",
  },
  layout: {
    type: '"auto" | "feature"',
    default: '"auto"',
    description:
      "About the same room for each, or more for the first. It makes a difference from four on.",
  },
  ratio: {
    type: '"video" | "square" | "wide"',
    default: '"video"',
    description:
      "The shape of the whole: 16 / 9, 1 or 21 / 9. One photo alone keeps its own, from 4 / 5 to 2, if it has a width and a height.",
  },
  gap: {
    type: '"sm" | "md"',
    default: '"sm"',
    description: "The space between them: 2 or 8px.",
  },
  lightbox: {
    type: "boolean | LightboxContentProps",
    default: "false",
    description:
      "Opens all of them large in a Lightbox. An object chooses what that has, such as its thumbnails.",
  },
  onPhotoClick: {
    type: "(index: number) => void",
    description:
      "Called with the number of the pressed photo, from 0. With it, or with lightbox, they can be pressed.",
  },
  label: {
    type: "string",
    default: '"Photos"',
    description: "Names the list, and the lightbox.",
  },
  countLabel: {
    type: "(rest: number) => string",
    default: '"and 2 more photos"',
    description:
      "What a screen reader says after the last photo's name when there are more. The eye sees +2.",
  },
  progressLabel: {
    type: "(alt: string) => string",
    default: '"Uploading A red hut"',
    description: "Names the ring over a photo that is being uploaded.",
  },
};

export default {
  kind: "component",
  id: "photo-collage",
  title: "Photo Collage",
  description: "The photos of a post or a message as one tidy block, however many there are.",
  category: "media",
  keywords: ["photo grid", "image grid", "gallery", "post", "chat", "attachments", "upload"],
  imports: ["PhotoCollage"],
  usage: `<PhotoCollage
  photos={[
    { src: "/walk/1.jpg", alt: "The path along the cliffs" },
    { src: "/walk/2.jpg", alt: "A lighthouse" },
    { src: "/walk/3.jpg", alt: "A boat with a yellow sail" },
  ]}
  label="Photos of the walk"
  lightbox
/>`,
  examples: ["photo-collage-counts", "photo-collage-feature", "photo-collage-message"],
  exampleTitles: {
    "photo-collage-feature": "More room for the first",
    "photo-collage-message": "In a message, while it is sent",
  },
  notes: [
    {
      id: "arrangement",
      title: "How they are arranged",
      text: "Two stand side by side. Of three the first is as tall as the other two, four make a square of squares, and of five two stand over three. In less than 16rem, three or five stand in one row of squares. All are cut to their place, so choose photos that bear that, or show a picture that has to be seen whole with Image.",
    },
    {
      id: "width",
      title: "It needs a width",
      text: "The block takes the width of what it stands in, and has none of its own. In a box that is as wide as its content, such as a speech bubble, give that box a width or give the collage a class such as `w-72`.",
    },
    {
      id: "small-files",
      title: "Small files",
      text: "Give each photo a `thumbnail`. The block draws that, and the lightbox loads `src` when somebody wants to see it large.",
      code: 'const photos = [\n  {\n    src: "/walk/1.jpg",\n    thumbnail: "/walk/1-600.jpg",\n    alt: "The path along the cliffs",\n    width: 3000,\n    height: 2000,\n  },\n];',
    },
  ],
  props: [{ component: "PhotoCollage", rows: props, inherits: renderNote("div") }],
  variants: {
    axes: {
      photos: ["1", "2", "3", "4", "5", "7"],
      layout: ["auto", "feature"],
      ratio: ["video", "square", "wide"],
      gap: ["sm", "md"],
    },
    except: [
      {
        when: { layout: ["feature"], photos: ["1", "2", "3"] },
        why: "The first gets more room from four photos on.",
      },
      {
        when: { photos: ["1"], ratio: ["square", "wide"] },
        why: "One photo keeps its own shape.",
      },
      {
        when: { photos: ["1"], gap: ["md"] },
        why: "One photo has nothing beside it.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes from photo to photo, if they can be pressed." },
    { keys: "Enter", action: "Opens the photo large, or does what onPhotoClick does." },
  ],
  accessibility:
    "It is a list with your label, and each photo has its own `alt`. The last one also says how many more there are. With `lightbox` the photos are links to the large files, with `onPhotoClick` alone they are buttons, and without either there is nothing to press. The ring over an upload is a progress bar of its own beside the photo.",
  motion: "Each photo fades in when it is loaded, and is there at once with reduced motion.",
  exceptions: [
    {
      check: "reduced-motion",
      example: "photo-collage-message",
      why: "The rings say how far the photos are, step by step, until all are sent.",
    },
  ],
  variables: [
    {
      name: "--glowyx-photo-collage-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the whole.",
      part: "photo-collage-list",
    },
    {
      name: "--glowyx-photo-collage-gap",
      default: "0.125rem",
      description: "The space between two photos.",
      part: "photo-collage-list",
    },
  ],
} as const satisfies Item;
