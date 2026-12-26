import { SceneBoard, SceneCalendar, SceneChecklist, SceneTable } from "glowyx-ui";
import { CalendarDaysIcon, ListChecksIcon, SquareKanbanIcon, TableIcon } from "lucide-react";
import type { ReactNode } from "react";
import { features as all, type Feature } from "@/content/features";
import { featurePages } from "@/content/site";

export interface TabFeature {
  id: string;
  /** One or two words: they stand on the tab. */
  label: string;
  icon: ReactNode;
  title: string;
  description: string;
  points?: readonly string[];
  link?: { label: string; href: string };
  /** Any element of 4:3, such as an `img` with its `width` and `height`. */
  picture: ReactNode;
}

export const text = {
  title: "One plan, seen from four sides",
  description:
    "The office, the crew and the volunteers look at the same plan. Each sees what they need.",
};

/** The words of the controls. */
export const labels = {
  /** The name of the row of tabs, for a screen reader. */
  tabs: "Features",
  /** On the button that stops the features when they follow each other by themselves. */
  pause: "Pause",
  play: "Play",
};

/** On a phone a picture shows a quarter of itself, as the whole would be too small to read. */
const onPhones = { crop: "start", className: "@2xl:[--glowyx-sample-scenes-crop:0]" } as const;

const { board, calendar, checklists, places } = all;

const moreAbout = ({ id, name }: Feature) => ({
  label: `More about ${name}`,
  href: featurePages[id].href,
});

/** Three to five. Their names and titles are those of content/features.ts, with a word of its own for the day. */
export const features: readonly TabFeature[] = [
  {
    id: places.id,
    label: places.name,
    icon: <TableIcon />,
    title: places.title,
    description:
      "When more than one door opens at once, a table says which is ready, which waits for somebody, and for whom.",
    points: ["Sort by what is late", "Send it as a page to those who pay"],
    link: moreAbout(places),
    picture: <SceneTable {...onPhones} label="A table of places with their states" />,
  },
  {
    id: board.id,
    label: board.name,
    icon: <SquareKanbanIcon />,
    title: board.title,
    description:
      "Jobs move from left to right. What nobody has taken yet is always at the start, where it can't be missed.",
    points: ["Give a job away by dropping it on a name", "See at once who has too much"],
    link: moreAbout(board),
    picture: <SceneBoard {...onPhones} label="A board with jobs in four columns" />,
  },
  {
    id: calendar.id,
    label: calendar.name,
    icon: <CalendarDaysIcon />,
    title: calendar.title,
    description:
      "The lights take two hours and need a ladder. The calendar keeps both free, and asks before two people want the same ladder.",
    points: ["Shifts on everybody's own phone", "Swaps need one tap from you"],
    link: moreAbout(calendar),
    picture: <SceneCalendar {...onPhones} label="A calendar of a week with jobs at their hours" />,
  },
  {
    id: checklists.id,
    label: "The day",
    icon: <ListChecksIcon />,
    title: checklists.title,
    description:
      "From the first chair to the open door: one list, in order, for all who are there. A tap ticks something off for everybody.",
    points: ["Works without a connection", "Large type for a tablet by the door"],
    link: moreAbout(checklists),
    picture: <SceneChecklist {...onPhones} label="A list of nine jobs, two of them done" />,
  },
];
