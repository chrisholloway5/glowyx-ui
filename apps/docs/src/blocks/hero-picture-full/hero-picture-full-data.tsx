import { SamplePicture } from "glowyx-ui";
import type { ReactNode } from "react";

export interface HeroLink {
  label: string;
  href: string;
}

/** Fennimoor, a charity that looks after marshes, is made up. */
export const text = {
  /** The small line above the title, or `null`. */
  eyebrow: "Fennimoor, on the Stell estuary",
  title: "The marsh comes back when we let it.",
  description:
    "We have opened four old sluices and left 310 hectares to the tide. The curlews found them before the maps did.",
  /** Who made the picture, and where it is, or `null`. */
  credit: "The old quay at dusk, drawn for this sample",
};

export const action: HeroLink | null = { label: "Help for a day", href: "#help" };

/** The quieter way on, or `null`. Its arrow points down where it leads to a place on this page. */
export const more: HeroLink | null = { label: "What has come back", href: "#returned" };

/**
 * An `img` or a `picture`, which fills the section. Say in its `alt` what is seen, and leave `loading="lazy"` out:
 * it is what people wait for. Its lower part lies under the words, so its subject belongs into the upper half.
 */
export const picture: ReactNode = <SamplePicture scene="harbour" light="dusk" />;
