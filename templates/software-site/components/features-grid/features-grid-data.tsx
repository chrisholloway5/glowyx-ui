import {
  ArmchairIcon,
  CoinsIcon,
  PrinterIcon,
  RefreshCwIcon,
  UsersIcon,
  WifiOffIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { site } from "@/content/site";

export interface GridFeature {
  icon: ReactNode;
  /** Two to five words. */
  title: string;
  /** One or two sentences: what somebody no longer does by hand. */
  description: string;
  /** Named after the feature, because six links that all say "Learn more" say nothing. */
  link?: { label: string; href: string };
}

export const text = {
  title: "The small jobs take care of themselves",
  description: `${site.name} does the parts of an evening that nobody thanks you for.`,
};

/** Three to nine. */
export const features: readonly GridFeature[] = [
  {
    icon: <RefreshCwIcon />,
    title: "Shifts that swap themselves",
    description:
      "Somebody falls ill. Those who can step in are asked, and you hear who comes instead.",
    link: { label: "More about shifts", href: "#shifts" },
  },
  {
    icon: <ArmchairIcon />,
    title: "One stock for all rooms",
    description:
      "Chairs, cables, the good projector: see where each thing is, and who has it next.",
    link: { label: "More about stock", href: "#stock" },
  },
  {
    icon: <CoinsIcon />,
    title: "Costs beside the plan",
    description:
      "Hours and hires carry their price. You know the sum before you say yes, not after.",
    link: { label: "More about costs", href: "#costs" },
  },
  {
    icon: <PrinterIcon />,
    title: "A page for the door",
    description: "One click prints the day on a sheet that can be read from two steps away.",
    link: { label: "More about printing", href: "#printing" },
  },
  {
    icon: <UsersIcon />,
    title: "Guests counted as they come",
    description: "Two phones at two doors count together. When the room is full, both say so.",
    link: { label: "More about counting", href: "#counting" },
  },
  {
    icon: <WifiOffIcon />,
    title: "Works in the cellar",
    description: "No signal under the stage? The day is on every phone, and catches up later.",
    link: { label: "More about working offline", href: "#offline" },
  },
];
