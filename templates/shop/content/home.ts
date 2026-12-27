import type { DepartmentId } from "./shop";

/** The words of the front page, and what stands on its shelves. */

export const hero = {
  title: "Good things for plain work",
  text: "Brooms that keep their hair, buckets that outlive the floor, and soap that is only soap. Seven people make it, and we pack it on the day you order.",
};

/** The field that finds things while somebody types. */
export const finder = {
  label: "What do you need it for?",
  placeholder: "Try “stairs”, “linen” or “rust”",
  button: "Look",
  clear: "Empty the field",
  /** What a screen reader hears as things come up. */
  found: (count: number) =>
    count === 0 ? "Nothing of that kind" : count === 1 ? "1 thing" : `${count} things`,
  all: (query: string) => `Everything for “${query}”`,
  none: (query: string) => `Nothing for “${query}”. Try the thing itself, or the work it is for.`,
  failed: "The list of our goods didn't load. The button beside the field still works.",
};

export interface FrontWall {
  of: DepartmentId;
  /** What stands there, by the end of its address. Four to six look best. */
  goods: readonly string[];
}

/** The walls of the front page. Those in one row share it where there is room. */
export const walls: readonly (readonly FrontWall[])[] = [
  [
    {
      of: "sweep",
      goods: [
        "yard-broom",
        "hand-brush",
        "feather-duster",
        "dustpan",
        "birch-besom",
        "carpet-beater",
      ],
    },
  ],
  [
    {
      of: "wash",
      goods: [
        "enamel-jug",
        "olive-soap",
        "scrubbing-brush",
        "enamel-basin",
        "washboard",
        "soap-flakes",
      ],
    },
  ],
  [
    { of: "dry", goods: ["clothes-horse", "clothes-pegs", "tea-towel"] },
    { of: "carry", goods: ["garden-trug", "bottle-crate", "laundry-basket"] },
  ],
  [
    {
      of: "mend",
      goods: [
        "beeswax-polish",
        "darning-mushroom",
        "needle-tin",
        "household-scissors",
        "jute-twine",
      ],
    },
  ],
];

export const wallWords = {
  /** The link to a wall. */
  all: (count: number, name: string) => `All ${count} on the wall “${name}”`,
  count: (count: number) => (count === 1 ? "1 thing" : `${count} things`),
};

/** Who makes it. */
export const workshop = {
  title: "Seven people, and none further than a day by van",
  text: "We know the hands that make what we sell. When something breaks sooner than it should, we ask them, and you get a new one.",
};

/** What holds for every order. Each of them is said again, in full, on the page it leads to. */
export const promiseWords = {
  title: "What you can count on",
  sent: { title: "Packed on the day you order", text: (time: string) => `If it is in by ${time}` },
  back: (days: number) => ({
    title: `${days} days to send it back`,
    text: "Used once is fine. How else would you know?",
  }),
  guest: { title: "No account needed", text: "An address is all we ask for" },
  mended: { title: "Mended if it breaks", text: "By whoever made it, and for nothing" },
};
