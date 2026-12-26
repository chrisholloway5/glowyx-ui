import { SceneCalendar, SceneChecklist, SceneTable } from "glowyx-ui";
import type { ReactNode } from "react";

export interface FeatureRow {
  /** One word for the step or the part. */
  label: string;
  title: string;
  description: string;
  points?: readonly string[];
  link?: { label: string; href: string };
  /** Any element of 4:3, such as an `img` with its `width`, `height` and `alt`. Without one the words take the row. */
  picture?: ReactNode;
}

export const text = {
  title: "From the first idea to the last chair",
  description: "One event goes through many hands. Loomferry keeps it in one piece.",
};

export const rows: readonly FeatureRow[] = [
  {
    label: "Before",
    title: "Give every job its hour, and somebody to do it",
    description:
      "Write down what has to happen before the doors open. Loomferry spreads it over the week, around the shifts that people already have.",
    points: [
      "Starts from last year's plan, if there is one",
      "Finds the hour that suits everybody",
      "Asks again those who haven't answered",
    ],
    link: { label: "See how a week fills up", href: "#calendar" },
    picture: <SceneCalendar />,
  },
  {
    label: "On the day",
    title: "Nobody has to ask what is next",
    description:
      "The jobs stand in the order in which they are due, and the next one is lit. Tick it off, and the others see it.",
    points: ["One list for the crew and the volunteers", "Notes and photos beside each job"],
    link: { label: "Go through a day", href: "#checklists" },
    picture: <SceneChecklist />,
  },
  {
    label: "After",
    title: "Know how each place did, and do it again",
    description:
      "What was planned and what it took stand side by side. Next year begins with that, and not with an empty page.",
    points: ["Hours and costs for each place", "One click makes it next year's plan"],
    link: { label: "Read about reports", href: "#places" },
    picture: <SceneTable />,
  },
];
