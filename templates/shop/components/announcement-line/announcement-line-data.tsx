import { goodsPath } from "@/content/pages";

export interface Announcement {
  /** Another one is another message: it shows again to those who have closed the last. */
  id: string;
  /** One sentence. What stands before the link has to be true without it. */
  text: string;
  /** The same in a few words, for a phone. */
  short?: string | undefined;
  /** Says where it leads: "See what is reduced", not "Learn more". */
  link?: { label: string; href: string } | null | undefined;
}

/** `null` leaves the line out. */
export const message: Announcement | null = {
  id: "left-hands",
  text: "Left-handed? Oskar's scissors have been ground with you in mind.",
  short: "Left-handed scissors.",
  link: { label: "Look at them", href: `${goodsPath}household-scissors` },
};

export const labels = {
  /** Its name in a screen reader's list of regions. */
  region: "From the counter",
  close: "Take this line away",
};
