import { SamplePicture } from "glowyx-ui";
import type { ReactNode } from "react";

export interface TimelineStep {
  /** What happens, in a few words: "Three ideas on one table". */
  title: string;
  text?: ReactNode;
  /** When it is, as people say it: "Months 2 and 3". */
  time?: string;
  /**
   * Where it lies in the whole time, in any unit: `[1, 3]` with months is from the end of the first to the
   * end of the third. The bar below the time is drawn from it, so all steps need one or none has a bar.
   */
  span?: readonly [from: number, to: number];
  /** Up to three things that people have to bring or do for it. */
  needs?: readonly string[];
  /** An `img` with its `alt`, or the image of your framework. It fills a wide box. */
  picture?: ReactNode;
}

/** Sillmoor, the studio on all pages of this kind, is made up. */
export const text = {
  title: "From the first walk to the second summer",
  description:
    "A garden takes us a year and a half, because trees are moved while they sleep. Each bar is the whole time, filled where the step is.",
};

export const labels = {
  /** Above the points of a step. */
  needs: "What we need from you",
};

/** Four to eight, in their order. */
export const steps: readonly TimelineStep[] = [
  {
    time: "Month 1",
    span: [0, 1],
    title: "A walk, and no drawing yet",
    text: "We come twice, once in the morning and once in the evening, and write down where the sun, the wind and the neighbours are.",
    needs: ["Somebody who knows where the pipes are"],
  },
  {
    time: "Months 2 and 3",
    span: [1, 3],
    title: "Three plans on one table",
    text: "Side by side, each with what it costs to build and what it takes to keep. You choose one, or half of two of them.",
    needs: ["Two evenings", "Everybody who lives there"],
    picture: <SamplePicture scene="plan" label="A plan with a table in its middle" />,
  },
  {
    time: "Months 4 to 8",
    span: [3, 8],
    title: "Soil, stone and walls",
    text: "The loud part. One of us is there every Monday, and on Friday you get a page that says what was done and what was spent.",
    needs: ["A way in that is two metres wide", "Water and power"],
    picture: <SamplePicture scene="workshop" label="A workbench under a wall of tools" />,
  },
  {
    time: "Months 9 to 11",
    span: [8, 11],
    title: "Planting, trees first",
    text: "They go in while they are asleep, then the shrubs, then everything small. The last one is yours to plant.",
    needs: ["Boots"],
    picture: <SamplePicture scene="hills" label="Firs beside a low house in the evening" />,
  },
  {
    time: "Months 12 to 18",
    span: [11, 18],
    title: "Two seasons of visits",
    text: "We look after it until it looks after itself, and leave a calendar on the shed door: what to cut, and when to leave it alone.",
  },
];

/** What people have at the end, below the last step, or `null`. */
export const end: {
  title: string;
  text?: string;
  action?: { label: string; href: string };
} | null = {
  title: "Then it is yours",
  text: "In the second summer we come once more, with cake, and look which chair has moved.",
  action: { label: "Ask for a walk", href: "#walk" },
};
