import type { RecurrenceRule } from "glowyx-ui";

/** An evening that comes again: its rule gives the dates, so this page is never out of date. */
export interface Evening {
  id: string;
  name: string;
  /** What happens, in one or two sentences. */
  about: string;
  /** By the clock of the house. An end earlier than the start is after midnight. */
  starts: string;
  ends: string;
  /** For one person, in the currency of the card. */
  price: number;
  /** What is in the price, as the end of a sentence. */
  includes: string;
  /** Takes every table, so nobody can book the card for then. */
  wholeHouse: boolean;
  rule: RecurrenceRule;
  /** Not on these days of a year, such as "12-31". On a holiday of the house it isn't anyway. */
  except?: readonly string[];
}

export const evenings: readonly Evening[] = [
  {
    id: "sloe-night",
    name: "Sloe Night",
    about:
      "Five plates round one small, sour, blue berry: with trout, with lamb, with cheese, as a tart and, at the end, from the cellar.",
    starts: "19:00",
    ends: "22:30",
    price: 48,
    includes: "five plates and a glass of the gin",
    wholeHouse: true,
    rule: { frequency: "monthly", interval: 1, nth: { week: -1, weekday: 4 } },
    except: ["12-24", "12-31"],
  },
  {
    id: "long-table",
    name: "One Long Table",
    about:
      "We push all the tables together. Everybody eats the same, passes the bowls on, and goes home knowing six more people.",
    starts: "19:00",
    ends: "22:00",
    price: 32,
    includes: "what is in the bowls, bread and water",
    wholeHouse: true,
    rule: { frequency: "monthly", interval: 1, nth: { week: 2, weekday: 3 } },
  },
  {
    id: "bread-morning",
    name: "Flour and Fire",
    about:
      "A morning at the hearth before we open. You knead, wait, talk and bake, and take your own loaf and a jar of the sourdough home.",
    starts: "09:00",
    ends: "11:30",
    price: 35,
    includes: "flour, coffee, your loaf and the jar",
    wholeHouse: false,
    rule: { frequency: "monthly", interval: 1, nth: { week: 1, weekday: 0 } },
  },
  {
    id: "last-supper",
    name: "The Last Supper of the Year",
    about:
      "The big shoulder from the embers, the good glasses, and the bells of Marlhythe through the open door at midnight.",
    starts: "19:00",
    ends: "01:00",
    price: 75,
    includes: "six plates and what is poured at twelve",
    wholeHouse: true,
    rule: { frequency: "yearly", interval: 1, month: 12, monthDay: 31 },
  },
];
