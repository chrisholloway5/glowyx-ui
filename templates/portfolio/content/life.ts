/** What the page about you says, but for the works: those are in projects.ts. */

/** The large sentence at its top. */
export const sentence = "I make printed things for places that are easy to walk past.";

export const story: readonly string[] = [
  "I came to drawing by way of an archive. For three years I put old maps into flat drawers, and learned that the ones people asked for were never the most exact. They were the ones that knew what they were for.",
  "Since 2021 I have worked on my own, in a room above a bakery. I take on five or six works a year, so that there is time to walk the paths, stand at the printer’s and throw away the first idea.",
  "I draw, set the type and see things through to the press. For photographs, words and websites I know good people, and bring them along when a work needs them.",
];

/** How long each kind usually takes, from the first letter to the day on which it hangs, lies or stands there. */
export const spans: readonly { what: string; long: string; how: string }[] = [
  { what: "A poster", long: "2 to 4 weeks", how: "Three ideas on paper, then one of them." },
  { what: "A book", long: "2 to 6 months", how: "I read it first. All of it." },
  { what: "Signs", long: "3 months and more", how: "We walk before I draw." },
  { what: "A map", long: "6 weeks and more", how: "It begins with what it leaves out." },
];

export interface Station {
  years: string;
  what: string;
  /** Where, or with whom. */
  where: string;
  text?: string;
}

/** A working life, the newest first. */
export const life: readonly { title: string; stations: readonly Station[] }[] = [
  {
    title: "Work",
    stations: [
      {
        years: "Since 2021",
        what: "On my own",
        where: "Morrowby",
        text: "Posters, books, signs and maps for places, publishers and small festivals.",
      },
      {
        years: "2017 to 2021",
        what: "Designer",
        where: "A print workshop on the harbour",
        text: "From a customer’s sketch to the finished sheet, and most Fridays at the press.",
      },
      {
        years: "2014 to 2017",
        what: "Assistant in the map room",
        where: "The town archive",
        text: "Eleven thousand sheets, each with a number now. I drew the new labels for the drawers.",
      },
    ],
  },
  {
    title: "Shown and taught",
    stations: [
      { years: "2026", what: "Low Water, all twelve sheets", where: "The boathouse at Skerrow" },
      {
        years: "2025, 2026",
        what: "“Signs by walking”, a week each spring",
        where: "Morrowby School of Art",
      },
      { years: "2024", what: "“Nine islands”, a talk", where: "The town archive" },
    ],
  },
  {
    title: "Learned",
    stations: [
      {
        years: "2010 to 2014",
        what: "Graphic design, with a diploma",
        where: "Morrowby School of Art",
        text: "One of the four years I spent in the letterpress workshop.",
      },
    ],
  },
];
