import {
  CalendarDaysIcon,
  ContactIcon,
  GuitarIcon,
  HammerIcon,
  LampDeskIcon,
  PackageIcon,
  ReceiptTextIcon,
  Settings2Icon,
  UsersRoundIcon,
} from "lucide-react";
import type { ReactNode } from "react";

export interface NavEntry {
  label: string;
  href: string;
  icon: ReactNode;
  /** Whose number in `counts` stands beside it. */
  count?: string;
  /** What that number means, for a screen reader. */
  countLabel?: (count: number) => string;
  /** One of the three to five places that a phone has in the bar at its foot. */
  inBar?: boolean;
  /** Who may open it: a name out of `rights`. Without one everybody may. */
  right?: string;
}

export interface NavGroup {
  label: string;
  entries: readonly NavEntry[];
}

export interface Workspace {
  id: string;
  name: string;
  /** A short second line. */
  detail?: string;
}

export interface Notice {
  id: string;
  /** Who did it, or what it is about. */
  subject: string;
  text: string;
  href: string;
  unread?: boolean | undefined;
}

export interface Job {
  time: string;
  what: string;
  whose: string;
  state: string;
  href: string;
}

/** The language of the numbers. */
export const locale = "en-US";

/**
 * Every page once. The sidebar, the bar at a phone's foot and the search are all made from this list, so a
 * new page is one more line here.
 */
export const nav: readonly NavGroup[] = [
  {
    label: "Work",
    entries: [
      { label: "Today", href: "/today", icon: <LampDeskIcon />, inBar: true },
      {
        label: "Jobs",
        href: "/jobs",
        icon: <HammerIcon />,
        inBar: true,
        count: "jobs",
        countLabel: (count) => `${count} open`,
      },
      { label: "Calendar", href: "/calendar", icon: <CalendarDaysIcon />, inBar: true },
    ],
  },
  {
    label: "Records",
    entries: [
      { label: "Customers", href: "/customers", icon: <ContactIcon />, inBar: true },
      { label: "Instruments", href: "/instruments", icon: <GuitarIcon /> },
      {
        label: "Parts",
        href: "/parts",
        icon: <PackageIcon />,
        count: "parts",
        countLabel: (count) => `${count} running low`,
      },
      { label: "Invoices", href: "/invoices", icon: <ReceiptTextIcon /> },
    ],
  },
  {
    label: "Company",
    entries: [
      { label: "Team", href: "/team", icon: <UsersRoundIcon />, right: "company" },
      { label: "Settings", href: "/settings", icon: <Settings2Icon />, right: "company" },
    ],
  },
];

/** What waits behind the entries. One that isn't known yet, or is 0, shows no number. */
export const counts: Readonly<Record<string, number | null>> = { jobs: 12, parts: 3 };

/** With one alone its name stands there, and there is nothing to open. */
export const workspaces: readonly Workspace[] = [
  { id: "quay", name: "Rosin & Reed", detail: "Workshop on the quay" },
  { id: "hill", name: "Rosin & Reed Hill", detail: "Collecting and handing out" },
];

export const person = { name: "Ilse Marchetti", email: "ilse@rosin-and-reed.example" };

export const help = { label: "Help", href: "/help" };

/** What is left to set up. `null` once it is done, or was closed. */
export const hint = {
  title: "Two steps left",
  text: "Print labels for the shelves, and say when you are open.",
  link: { label: "Go on", href: "/settings/start" },
};

export const notices: readonly Notice[] = [
  {
    id: "strings",
    subject: "Parts",
    text: "The cello strings for job 408 have come.",
    href: "/parts/orders/77",
    unread: true,
  },
  {
    id: "yes",
    subject: "Oskar Lindqvist",
    text: "said yes to the estimate for the clarinet.",
    href: "/jobs/412",
    unread: true,
  },
  {
    id: "note",
    subject: "Amara Bello",
    text: "left a note on the concertina.",
    href: "/jobs/399",
  },
];

/** What stands in the page until you put your own into it. */
export const samplePage = {
  title: "Today",
  text: "Four jobs, two of them to be handed out",
  jobs: [
    {
      time: "9:30",
      what: "Violin, new bridge",
      whose: "Priya Raman",
      state: "Ready to collect",
      href: "/jobs/404",
    },
    {
      time: "11:00",
      what: "Clarinet, pads and corks",
      whose: "Oskar Lindqvist",
      state: "On the bench",
      href: "/jobs/412",
    },
    {
      time: "13:15",
      what: "Cello, open seam",
      whose: "City Youth Orchestra",
      state: "Waits for strings",
      href: "/jobs/408",
    },
    {
      time: "16:00",
      what: "Concertina, two dead reeds",
      whose: "Tom Hallam",
      state: "Ready to collect",
      href: "/jobs/399",
    },
  ] as readonly Job[],
};

/** The words of its controls. */
export const labels = {
  skip: "Skip to content",
  /** Names the sidebar's links, and with them the drawer on a phone. */
  nav: "Main",
  sidebar: "Sidebar",
  /** Names the bar at a phone's foot. */
  bar: "Most used",
  fold: "Fold the sidebar",
  unfold: "Open the sidebar",
  openMenu: "Open the menu",
  closeMenu: "Close the menu",
  trail: "Where you are",
  workspace: "Workshop",
  chooseWorkspace: "Choose a workshop",
  findWorkspace: "Find a workshop",
  noWorkspace: "No workshop is called that",
  workspacesFound: (count: number) => (count === 1 ? "1 workshop" : `${count} workshops`),
  search: "Search",
  searchTitle: "Go to a page",
  searchHint: "Where to?",
  searchEmpty: (words: string) => `No page is called “${words}”.`,
  closeSearch: "Close the search",
  closeHint: "Close this hint",
  notices: "Notifications",
  noticesNew: (count: number) => `Notifications, ${count} new`,
  noticesCame: (count: number) =>
    count === 1 ? "1 new notification" : `${count} new notifications`,
  notice: { unread: "Not read yet", empty: "Nothing new" },
  /** Said when the list could not be loaded. */
  noticesLost: "The notifications didn’t load. Press again to try once more.",
  closeNotices: "Close the notifications",
  account: "Your account",
  profile: "Profile",
  signOut: "Sign out",
  signingOut: "Signing out",
  connection: {
    region: "Connection",
    offline: "You are offline",
    unreachable: "Our server doesn’t answer",
    reconnecting: "Trying again",
    degraded: "The connection is weak",
    back: "Back online",
    retry: "Try now",
    retryIn: (seconds: number) => `Next try in ${seconds} s`,
    pendingChanges: (count: number) =>
      count === 1 ? "1 change will be sent later" : `${count} changes will be sent later`,
  },
};
