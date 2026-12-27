import { SamplePicture } from "glowyx-ui";
import type { ReactNode } from "react";

/** Sillmoor, the studio on all pages of this kind, is made up. */
export const text = {
  /**
   * One sentence of 8 to 16 words. `{1}` is where the first picture stands, `{2}` the second: each belongs to
   * the word before it. Without its picture a mark isn't shown.
   */
  title: "We take out walls, plant trees {1} and leave a chair {2} where the sun comes in.",
  description:
    "Sillmoor is a studio for gardens, rooms and what stands in them. We draw it, we build it, and two summers later we come back to see if anybody sits there.",
};

/**
 * Up to three, in the order of their numbers in the title. They are decoration, so an `img` has an empty
 * `alt`: the sentence is read in one go. Each fills a small box that is wider than high.
 */
export const pictures: readonly ReactNode[] = [
  <SamplePicture key="trees" scene="hills" label="" />,
  <SamplePicture key="chair" scene="room" label="" />,
];

/** Where you are, with the time there, or `null`. The zone is one of the IANA names. */
export const place: { name: string; timeZone: string } | null = {
  name: "Ghent, by the old dock",
  timeZone: "Europe/Brussels",
};

export const action: { label: string; href: string } | null = {
  label: "See the work",
  href: "#work",
};

/** The language of the time. */
export const locale = "en-US";
