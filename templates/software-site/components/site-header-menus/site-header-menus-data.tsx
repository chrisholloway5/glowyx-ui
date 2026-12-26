import { SampleLogo } from "glowyx-ui";
import { CalendarDaysIcon, ListChecksIcon, SquareKanbanIcon, TableIcon } from "lucide-react";
import type { ReactNode } from "react";
import { type Feature, features } from "@/content/features";
import { featurePages, pages, places } from "@/content/site";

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

const { board, calendar, checklists, places: ofPlaces } = features;

const icons: Record<Feature["id"], ReactNode> = {
  board: <SquareKanbanIcon />,
  calendar: <CalendarDaysIcon />,
  checklists: <ListChecksIcon />,
  places: <TableIcon />,
};

export const entries: readonly (HeaderLink | HeaderGroup)[] = [
  {
    label: "What it does",
    columns: 2,
    pages: [board, calendar, checklists, ofPlaces].map(({ id, name, title }) => ({
      label: name,
      href: featurePages[id].href,
      description: title,
      icon: icons[id],
    })),
  },
  { label: "Prices", href: pages.pricing.href },
  { label: "Contact", href: pages.contact.href },
];

/** The way in for those who have an account: `{ label: "Sign in", href: "https://app.your-site.com" }`. */
export const signIn: HeaderLink | null = null;
export const start: HeaderLink = { label: "Start a plan", href: places.start };
