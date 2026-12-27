/**
 * What each picture shows, for people who don't see it. The files lie in public/pictures/: `table-dark.webp` for
 * the night, `table-light.webp` for the day, and `table-phone-dark.webp` and `table-phone-light.webp`, which
 * stand upright, for phones.
 */
export const pictures = {
  /** Behind the first words. It is empty above, where they stand. */
  table: {
    alt: "A table with bread, a bowl of sloes, two quinces and a glass of red wine.",
    wide: [1920, 1080],
    phone: [780, 1170],
  },
  laid: {
    alt: "A place laid for supper, seen from above. A sprig of sloes lies on the napkin.",
    wide: [1600, 800],
    phone: [780, 975],
  },
  house: {
    alt: "A long stone house in a narrow lane, with a blue door, small windows and a lamp over the door.",
    wide: [1600, 1000],
    phone: [780, 975],
  },
} as const satisfies Record<
  string,
  { alt: string; wide: readonly [number, number]; phone: readonly [number, number] }
>;
export type PictureName = keyof typeof pictures;
