import type { ReactNode } from "react";
import { eventsAYear, freeEvents } from "@/content/prices";
import { pages, places } from "@/content/site";

export interface BarLink {
  label: string;
  href: string;
  /** Stands before the words. */
  icon?: ReactNode;
}

/** The end of each feature's page. The page of the prices has words of its own. */
export const text: {
  title: string;
  description: string;
  action: BarLink;
  secondAction: BarLink;
} = {
  title: "See it with your own evening in it",
  description: `Free for ${eventsAYear(freeEvents)}. You need an address, and no card.`,
  action: { label: "Start a plan", href: places.start },
  secondAction: { label: "Compare the plans", href: pages.pricing.href },
};
