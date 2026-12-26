import { SampleLogo } from "glowyx-ui";
import {
  CalendarDaysIcon,
  LandmarkIcon,
  LibraryIcon,
  ListChecksIcon,
  MicVocalIcon,
  SquareKanbanIcon,
  TableIcon,
  UsersRoundIcon,
} from "lucide-react";
import type { ReactNode } from "react";

export interface HeaderLink {
  label: string;
  href: string;
}

export interface HeaderPage extends HeaderLink {
  /** One line on what is there. */
  description: string;
  icon: ReactNode;
}

/** A word that opens a panel. It is never a link as well. */
export interface HeaderGroup {
  label: string;
  /** Four to six. */
  pages: readonly HeaderPage[];
  /** At the foot of the panel: the page about all of them. */
  all?: HeaderLink;
  /** How many pages stand beside each other. Default 1. */
  columns?: 1 | 2;
}

export const labels = {
  /** The name of the navigation, for a screen reader. */
  main: "Main",
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
  /** The word that holds the entries without room. */
  more: "More",
  /** The button that opens the sheet on a phone, and the one that closes it. */
  menu: "Menu",
  close: "Close",
};

/** An `img` with the company's name as its `alt` does as well. */
export const brand: ReactNode = <SampleLogo name="Loomferry" mark={12} />;

export const entries: readonly (HeaderLink | HeaderGroup)[] = [
  {
    label: "Product",
    columns: 2,
    pages: [
      {
        label: "Board",
        href: "#board",
        description: "Every job, from asked to done",
        icon: <SquareKanbanIcon />,
      },
      {
        label: "Calendar",
        href: "#calendar",
        description: "Who is where, and when",
        icon: <CalendarDaysIcon />,
      },
      {
        label: "Checklists",
        href: "#checklists",
        description: "The day itself, step by step",
        icon: <ListChecksIcon />,
      },
      {
        label: "Places",
        href: "#places",
        description: "How far each one is",
        icon: <TableIcon />,
      },
    ],
    all: { label: "Everything it does", href: "#product" },
  },
  {
    label: "Who it's for",
    pages: [
      {
        label: "Clubs",
        href: "#clubs",
        description: "Four evenings a week, one crew",
        icon: <MicVocalIcon />,
      },
      {
        label: "Libraries",
        href: "#libraries",
        description: "Readings between the opening hours",
        icon: <LibraryIcon />,
      },
      {
        label: "Museums",
        href: "#museums",
        description: "Openings, tours and long nights",
        icon: <LandmarkIcon />,
      },
      {
        label: "Neighbourhoods",
        href: "#neighbourhoods",
        description: "A street fair run by volunteers",
        icon: <UsersRoundIcon />,
      },
    ],
    all: { label: "Compare all four", href: "#who" },
  },
  { label: "Prices", href: "#prices" },
  { label: "Journal", href: "#journal" },
];

export const signIn: HeaderLink = { label: "Sign in", href: "#sign-in" };
export const start: HeaderLink = { label: "Start a plan", href: "#start" };
