import type { ReactNode } from "react";
import {
  birches,
  boat,
  breakfast,
  garden,
  houseAtDusk,
  lakeRoom,
  sauna,
  stove,
} from "./bento-gallery-pictures";

/** The guesthouse is made up. */
export const text = {
  title: "Ten rooms, one lake, no hurry",
  description: "The house from the water, the water from the house, and what there is in between.",
};

/** Beside the title: the page with all of them. Or `null`. */
export const more: { label: string; href: string } | null = {
  label: "All 24 pictures",
  href: "#pictures",
};

/** The tile with words among the pictures, or `null`. */
export const words: { title: string; text?: string; action?: { label: string; href: string } } = {
  title: "Free from 4 May",
  text: "Two nights at least, breakfast and boat included.",
  action: { label: "See the rooms", href: "#rooms" },
};

export const labels = {
  /** Names the list of the pictures, for a screen reader. */
  list: "The house in pictures. Each one opens larger.",
  /** Names what opens. */
  viewer: "The house in pictures",
  close: "Close",
  previous: "Previous picture",
  next: "Next picture",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  loading: "Loading",
  error: "This picture can’t be shown.",
  thumbnails: "All pictures",
  caption: "Caption",
  count: (position: number, count: number) => `${position} of ${count}`,
};

export interface GalleryPicture {
  /** The large file, which opens. */
  src: string;
  /** The same picture in several widths, so that a small tile loads a small one. */
  srcSet?: string;
  /** What it shows, in words. */
  alt: string;
  /** The file's own size, in px. */
  width: number;
  height: number;
  /** A few words on its foot. */
  caption?: ReactNode;
  /** What must stay in sight when a tile cuts it: from the left and from the top, 0 to 1. */
  focus?: { x: number; y: number };
}

/** Up to nine tiles come from the first ones, which are also the largest. All of them open. */
export const pictures: readonly GalleryPicture[] = [
  {
    src: houseAtDusk,
    alt: "A red wooden house with lit windows, mirrored in a lake at dusk",
    width: 1200,
    height: 800,
    caption: "The house, from the end of the jetty",
    focus: { x: 0.68, y: 0.45 },
  },
  {
    src: breakfast,
    alt: "A plate with bread and jam and an egg, and a blue cup of coffee, from above",
    width: 1000,
    height: 1000,
    caption: "Breakfast until eleven",
    focus: { x: 0.5, y: 0.45 },
  },
  {
    src: lakeRoom,
    alt: "A bed with a red blanket by a window, and a sailing boat outside",
    width: 800,
    height: 1100,
    caption: "Room 4 looks west",
    focus: { x: 0.55, y: 0.5 },
  },
  {
    src: sauna,
    alt: "A small log cabin with a light in it, by the water under a new moon",
    width: 1200,
    height: 800,
    caption: "The sauna, and the way to cool down",
    focus: { x: 0.52, y: 0.5 },
  },
  {
    src: boat,
    alt: "A white rowing boat tied to a jetty on still water",
    width: 1600,
    height: 800,
    caption: "The boat belongs to whoever is up first",
    focus: { x: 0.6, y: 0.6 },
  },
  {
    src: garden,
    alt: "Two deck chairs in the grass beside an apple tree",
    width: 1200,
    height: 800,
    caption: "Two chairs, no signal",
    focus: { x: 0.85, y: 0.8 },
  },
  {
    src: stove,
    alt: "A red armchair by a stove with a fire in it",
    width: 1200,
    height: 800,
    caption: "October",
    focus: { x: 0.85, y: 0.6 },
  },
  {
    src: birches,
    alt: "A path between birches with yellow leaves, down to the lake",
    width: 1200,
    height: 800,
    caption: "Once round the lake: two hours",
    focus: { x: 0.5, y: 0.6 },
  },
];
