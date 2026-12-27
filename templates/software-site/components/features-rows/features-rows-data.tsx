import type { ReactNode } from "react";
import { ProductPicture } from "@/components/product-picture";
import { featurePages, site } from "@/content/site";

export interface FeatureRow {
  /** One word for the step or the part. */
  label: string;
  title: string;
  description: string;
  points?: readonly string[];
  link?: { label: string; href: string };
  /**
   * Any element of 4:3, such as an `img` with its `width`, `height` and `alt`: a detail that can be read,
   * and not a whole window made small. Without one the words take the row.
   */
  picture?: ReactNode;
}

export const text = {
  title: "From the first idea to the last chair",
  description: `One event goes through many hands. ${site.name} keeps it in one piece.`,
};

export const rows: readonly FeatureRow[] = [
  {
    label: "Before",
    title: "Give every job its hour, and somebody to do it",
    description: `Write down what has to happen before the doors open. ${site.name} spreads it over the week, around the shifts that people already have.`,
    points: [
      "Starts from last year's plan, if there is one",
      "Finds the hour that suits everybody",
      "Asks again those who haven't answered",
    ],
    link: { label: "See how a week fills up", href: featurePages.calendar.href },
    picture: <ProductPicture name="calendar" view="detail" />,
  },
  {
    label: "On the day",
    title: "Nobody has to ask what is next",
    description:
      "The jobs stand in the order in which they are due, and the next one is lit. Tick it off, and everybody sees it, from the crew to the volunteer at the door.",
    link: { label: "Go through a day", href: featurePages.checklists.href },
    picture: <ProductPicture name="checklist" view="detail" />,
  },
  {
    label: "After",
    title: "See which evening filled the house",
    description:
      "Count at the door, and the days stand side by side. Next year begins with that, and not with an empty page.",
    points: ["Guests, hours and costs of each evening", "One click makes it next year's plan"],
    link: { label: "See all evenings at once", href: featurePages.places.href },
    picture: <ProductPicture name="report" view="detail" />,
  },
];
