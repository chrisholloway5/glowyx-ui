import type { PlainDate } from "glowyx-ui";
import { RssIcon } from "lucide-react";
import type { ReactNode } from "react";
import { name, newsFeed } from "@/content/product";

export type ChangeKind = "new" | "better" | "fixed";

export interface Release {
  /** Its place in the address: "#v3-2". Links lead there from elsewhere, so it stays for good. */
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
}

export interface FollowLink {
  label: string;
  href: string;
  icon?: ReactNode;
}

export const text = {
  title: "What's new",
  description: `Every version of ${name}, the newest first. What you have to change yourself stands on top of each.`,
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
  notice: "You have to change something.",
  /** How many of the changes are left. */
  found: (some: number, all: number) => `${some} of ${all} changes`,
  nothing: "Nothing found. Try another word.",
  earlier: "Earlier versions",
};

/** Ways to hear of the next one. */
export const follow: readonly FollowLink[] = [
  { label: "Follow by feed", href: newsFeed, icon: <RssIcon /> },
];

/** The newest first. The first page shows the one on top. */
export const releases: readonly Release[] = [
  {
    id: "v3-2",
    date: "2026-12-08",
    version: "3.2",
    title: "Crosses that show whether the paper has moved",
    description:
      "Each pen can draw small crosses in the corners first. If they don't meet, you see it before the drawing is spoiled.",
    changes: {
      new: [
        "crosses in plot, for drawings in several colours",
        "warmUp draws a line in the margin, so a dry pen skips there and not in the drawing",
        "A plot that was cut off goes on from the line where it stopped",
      ],
      better: ["preview names everything in an SVG file that a pen can't draw"],
      fixed: ["Hatching no longer leaves out the last line of a flat shape"],
    },
  },
  {
    id: "v3-1",
    date: "2026-11-19",
    version: "3.1",
    title: "Know how long it takes",
    description: "estimate counts the ink, the way in the air and the minutes, and moves nothing.",
    changes: {
      new: ["estimate, in both languages and as a command", "The size letter for paper"],
      better: ["Sorting ten thousand lines takes a second, where it took eight"],
      fixed: [
        "The margin holds for text as well",
        "release switches the motors off on machines with a third axis",
      ],
    },
  },
  {
    id: "v3-0",
    date: "2026-10-27",
    version: "3.0",
    title: "Lines in a good order, and filled shapes",
    description:
      "The pen spends less time in the air by itself, and fill turns an area into lines.",
    notice:
      "open is now connect, layer is pen, and the settings have moved to nibfarer.json. The sheet Move from 2 to 3 goes through all of it.",
    changes: {
      new: [
        "fill, with a gap and an angle",
        "Lines are sorted unless you ask for your own order",
        "nibfarer upgrade turns the old settings into the new file",
      ],
      better: ["A line that crosses the margin is cut there, and no longer left out"],
    },
  },
  {
    id: "v2-8",
    date: "2026-05-12",
    version: "2.8",
    title: "The last one with a 2",
    description: "It gets mends until June 2027, and nothing new.",
    changes: {
      better: ["Python finds the port on its own, as JavaScript does"],
      fixed: ["Closed paths end where they began, without a gap of a tenth of a millimetre"],
    },
  },
  {
    id: "v2-7",
    date: "2026-03-04",
    version: "2.7",
    title: "Writing with single strokes",
    description: "text writes letters that are made for a pen, with accents.",
    changes: {
      new: ["text on a sheet, in any height"],
      fixed: ["The arm goes to its corner after a plot that was stopped"],
    },
  },
];
