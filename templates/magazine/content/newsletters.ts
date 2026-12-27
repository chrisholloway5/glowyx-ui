import { articleDay } from "glowyx-ui";
import type { Letter } from "@/components/newsletter-topics/newsletter-topics-data";
import { articleOf } from "@/lib/articles";
import { letters } from "@/lib/letters";
import { now, paper } from "./paper";
import { pages } from "./site";

/** The same weekday in each of four weeks: 0 is Monday. */
const every = (...weekdays: number[]) =>
  [0, 7, 14, 21].flatMap((week) => weekdays.map((day) => week + day));

/** The next Sunday letter. Change it when one has gone out: until then the pages say nothing of a day gone by. */
const next = { number: 42, day: "2026-07-05" };

export const nextLetter: { number: number; day: string } | null =
  next.day >= articleDay(now, { timeZone: paper.timeZone }) ? next : null;

/**
 * The letters to choose from. `days` are those on which one comes in a month of four weeks, 0 for the first
 * Monday, and the page adds them up. A link may choose one already: /letters?letter=kitchen
 */
export function newsletters(): Letter[] {
  const [sunday] = letters();
  const fish = articleOf("smoke-salt-and-the-mackerel-in-between");
  return [
    {
      id: "sunday",
      name: "The Sunday letter",
      text: "Three pieces from the magazine, and a photo that didn’t fit into it.",
      rhythm: "Every first Sunday of the month",
      days: [6],
      ...(sunday && { last: { label: `Read number ${sunday.number}`, href: sunday.href } }),
    },
    {
      id: "kitchen",
      name: "Kitchen",
      text: "One thing to cook from what is cheap that week. By Noor Castell.",
      rhythm: "Every Thursday",
      days: every(3),
      ...(fish && { last: { label: "Read how she writes", href: fish.href } }),
    },
    {
      id: "harbour",
      name: "Harbour news",
      text: "Tide, ferry, road and quay, before seven in the morning.",
      rhythm: "Monday to Friday",
      days: every(0, 1, 2, 3, 4),
      last: { label: "Read today’s", href: pages.briefs.href },
    },
    {
      id: "puzzles",
      name: "Puzzles",
      text: "A crossword, and a knot to get out of.",
      rhythm: "Every Saturday",
      days: every(5),
    },
    {
      id: "corrections",
      name: "Corrections",
      text: "What we got wrong, and how it really is.",
      rhythm: "Only when we were wrong",
      days: [],
      besides: "one whenever we were wrong",
      last: { label: "Read all of them", href: `${pages.about.href}#corrections` },
    },
  ];
}
