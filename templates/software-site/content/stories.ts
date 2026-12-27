export interface Story {
  /** The end of its page's address. The release that it tells of has the same `id`. */
  id: "one-number" | "print" | "offline";
  title: string;
  /** One or two sentences: under the title, beside the release in the list, and for a search engine. */
  description: string;
}

/**
 * The news that have a page of their own, the few that need more than a line. What stands there is in
 * story-pages.tsx, and the day and the changes come from the release with the same `id`.
 */
export const stories = {
  "one-number": {
    id: "one-number",
    title: "Change the number once",
    description:
      "Forty guests more? Say so in one place. The chairs, the glasses and the programmes follow, and each change has a name beside it.",
  },
  print: {
    id: "print",
    title: "A page for the door",
    description:
      "The whole day prints on one sheet that can be read from two steps away, with the next three jobs on top.",
  },
  offline: {
    id: "offline",
    title: "Works in the cellar",
    description:
      "No signal under the stage? The day is on every phone, and catches up with the others as soon as there is one.",
  },
} satisfies { [Id in Story["id"]]: Story & { id: Id } };
