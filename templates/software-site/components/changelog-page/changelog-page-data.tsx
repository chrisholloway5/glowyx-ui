import type { PlainDate } from "glowyx-ui";
import { RssIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ProductPicture } from "@/components/product-picture";
import { prices } from "@/content/prices";
import { newsFeed, pages, site } from "@/content/site";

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
  /** Any element, such as an `img` with its `width`, `height` and `alt`. It is as wide as the text. */
  picture?: ReactNode;
  changes?: Partial<Record<ChangeKind, readonly string[]>>;
}

export interface FollowLink {
  label: string;
  href: string;
  icon?: ReactNode;
}

export const text = {
  title: pages.news.title,
  description: `What has changed in ${site.name}, and what it means for your next event.`,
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

/**
 * Ways to hear of the next one. The feed writes itself from the releases below. If you send news by mail too, a
 * second link leads to where people ask for it.
 */
export const follow: readonly FollowLink[] = [
  { label: "Follow by feed", href: newsFeed, icon: <RssIcon /> },
];

/** The newest first. */
export const releases: readonly Release[] = [
  {
    id: "one-number",
    date: "2026-12-08",
    version: "3.4",
    title: "Change the number once",
    description:
      "Forty guests more? Say so in one place. The chairs, the glasses and the programmes follow, and each change has a name beside it.",
    picture: <ProductPicture name="change" />,
    changes: {
      new: [
        "The plan shows what a new number of guests changes, the old beside the new",
        "One line stands above the list of the day until everybody has read it",
      ],
      better: ["The calendar opens on the day of your next event"],
      fixed: ["A job that is dropped on a full day no longer disappears"],
    },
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
    description: "Two phones count together. When the room is full, both say so.",
    picture: <ProductPicture name="report" />,
    changes: {
      new: [
        "Count with as many phones as you have doors",
        "See afterwards which evening had the most guests",
      ],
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
      new: [
        `The list of the day works without a connection, in ${prices.house.name} and ${prices.town.name}`,
      ],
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
