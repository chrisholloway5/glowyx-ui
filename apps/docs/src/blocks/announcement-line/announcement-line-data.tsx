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
  id: "winter-sale-2026",
  text: "Winter sale: last winter's coats and bags for a third less, until 31 January.",
  short: "Winter sale: coats and bags for a third less.",
  link: { label: "See what is reduced", href: "/sale" },
};

export const labels = {
  /** Its name in a screen reader's list of regions. */
  region: "Announcement",
  close: "Close this announcement",
};
