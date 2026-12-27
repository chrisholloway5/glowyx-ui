import type { ReactNode } from "react";
import { Picture } from "@/components/picture";
import { pages } from "@/content/site";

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

export const text = {
  title: "Nineteen weeks, and a visit after a year",
  description:
    "This is how a stair in a house comes about. Each bar is the whole time, filled where the step is.",
};

export const labels = {
  /** Above the points of a step. */
  needs: "What we need from you",
};

/** Four to eight, in their order. */
export const steps: readonly TimelineStep[] = [
  {
    time: "Week 1",
    span: [0, 1],
    title: "Half an hour",
    text: "On a screen, by phone or at our door. Afterwards you know whether it is a job for us, and roughly what it costs.",
    needs: ["The height from floor to floor"],
  },
  {
    time: "Weeks 2 to 5",
    span: [1, 5],
    title: "Three ways to do it",
    text: "Orla comes with the rod and measures what is there. Tomas draws three stairs from it, each with its price. You choose one, or half of two of them.",
    needs: ["One morning", "Everybody who lives there"],
  },
  {
    time: "Week 6",
    span: [5, 6],
    title: "You walk on paper",
    text: "The stair lies on our floor at full size. Everybody walks up and down on it, once with their eyes shut. What feels wrong costs a pencil line now.",
    picture: (
      <Picture
        file="door.webp"
        alt="A model of our lane: people on the steps before a yellow-green door"
        sizes="(min-width: 64rem) 32rem, 100vw"
      />
    ),
  },
  {
    time: "Weeks 7 to 18",
    span: [6, 18],
    title: "We build it",
    text: "In our workshop by the harbour. You hear nothing of it but a picture every Thursday.",
  },
  {
    time: "Week 19",
    span: [18, 19],
    title: "In it goes",
    text: "On Tuesday the old one comes out. On Thursday evening you go up to bed on the new one.",
    needs: ["Two nights somewhere else"],
    picture: (
      <Picture
        file="house-near.webp"
        alt="A model of a stair of light wood in a house, with somebody on their way up"
        sizes="(min-width: 64rem) 32rem, 100vw"
      />
    ),
  },
];

/** What people have at the end, below the last step, or `null`. */
export const end: {
  title: string;
  text?: string;
  action?: { label: string; href: string };
} | null = {
  title: "After a year we come back",
  text: "With a hammer, a level and a cake. By then the wood has settled, and what creaks is ours to mend.",
  action: { label: "Choose a time for the half hour", href: pages.contact.href },
};
