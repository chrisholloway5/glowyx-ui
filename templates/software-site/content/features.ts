export interface Feature {
  /** The end of its page's address. */
  id: "board" | "calendar" | "checklists" | "places";
  /** One or two words, for a menu. */
  name: string;
  title: string;
  description: string;
}

/** What the product does. Each has a page of its own. */
export const features = {
  board: {
    id: "board",
    name: "Board",
    title: "Every job, from asked to done",
    description:
      "Jobs move from left to right. What nobody has taken yet stands at the start, where it can't be missed.",
  },
  calendar: {
    id: "calendar",
    name: "Calendar",
    title: "A week that knows about the evening",
    description:
      "Shifts, ladders and rooms in one calendar, which asks before two people want the same thing.",
  },
  checklists: {
    id: "checklists",
    name: "Checklists",
    title: "The day itself is a list",
    description:
      "From the first chair to the open door: one list, in order, for everybody who is there.",
  },
  places: {
    id: "places",
    name: "Places",
    title: "Ten places, and how far each one is",
    description:
      "When more than one door opens at once, a table says which is ready and which waits for somebody.",
  },
} satisfies Record<Feature["id"], Feature>;
