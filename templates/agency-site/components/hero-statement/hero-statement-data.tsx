import type { ReactNode } from "react";
import { Picture } from "@/components/picture";
import { address, timeZone } from "@/content/office";
import { pages } from "@/content/site";

export const text = {
  /**
   * One sentence of 8 to 16 words. `{1}` is where the first picture stands, `{2}` the second: each belongs to
   * the word before it. Without its picture a mark isn't shown.
   */
  title: "Most people have forgotten a good stair {1} by the time they reach the top {2}.",
  description:
    "That is what we work for. We draw stairs, reckon them, build them, and come back after a year to hear whether they creak.",
};

/**
 * Up to three, in the order of their numbers in the title. They are decoration, so an `img` has an empty
 * `alt`: the sentence is read in one go. Each fills a small box that is wider than high.
 */
export const pictures: readonly ReactNode[] = [
  <Picture key="house" file="house-near.webp" alt="" sizes="20rem" />,
  <Picture key="tower" file="tower-near.webp" alt="" sizes="20rem" />,
];

/** Where you are, with the time there, or `null`. The zone is one of the IANA names. */
export const place: { name: string; timeZone: string } | null = {
  name: `${address.street}, ${address.city}`,
  timeZone,
};

export const action: { label: string; href: string } | null = {
  label: "Begin with half an hour",
  href: pages.contact.href,
};

export { locale } from "@/content/words";
