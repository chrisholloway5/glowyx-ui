/** What Tabbershaw is and what it costs, each once. The papers, the answers and the samples all take it from here. */
export const orchard = {
  members: 64,
  /** What a share costs in a year, and the hours of work that come with it. */
  share: 45,
  hours: 12,
  /** What a full crate weighs, in kilograms, and the juice it gives, in litres. */
  crate: 15,
  juice: 9,
  /** In litres. */
  bottle: 0.75,
  /** What a litre costs at the press, and a bottle with its cap. */
  price: { member: 0.9, guest: 1.4, bottle: 0.55 },
  /** The least that the press can take, in crates. */
  least: 3,
  /** How the juice is made to keep: so many degrees, for so many minutes. */
  heat: { degrees: 75, minutes: 25 },
  /** The Saturdays on which the press runs. */
  days: ["2026-10-03", "2026-10-10", "2026-10-17", "2026-10-24", "2026-10-31"],
} as const;

export interface Variety {
  name: string;
  kind: "apple" | "pear" | "plum";
  trees: number;
  /** When picking begins. */
  from: string;
  keeps: string;
  use: string;
  taste: string;
}

export const trees: readonly Variety[] = [
  {
    name: "Discovery",
    kind: "apple",
    trees: 14,
    from: "18 August",
    keeps: "two weeks",
    use: "eating",
    taste: "sweet, light",
  },
  {
    name: "Victoria",
    kind: "plum",
    trees: 11,
    from: "25 August",
    keeps: "a few days",
    use: "eating, jam",
    taste: "sweet",
  },
  {
    name: "James Grieve",
    kind: "apple",
    trees: 10,
    from: "5 September",
    keeps: "until October",
    use: "eating, juice",
    taste: "sharp, then mild",
  },
  {
    name: "Conference",
    kind: "pear",
    trees: 8,
    from: "20 September",
    keeps: "until January",
    use: "eating",
    taste: "sweet",
  },
  {
    name: "Egremont Russet",
    kind: "apple",
    trees: 12,
    from: "28 September",
    keeps: "until December",
    use: "eating, juice",
    taste: "sweet, nutty",
  },
  {
    name: "Ashmead's Kernel",
    kind: "apple",
    trees: 9,
    from: "10 October",
    keeps: "until March",
    use: "eating, juice",
    taste: "sharp and sweet",
  },
  {
    name: "Bramley's Seedling",
    kind: "apple",
    trees: 22,
    from: "12 October",
    keeps: "until March",
    use: "cooking, juice",
    taste: "very sharp",
  },
  {
    name: "Kingston Black",
    kind: "apple",
    trees: 16,
    from: "26 October",
    keeps: "three weeks",
    use: "cider",
    taste: "bitter, sharp",
  },
];

export const money = (sum: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(sum);

export const day = (date: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(date),
  );

/** What comes of so many crates, and what it costs. */
export function pressing(crates: number, who: "member" | "guest" = "member") {
  const litres = crates * orchard.juice;
  const bottles = Math.floor(litres / orchard.bottle);
  const press = litres * orchard.price[who];
  const glass = bottles * orchard.price.bottle;
  return { kilos: crates * orchard.crate, litres, bottles, press, glass, all: press + glass };
}
