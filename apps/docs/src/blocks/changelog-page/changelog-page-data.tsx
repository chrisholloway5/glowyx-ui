import { type PlainDate, SceneBoard, SceneChart } from "glowyx-ui";
import { MailIcon, RssIcon } from "lucide-react";
import type { ReactNode } from "react";

export type ChangeKind = "new" | "better" | "fixed";

export interface Release {
  /** Its place in the address: "#two-houses". Links lead there from elsewhere, so it stays for good. */
  id: string;
  /** The day as you write it, "2026-12-08". It is the same day for readers everywhere. */
  date: PlainDate;
  version?: string;
  title: string;
  description?: string;
  /** What people have to do themselves. */
  notice?: string;
  /** Any element of 16:9, such as an `img` with its `width`, `height` and `alt`. */
  picture?: ReactNode;
  changes?: Partial<Record<ChangeKind, readonly string[]>>;
  /** To a page that tells more. Its words say what is there: "Read more" five times would say nothing. */
  link?: { label: string; href: string };
}

export interface FollowLink {
  label: string;
  href: string;
  icon?: ReactNode;
}

export const text = {
  title: "What's new",
  description: "What has changed in Loomferry, and what it means for your next event.",
};

export const locale = "en-US";

/** The words of the controls. */
export const labels = {
  kinds: { new: "New", better: "Better", fixed: "Fixed" },
  /** The chip that shows all kinds, and the button that takes a search back. */
  everything: "Everything",
  reset: "Show everything",
  /** The names of the chips and of the search, for a screen reader. */
  filter: "Kind of change",
  search: "Search the changes",
  clear: "Clear search",
  version: "Version",
  notice: "Needs a change on your side.",
  /** How many of the changes are left. */
  found: (some: number, all: number) => `${some} of ${all} ${all === 1 ? "change" : "changes"}`,
  nothing: "Nothing found. Try another word.",
  earlier: "Earlier releases",
};

/** Ways to hear of the next one. */
export const follow: readonly FollowLink[] = [
  { label: "Follow by feed", href: "#feed", icon: <RssIcon /> },
  { label: "Get it by email", href: "#mail", icon: <MailIcon /> },
];

/** The newest first. */
export const releases: readonly Release[] = [
  {
    id: "two-houses",
    date: "2026-12-08",
    version: "3.4",
    title: "Two houses, one plan",
    description:
      "Put an event on together with the house next door. Each sees its own jobs, and both see the day.",
    picture: <SceneBoard ratio="wide" label="A board with the jobs of two houses" />,
    changes: {
      new: [
        "Invite another house to one event, or to all of them",
        "Each job says which house it belongs to",
      ],
      better: ["The calendar opens on the day of your next event"],
      fixed: ["A job that is dropped on a full day no longer disappears"],
    },
    link: { label: "How two houses share a plan", href: "#sharing-a-plan" },
  },
  {
    id: "search",
    date: "2026-10-21",
    version: "3.3",
    title: "Find what you half remember",
    description:
      "Type a colour, a room or a piece of a name. Jobs, people and things come up together.",
    changes: {
      new: ["One search for all that is in a plan"],
      better: [
        "Names are found with and without their accents",
        "Long lists open twice as fast on an old phone",
      ],
      fixed: ["A search with a quotation mark in it finds something"],
    },
  },
  {
    id: "autumn-repairs",
    date: "2026-09-09",
    version: "3.2.1",
    title: "Repairs before the season",
    description: "No new buttons. Four things that were in the way have gone.",
    changes: {
      fixed: [
        "Shifts over midnight count for the day on which they begin",
        "The sum of the costs is right again with two currencies",
        "Reminders go out once, also to people with two roles",
        "The list of helpers keeps its place when you come back to it",
      ],
    },
  },
  {
    id: "print",
    date: "2026-07-15",
    version: "3.2",
    title: "A page for the door",
    description:
      "The whole day prints on one sheet that can be read from two steps away, with the next three jobs on top.",
    notice:
      "The old address for printing stops on October 1. If your own website links to it, take the new one from your settings.",
    changes: {
      new: ["Print a day, a room or one person's shifts"],
      better: ["Times are written the way your country writes them"],
    },
  },
  {
    id: "two-doors",
    date: "2026-05-20",
    version: "3.1",
    title: "Guests counted at two doors",
    description: "Two phones count together. When the room is full, both of them say so.",
    picture: <SceneChart ratio="wide" label="A chart of the guests of each evening" />,
    changes: {
      new: ["Count at up to six doors", "See the evening's guests hour by hour"],
      fixed: ["The count no longer starts again after a call"],
    },
  },
  {
    id: "offline",
    date: "2026-02-11",
    version: "3.0",
    title: "Works in the cellar",
    description:
      "No signal under the stage? The day is on every phone, and catches up when there is one.",
    changes: {
      new: ["The day's list works without a connection"],
      better: ["Ticks from two phones no longer get in each other's way"],
    },
  },
  {
    id: "costs",
    date: "2025-11-26",
    version: "2.9",
    title: "Costs beside the plan",
    description: "Hours and hires carry their price, so you know the sum before you say yes.",
    changes: {
      new: ["A price for each hour, each thing and each room"],
      fixed: ["Exported tables open with the right accents"],
    },
  },
];
